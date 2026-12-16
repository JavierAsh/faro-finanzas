# Changelog

Todos los cambios notables de Marea se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado usa [Semantic Versioning](https://semver.org/lang/es/). Durante la fase beta las versiones llevan el sufijo `-beta.N` (por ejemplo `1.0.0-beta.2`).

## [Unreleased]

### Cambiado

- La aplicación pasa a llamarse **Marea**, con nuevo ícono de olas, textos, metadatos PWA, documentación y URLs de GitHub/Vercel actualizados. La tabla de Supabase se renombra a `marea_states` conservando los datos existentes, y las claves de `localStorage` se migran automáticamente de `faro:` a `marea:`.

## [1.0.0-beta.2] - 2026-12-16

### Añadido

- Inicio de sesión con **Google (OAuth)** en la pantalla de acceso, con manejo de errores de callback y documentación para configurar el proveedor en Supabase.
- Documentación para usar **Resend** como SMTP de Supabase Auth (confirmación y recuperación de correo).
- Calidad: **Biome** para lint/formato, **Vitest** con 24 tests unitarios de utilidades y lógica financiera, y scripts `lint`, `test`, `check`.
- El CI ahora ejecuta lint, tests unitarios, typecheck, build, auditoría de dependencias de producción, E2E y CodeQL.
- Gráficos SVG/HTML propios para flujo de caja, dona por categoría y evolución del patrimonio, con tooltips accesibles.
- Repositorio open source: `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `AGENTS.md`, plantillas de issues/PR, Dependabot y workflow único de CI.
- El repositorio de GitHub está conectado a Vercel: cada push a `main` despliega automáticamente en producción.

### Cambiado

- Stack actualizado a las últimas versiones: React 19.3, TypeScript 7, Vite 8, Tailwind CSS 4.3, React Router 7.18, Supabase JS 2.120, lucide-react 1.92, date-fns 4.4, `vite-plugin-pwa` 2, `@vitejs/plugin-react` 6 y `@types/node` 26; CI con Node 22.
- Rendimiento móvil: se eliminó Recharts (chunk de ~470 KB / 132 KB gzip) por gráficos propios de ~7 KB / 2.7 KB gzip; el precaché PWA bajó de ~1.44 MB a ~956 KB; se cargan solo los subsets latin/latin-ext de Manrope y los vendors se separan en chunks (`react`, `supabase`, `dates`).
- La gestión del foco de los modales pasa a `Modal` de forma programática (sin `autoFocus`), mejorando la accesibilidad.
- Las pruebas E2E simulan respuestas fijas de `ve.dolarapi.com` para ser deterministas e independientes de la tasa BCV en vivo.
- CI unificado en `.github/workflows/ci.yml` con caché de npm, concurrencia, timeouts, permisos mínimos y capturas de E2E como artefacto si falla.
- Repositorio simplificado: se eliminaron archivos de comunidad y tooling innecesarios; la configuración local de agentes y skills (`.opencode/`, `.agents/`) queda fuera de Git para mantener limpio y seguro el proyecto público.

### Eliminado

- Dependencia `recharts` y sus componentes asociados.

## [1.0.0-beta.1] - 2026-12-15

Primera versión pública en fase beta.

### Añadido

- **Inicio:** patrimonio neto, resumen mensual, cuentas, flujo de 6 meses, gastos por categoría, presupuestos, movimientos recientes, próximos vencimientos y recordatorios.
- **Movimientos:** gastos, ingresos y transferencias con conversión automática entre monedas; búsqueda, filtros por tipo/cuenta/categoría/fechas, edición y eliminación.
- **Cuentas multidivisa:** bancos, efectivo, billeteras digitales, ahorros, tarjetas de crédito, inversiones y cripto; archivar/restaurar y eliminar.
- **Presupuestos mensuales** por categoría con alertas al 85 % y estado de excedido.
- **Metas de ahorro** con fecha límite, abonos, retiros e historial.
- **Deudas y cobros** (`Me deben` / `Debo`) con pagos parciales y registro opcional del movimiento en una cuenta.
- **Analíticas:** comparación contra el período anterior, ingresos vs. gastos por semana/mes, dona por categoría, evolución del patrimonio, mayores gastos e insights automáticos.
- **Recurrentes:** registro automático al abrir la app o manual con recordatorio.
- **Categorías personalizables**, tema claro/oscuro/sistema, ocultar saldos, moneda base configurable y monedas personalizadas.
- **Tasas de cambio** editables y actualización automática de la tasa oficial BCV (VES/EUR) desde `ve.dolarapi.com`.
- **Ajustes y datos:** perfil, exportar/importar respaldo JSON, datos de ejemplo, reinicio total y sincronización con Supabase.
- **PWA instalable** con service worker y funcionamiento offline en modo local.
- **Supabase:** autenticación por correo, tabla `public.marea_states` con RLS por usuario, sincronización automática y recuperación de cambios hechos sin conexión.
- **Despliegue:** Vercel con variables de entorno y despliegue automático en cada push a `main`.

### Versionado

- La versión se define en `package.json` y se inyecta en la app al compilar mediante `__APP_VERSION__`.
- La versión y el canal (`Beta` / `Estable`) se muestran en la pantalla de acceso, el onboarding, la barra lateral y Ajustes.
- Se añade este `CHANGELOG.md` y se publica la primera etiqueta `v1.0.0-beta.1` como prerelease en GitHub.

[Unreleased]: https://github.com/JavierAsh/marea-finanzas/compare/v1.0.0-beta.2...HEAD
[1.0.0-beta.2]: https://github.com/JavierAsh/marea-finanzas/releases/tag/v1.0.0-beta.2
[1.0.0-beta.1]: https://github.com/JavierAsh/marea-finanzas/releases/tag/v1.0.0-beta.1
