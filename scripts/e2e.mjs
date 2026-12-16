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
  const isEur = route.request().url().includes('/euros/');
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(
      isEur ? { moneda: 'EUR', promedio: 1013.58588269 } : { moneda: 'USD', promedio: 939.5581 },
    ),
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
    await page.screenshot({
      fullPage: true,
      path: `${outDir}/ERROR-${name.replace(/[^a-z0-9]+/gi, '-')}.png`,
    });
    throw err;
  }
};

const toastText = async () => {
  const el = page.locator('[role="status"]').last();
  await el.waitFor({ state: 'visible', timeout: 4000 });
  return (await el.innerText()).trim();
};

const go = async (path) => {
  await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
};

await step('Onboarding desde cero', async () => {
  await go('/');
  await page.getByPlaceholder('Tu nombre (opcional)').fill('Ana');
  await page.getByRole('button', { name: 'Empezar desde cero' }).click();
  await page.waitForTimeout(800);
  await page.getByText('Empieza en 3 pasos').waitFor();
  await page.screenshot({ fullPage: true, path: `${outDir}/20-empty-dashboard.png` });
});

await step('Crear cuentas', async () => {
  await page.getByRole('link', { name: 'Ir a Cuentas' }).click();
  // El enlace del checklist abre el modal automáticamente (?new=1)
  await page.getByPlaceholder('Ej. Banesco, Efectivo, Zinli, Ahorro USDT…').waitFor();
  await page.getByPlaceholder('Ej. Banesco, Efectivo, Zinli, Ahorro USDT…').fill('Banesco');
  await page.getByLabel('Moneda').selectOption('USD');
  await page.getByLabel('Saldo actual').fill('1500,50');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  assert.match(await toastText(), /Cuenta creada/);
  await page.waitForTimeout(400);

  await page.getByRole('button', { name: 'Nueva cuenta' }).first().click();
  await page.getByPlaceholder('Ej. Banesco, Efectivo, Zinli, Ahorro USDT…').fill('Efectivo');
  await page.getByLabel('Tipo de cuenta').selectOption('cash');
  await page.getByLabel('Moneda').selectOption('VES');
  await page.getByLabel('Saldo actual').fill('50000');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.waitForTimeout(500);
  const body = await page.locator('main').innerText();
  assert.match(body, /1\.500,50/);
  assert.match(body, /50\.000,00/);
  await page.screenshot({ fullPage: true, path: `${outDir}/21-accounts-new.png` });
});

await step('Crear gasto, ingreso y transferencia', async () => {
  // Gasto
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  await page.getByLabel('Monto', { exact: true }).fill('12,50');
  await page.getByLabel('Cuenta', { exact: true }).selectOption({ label: 'Banesco · USD' });
  await page.getByRole('button', { name: /Alimentación/ }).click();
  await page.getByPlaceholder('Ej. Mercado semanal').fill('Almuerzo');
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  assert.match(await toastText(), /Movimiento registrado/);
  await page.waitForTimeout(350);

  // Ingreso
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  await page.getByRole('tab', { name: /Ingreso/ }).click();
  await page.getByLabel('Monto', { exact: true }).fill('1000');
  await page.getByLabel('Cuenta', { exact: true }).selectOption({ label: 'Banesco · USD' });
  await page.getByRole('button', { name: /Salario/ }).click();
  await page.getByPlaceholder('Ej. Mercado semanal').fill('Sueldo');
  await page.getByRole('button', { name: 'Guardar movimiento' }).click();
  await page.waitForTimeout(350);

  // Transferencia USD -> VES
  await page.getByRole('button', { name: 'Nuevo movimiento' }).click();
  await page.getByRole('tab', { name: /Transferencia/ }).click();
  await page.getByLabel('Monto', { exact: true }).fill('100');
  await page.getByLabel('Cuenta de origen').selectOption({ label: 'Banesco · USD' });
  await page.getByLabel('Cuenta de destino').selectOption({ label: 'Efectivo · VES' });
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
  await page.getByRole('tab', { name: 'Gastos' }).click();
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

await step('Presupuestos: crear, exceder y eliminar', async () => {
  await go('/budgets');
  await page
    .getByRole('button', { name: /Crear presupuesto/ })
    .first()
    .click();
  await page.getByLabel('Categoría').selectOption({ label: '🛒 Alimentación' });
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
  await page.getByLabel(/Depositar en cuenta/).selectOption({ label: 'Banesco · USD' });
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
  await page.getByPlaceholder('Ej. Alquiler, Sueldo, Internet, Streaming…').fill('Internet');
  await page.getByLabel('Monto', { exact: true }).fill('30');
  await page.getByLabel('Cuenta').selectOption({ label: 'Banesco · USD' });
  await page.getByLabel('Categoría').selectOption({ label: '💡 Servicios' });
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  await page.getByLabel('Próxima fecha').fill(iso);
  // Desactivar registro automático para probar el botón manual
  await page.getByRole('switch', { name: 'Registrar automáticamente' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Crear recurrente' }).click();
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
  await page.getByPlaceholder('Ej. Alquiler, Sueldo, Internet, Streaming…').fill('Gimnasio');
  await page.getByLabel('Monto', { exact: true }).fill('25');
  await page.getByLabel('Cuenta').selectOption({ label: 'Banesco · USD' });
  await page.getByLabel('Categoría').selectOption({ label: '🩺 Salud' });
  await page.getByLabel('Próxima fecha').fill(iso);
  await page.getByRole('dialog').getByRole('button', { name: 'Crear recurrente' }).click();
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
  await page.waitForTimeout(400);

  // Actualizar tasas BCV (requiere red)
  const rateResp = page
    .waitForResponse((r) => r.url().includes('ve.dolarapi.com'), { timeout: 12000 })
    .catch(() => null);
  await page.getByRole('button', { name: /Actualizar tasas \(BCV\)/ }).click();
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
  await page.getByLabel('Moneda base').selectOption('VES');
  await page.waitForTimeout(400);
  await page.getByRole('link', { name: 'Inicio' }).click();
  await page.waitForTimeout(600);
  const dash = await page.locator('main').innerText();
  assert.match(dash, /PATRIMONIO NETO/i);
  assert.match(dash, /Bs\./);
  await page.screenshot({ fullPage: true, path: `${outDir}/25-dashboard-VES.png` });

  // Volver a USD
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await page.getByLabel('Moneda base').selectOption('USD');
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

await step('Ocultar saldos', async () => {
  await page.getByRole('button', { name: 'Ocultar montos' }).click();
  await page.waitForTimeout(300);
  const dash = await page.locator('main').innerText();
  assert.match(dash, /••••••/);
  await page.getByRole('button', { name: 'Mostrar montos' }).click();
  await page.waitForTimeout(200);
});

await step('Importar respaldo tras borrar todo', async () => {
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /Borrar todos mis datos/ }).click();
  await page.getByRole('button', { name: 'Sí, borrar todo' }).click();
  await page.waitForTimeout(700);
  await page.getByText('Crea tu espacio financiero').waitFor();

  // Volver a crear un estado mínimo para poder importar desde Ajustes
  await page.getByRole('button', { name: 'Empezar desde cero' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('link', { name: 'Ajustes' }).click();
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
