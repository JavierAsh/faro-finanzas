# Política de seguridad

Nos tomamos en serio la seguridad de Marea y de los datos de quienes lo usan. Si encuentras una vulnerabilidad, te pedimos que la reportes de forma privada y nos des tiempo razonable para corregirla antes de divulgarla.

## Versiones soportadas

| Versión | Soportada | Notas |
| --- | --- | --- |
| `1.0.0-beta.x` | ✅ | Fase beta activa; recibe correcciones de seguridad. |
| `< 1.0.0-beta.1` | ❌ | Versiones previas al primer release público. |

## Cómo reportar una vulnerabilidad

**No abras un issue público para reportar una vulnerabilidad.**

Usa el reporte privado de GitHub:

👉 [Reportar una vulnerabilidad](https://github.com/JavierAsh/marea-finanzas/security/advisories/new)

Incluye, si es posible:

- Descripción del problema y su impacto.
- Versión de Marea afectada (visible en Ajustes → Acerca de o en la pantalla de acceso).
- Pasos para reproducirlo o una prueba de concepto mínima.
- Navegador, sistema operativo y si ocurre en modo local o con Supabase.
- Cualquier mitigación o idea de solución que se te ocurra.

No incluyas datos personales de terceros ni secretos reales en el reporte; usa cuentas o datos de prueba.

## Qué esperar

- Confirmaremos la recepción del reporte en un plazo orientativo de **72 horas**.
- Te mantendremos informado del análisis y de los plazos de corrección.
- Coordinaremos contigo la divulgación responsable una vez publicada la solución.
- Si el reporte es válido, se acreditará tu colaboración en el aviso de seguridad o release correspondiente, salvo que prefieras permanecer en el anonimato.

Este proyecto es mantenido por una persona en su tiempo libre; los plazos son de buena fe y podemos adaptarlos según la complejidad del caso.

## Alcance

Nos interesan especialmente:

- Vulnerabilidades en la app cliente: XSS, inyección, manejo inseguro de datos, dependencias vulnerables.
- Fallos en la autenticación o en las políticas RLS de Supabase que permitan leer o modificar datos de otro usuario.
- Exposición de secretos o configuración insegura en el repositorio o en despliegues.
- Problemas en la PWA o en el service worker que comprometan la integridad de los datos.
- Debilidades que permitan ejecutar acciones no autorizadas en nombre de otro usuario.

Fuera de alcance (salvo que tengan impacto real demostrable):

- Manipulación del almacenamiento local por parte de quien ya controla el dispositivo.
- Ataques de denegación de servicio volumétricos o de fuerza bruta sin impacto específico.
- Ingeniería social, spam o reportes generados automáticamente sin prueba de concepto.
- Vulnerabilidades en servicios de terceros (Supabase, Vercel, GitHub, `ve.dolarapi.com`) que deban reportarse directamente a esos proveedores.

## Prácticas de seguridad del proyecto

- Las políticas RLS de Supabase restringen cada fila al usuario autenticado (`auth.uid() = user_id`).
- La `service_role` key nunca se incluye en el cliente ni en el repositorio.
- Dependabot y las alertas de seguridad de GitHub están activadas.
- El CI ejecuta typecheck, build, pruebas E2E y análisis estático con CodeQL.
- Los secretos se gestionan mediante variables de entorno locales y de Vercel; `.env`, `.env.local` y `.vercel` están ignorados por Git.

## Salvo conducto

Si actúas de buena fe siguiendo esta política, no emprenderemos acciones legales ni reclamaremos por daños derivados de tu investigación, siempre que no excedas el acceso necesario para demostrar la vulnerabilidad, no accedas a datos de otros usuarios ni interrumpas el servicio.

Gracias por ayudar a mantener Marea seguro.
