# Marea — Guía para agentes

Contexto persistente para cualquier agente que trabaje en este repositorio. Aplica a todo el proyecto; las instrucciones más específicas de cada carpeta tienen prioridad.

## Contexto del proyecto

- **Marea** es una PWA de finanzas personales para Venezuela: cuentas multidivisa (VES, USD, EUR, USDT…), gastos, ingresos, transferencias, presupuestos, metas, deudas/cobros, recurrentes y analíticas.
- **Stack:** React 19 · TypeScript 7 · Vite 8 · Tailwind CSS 4 · React Router 7 · gráficos SVG/HTML propios (sin librería de charts) · date-fns · Supabase (Auth + Postgres/RLS, Google OAuth opcional, Resend SMTP) · `vite-plugin-pwa` 2 · Biome + Vitest + Playwright.
- **Despliegue:** Vercel (producción en https://marea-finanzas-chi.vercel.app), conectado a GitHub (`JavierAsh/marea-finanzas`). Cada push a `main` despliega producción; las ramas y PRs generan previews.
- **Supabase:** proyecto `kczuenvofhcdlqatmwam`; tabla `public.marea_states` (un documento JSON por usuario con RLS). El esquema está en `supabase/schema.sql`.
- **Versión:** definida en `package.json` (actualmente `1.0.0-beta.2`) y disponible en la app como `__APP_VERSION__` (`src/lib/version.ts`). Versionado SemVer con sufijo `-beta.N` durante la beta.
- **Open source:** licencia MIT; guías en `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` y `SECURITY.md`; plantillas en `.github/`; CI único en `.github/workflows/ci.yml` (build + auditoría de producción + E2E + CodeQL) y Dependabot semanal. Los PRs se integran con squash merge y CI en verde.

## Comandos

```bash
npm install            # dependencias
npm run dev            # desarrollo con Supabase (usa .env)
npm run dev:local      # desarrollo en modo local, sin Supabase
npm run build          # typecheck + build de producción (dist/)
npm run preview        # sirve dist/
npm run typecheck      # solo TypeScript
npm run lint           # Biome (lint + formato, sin modificar)
npm run lint:fix       # Biome con corrección automática
npm test               # Vitest (tests unitarios)
npm run check          # lint + typecheck + tests unitarios
npm run test:e2e       # Playwright E2E (requiere servidor en :5173)
```

- Para E2E: levanta `npm run dev:local -- --port 5173 --strictPort` en otra terminal y ejecuta `npm run test:e2e`. Variables opcionales: `BASE_URL`, `SHOT_DIR`, `CHROMIUM_PATH`.
- La automatización de tasas usa `https://ve.dolarapi.com` (tasa oficial BCV de USD/EUR).

## Arquitectura rápida

- `src/store/AppProvider.tsx`: estado global (`AppData`), todas las acciones CRUD, auth Supabase, sincronización nube con caché local, toasts.
- `src/lib/`: lógica de dominio y utilidades — `finance.ts` (saldos, períodos, recurrentes, alertas), `seed.ts` (estado vacío, demo y normalización), `cloud.ts`/`supabase.ts`, `rates.ts`, `storage.ts`, `utils.ts` (formato de moneda y parsing), `constants.ts` (monedas, categorías, paletas), `version.ts`.
- `src/pages/`: una página por módulo (Dashboard, Transactions, Accounts, Budgets, Goals, Debts, Analytics, Recurring, Categories, Settings, Onboarding, Auth). Rutas en `src/App.tsx` con carga diferida.
- `src/components/`: shell/sidebar/nav, modales por entidad, gráficos SVG/HTML propios (`charts.tsx`), UI base (`src/components/ui`).
- `src/lib/*.test.ts`: tests unitarios de Vitest para utilidades y lógica financiera.
- `src/types.ts`: modelo de datos (`AppData` y entidades). Los importes se guardan en la moneda de la cuenta; la conversión se hace con `convert()` usando tasas relativas al USD (`usdRate`).
- `public/`: íconos PWA, favicon, `_redirects` (Netlify).
- `scripts/e2e.mjs`: prueba end-to-end de los flujos principales.
- `supabase/schema.sql`: tabla + políticas RLS + grants.

## Convenciones

- **Idioma:** interfaz, textos y documentación en español (voseo/neutro según el texto existente); nombres de código en inglés.
- **Estilos:** Tailwind CSS 4 con tokens semánticos (`bg-bg`, `bg-surface`, `text-text`, `text-muted`, `text-primary`, etc.) definidos en `src/index.css`. Reutiliza `card`, `field`, `Button`, `Modal`, `Segmented`, `Toggle`, `ConfirmDialog`, `Money` y `EmojiBadge`/`AccountIcon`.
- **Formularios/modales:** patrones existentes de modal con `open/onClose`, estado local inicializado por componente interno con `key`, validación con mensaje de error y `toast` al guardar.
- **Monedas:** usa `formatMoney`/`<Money>`; nunca hardcodees símbolos. Redondea con `roundTo` a 2 decimales.
- **Fechas:** cadenas `YYYY-MM-DD` en hora local; helpers en `src/lib/finance.ts` (`todayISO`, `formatDateShort`, `daysUntil`, etc.).
- **TypeScript:** `strict` activo, `noUnusedLocals`/`noUnusedParameters`; evita `any` innecesario.
- **Accesibilidad:** etiquetas `aria-label` en inputs/selects/botones icónicos; foco visible; contraste correcto en claro y oscuro.

## Flujo de trabajo

1. Lee `AGENTS.md`, `README.md` y los archivos relacionados antes de cambiar algo.
2. Haz cambios pequeños y cohesivos; no reformatees archivos ajenos al objetivo.
3. Verifica: `npm run check` (lint + typecheck + tests unitarios), `npm run build` y, si toca UI o flujos, la suite E2E.
4. Si el cambio es visible para el usuario, añade una entrada en `CHANGELOG.md` bajo `[Unreleased]` y actualiza el README si aplica.
5. Publica releases solo cuando se pida: actualiza versión, CHANGELOG, tag `vX.Y.Z-beta.N`, push y prerelease en GitHub. No hagas push sin verificar.
6. La configuración local de agentes (`.opencode/`, `.agents/`) está fuera de Git y no forma parte del repositorio público; no la commitees.

## Seguridad y secretos

- **Nunca** versionar `.env`, `.env.local`, `.vercel/`, `.opencode/` (permisos locales de agentes), `.agents/` (skills locales) ni la contraseña de la base (`~/.config/faro/supabase-db-password`).
- La `VITE_SUPABASE_ANON_KEY` es pública por diseño (viaja al cliente); la seguridad depende de RLS. **Nunca** pongas la `service_role` key en el cliente ni en el repo.
- La app usa `emailRedirectTo: window.location.origin`; si cambias de dominio, actualiza Site URL y Redirect URLs en Supabase Auth.
- No incluyas capturas con datos reales de cuentas o correos en documentación pública.

## Agentes, permisos y skills

- La configuración local de OpenCode (`.opencode/`: permisos totales para el mantenedor y agentes `faro`/`reviewer`) y las skills (`.agents/skills/` y `.agents/skills-lock.json`) viven solo en esta máquina y están ignoradas por Git. El repositorio público no las incluye.
- `AGENTS.md` es la única guía de agentes versionada en el repo.
- MCP disponibles a nivel global de OpenCode: `supabase` (proyecto Marea) y `vercel`. No hay MCP de GitHub configurado.
