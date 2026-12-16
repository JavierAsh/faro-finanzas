# Faro — Finanzas personales para Venezuela

[![Versión](https://img.shields.io/github/v/release/JavierAsh/faro-finanzas?include_prereleases&label=versi%C3%B3n&color=0E9F6E)](https://github.com/JavierAsh/faro-finanzas/releases)
[![CI](https://github.com/JavierAsh/faro-finanzas/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/JavierAsh/faro-finanzas/actions/workflows/ci.yml)
[![CodeQL](https://github.com/JavierAsh/faro-finanzas/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/JavierAsh/faro-finanzas/actions/workflows/codeql.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-yellow.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-bienvenidos-brightgreen.svg)](CONTRIBUTING.md)
[![Demo](https://img.shields.io/badge/demo-faro--finanzas--chi.vercel.app-000?logo=vercel)](https://faro-finanzas-chi.vercel.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![PWA](https://img.shields.io/badge/PWA-instalable-5A0FC8)](https://web.dev/explore/progressive-web-apps)

**Faro** es una aplicación web instalable (PWA) de finanzas personales pensada para Venezuela: reúne tus cuentas en bolívares, dólares, euros y cripto, tus gastos e ingresos, presupuestos, metas de ahorro, deudas y cobros, movimientos recurrentes y analíticas en un solo lugar.

> **Estado:** `v1.0.0-beta.1` · Fase beta · [Demo en vivo](https://faro-finanzas-chi.vercel.app) · [Releases](https://github.com/JavierAsh/faro-finanzas/releases)

![Pantalla de inicio de Faro](docs/screenshot.png)

## Tabla de contenido

- [Qué es Faro](#qué-es-faro)
- [Características](#características)
- [Stack tecnológico](#stack-tecnológico)
- [Empezar en local](#empezar-en-local)
- [Configurar Supabase](#configurar-supabase)
- [Scripts disponibles](#scripts-disponibles)
- [Pruebas](#pruebas)
- [Versionado y releases](#versionado-y-releases)
- [Despliegue](#despliegue)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Desarrollo con agentes](#desarrollo-con-agentes)
- [Comunidad y gobernanza](#comunidad-y-gobernanza)
- [Contribuir](#contribuir)
- [Seguridad](#seguridad)
- [Licencia](#licencia)

## Qué es Faro

Faro nace para resolver un problema cotidiano en Venezuela: llevar las finanzas personales cuando el dinero está repartido entre bancos en bolívares, cuentas en dólares, billeteras digitales, efectivo y USDT, y las tasas de cambio se mueven constantemente.

- **Multidivisa de verdad:** cada cuenta tiene su moneda; los totales y reportes se convierten a tu moneda base usando tasas relativas al dólar.
- **Tasas al día:** actualización automática de la tasa oficial BCV (USD/EUR) desde la [API de ve.dolarapi.com](https://ve.dolarapi.com/v1/dolares/oficial), con opción de editar cualquier tasa a mano.
- **Local-first:** funciona sin conexión y sin cuenta en modo local; si conectas Supabase, sincroniza automáticamente tus datos entre dispositivos.
- **PWA instalable:** se instala en Android, iOS o escritorio y se comporta como una app nativa.

Es un proyecto independiente inspirado en apps de finanzas personales como Rial; **no está afiliado a Rial**.

## Características

- **Inicio:** patrimonio neto, resumen del mes, cuentas, flujo de los últimos 6 meses, gastos por categoría, presupuestos, movimientos recientes, próximos vencimientos y recordatorios.
- **Movimientos:** gastos, ingresos y transferencias entre cuentas con conversión automática de moneda. Búsqueda, filtros por tipo, cuenta, categoría y fechas; edición y eliminación.
- **Cuentas:** bancos, efectivo, billeteras digitales, ahorros, tarjetas de crédito, inversiones y cripto. Saldo inicial, color, ícono, inclusión en el patrimonio, archivar/restaurar y eliminar.
- **Presupuestos:** límites mensuales por categoría en cualquier moneda, con progreso por mes, aviso al 85 % y estado de excedido.
- **Metas de ahorro:** objetivo, fecha límite, emoji, color, abonos, retiros e historial.
- **Deudas y cobros:** lo que te deben (`Me deben`) y lo que debes (`Debo`), pagos parciales, vencimientos y opción de registrar el cobro/pago directamente en una cuenta.
- **Analíticas:** períodos (mes actual, mes anterior, 3/6/12 meses, año), comparación contra el período anterior, ingresos vs. gastos por semana/mes, dona por categoría, evolución del patrimonio, mayores gastos e insights automáticos.
- **Recurrentes:** gastos e ingresos diarios, semanales, quincenales, mensuales o anuales; registro automático al abrir la app o manual con recordatorio en la campanita.
- **Categorías:** personalizables (nombre, emoji, color); si eliminas una categoría en uso, sus movimientos pasan a “Otros”.
- **Ajustes:** perfil, tema claro/oscuro/sistema, moneda base, monedas habilitadas y tasas editables, actualización automática de tasas, monedas personalizadas, ocultar saldos, respaldo/importación JSON, datos de ejemplo y reinicio total.
- **PWA:** service worker, instalación en el dispositivo y uso offline en modo local.
- **Privacidad:** en modo local los datos viven en `localStorage`; con Supabase, cada usuario solo puede leer y escribir su propio documento gracias a RLS.

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Interfaz | React 19, TypeScript, Tailwind CSS 4, lucide-react, Recharts |
| Build | Vite 6, `vite-plugin-pwa` |
| Enrutado y estado | React Router 7, contexto propio (`AppProvider`) |
| Fechas y formato | date-fns (locale `es`), `Intl.NumberFormat('es-VE')` |
| Nube (opcional) | Supabase Auth + Postgres con RLS (`supabase-js`) |
| Pruebas | Playwright (E2E), `tsc` (typecheck) |
| Despliegue | Vercel (CI/CD desde GitHub) |

## Empezar en local

Requisitos: **Node.js 20+** y **npm**.

```bash
git clone https://github.com/JavierAsh/faro-finanzas.git
cd faro-finanzas
npm install
npm run dev:local
```

Abre `http://localhost:5173`. Con `dev:local` la app funciona en **modo local** (sin cuenta y sin Supabase): en la primera pantalla puedes empezar desde cero o explorar con datos de ejemplo.

Si ya configuraste tu `.env` con Supabase, usa `npm run dev` para trabajar con la nube (ver [Configurar Supabase](#configurar-supabase)).

Para compilar producción:

```bash
npm run build
npm run preview
```

## Configurar Supabase

Supabase es **opcional**. Si quieres sincronización en la nube y acceso desde varios dispositivos:

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor → New query**, ejecuta el contenido de [`supabase/schema.sql`](supabase/schema.sql). Crea la tabla `public.faro_states` con RLS y permisos para `authenticated` y `service_role`.
3. Copia la **Project URL** (en *Project Overview*) y la **anon key** (en *Project Settings → API Keys → Legacy API keys* o *API Keys → View legacy API keys*).
4. Copia `.env.example` a `.env` y completa las variables:

   | Variable | Obligatoria | Descripción |
   | --- | --- | --- |
   | `VITE_SUPABASE_URL` | No | URL del proyecto Supabase (`https://<ref>.supabase.co`). Sin esta variable la app corre en modo local. |
   | `VITE_SUPABASE_ANON_KEY` | No | Anon/publishable key del proyecto. Es pública por diseño; la seguridad depende de RLS. |
   | `VITE_FORCE_LOCAL` | No | Con `1` fuerza el modo local aunque existan credenciales de Supabase (útil para pruebas E2E). |

5. En *Authentication → URL Configuration*, define **Site URL** con la URL de tu app (en producción, `https://faro-finanzas-chi.vercel.app`) y agrega en **Redirect URLs** `https://tu-app.vercel.app/**` y `http://localhost:5173/**`. La app envía `emailRedirectTo` con el origen actual al registrarse.
6. Reinicia `npm run dev` y verás la pantalla de inicio de sesión/registro.
   - Por defecto **Confirm email** está activo: al registrarte recibirás un correo de confirmación. Para desarrollo local puedes desactivarlo en *Authentication → Sign In / Providers*.
   - Si ya tenías datos en modo local, expórtalos desde *Ajustes → Exportar respaldo* e impórtalos con tu cuenta iniciada.

### Modelo de datos

`public.faro_states` guarda un documento JSON versionado por usuario (`user_id uuid primary key`, `data jsonb`, `updated_at timestamptz`). Es intencionalmente simple para uso personal: permite respaldos de un solo archivo y sincronización sin migraciones complejas. Si el proyecto crece a funcionalidades colaborativas, se puede normalizar en tablas relacionales.

La app guarda una caché local por usuario y sube los cambios con un pequeño debounce. Si editas sin conexión, la caché local más reciente se sube al reconectar.

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con Supabase si `.env` está configurado. |
| `npm run dev:local` | Servidor de desarrollo forzando modo local (ignora Supabase). |
| `npm run build` | Typecheck (`tsc -b`) y build de producción en `dist/`. |
| `npm run preview` | Sirve el build de producción. |
| `npm run typecheck` | Solo verificación de TypeScript. |
| `npm run test:e2e` | Suite end-to-end con Playwright contra un servidor local. |

## Pruebas

```bash
npm run typecheck
npm run build

# En una terminal:
npm run dev:local -- --port 5173 --strictPort

# En otra terminal:
npm run test:e2e
```

`scripts/e2e.mjs` recorre en modo local: onboarding, cuentas, gastos/ingresos/transferencias, filtros y edición, presupuestos, metas, deudas y cobros, recurrentes manuales y automáticos, categorías, ajustes, tasas, tema oscuro, ocultar saldos, exportar/importar respaldo y reinicio.

Requisitos para E2E: servidor en `http://localhost:5173` (o `BASE_URL`) y navegadores de Playwright instalados (`npx playwright install chromium`). Variables opcionales: `BASE_URL`, `SHOT_DIR` (por defecto `screenshots/`) y `CHROMIUM_PATH`.

### Integración continua

Cada push a `main` y cada pull request ejecutan GitHub Actions:

- **CI** (`.github/workflows/ci.yml`): `npm ci`, typecheck, build, verificación de artefactos PWA y suite E2E completa con Chromium.
- **CodeQL** (`.github/workflows/codeql.yml`): análisis estático de seguridad para JavaScript/TypeScript en pushes, PRs y semanalmente.
- **Dependabot** (`.github/dependabot.yml`): actualizaciones semanales agrupadas de dependencias npm y GitHub Actions.
- **Vercel**: preview por rama/PR y despliegue a producción al mergear en `main`.

## Versionado y releases

Faro sigue [Semantic Versioning](https://semver.org/lang/es/). Durante la fase beta las versiones usan el sufijo `-beta.N` (actualmente **`1.0.0-beta.1`**).

- La versión vive en `package.json` y Vite la inyecta en la app como `__APP_VERSION__` (`src/lib/version.ts`).
- La pantalla de acceso, el onboarding, la barra lateral y *Ajustes → Acerca de* muestran la versión y el canal (`Beta` / `Estable`).
- Los cambios relevantes se documentan en [`CHANGELOG.md`](CHANGELOG.md) (formato Keep a Changelog).
- Cada versión se etiqueta en Git (`vX.Y.Z-beta.N`) y se publica como **prerelease** en [GitHub Releases](https://github.com/JavierAsh/faro-finanzas/releases).

Para publicar una nueva beta:

```bash
npm version 1.0.0-beta.2 --no-git-tag-version
# Actualiza CHANGELOG.md con la nueva sección
git add -A && git commit -m "chore(release): v1.0.0-beta.2"
git tag -a v1.0.0-beta.2 -m "Faro v1.0.0-beta.2"
git push --follow-tags
gh release create v1.0.0-beta.2 --prerelease --generate-notes
```

## Despliegue

La app está desplegada en **https://faro-finanzas-chi.vercel.app** con despliegue automático:

- **Push a `main`** → build y despliegue a producción en Vercel.
- **Ramas y pull requests** → deployments de preview.

No necesitas hacer nada manual: al mergear un PR o pushear a `main`, Vercel construye y publica. Para forzar un despliegue manual desde tu máquina (con la CLI de Vercel autenticada):

```bash
npx vercel deploy --prod --yes
```

Las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` deben estar configuradas en Vercel (*Project Settings → Environment Variables*) para producción, preview y desarrollo.

Alternativas de hosting: cualquier plataforma que sirva una SPA con fallback a `index.html` (Netlify usa `public/_redirects`; Vercel usa `vercel.json`).

## Estructura del proyecto

```text
faro-finanzas/
├─ .agents/                  README y skills locales de agentes (skills ignoradas por git)
├─ .github/
│  ├─ ISSUE_TEMPLATE/        Formularios de bug y solicitud de funcionalidad
│  ├─ workflows/             CI (typecheck, build, E2E) y CodeQL
│  ├─ CODEOWNERS             Revisión automática del mantenedor
│  ├─ dependabot.yml         Actualizaciones semanales de npm y Actions
│  └─ pull_request_template.md
├─ .opencode/                Configuración de agentes para OpenCode
│  ├─ opencode.example.json  Plantilla segura (copiar a opencode.json local)
│  └─ agents/
│     ├─ faro.md             Agente principal de desarrollo
│     └─ reviewer.md         Subagente de revisión (sin edición)
├─ AGENTS.md                 Guía del proyecto para agentes
├─ docs/screenshot.png       Captura para el README
├─ public/                   Íconos PWA, favicon, _redirects
├─ scripts/e2e.mjs           Prueba end-to-end (Playwright)
├─ supabase/schema.sql       Tabla + políticas RLS para Supabase
├─ src/
│  ├─ components/            UI: modales, gráficos, shell/sidebar/nav, filas, UI base
│  ├─ lib/                   Dominio y utilidades: finance, seed, cloud, rates, storage, utils, version
│  ├─ pages/                 Inicio, Movimientos, Cuentas, Presupuestos, Metas, Deudas, Analíticas,
│  │                         Recurrentes, Categorías, Ajustes, Onboarding, Auth
│  ├─ store/AppProvider.tsx  Estado global, acciones CRUD, auth y sincronización
│  ├─ App.tsx                Rutas y flujo auth/onboarding
│  └─ index.css              Tailwind + tokens de tema claro/oscuro
├─ CHANGELOG.md              Historial de versiones (Keep a Changelog)
├─ CODE_OF_CONDUCT.md        Contributor Covenant 2.1
├─ CONTRIBUTING.md           Guía de contribución
├─ SECURITY.md               Política de reporte de vulnerabilidades
├─ SUPPORT.md                Canales de ayuda
├─ LICENSE                   Licencia MIT
├─ .editorconfig             Estilo de edición consistente
├─ .gitattributes            Normalización de finales de línea
├─ .nvmrc                    Versión recomendada de Node (22)
├─ vite.config.ts            Vite + PWA + versión inyectada
└─ vercel.json               Rewrite SPA para Vercel
```

## Desarrollo con agentes

El repositorio está preparado para desarrollo asistido por agentes (OpenCode y compatibles):

- **[`AGENTS.md`](AGENTS.md):** contexto persistente del proyecto — comandos, arquitectura, convenciones, flujo de trabajo y reglas de seguridad.
- **[`.opencode/opencode.example.json`](.opencode/opencode.example.json):** plantilla de configuración de OpenCode con el agente por defecto `faro` y confirmación explícita antes de leer `.env`. Cópiala a `.opencode/opencode.json` para personalizarla.
- **[`.opencode/agents/faro.md`](.opencode/agents/faro.md):** agente principal de desarrollo; hereda los permisos configurados localmente y no concede permisos ampliados por sí solo.
- **[`.opencode/agents/reviewer.md`](.opencode/agents/reviewer.md):** subagente de revisión de código sin permisos de edición.
- **[`.agents/README.md`](.agents/README.md):** explica la carpeta de skills locales. Las skills instaladas (`.agents/skills/`) no se versionan por sus licencias; `skills-lock.json` permite restaurarlas con `npx skills install`.

Los permisos ampliados de agentes (lectura automática de `.env`, shell sin confirmaciones, etc.) son una decisión local de cada desarrollador: `.opencode/opencode.json` está ignorado por Git y no se versiona. Configura solo los permisos que necesites. Los servidores MCP (Supabase, Vercel) también se configuran a nivel global de OpenCode y quedan fuera del repositorio.

## Comunidad y gobernanza

Faro se desarrolla en abierto y agradece todo tipo de contribuciones. Estos son los documentos y canales del proyecto:

| Documento / canal | Para qué sirve |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Cómo preparar el entorno, convenciones de commits, pruebas y proceso de pull requests. |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant 2.1: esperamos un ambiente respetuoso e inclusivo. |
| [SECURITY.md](SECURITY.md) | Cómo reportar vulnerabilidades de forma privada y qué está dentro del alcance. |
| [SUPPORT.md](SUPPORT.md) | Dónde pedir ayuda según el tipo de consulta. |
| [CHANGELOG.md](CHANGELOG.md) | Historial de cambios por versión (Keep a Changelog). |
| [Issues](https://github.com/JavierAsh/faro-finanzas/issues) | Bugs y propuestas con plantillas estructuradas. |
| [Discussions](https://github.com/JavierAsh/faro-finanzas/discussions) | Preguntas, ideas y conversación general. |
| [Releases](https://github.com/JavierAsh/faro-finanzas/releases) | Versiones beta publicadas con notas. |

El proyecto sigue un modelo de mantenedor único ([@JavierAsh](https://github.com/JavierAsh)): los cambios externos entran por pull requests revisados y con CI en verde. Los PRs se integran con **squash merge** y las ramas se eliminan automáticamente.

## Contribuir

¡Las contribuciones son bienvenidas! El proceso completo está en **[CONTRIBUTING.md](CONTRIBUTING.md)**; en resumen:

1. Abre un **issue** antes de cambios grandes (o toma un issue con `good first issue` / `help wanted`).
2. Haz un **fork**, crea una rama descriptiva (`feat/...`, `fix/...`, `docs/...`) y sigue las convenciones de [`AGENTS.md`](AGENTS.md).
3. Usa **Conventional Commits** (`feat:`, `fix:`, `docs:`, `chore:`…).
4. Verifica con `npm run typecheck`, `npm run build` y `npm run test:e2e` antes de abrir el PR.
5. Si el cambio es visible, añade una entrada en `CHANGELOG.md` bajo `[Unreleased]`; no cambies la versión en un PR normal.
6. Completa la [plantilla de pull request](.github/pull_request_template.md). El CI debe estar en verde y Vercel generará un preview automático.

## Seguridad

- **Nunca** subas `.env`, `.env.local`, `.vercel/` ni credenciales a un commit o issue.
- La `VITE_SUPABASE_ANON_KEY` es pública por diseño (viaja al cliente); protege tus datos con RLS. **Nunca** uses la `service_role` key en el cliente ni la compartas.
- La app no envía datos a terceros más allá de las consultas a Supabase (si lo configuras) y a `ve.dolarapi.com` para las tasas oficiales.
- **Reporte de vulnerabilidades:** sigue el proceso privado de [SECURITY.md](SECURITY.md) usando [GitHub Security Advisories](https://github.com/JavierAsh/faro-finanzas/security/advisories/new). No abras issues públicos con detalles explotables.
- El repositorio tiene activadas las alertas de Dependabot, actualizaciones de seguridad automatizadas, secret scanning y push protection.

## Licencia

[MIT](LICENSE) © 2026 Javier Nuñez.

Faro es software libre y de código abierto; puedes usarlo, estudiarlo, modificarlo y distribuirlo bajo los términos de la licencia MIT.
