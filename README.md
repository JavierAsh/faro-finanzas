# Faro — Finanzas personales (PWA)

App web instalable (PWA) de finanzas personales pensada para Venezuela: cuentas en varias monedas, ingresos y gastos, transferencias con tasa de cambio, presupuestos, metas de ahorro, deudas/cobros, recurrentes, analíticas y sincronización opcional con Supabase.

> **Nombre provisional:** “Faro” se puede cambiar fácilmente (busca `Faro` en `index.html`, `vite.config.ts` y `src/lib/constants.ts`). Es un proyecto independiente inspirado en apps como Rial; no está afiliado a Rial.

![Faro — pantalla de inicio](docs/screenshot.png)

## Estado actual (desplegada)

- **Versión actual:** `v1.0.0-beta.1` (fase beta; ver [CHANGELOG.md](CHANGELOG.md)).
- **Repositorio público:** [github.com/JavierAsh/faro-finanzas](https://github.com/JavierAsh/faro-finanzas) (código abierto bajo licencia MIT).
- **App en producción:** [https://faro-finanzas-chi.vercel.app](https://faro-finanzas-chi.vercel.app)
- **Despliegue automático:** Vercel está conectado al repositorio de GitHub; cada push a `main` publica en producción y las ramas/PRs generan previews.
- **Vercel:** proyecto `2007javiernunez-1991/faro-finanzas` (variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` cargadas en Production, Preview y Development). La carpeta local está vinculada con `.vercel/` y la CLI ya tiene sesión iniciada.
- **Supabase:** proyecto `faro-finanzas` (ref `kczuenvofhcdlqatmwam`, región East US Ohio `us-east-2`). Esquema `faro_states` + políticas RLS aplicadas; Site URL = `https://faro-finanzas-chi.vercel.app` y Redirect URLs configuradas para producción y `localhost:5173` / `localhost:4173`.
- **`.env` local:** ya contiene las credenciales reales (no se versiona). La contraseña de la base de datos de Supabase está guardada en esta máquina en `~/.config/faro/supabase-db-password` (permisos 600).
- **Registro:** el correo de confirmación está activo. Al crear tu cuenta en la app desplegada, Supabase enviará un enlace de confirmación a tu correo; al abrirlo vuelves a la app y ya puedes iniciar sesión.

## Lo que incluye

- **Inicio:** patrimonio neto, resumen del mes, cuentas, flujo de 6 meses, gastos por categoría, presupuestos, movimientos recientes, próximos vencimientos y recordatorios.
- **Movimientos:** gastos, ingresos y transferencias entre cuentas (con conversión automática de moneda). Búsqueda, filtros por tipo/cuenta/categoría/fechas, edición y eliminación.
- **Cuentas:** bancos, efectivo, billeteras digitales, ahorros, tarjetas de crédito, inversiones y cripto. Saldo inicial, color, ícono, inclusión en patrimonio, archivar/restaurar y eliminar.
- **Presupuestos:** límites mensuales por categoría (en cualquier moneda), con barras de progreso, avisos al 85 % y estado de excedido. Navegación por mes.
- **Metas:** metas de ahorro con emoji, color, fecha límite, abonos y retiros con historial.
- **Deudas y cobros:** lo que te deben (`Me deben`) y lo que debes (`Debo`), con pagos/abonos parciales, vencimientos, y opción de registrar el cobro/pago en una cuenta (crea el movimiento automáticamente).
- **Analíticas:** períodos (mes, 3/6/12 meses, año), KPIs con comparación vs. período anterior, ingresos vs. gastos por semana/mes, dona por categoría, evolución del patrimonio, mayores gastos e insights automáticos.
- **Recurrentes:** gastos e ingresos que se repiten (diario, semanal, quincenal, mensual, anual). Registro automático al abrir la app o manual (recordatorio en la campanita).
- **Categorías:** propias y editables (nombre, emoji, color); al eliminar una categoría con movimientos, se reasignan a la categoría “Otros”.
- **Ajustes:** perfil, tema claro/oscuro/sistema, moneda base, monedas habilitadas y tasas de cambio editables, actualización automática de tasas oficiales (BCV) desde [ve.dolarapi.com](https://ve.dolarapi.com), agregar monedas personalizadas, exportar/importar respaldo JSON, cargar demo, reiniciar todo y conexión con Supabase.
- **PWA:** instalable en Android/iOS/escritorio, con service worker y funcionamiento offline (modo local).
- **Privacidad:** en modo local los datos viven en `localStorage`; con Supabase, cada usuario solo puede leer/escribir su propio documento (RLS).

## Tecnologías

React 19 · TypeScript · Vite 6 · Tailwind CSS 4 · React Router 7 · Recharts · date-fns · lucide-react · Supabase JS · vite-plugin-pwa.

## Empezar en local

Requisitos: Node.js 20+ y npm.

```bash
npm install
npm run dev        # con .env usa Supabase (muestra inicio de sesión)
npm run dev:local  # fuerza modo local, ignorando Supabase (sin cuenta)
```

Abre la URL que muestre Vite (por defecto `http://localhost:5173`). Con `dev:local` (o sin archivo `.env`) todo se guarda en este dispositivo y puedes **empezar desde cero** o **explorar con datos de ejemplo**.

Compilar para producción:

```bash
npm run build
npm run preview
```

## Activar la nube con Supabase (opcional)

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor → New query**, pega y ejecuta el contenido de [`supabase/schema.sql`](supabase/schema.sql). Esto crea la tabla `public.faro_states` con RLS (cada usuario solo accede a su fila).
3. La **Project URL** aparece en *Project Overview* (`https://<ref>.supabase.co`). La **anon key** está en *Project Settings → API Keys → Legacy API keys* (o en *API Keys → View legacy API keys*).
4. Copia `.env.example` a `.env` y completa:

   ```bash
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-anon-key
   ```

5. En *Authentication → URL Configuration*, define **Site URL** con la URL de tu app (en producción `https://faro-finanzas-chi.vercel.app`) y agrega en **Redirect URLs** `https://tu-app.vercel.app/**` y `http://localhost:5173/**`. La app envía `emailRedirectTo` con el origen actual al registrarse.
6. Reinicia `npm run dev`. Ahora verás la pantalla de inicio de sesión/registro.
   - Por defecto **Confirm email** está activo: al registrarte recibirás un correo para confirmar tu cuenta. Para uso personal también puedes desactivarlo en *Authentication → Sign In / Providers* y guardar; el registro será inmediato.
   - Si ya tenías datos en modo local, expórtalos desde *Ajustes → Exportar respaldo* y luego impórtalos con tu cuenta iniciada.
7. Tus datos se guardan en el navegador y se envían a Supabase automáticamente (con un pequeño retraso). Si editas sin conexión, la caché local más reciente se sube al reconectar. En *Ajustes* puedes forzar “Sincronizar ahora” y cerrar sesión.

### Esquema de datos

`faro_states` guarda un documento JSON versionado por usuario (`data jsonb`). Es intencionalmente simple para un uso personal y permite respaldos con un solo clic. Si en el futuro quieres consultas SQL relacionales o varios usuarios compartiendo gastos, se puede normalizar en tablas.

## Instalar como app (PWA)

- **Android / Chrome / Edge:** menú del navegador → *Instalar app*.
- **iPhone / iPad (Safari):** compartir → *Añadir a pantalla de inicio*.
- En escritorio también aparece el ícono de instalar en la barra de direcciones.

La app funciona offline una vez cargada (incluido el modo local). En modo Supabase necesitas conexión para iniciar sesión por primera vez.

## Tasas de cambio

- Se guardan contra el dólar (`1 USD = X moneda`). La moneda base solo cambia cómo se muestran totales y reportes.
- Al abrir la app (máximo cada 12 h) se intentan actualizar `VES` y `EUR` con la tasa oficial de `ve.dolarapi.com`.
- Cualquier tasa se puede editar a mano en *Ajustes → Monedas y tasas*. Si tienes una cuenta en otra moneda, habilítala o agrégala como moneda personalizada.

## Pruebas

```bash
npm run typecheck
npm run test:e2e
```

El script E2E (`scripts/e2e.mjs`, Playwright) recorre el flujo completo en modo local: onboarding, cuentas, gastos/ingresos/transferencias, filtros y edición, presupuestos, metas, deudas y cobros, recurrentes manuales y automáticos, categorías, ajustes, tasas, tema oscuro, ocultar saldos, exportar/importar respaldo y reinicio. Requiere el servidor corriendo en `http://localhost:5173` y los navegadores de Playwright instalados (`npx playwright install chromium`). Si tu `.env` ya apunta a Supabase, levanta el servidor con `npm run dev:local` antes de correr las pruebas. Variables opcionales: `BASE_URL`, `SHOT_DIR` (por defecto `screenshots/`) y `CHROMIUM_PATH`.

## Despliegue

Ya está desplegada en **https://faro-finanzas-chi.vercel.app**. Para publicar cambios locales:

```bash
npx vercel deploy --prod --yes
```

La CLI de Vercel ya está autenticada en esta máquina y el proyecto está vinculado. Las variables de entorno están guardadas en el proyecto de Vercel (`Production`, `Preview` y `Development`).

Alternativas:

- **Vercel (otro equipo):** importa el repositorio; framework *Vite*; variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` si usas nube. `vercel.json` incluye el rewrite de SPA.
- **Netlify:** build `npm run build`, directorio `dist`, mismas variables de entorno. `public/_redirects` incluye el rewrite de SPA.
- **Cualquier hosting estático:** sirve `dist/` con fallback a `index.html` para rutas de React Router.

## Estructura del proyecto

```
faro/
├─ public/                 íconos PWA, favicon, _redirects
├─ scripts/e2e.mjs         prueba end-to-end (Playwright)
├─ supabase/schema.sql     tabla + políticas RLS para Supabase
├─ src/
│  ├─ components/          UI (modales, gráficos, shell/sidebar/nav, filas…)
│  ├─ lib/                 finanzas, seed/demo, utilidades, Supabase, tasas, storage
│  ├─ pages/               Inicio, Movimientos, Cuentas, Presupuestos, Metas, Deudas, Analíticas, Recurrentes, Categorías, Ajustes, Onboarding, Auth
│  ├─ store/AppProvider.tsx estado global, acciones, sync local/nube, toasts
│  ├─ App.tsx              rutas y flujo auth/onboarding
│  └─ index.css            Tailwind + tokens de tema claro/oscuro
├─ .env.example
├─ vite.config.ts
└─ vercel.json
```

## Versionado y releases

Faro sigue [Semantic Versioning](https://semver.org/lang/es/) y, mientras dure la fase beta, usa el sufijo `-beta.N` (actualmente `1.0.0-beta.1`).

- La versión vive en `package.json` y Vite la inyecta en la app como `__APP_VERSION__` (`src/lib/version.ts`).
- La pantalla de acceso, el onboarding, la barra lateral y *Ajustes → Acerca de* muestran la versión y el canal (`Beta` / `Estable`).
- Cada cambio relevante se anota en [`CHANGELOG.md`](CHANGELOG.md).
- Cada versión se etiqueta en Git (`vX.Y.Z-beta.N`) y se publica como **prerelease** en [GitHub Releases](https://github.com/JavierAsh/faro-finanzas/releases).
- Un push a `main` despliega automáticamente en producción vía Vercel.

Para publicar una nueva beta:

```bash
npm version 1.0.0-beta.2 --no-git-tag-version
# Actualiza CHANGELOG.md con la nueva sección
git add -A && git commit -m "chore(release): v1.0.0-beta.2"
git tag -a v1.0.0-beta.2 -m "Faro v1.0.0-beta.2"
git push --follow-tags
gh release create v1.0.0-beta.2 --prerelease --generate-notes
```

## Skills para agentes (opcional)

El proyecto usa skills de agentes para desarrollo asistido (React, Vite, Supabase, Tailwind, Playwright, diseño y accesibilidad). El contenido de `.agents/` no se versiona; si quieres restaurarlas desde el lockfile:

```bash
npx skills install
```

## Notas

- Los cálculos de importes se hacen en números de punto flotante redondeados a 2 decimales; es suficiente para finanzas personales, pero no es un sistema contable.
- La evolución del patrimonio histórico se calcula con los saldos iniciales y los movimientos registrados, convertidos a las tasas actuales.
- Los datos de ejemplo son ficticios y se generan relativos a la fecha actual.
- Faro no ofrece asesoría financiera ni fiscal.

## Licencia

[MIT](LICENSE) © 2026 Javier Nuñez.
