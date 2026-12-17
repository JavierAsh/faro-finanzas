import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const BASE_URL = (process.env.BASE_URL || 'http://localhost:5173').replace(/\/$/, '');
const outDir = process.env.SHOT_DIR || 'screenshots';
fs.mkdirSync(outDir, { recursive: true });
const backupPath = `${outDir}/marea-backup-test.json`;

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 950 },
  acceptDownloads: true,
});
const page = await context.newPage();

// Tasas fijas para que la suite sea determinista e independiente de la red/BCV.
await context.route('https://ve.dolarapi.com/**', async (route) => {
  const url = route.request().url();
  const body = url.includes('/euros/')
    ? { moneda: 'EUR', promedio: 1013.58588269 }
    : url.includes('/paralelo')
      ? { moneda: 'USD', promedio: 1061.305294 }
      : /\/v1\/dolares\/?$/.test(url)
        ? [
            { fuente: 'oficial', promedio: 939.5581 },
            { fuente: 'paralelo', promedio: 1061.305294 },
          ]
        : { moneda: 'USD', promedio: 939.5581 };
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
});

const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));

const step = async (name, fn) => {
  try {
    await fn();
    console.log(`✅ ${name}`);
  } catch (err) {
    console.log(`❌ ${name}`);
    if (!page.isClosed())
      await page
        .screenshot({
          fullPage: true,
          path: `${outDir}/ERROR-${name.replace(/[^a-z0-9]+/gi, '-')}.png`,
        })
        .catch(() => {});
    throw err;
  }
};

const toastText = async () => {
  const el = page.locator('[role="status"]').last();
  await el.waitFor({ state: 'visible', timeout: 4000 });
  return (await el.innerText()).trim();
};

const dismissTourIfOpen = async () => {
  const spotlight = page.locator('[data-spotlight-tour="1"]');
  await spotlight.waitFor({ timeout: 650 }).catch(() => {});
  if ((await spotlight.count()) > 0 && (await spotlight.isVisible().catch(() => false))) {
    await spotlight.getByRole('button', { name: 'Cerrar recorrido' }).click();
    await spotlight.waitFor({ state: 'hidden' });
    return true;
  }
  const dialog = page.locator('[data-modal-open="true"]');
  if ((await dialog.count()) === 0) return false;
  const omit = dialog.getByRole('button', { name: 'Omitir', exact: true });
  if (await omit.isVisible().catch(() => false)) {
    await omit.click();
    await dialog.waitFor({ state: 'hidden' });
    return true;
  }
  return false;
};

const go = async (path, { dismissTour = true } = {}) => {
  await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
  if (dismissTour) await dismissTourIfOpen();
};

const pickOption = async (container, label, optionText) => {
  await container.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: optionText }).first().click();
};

const pickToday = async (container, label) => {
  await container.getByRole('button', { name: label }).click();
  await page.getByRole('button', { name: 'Hoy', exact: true }).click();
};

await step('Portada pública y acceso a la configuración local', async () => {
  await go('/');
  await page.getByRole('link', { name: 'Ver cómo funciona' }).click();
  await page.waitForURL('**/#funciones');
  const demo = page.getByRole('tabpanel');
  assert.match(await demo.innerText(), /635,00/);
  await demo.getByRole('button', { name: 'Ver total en VES' }).click();
  assert.match(await demo.innerText(), /603\.250,00/);
  await page.getByRole('tab', { name: 'Gastos' }).click();
  assert.match(await demo.innerText(), /107\.350,00/);
  await page.keyboard.press('ArrowRight');
  await demo.getByText('Viaje a Mérida').waitFor();
  assert.equal(await demo.getByRole('progressbar').count(), 3);
  await page.getByText('¿Dónde se guardan mis datos?').click();
  await page.getByText(/En modo local, tus datos/).waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('marea:state:local')), null);
  await page.getByRole('link', { name: 'Empezar', exact: true }).first().click();
  await page.waitForURL('**/empezar');
  await page.getByRole('link', { name: 'Volver a la portada de Marea' }).click();
  await page.getByRole('link', { name: 'Empezar gratis', exact: true }).first().click();
});

await step('Onboarding desde cero', async () => {
  await page.getByPlaceholder('Tu nombre (opcional)').fill('Ana');
  await page.getByRole('button', { name: 'Empezar desde cero' }).click();
  await page.waitForURL(`${BASE_URL}/`);
  // Primera visita a Inicio abre automáticamente la guía interactiva estilo Rial
  const welcomeModal = page.locator('[data-spotlight-tour="1"]');
  await welcomeModal.waitFor();
  assert.match(await welcomeModal.innerText(), /Tasa de referencia/);
  await welcomeModal.getByRole('button', { name: 'Siguiente', exact: true }).click();
  assert.match(await welcomeModal.innerText(), /Tu saldo total/);
  await welcomeModal.getByRole('button', { name: 'Cerrar recorrido' }).click();
  await welcomeModal.waitFor({ state: 'hidden' });

  await page.reload({ waitUntil: 'networkidle' });
  await page.getByText('Empieza en 3 pasos').waitFor();
  await page.screenshot({ fullPage: true, path: `${outDir}/20-empty-dashboard.png` });
});

await step('Crear cuentas', async () => {
  await page.getByRole('link', { name: 'Ir a Cuentas' }).click();
  // El enlace del checklist abre el modal automáticamente (?new=1)
  await page.getByPlaceholder('Ej. Banesco, Efectivo, Zinli, Ahorro USDT…').waitFor();
  await page.setViewportSize({ width: 320, height: 645 });
  const accountDialog = page.getByRole('dialog');
  await accountDialog.getByRole('button', { name: 'Crear cuenta' }).click();
  const validation = accountDialog.getByRole('alert');
  await validation.waitFor();
  assert.match(await validation.innerText(), /Escribe un nombre/);
  await page.waitForFunction(
    () => {
      const error = document.querySelector('[data-modal-sheet] [role="alert"]');
      const footer = document.querySelector('[data-modal-sheet] .modal-footer');
      return (
        error &&
        footer &&
        error.getBoundingClientRect().bottom <= footer.getBoundingClientRect().top
      );
    },
    undefined,
    { timeout: 3000 },
  );
  await page.setViewportSize({ width: 1440, height: 950 });
  // Verificar ámbito internacional por defecto en USD
  await accountDialog.getByRole('tab', { name: 'Internacional ($)' }).click();
  assert.match(await accountDialog.getByRole('combobox', { name: 'Moneda' }).innerText(), /USD/);
  // Volver a nacional, elegir Banesco y cambiar a USD para las pruebas de flujo
  await accountDialog.getByRole('tab', { name: 'Nacional (Bs.)' }).click();
  await accountDialog.getByRole('button', { name: 'Banesco', exact: true }).click();
  await pickOption(accountDialog, 'Moneda', /USD/);
  await page.getByLabel('Saldo actual').fill('1500,50');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  assert.match(await toastText(), /Cuenta creada/);
  await page.waitForTimeout(400);

  await page.getByRole('button', { name: 'Nueva cuenta' }).first().click();
  const secondDialog = page.getByRole('dialog');
  await secondDialog.getByRole('button', { name: 'Efectivo (Bs.)' }).click();
  await page.getByPlaceholder('Ej. Banesco, Efectivo, Zinli, Ahorro USDT…').fill('Efectivo');
  await page.getByLabel('Saldo actual').fill('50000');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.waitForTimeout(500);
  const body = await page.locator('main').innerText();
  assert.match(body, /1\.500,50/);
  assert.match(body, /50\.000,00/);
  const brokenLogos = await page
    .locator('main img[src^="/banks/"]')
    .evaluateAll((imgs) =>
      imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src')),
    );
  assert.deepEqual(brokenLogos, []);
  await page.screenshot({ fullPage: true, path: `${outDir}/21-accounts-new.png` });
});

await step('Crear egreso, garantía, ingreso y transferencia', async () => {
  // Egreso (con opción de garantía de producto)
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  const txDialog1 = page.getByRole('dialog');
  assert.match(await txDialog1.innerText(), /Egreso/);
  await page.getByLabel('Monto', { exact: true }).fill('12,50');
  await pickOption(txDialog1, /^Cuenta$/, /Banesco/);
  await page.getByRole('button', { name: /Alimentación/ }).click();
  await page.getByPlaceholder('Ej. Mercado semanal').fill('Almuerzo');
  await txDialog1.getByRole('switch', { name: /Gestionar garantía de producto/ }).click();
  await txDialog1.getByPlaceholder('Nombre de la tienda').fill('Bodegón Central');
  await txDialog1.getByRole('button', { name: 'Guardar movimiento' }).click();
  assert.match(await toastText(), /Movimiento registrado/);
  await page.waitForTimeout(350);

  // Ingreso
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  const txDialog2 = page.getByRole('dialog');
  await page.getByRole('tab', { name: /Ingreso/ }).click();
  await page.getByLabel('Monto', { exact: true }).fill('1000');
  await pickOption(txDialog2, /^Cuenta$/, /Banesco/);
  await page.getByRole('button', { name: /Salario/ }).click();
  await page.getByPlaceholder('Ej. Mercado semanal').fill('Sueldo');
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  await page.waitForTimeout(350);

  // Transferencia USD -> VES
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  const txDialog3 = page.getByRole('dialog');
  await page.getByRole('tab', { name: /Transferencia/ }).click();
  await page.getByLabel('Monto', { exact: true }).fill('100');
  await pickOption(txDialog3, 'Cuenta de origen', /Banesco/);
  await pickOption(txDialog3, 'Cuenta de destino', /Efectivo/);
  await page.getByPlaceholder('Ej. Mercado semanal').fill('Cambio a bolívares');
  const toAmount = await page.getByLabel('Monto a recibir').inputValue();
  assert.ok(Number(toAmount) > 90000, `Monto destino inesperado: ${toAmount}`);
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  await page.waitForTimeout(500);
});

await step('Verificar saldos y movimientos', async () => {
  await go('/accounts');
  const body = await page.locator('main').innerText();
  assert.match(body, /2\.388,00/); // 1500.50 - 12.50 + 1000 - 100
  assert.match(body, /143\.955,81/); // 50000 + 100 * 939.5581
  await go('/transactions');
  const tbody = await page.locator('main').innerText();
  assert.match(tbody, /Almuerzo/);
  assert.match(tbody, /Sueldo/);
  assert.match(tbody, /Cambio a bolívares/);
  await page.screenshot({ fullPage: false, path: `${outDir}/22-transactions-new.png` });
});

await step('Filtros y edición de movimiento', async () => {
  await page.getByRole('tab', { name: 'Egresos' }).click();
  assert.match(await page.locator('main').innerText(), /Almuerzo/);
  assert.doesNotMatch(await page.locator('main').innerText(), /Sueldo mensual/);
  await page.getByPlaceholder('Buscar por nota, categoría o cuenta…').fill('almuerzo');
  await page.waitForTimeout(200);
  await page
    .getByRole('button', { name: /Almuerzo/ })
    .first()
    .click();
  await page.getByLabel('Monto', { exact: true }).fill('15');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  assert.match(await toastText(), /Movimiento actualizado/);
  await page.waitForTimeout(300);
  await go('/accounts');
  const body = await page.locator('main').innerText();
  assert.match(body, /2\.385,50/); // ahora 2.388 - 2.50
});

await step('Presupuestos: crear, editar y exceder', async () => {
  await go('/budgets');
  await page
    .getByRole('button', { name: /Crear presupuesto/ })
    .first()
    .click();
  await pickOption(page.getByRole('dialog'), 'Categoría', 'Alimentación');
  await page.getByLabel('Límite mensual').fill('20');
  await page.getByRole('dialog').getByRole('button', { name: 'Crear presupuesto' }).click();
  await page.waitForTimeout(500);
  const main = await page.locator('main').innerText();
  assert.match(main, /Alimentación/);
  assert.match(main, /75%/);
  await page.screenshot({ fullPage: true, path: `${outDir}/23-budgets-new.png` });

  await page.getByRole('button', { name: 'Editar presupuesto de Alimentación' }).click();
  await page.getByLabel('Límite mensual').fill('10');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await page.waitForTimeout(400);
  const main2 = await page.locator('main').innerText();
  assert.match(main2, /150%/);
  assert.match(main2, /Excedido por/);
});

await step('Metas: crear, abonar y retirar', async () => {
  await go('/goals');
  await page.getByRole('button', { name: /Crear mi primera meta/ }).click();
  await page.getByPlaceholder('Ej. Fondo de emergencia, Viaje, Laptop…').fill('Viaje');
  await page.getByLabel('Monto objetivo').fill('500');
  await page.getByRole('button', { name: 'Crear meta' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Abonar', exact: true }).click();
  await page.getByLabel('Monto a abonar').fill('100');
  await page.getByRole('button', { name: 'Registrar abono' }).click();
  await page.waitForTimeout(500);
  let main = await page.locator('main').innerText();
  assert.match(main, /100,00/);
  assert.match(main, /20%/);
  await page.getByRole('button', { name: 'Retirar de la meta' }).click();
  await page.getByLabel('Monto a retirar').fill('20');
  await page.getByRole('button', { name: 'Registrar retiro' }).click();
  await page.waitForTimeout(500);
  main = await page.locator('main').innerText();
  assert.match(main, /80,00/);
  assert.match(main, /16%/);
  await page.screenshot({ fullPage: true, path: `${outDir}/24-goals-new.png` });
});

await step('Deudas: crear cobro pendiente y cobrar en cuenta', async () => {
  await go('/debts');
  await page.getByRole('button', { name: /Registrar cobro pendiente/ }).click();
  await page.getByPlaceholder('Nombre de la persona o tienda').fill('Luis');
  await page.getByLabel('Monto total').fill('100');
  await page.getByRole('button', { name: 'Crear cobro' }).click();
  await page.waitForTimeout(500);
  let main = await page.locator('main').innerText();
  assert.match(main, /Luis/);
  await page.getByRole('button', { name: 'Registrar cobro' }).first().click();
  await page.getByRole('button', { name: 'Cobrar todo' }).click();
  await pickOption(page.getByRole('dialog'), /Depositar en cuenta/, /Banesco/);
  await page.getByRole('button', { name: 'Registrar cobro' }).last().click();
  await page.waitForTimeout(600);
  main = await page.locator('main').innerText();
  assert.match(main, /Saldada/);
  await go('/accounts');
  // Banesco: 2385.50 + 100 = 2485.50
  assert.match(await page.locator('main').innerText(), /2\.485,50/);
});

await step('Recurrente: registrar manual y automático', async () => {
  await go('/recurring');
  await page.getByRole('button', { name: /Crear recurrente/ }).click();
  const recDialog1 = page.getByRole('dialog');
  await page.getByPlaceholder('Ej. Alquiler, Sueldo, Internet, Streaming…').fill('Internet');
  await page.getByLabel('Monto', { exact: true }).fill('30');
  await pickOption(recDialog1, 'Cuenta', /Banesco/);
  await pickOption(recDialog1, 'Categoría', 'Servicios');
  await recDialog1.getByLabel('Dominio del servicio').fill('cantv.com.ve');
  await pickToday(recDialog1, 'Próxima fecha');
  // Desactivar registro automático para probar el botón manual
  await page.getByRole('switch', { name: 'Registrar automáticamente' }).click();
  await recDialog1.getByRole('button', { name: 'Crear recurrente' }).click();
  await page.waitForTimeout(500);
  const main = await page.locator('main').innerText();
  assert.match(main, /Internet/);
  await page.getByRole('button', { name: 'Registrar ahora' }).click();
  assert.match(await toastText(), /registrado/);
  await page.waitForTimeout(500);
  await go('/transactions');
  assert.match(await page.locator('main').innerText(), /Internet/);
  await go('/accounts');
  // Banesco: 2485.50 - 30 = 2455.50
  assert.match(await page.locator('main').innerText(), /2\.455,50/);

  // Recurrente automático con fecha de hoy: debe registrarse al recargar
  await go('/recurring');
  await page.getByRole('button', { name: /Nuevo recurrente/ }).click();
  const recDialog2 = page.getByRole('dialog');
  await page.getByPlaceholder('Ej. Alquiler, Sueldo, Internet, Streaming…').fill('Gimnasio');
  await page.getByLabel('Monto', { exact: true }).fill('25');
  await pickOption(recDialog2, 'Cuenta', /Banesco/);
  await pickOption(recDialog2, 'Categoría', 'Salud');
  await pickToday(recDialog2, 'Próxima fecha');
  await recDialog2.getByRole('button', { name: 'Crear recurrente' }).click();
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const afterReload = await page.locator('main').innerText();
  assert.match(afterReload, /Gimnasio/);
  await go('/transactions');
  assert.match(await page.locator('main').innerText(), /Gimnasio/);
  await go('/accounts');
  // Banesco: 2455.50 - 25 = 2430.50
  assert.match(await page.locator('main').innerText(), /2\.430,50/);
});

await step('Categorías: crear y eliminar con reasignación', async () => {
  await go('/categories');
  await page
    .getByRole('button', { name: /Nueva categoría/ })
    .first()
    .click();
  await page.getByPlaceholder('Ej. Mercado, Delivery, Mascotas…').fill('Delivery');
  await page.getByRole('button', { name: 'Crear categoría' }).click();
  await page.waitForTimeout(500);
  assert.match(await page.locator('main').innerText(), /Delivery/);
  await page.getByRole('button', { name: /Delivery/ }).click();
  await page.getByRole('button', { name: 'Eliminar categoría' }).click();
  await page.getByRole('button', { name: 'Sí, eliminar' }).click();
  await page.waitForTimeout(500);
  assert.doesNotMatch(await page.locator('main').innerText(), /Delivery/);
});

await step('Ajustes: tasa, moneda base y tema oscuro', async () => {
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await page.waitForTimeout(350);
  await dismissTourIfOpen();

  // Actualizar tasas BCV (requiere red)
  const rateResp = page
    .waitForResponse((r) => r.url().includes('ve.dolarapi.com'), { timeout: 12000 })
    .catch(() => null);
  await page.getByRole('button', { name: /Actualizar tasas/ }).click();
  const resp = await rateResp;
  if (resp) {
    await page
      .getByRole('status')
      .filter({ hasText: 'Tasas actualizadas' })
      .waitFor({ timeout: 6000 });
  } else {
    console.log('   (sin respuesta de dolarapi; se omite validación de toast)');
  }
  await page.waitForTimeout(400);

  // Cambiar moneda base a VES
  await pickOption(page, 'Moneda base', /VES/);
  await page.waitForTimeout(400);
  await page.getByRole('link', { name: 'Inicio' }).click();
  await page.waitForTimeout(600);
  const dash = await page.locator('main').innerText();
  assert.match(dash, /SALDO TOTAL/i);
  assert.match(dash, /Bs\./);
  // Cambiar la moneda/tasa del saldo total desde Inicio (USD -> EUR -> USDT)
  const heroSwitcher = page.getByRole('group', { name: 'Moneda y tasa del saldo total' });
  await heroSwitcher.getByRole('button', { name: 'EUR', exact: true }).click();
  assert.match(await page.locator('main').innerText(), /1 EUR = Bs\. 1\.013,59/);
  await heroSwitcher.getByRole('button', { name: 'USDT', exact: true }).click();
  assert.match(await page.locator('main').innerText(), /1 USDT = Bs\. 1\.061,31/);
  await heroSwitcher.getByRole('button', { name: 'USD', exact: true }).click();
  await page.screenshot({ fullPage: true, path: `${outDir}/25-dashboard-VES.png` });

  // Volver a USD
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await pickOption(page, 'Moneda base', /USD/);
  await page.waitForTimeout(300);

  // Exportar respaldo
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Exportar respaldo/ }).click(),
  ]);
  const dlPath = await download.path();
  const exported = JSON.parse(fs.readFileSync(dlPath, 'utf8'));
  assert.equal(exported.profile.name, 'Ana');
  assert.equal(exported.accounts.length, 2);
  fs.writeFileSync(backupPath, JSON.stringify(exported, null, 2));
  await page.waitForTimeout(300);

  // Tema oscuro
  await page.getByRole('button', { name: /Oscuro/ }).click();
  await page.waitForTimeout(300);
  const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  assert.equal(isDark, true);
  await page.getByRole('link', { name: 'Inicio' }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ fullPage: true, path: `${outDir}/26-dashboard-dark.png` });
});

await step('Ocultar saldos en listas, resúmenes, gráficos y avisos', async () => {
  await page.getByRole('button', { name: 'Ocultar montos' }).click();
  const main = page.getByRole('main');
  const money = /(?:\$|Bs\.)\s*[-+]?\d/u;
  for (const path of [
    '/',
    '/transactions',
    '/analytics',
    '/accounts',
    '/cashea',
    '/warranties',
    '/budgets',
    '/goals',
    '/debts',
    '/recurring',
  ]) {
    if (path !== '/') await go(path);
    await main
      .getByText('••••••', { exact: true })
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 4000 });
    assert.doesNotMatch(await main.textContent(), money, path);
    assert.doesNotMatch(await main.ariaSnapshot(), money, path);
  }
  await go('/');
  await page.getByRole('button', { name: /Notificaciones/ }).click();
  await page.getByText('Recordatorios', { exact: true }).waitFor();
  assert.doesNotMatch(await page.locator('header').innerText(), /\$\d/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Mostrar montos' }).click();
  assert.match(await main.innerText(), money);
});

await step('Navegación móvil y gráficos de doce meses', async () => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.getByRole('button', { name: 'Más', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /Analíticas/ })
    .click();
  await dismissTourIfOpen();
  await page.getByRole('button', { name: 'Últimos 12 meses' }).click();
  const chart = page.getByRole('group', { name: 'Ingresos y egresos' });
  const bars = chart.getByRole('button');
  await bars.last().focus();
  assert.equal(await bars.count(), 12);
  await bars.nth(10).hover();
  const detail = chart.locator('button > span').filter({ hasText: 'Ingresos' });
  const visibleDetails = () =>
    detail.evaluateAll((items) => items.filter((item) => item.clientWidth > 1).length);
  assert.equal(await visibleDetails(), 1);
  await page.keyboard.press('Escape');
  assert.equal(await visibleDetails(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  const dialog = page.getByRole('dialog');
  const expense = dialog.getByRole('tab', { name: 'Egreso' });
  await expense.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(
    await dialog.getByRole('tab', { name: 'Ingreso' }).getAttribute('aria-selected'),
    'true',
  );
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(
    await page
      .getByRole('button', { name: 'Nuevo movimiento' })
      .evaluate((el) => el === document.activeElement),
    true,
  );

  // Verificar en móvil (320px y 375x812) el menú «Más» mejorado, modales sin saltos arriba y Select/DatePicker contenidos
  await go('/');
  await page.setViewportSize({ width: 375, height: 812 });
  const moreTrigger = page.getByRole('button', { name: 'Más', exact: true });
  assert.equal(await moreTrigger.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(await moreTrigger.getAttribute('aria-expanded'), 'false');
  await moreTrigger.click();
  const moreSheet = page.locator('[data-modal-sheet="1"]');
  await moreSheet.waitFor();
  assert.equal(await moreTrigger.getAttribute('aria-expanded'), 'true');
  await page.waitForTimeout(240);
  const moreBox = await moreSheet.evaluate((el) => el.getBoundingClientRect());
  assert.ok(
    moreBox.top >= 70 && moreBox.bottom >= 808 && moreBox.bottom <= 813,
    `MoreSheet mal posicionado en móvil: top=${moreBox.top}, bottom=${moreBox.bottom}`,
  );
  // Verificar acciones rápidas en menú «Más», accesibilidad y navegación con ruta activa
  await moreSheet.getByRole('button', { name: 'Ocultar montos en pantalla' }).click();
  assert.equal(
    await moreSheet
      .getByRole('button', { name: 'Mostrar montos en pantalla' })
      .getAttribute('aria-pressed'),
    'true',
  );
  await moreSheet.getByRole('button', { name: 'Mostrar montos en pantalla' }).click();
  await moreSheet.getByRole('link', { name: /Analíticas/ }).click();
  await page.waitForURL('**/analytics');
  await dismissTourIfOpen();
  await moreTrigger.click();
  await moreSheet.waitFor();
  assert.equal(
    await moreSheet.getByRole('link', { name: /Analíticas/ }).getAttribute('aria-current'),
    'page',
  );
  await moreSheet.getByRole('button', { name: 'Cerrar' }).click();
  await moreSheet.waitFor({ state: 'hidden' });
  assert.equal(
    await moreTrigger.evaluate((el) => el === document.activeElement),
    true,
    'El foco debe regresar al botón Más al cerrar el menú',
  );
  await go('/');

  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  const txSheet = page.locator('[data-modal-sheet="1"]');
  await txSheet.waitFor();
  await page.waitForTimeout(240);
  const txBox = await txSheet.evaluate((el) => el.getBoundingClientRect());
  assert.ok(
    txBox.bottom >= 808 && txBox.bottom <= 813 && txBox.top >= 14,
    `Modal móvil desalineado: top=${txBox.top}, bottom=${txBox.bottom}`,
  );
  await txSheet.getByRole('combobox', { name: 'Cuenta' }).click();
  await page.waitForTimeout(200);
  const listboxBox = await page.getByRole('listbox').evaluate((el) => el.getBoundingClientRect());
  assert.ok(
    listboxBox.top >= 4 &&
      listboxBox.bottom <= 808 &&
      listboxBox.left >= 4 &&
      listboxBox.right <= 371,
    `Select fuera del viewport móvil: ${JSON.stringify(listboxBox)}`,
  );
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Fecha', exact: true }).click();
  await page.waitForTimeout(200);
  const dpBox = await page
    .getByRole('dialog', { name: 'Fecha' })
    .evaluate((el) => el.getBoundingClientRect());
  assert.ok(
    dpBox.top >= 4 && dpBox.bottom <= 808 && dpBox.left >= 4 && dpBox.right <= 371,
    `DatePicker fuera del viewport móvil: ${JSON.stringify(dpBox)}`,
  );
  await page.keyboard.press('Escape');
  await txSheet.getByRole('button', { name: 'Cerrar' }).click();
  await txSheet.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 320, height: 740 });
  await go('/');
  const homeH1Width = await page
    .locator('header h1')
    .evaluate((el) => el.getBoundingClientRect().width);
  assert.ok(homeH1Width > 70, `Título móvil comprimido: ${homeH1Width}px`);
  const rateStrip = page.getByText('Tasa de referencia');
  const rateBoxTop = await rateStrip.evaluate((el) => el.getBoundingClientRect().top);
  assert.ok(rateBoxTop > 0, 'Tasa de referencia debe verse al estar arriba');
  await page.evaluate(() => window.scrollTo(0, 320));
  const rateBoxAfter = await rateStrip.evaluate((el) => el.getBoundingClientRect().bottom);
  assert.ok(rateBoxAfter <= 5, `Tasa de referencia quedó fija al bajar: bottom=${rateBoxAfter}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const mobilePath of ['/settings', '/shopping', '/transactions']) {
    await go(mobilePath);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      320,
      `Desborde horizontal en ${mobilePath} a 320px`,
    );
  }
  await page.setViewportSize({ width: 1440, height: 950 });
});

await step('Lista de compras (Rial), Novedades y Soporte', async () => {
  await go('/shopping');
  await page.getByRole('button', { name: /Crear primera lista/ }).click();
  await page.getByPlaceholder('Ej. Supermercado semanal, Farmacia…').fill('Supermercado');
  await page.getByRole('button', { name: 'Crear lista' }).click();
  assert.match(await toastText(), /Lista de compras creada/);

  await page.getByLabel('Nombre del producto').fill('Harina PAN');
  await page.getByLabel('Cantidad').fill('2');
  await page.getByLabel('Precio unitario').fill('1,50');
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await page.getByLabel('Marcar Harina PAN como comprado').click();
  assert.match(await page.locator('main').innerText(), /\$3,00/);
  await page.screenshot({ fullPage: true, path: `${outDir}/27-shopping-list.png` });

  await page.getByRole('button', { name: /Registrar compra/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Registrar egreso' }).click();
  assert.match(await toastText(), /Egreso registrado/);

  await go('/changelog');
  assert.match(await page.locator('main').innerText(), /Historial de novedades/);
  await page.getByRole('tab', { name: 'Nuevo' }).click();
  assert.match(await page.locator('main').innerText(), /bancos y billeteras de Venezuela/i);

  await go('/support');
  assert.match(await page.locator('main').innerText(), /Centro de soporte/);
  assert.match(await page.locator('main').innerText(), /Resumen técnico/);
});

await step('Tasa desplegable, calculadora de cobro, garantías y analítica Bs.', async () => {
  // Garantías creadas desde egreso
  await go('/warranties');
  const warrantiesBody = await page.locator('main').innerText();
  assert.match(warrantiesBody, /Almuerzo/);
  assert.match(warrantiesBody, /Bodegón Central/);

  // Analíticas: gráfica comparativa de bolívares según la tasa elegida
  await go('/analytics');
  assert.match(await page.locator('main').innerText(), /Evolución de tus bolívares vs\. tasa/);
  await pickOption(page.locator('main'), 'Tasa de comparación', 'EUR');
  assert.match(await page.locator('main').innerText(), /Valor en EUR/);
  await page.screenshot({ fullPage: true, path: `${outDir}/27b-analytics-ves.png` });

  // Datos personales, invitación y datos de pago en Ajustes + Calculadora/Tarjetas en Inicio + Tasa superior
  await go('/settings');
  await page.getByLabel('Correo electrónico').fill('ana@ejemplo.com');
  await page.getByLabel('Número de teléfono').fill('+58 414-7778899');
  await page.getByRole('button', { name: 'Fecha de nacimiento' }).click();
  await page.getByLabel('Año').selectOption('1995');
  await page.getByRole('button', { name: '15', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar perfil' }).click();
  await page
    .getByRole('status')
    .filter({ hasText: 'Perfil actualizado' })
    .waitFor({ timeout: 4000 });

  await page.context().grantPermissions(['clipboard-write']);
  await page.getByRole('button', { name: 'Copiar enlace' }).click();
  await page
    .getByRole('status')
    .filter({ hasText: 'Enlace de Marea copiado' })
    .waitFor({ timeout: 4000 });

  await page.getByRole('button', { name: 'Agregar método' }).click();
  await page.getByPlaceholder('Ej. Pago Móvil Banesco').fill('Pago Móvil Prueba');
  await page.getByPlaceholder('Ej. Banesco, Zelle, Binance Pay').fill('Banesco');
  await page.getByPlaceholder('Ej. V-12345678').fill('V-12345678');
  await page.getByPlaceholder('Ej. 0414-0000000').fill('0414-0001122');
  await page.getByRole('button', { name: 'Guardar método' }).click();
  await page
    .getByRole('status')
    .filter({ hasText: 'Datos de pago guardados' })
    .waitFor({ timeout: 4000 });

  await go('/');
  assert.equal(await page.locator('main').getByRole('heading', { name: 'Mis cuentas' }).count(), 1);
  const customizerBtn = page.getByRole('button', { name: 'Elegir tarjetas', exact: true });
  assert.doesNotMatch(await customizerBtn.innerText(), /\d+\/\d+/);
  assert.equal(
    await page.locator('main').getByRole('heading', { name: 'Presupuestos' }).count(),
    0,
  );
  await customizerBtn.click();
  const homeCardsModal = page.getByRole('dialog');
  await homeCardsModal.waitFor();
  await homeCardsModal.getByRole('switch', { name: /Presupuestos/ }).click();
  await homeCardsModal.getByRole('button', { name: 'Listo' }).click();
  await homeCardsModal.waitFor({ state: 'hidden' });
  assert.equal(
    await page.locator('main').getByRole('heading', { name: 'Presupuestos' }).count(),
    1,
  );
  await customizerBtn.click();
  await homeCardsModal.waitFor();
  await homeCardsModal.getByRole('button', { name: 'Dejar las 2 predeterminadas' }).click();
  await homeCardsModal.getByRole('button', { name: 'Listo' }).click();
  await homeCardsModal.waitFor({ state: 'hidden' });
  assert.equal(
    await page.locator('main').getByRole('heading', { name: 'Presupuestos' }).count(),
    0,
  );

  const rateMenuBtn = page.getByRole('button', { name: /Conversión visible:/ });
  await rateMenuBtn.click();
  assert.equal(
    await page
      .locator('header')
      .getByRole('button', { name: /1 EUR → USD/ })
      .count(),
    0,
  );
  await page.getByRole('button', { name: /1 EUR → Bs\./ }).click();
  assert.match(await page.locator('header').innerText(), /1 EUR =/);

  await page.getByRole('button', { name: 'Calculadora', exact: true }).click();
  const calc = page.getByRole('dialog');
  await calc.waitFor();
  assert.match(await calc.innerText(), /Calculadora de conversión/);
  await calc.getByRole('button', { name: /Invertir sentido/ }).click();
  assert.match(await calc.innerText(), /Monto \(VES\)/);
  await calc.getByRole('button', { name: /Invertir sentido/ }).click();
  await calc.getByLabel(/Monto \(USD\)/).fill('10');
  assert.match(await calc.innerText(), /Pago Móvil Prueba/);
  await page.screenshot({ fullPage: false, path: `${outDir}/27c-dashboard-calculator.png` });
  await calc.getByRole('button', { name: 'Copiar', exact: true }).click();
  await page
    .getByRole('status')
    .filter({ hasText: 'Monto y datos de pago copiados' })
    .waitFor({ timeout: 4000 });
  await calc.getByRole('button', { name: 'Cerrar' }).click();
  await calc.waitFor({ state: 'hidden' });
});

await step('Barra lateral colapsable y guía interactiva (? y cambio de sección)', async () => {
  await go('/guide');
  await page.getByRole('button', { name: 'Restaurar recorridos' }).click();
  assert.match(await toastText(), /Recorridos reactivados/);

  // Al entrar al inicio por primera vez tras restaurar, ilumina elementos reales estilo Rial
  await go('/', { dismissTour: false });
  let spotlight = page.locator('[data-spotlight-tour="1"]');
  await spotlight.waitFor();
  assert.match(await spotlight.innerText(), /Tasa de referencia/);
  await spotlight.getByRole('button', { name: 'Siguiente', exact: true }).click();
  assert.match(await spotlight.innerText(), /Tu saldo total/);
  await spotlight.getByRole('button', { name: 'Atrás', exact: true }).click();
  assert.match(await spotlight.innerText(), /Tasa de referencia/);
  await spotlight.getByRole('button', { name: 'Omitir', exact: true }).click();
  await spotlight.waitFor({ state: 'hidden' });

  // Al entrar a una sección nueva, ilumina sus áreas clave automáticamente
  await go('/analytics', { dismissTour: false });
  spotlight = page.locator('[data-spotlight-tour="1"]');
  await spotlight.waitFor();
  assert.match(await spotlight.innerText(), /Período de análisis/);
  await page.screenshot({ fullPage: false, path: `${outDir}/29b-tour-cards.png` });
  await spotlight.getByRole('button', { name: 'Siguiente', exact: true }).click();
  assert.match(await spotlight.innerText(), /Resumen comparativo/);
  await spotlight.getByRole('button', { name: 'Siguiente', exact: true }).click();
  assert.match(await spotlight.innerText(), /Bolívares vs\. tasa/);
  await spotlight.getByRole('button', { name: 'Listo', exact: true }).click();
  await spotlight.waitFor({ state: 'hidden' });

  // Al tocar (?) en la barra superior vuelve a lanzar la guía sobre la pantalla
  await page.getByRole('button', { name: 'Abrir recorrido de esta sección' }).click();
  await spotlight.waitFor();
  assert.match(await spotlight.innerText(), /Período de análisis/);
  await spotlight.getByRole('button', { name: 'Cerrar recorrido' }).click();
  await spotlight.waitFor({ state: 'hidden' });

  const collapseBtn = page.getByRole('button', { name: 'Contraer barra lateral' });
  await collapseBtn.click();
  assert.equal(
    await page
      .getByRole('button', { name: 'Expandir barra lateral' })
      .getAttribute('aria-expanded'),
    'false',
  );
  await page.getByRole('button', { name: 'Expandir barra lateral' }).click();
  assert.equal(
    await page
      .getByRole('button', { name: 'Contraer barra lateral' })
      .getAttribute('aria-expanded'),
    'true',
  );
});

await step('Dictado por voz: interpretar frase y guardar egreso', async () => {
  await page.getByRole('button', { name: 'Dictar', exact: true }).click();
  const voiceDialog = page.getByRole('dialog');
  await voiceDialog.getByLabel('Frase detectada').fill('Gasté 10 dólares en taxi con Banesco');
  assert.match(await voiceDialog.innerText(), /\$10,00/);
  assert.match(await voiceDialog.innerText(), /Transporte/);
  await voiceDialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  assert.match(await toastText(), /Movimiento dictado/);
  await go('/transactions');
  assert.match(await page.locator('main').innerText(), /Taxi/);
});

await step('Cashea: logo, 0%, opcional en barra lateral, compra y pago de cuota', async () => {
  await go('/cashea');
  await page.getByRole('button', { name: 'Configurar línea' }).click();
  const settingsDialog = page.getByRole('dialog');
  await settingsDialog.getByRole('button', { name: 'Nivel 3' }).click();
  await settingsDialog.getByLabel('Línea total asignada').fill('300');
  // Verificar opción de mostrar u ocultar Cashea en barra lateral
  const sidebarSwitch = settingsDialog.getByRole('switch', {
    name: /Mostrar Cashea en la barra lateral/,
  });
  await sidebarSwitch.click();
  await settingsDialog.getByRole('button', { name: 'Guardar línea' }).click();
  assert.match(await toastText(), /Configuración de Cashea guardada/);
  assert.equal(
    await page
      .locator('aside')
      .getByRole('link', { name: /Cashea/ })
      .count(),
    0,
  );

  await page.getByRole('button', { name: 'Ajustar línea' }).click();
  const settingsDialog2 = page.getByRole('dialog');
  await settingsDialog2.getByRole('switch', { name: /Mostrar Cashea en la barra lateral/ }).click();
  await settingsDialog2.getByRole('button', { name: 'Guardar línea' }).click();
  await page.waitForTimeout(250);
  assert.equal(
    await page
      .locator('aside')
      .getByRole('link', { name: /Cashea/ })
      .count(),
    1,
  );

  await page.getByRole('button', { name: 'Nueva compra' }).click();
  const purchaseDialog = page.getByRole('dialog');
  // Sin tiendas sugeridas; admite escribir tienda libre y usar botón 0% inicial
  assert.equal(await purchaseDialog.getByRole('button', { name: 'Farmatodo' }).count(), 0);
  await purchaseDialog.getByRole('button', { name: '0%', exact: true }).click();
  await purchaseDialog.getByPlaceholder('Ej. Nombre de la tienda').fill('Farmatodo');
  await purchaseDialog.getByPlaceholder('Ej. Zapatos, mercado, audífonos…').fill('Vitaminas');
  await purchaseDialog.getByLabel('Monto total de la compra').fill('100');
  assert.match(await purchaseDialog.innerText(), /\$100,00/);
  await purchaseDialog.getByRole('button', { name: '40%', exact: true }).click();
  await purchaseDialog.getByRole('button', { name: 'Registrar compra' }).click();
  assert.match(await toastText(), /Compra de Cashea registrada/);
  await page.waitForTimeout(400);

  let casheaBody = await page.locator('main').innerText();
  assert.match(casheaBody, /\$240,00/);
  assert.match(casheaBody, /Farmatodo/);

  await page.getByRole('tab', { name: /Calendario/ }).click();
  assert.match(await page.locator('main').innerText(), /Cuota 1\/3/);
  await page.getByRole('tab', { name: /Activas/ }).click();

  await page.getByRole('button', { name: 'Pagar cuota 1' }).click();
  const payDialog = page.getByRole('dialog');
  await pickOption(payDialog, 'Pagar desde cuenta', /Banesco/);
  await payDialog.getByRole('button', { name: 'Confirmar pago' }).click();
  assert.match(await toastText(), /Cuota de Farmatodo pagada/);
  await page.waitForTimeout(400);

  casheaBody = await page.locator('main').innerText();
  assert.match(casheaBody, /1\/3 cuotas/);
  assert.match(casheaBody, /\$260,00/);
  await page.screenshot({ fullPage: true, path: `${outDir}/28-cashea.png` });
});

await step('Manual de uso (/guide): búsqueda y recorrido', async () => {
  await go('/guide');
  assert.match(await page.locator('main').innerText(), /Manual de uso de Marea/);
  await page.getByLabel('Buscar en el manual').fill('cashea');
  const filtered = await page.locator('main').innerText();
  assert.match(filtered, /Registra tus compras a cuotas cada 14 días/);
  assert.doesNotMatch(filtered, /Ir a Metas/);
  await page.getByRole('button', { name: 'Limpiar búsqueda' }).click();
  await page.screenshot({ fullPage: true, path: `${outDir}/29-guide.png` });
  await page.getByRole('button', { name: 'Iniciar recorrido' }).click();
  const homeTour = page.locator('[data-spotlight-tour="1"]');
  await homeTour.waitFor();
  assert.match(await homeTour.innerText(), /Tasa de referencia/);
  await homeTour.getByRole('button', { name: 'Omitir', exact: true }).click();
  await homeTour.waitFor({ state: 'hidden' });
});

await step('Comisión bancaria en egresos: tarifa BCV, edición y recálculo', async () => {
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  const feeDialog = page.getByRole('dialog');
  await feeDialog.getByLabel('Monto', { exact: true }).fill('500');
  await pickOption(feeDialog, /^Cuenta$/, /Efectivo/);
  await feeDialog.getByRole('button', { name: /Servicios/ }).click();
  await feeDialog.getByPlaceholder('Ej. Mercado semanal').fill('Pago servicio móvil');
  await feeDialog.getByRole('switch', { name: /Agregar comisión bancaria/ }).click();
  // Pago Móvil P2P prefija automáticamente el mínimo BCV vigente (Bs. 14,00)
  const feeInput = feeDialog.getByLabel('Comisión bancaria', { exact: true });
  assert.equal(await feeInput.inputValue(), '14');
  assert.match(await feeDialog.innerText(), /514,00/);

  // Editar manualmente la comisión a Bs. 20,00
  await feeInput.fill('20');
  assert.match(await feeDialog.innerText(), /520,00/);
  await feeDialog.getByRole('button', { name: 'Guardar movimiento' }).click();
  assert.match(await toastText(), /Movimiento registrado/);
  await page.waitForTimeout(300);

  await go('/transactions');
  const feeRow = page.getByRole('button', { name: /Pago servicio móvil/ }).first();
  assert.match(await feeRow.innerText(), /Bs\. -520,00/);
  assert.match(await feeRow.innerText(), /Bs\. 20,00 com\./);

  // Reabrir para editar la comisión guardada y aplicar la tarifa sugerida
  await feeRow.click();
  const editDialog = page.getByRole('dialog');
  assert.equal(
    await editDialog.getByLabel('Comisión bancaria', { exact: true }).inputValue(),
    '20',
  );
  await editDialog.getByRole('button', { name: /Aplicar sugerido/ }).click();
  assert.equal(
    await editDialog.getByLabel('Comisión bancaria', { exact: true }).inputValue(),
    '14',
  );
  await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
  assert.match(await toastText(), /Movimiento actualizado/);
  await page.waitForTimeout(300);
  assert.match(
    await page
      .getByRole('button', { name: /Pago servicio móvil/ })
      .first()
      .innerText(),
    /Bs\. -514,00/,
  );
});

await step('Importar respaldo tras borrar todo', async () => {
  await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
  await dismissTourIfOpen();
  await page.getByRole('button', { name: /Borrar todos mis datos/ }).click();
  await page.getByRole('button', { name: 'Sí, borrar todo' }).click();
  await page.waitForTimeout(700);
  await page.getByRole('heading', { name: 'Te damos la bienvenida' }).waitFor();

  // Volver a crear un estado mínimo para poder importar desde Ajustes
  await page.getByRole('button', { name: 'Empezar desde cero' }).click();
  await page.waitForTimeout(500);
  await dismissTourIfOpen();
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await dismissTourIfOpen();
  await page.waitForTimeout(300);
  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /Importar respaldo/ }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(backupPath);
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Sí, importar' }).click();
  await page.waitForTimeout(700);
  const nameVal = await page.locator('input[maxLength="40"]').first().inputValue();
  assert.equal(nameVal, 'Ana');
  await go('/accounts');
  const acc = await page.locator('main').innerText();
  assert.match(acc, /Banesco/);
  assert.match(acc, /Efectivo/);
});

console.log('ERRORS:', JSON.stringify(errors, null, 2));
await browser.close();
if (errors.length) process.exit(1);
