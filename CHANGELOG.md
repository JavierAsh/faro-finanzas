# Changelog

Todos los cambios notables de Marea se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado usa [Semantic Versioning](https://semver.org/lang/es/). Durante la fase beta las versiones llevan el sufijo `-beta.N` (por ejemplo `1.0.0-beta.2`).

## [Unreleased]

### Añadido

- **Control de pagos en Cashea (`/cashea`):** gestión de línea disponible y nivel, cálculo automático de pago inicial (40 %, 50 %, 60 % o monto personalizado), generación de cuotas cada 14 días, calendario cronológico por fecha, alertas de cuotas próximas/vencidas en Recordatorios y registro opcional de cada pago en tus cuentas con conversión de moneda.
- **Dictado por voz en español (`src/lib/voice.ts`):** modal de dictado rápido desde la barra superior (atajo `V`), micrófono integrado en el modal de movimientos y dictado de productos en Lista de compras, con soporte para números en palabras, detección de cuentas/categorías y conversión automática cuando dictas en USD sobre cuentas en bolívares.
- **Manual y guías interactivas (`/guide`):** recorrido guiado al entrar a la app, guías contextuales activables en cada sección (botón `?` en la barra superior) y manual completo con buscador y ejemplos.
- Cuentas nacionales e internacionales (`Nacional (Bs.)` / `Internacional ($)`) con logos adaptados para 30 bancos y billeteras de Venezuela, 12 plataformas internacionales (`Airtm`, `BofA`, `Binance`, `Facebank`, `Kontigo`, `Meru`, `OKX`, `PayPal`, `Revolut`, `Wally`, `Wise`, `Zinli`) y efectivo, con color editable y USD por defecto en cuentas internacionales.
- Lista de compras estilo Rial (`/shopping`) con múltiples listas, moneda, presupuesto opcional, cantidades, unidades, subtotal en tiempo real en Bs./USD y registro directo de los ítems en el carrito como gasto.
- Logotipo por dominio web en pagos recurrentes (`cantv.com.ve`, `netflix.com`, etc.) con respaldo en su icono de categoría.
- Más de 130 iconos vectoriales categorizados (`src/lib/icons.ts`) y 10 nuevas categorías predeterminadas de gastos e ingresos.
- Selectores (`Select`) y calendario (`DatePicker`) personalizados integrados al tema claro y oscuro de Marea.
- Páginas integradas de **Novedades** (`/changelog`) y **Soporte** (`/support`) con preguntas frecuentes y diagnóstico técnico copiable.
- Portada pública con una demostración interactiva y preguntas frecuentes. Las rutas `/acceso` y `/registro` llevan directamente a los formularios. En modo local, `/empezar` abre la configuración inicial. Quienes ya tienen sesión o datos locales entran directamente a Inicio.
- Páginas públicas de política de privacidad (`/privacidad`) y términos de servicio (`/terminos`).
- Selector de tasa en Inicio (`USD`, `EUR` y `USDT`) con iconos vectoriales adaptados, visualización de la tasa del día y actualización automática también para `USDT` (paralelo) y `EUR` (BCV) desde `ve.dolarapi.com`.
- Biblioteca propia de más de 80 iconos vectoriales categorizados en reemplazo de los emojis del sistema en categorías, metas, analíticas, portada y navegación, manteniendo compatibilidad con datos guardados previos.
- Resumen diario de ingresos menos gastos en Movimientos, según los filtros activos y sin contar transferencias entre cuentas.
- Control para ocultar montos desde Ajustes y confirmación antes de eliminar una moneda.
- Pruebas de privacidad en listas, gráficos y recordatorios, de navegación móvil y de acceso a los gráficos con teclado.

### Cambiado

- **Barra lateral y navegación (`AppShell`, `src/lib/nav.ts`):** agrupación clara en *Principal*, *Control y metas*, *Configuración* y *Ayuda*, modo compacto contraíble en escritorio, insignia de cuotas pendientes en Cashea y menú móvil «Más» organizado por bloques.
- El logotipo de Marea sobre los paneles azules de portada, acceso y bienvenida se integra directamente sin recuadro ni borde exterior.
- Actualización automática de tasas (USD/EUR BCV y USDT paralelo) cada 4 horas desde `ve.dolarapi.com`, con referencia `1 moneda ≈ Bs.` en Ajustes y desbloqueo inmediato si `USDT` seguía en `1,00`.
- Barra superior (`Topbar`) y barra móvil (`MobileNav`) opacas en PWA iOS para eliminar el difuminado bajo la barra de estado, cierre automático de «Más» al cambiar de ruta y filtros móviles mejor ajustados.
- Se reemplaza el término «Patrimonio neto» por **«Saldo total»** en Inicio, Cuentas, Analíticas, portada y modales.
- La aplicación pasa a llamarse **Marea**, con nuevo ícono de olas, textos, metadatos PWA, documentación y URLs de GitHub/Vercel actualizados. La tabla de Supabase se renombra a `marea_states` conservando los datos existentes, y las claves de `localStorage` se migran automáticamente de `faro:` a `marea:`.
- Nueva identidad azul con una M en forma de ola, íconos para la app instalada y una ilustración de la costa que también se guarda para el uso sin conexión.
- Rediseño del acceso, la bienvenida y las diez secciones de Marea en los temas claro y oscuro. Inicio destaca el patrimonio, las cuentas y el balance mensual. La navegación móvil deja a mano el registro de movimientos.
- Los diálogos conservan el foco dentro del formulario, muestran los avisos de validación en pantalla y devuelven el foco al cerrar. Los selectores admiten las flechas del teclado.

### Corregido

- El logotipo sobre fondo azul en la portada y en las pantallas de acceso/bienvenida ya no muestra huecos ni doble borde en las esquinas redondeadas.
- El patrimonio neto excluye las cuentas archivadas y las marcadas para quedar fuera del cálculo.
- Al ocultar montos, las cifras también se ocultan en los avisos, las analíticas y las etiquetas accesibles de los gráficos.
- Los recordatorios usan la fecha de consulta y distinguen un presupuesto al límite de uno excedido.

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
