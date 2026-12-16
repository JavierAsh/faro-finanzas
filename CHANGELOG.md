# Changelog

Todos los cambios notables de Faro se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado usa [Semantic Versioning](https://semver.org/lang/es/). Durante la fase beta las versiones llevan el sufijo `-beta.N` (por ejemplo `1.0.0-beta.1`).

## [Unreleased]

### Añadido

- Repositorio preparado como proyecto open source: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1), `SECURITY.md`, `SUPPORT.md`, plantillas de issues y PR, `CODEOWNERS`, CI con GitHub Actions (typecheck, build, E2E y CodeQL), Dependabot, `.editorconfig`, `.gitattributes` y `.nvmrc`.
- Configuración de agentes del proyecto en `.opencode/`: plantilla segura `opencode.example.json` con agente por defecto `faro`, agente principal y subagente revisor sin edición.
- Seguridad: la configuración local de permisos ampliados de OpenCode (`.opencode/opencode.json`) queda ignorada por Git; el repositorio solo versiona la plantilla con confirmación para leer `.env`.
- Guía `AGENTS.md` en la raíz con comandos, arquitectura, convenciones y flujo de trabajo para agentes.
- README reescrito con enfoque open source: badges, demo, guía de inicio, configuración de Supabase, pruebas, versionado, despliegue y contribución.

### Cambiado

- Las pruebas E2E simulan respuestas fijas de `ve.dolarapi.com` para ser deterministas e independientes de la tasa BCV en vivo.
- El repositorio de GitHub está conectado a Vercel: cada push a `main` despliega automáticamente en producción.
- `.agents/README.md` documenta las skills locales; `.agents/skills/` sigue fuera de Git y se restaura con `npx skills install`.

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
- **Supabase:** autenticación por correo, tabla `public.faro_states` con RLS por usuario, sincronización automática y recuperación de cambios hechos sin conexión.
- **Despliegue:** Vercel con variables de entorno y despliegue automático en cada push a `main`.

### Versionado

- La versión se define en `package.json` y se inyecta en la app al compilar mediante `__APP_VERSION__`.
- La versión y el canal (`Beta` / `Estable`) se muestran en la pantalla de acceso, el onboarding, la barra lateral y Ajustes.
- Se añade este `CHANGELOG.md` y se publica la primera etiqueta `v1.0.0-beta.1` como prerelease en GitHub.

[Unreleased]: https://github.com/JavierAsh/faro-finanzas/compare/v1.0.0-beta.1...HEAD
[1.0.0-beta.1]: https://github.com/JavierAsh/faro-finanzas/releases/tag/v1.0.0-beta.1
