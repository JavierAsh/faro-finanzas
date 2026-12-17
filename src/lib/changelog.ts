export type ChangelogCategory = 'added' | 'changed' | 'fixed' | 'removed';

export interface ChangelogRelease {
  version: string;
  date: string;
  title: string;
  current?: boolean;
  sections: {
    category: ChangelogCategory;
    items: string[];
  }[];
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: 'En desarrollo (próxima beta)',
    date: '2026-12-16',
    title: 'Bancos de Venezuela, listas de compras y mejoras móviles',
    current: true,
    sections: [
      {
        category: 'added',
        items: [
          'Personalización de tarjetas en Inicio: Saldo total siempre visible y 2 tarjetas predeterminadas (Mis cuentas y Movimientos recientes), con botón sutil «Elegir tarjetas» para abrir el selector modal.',
          'Módulo dedicado de Cashea (/cashea) con su logotipo oficial (C amarilla/negra), inicial desde 0 % (0 %, 40 %, 50 %, 60 % o libre), línea y nivel, cronograma cada 14 días, calendario de cuotas, recordatorios y visibilidad opcional en la barra lateral.',
          'Botón rápido Calculadora en Inicio (y desde la fila superior) que abre el modal de conversión entre monedas internacionales y bolívares con perfiles de Pago Móvil o billetera para copiar y compartir al instante.',
          'Selector desplegable en la barra superior para elegir qué conversión entre divisa internacional y bolívares (BCV o USDT) mostrar en la fila principal.',
          'Ajustes renovados con atajos rápidos, datos personales ampliados (correo visible/editable, número de teléfono y fecha de nacimiento con selector rápido de año y mes) y módulo Invita a tus amigos con enlace, WhatsApp y compartir.',
          'Gráfica de líneas en Analíticas que compara diariamente tu saldo en bolívares frente a la tasa elegida (USD, EUR, USDT) según el historial de tasas.',
          'Gestión de garantías de productos (/warranties) vinculable al crear un egreso, con alertas de vencimiento 15 días antes.',
          'Comprobantes de pago locales (capturas o fotos comprimidas en el navegador con IndexedDB, $0 de costo en nube) al crear o editar movimientos.',
          'Dictado por voz en español para anotar egresos, ingresos y transferencias desde la barra superior (tecla V), el formulario de movimientos o la Lista de compras, con conversión automática cuando hablas en dólares sobre una cuenta en bolívares.',
          'Guía interactiva estilo Rial que ilumina y explica los elementos reales al entrar por primera vez a cada sección (repetible con el botón ?), junto al Manual completo (/guide).',
          'Cuentas nacionales e internacionales con logos adaptados para 30 bancos y billeteras de Venezuela, 12 plataformas internacionales, efectivo y color personalizable.',
          'Listas de compras estilo Rial con cantidades, unidades, precios, presupuesto opcional, totales en Bs./USD y registro directo del carrito como egreso.',
          'Logotipo por dominio web en pagos recurrentes (por ejemplo netflix.com, spotify.com o cantv.com.ve) con respaldo del icono de categoría.',
          'Más de 130 iconos vectoriales categorizados y 10 nuevas categorías predeterminadas (mascotas, gym, farmacia, educación, viajes, regalos, café, streaming, intereses y reembolsos).',
          'Selector desplegable y calendario personalizados integrados al tema claro y oscuro de Marea.',
          'Sección de Novedades dentro de la app y centro de Soporte con preguntas frecuentes y diagnóstico rápido.',
        ],
      },
      {
        category: 'changed',
        items: [
          'En cuentas internacionales, USD y USDT mantienen paridad 1:1 ($1) y solo los bolívares se adaptan a la tasa oficial o paralelo elegida (vesRate).',
          'Se unifica el término «Egreso» en la creación, filtros, dictado por voz y resúmenes de salida de dinero.',
          'Barra lateral reorganizada por grupos claros (Principal, Control y metas, Configuración y Ayuda), insignia de cuotas próximas en Cashea, modo compacto contraíble en escritorio y menú móvil «Más» tipo lanzador en 2 columnas con perfil/sincronización, acciones rápidas (Dictar, Calculadora, Ocultar montos), insignia Cashea y ruta activa.',
          'Las cuentas internacionales usan USD por defecto (con opción de USDT o EUR) y las nacionales usan bolívares.',
          'El logotipo de Marea sobre paneles azules ahora se integra sin caja ni borde exterior.',
          'La sincronización automática de tasas (BCV, EUR y USDT paralelo) se ejecuta cada 4 horas e incluye el equivalente 1 moneda ≈ Bs. en Ajustes.',
        ],
      },
      {
        category: 'fixed',
        items: [
          'Apertura estable sin saltos arriba al abrir modales, hojas móviles («Más»), listas Select hacia arriba, DatePicker, alertas o la guía interactiva en webapps móviles e iOS PWA.',
          'Rediseño móvil y accesibilidad WCAG 2.2: áreas táctiles ampliadas en menú «Más», cabecera, interruptores, pestañas, Cashea y Lista de compras; trampa de foco en modales; slider táctil en gráfica Bolívares vs. tasa; jerarquía h1→h2 continua y cero desbordes horizontales hasta 320 px.',
          'Los botones de porcentaje de inicial en Cashea (0 %, 40 %, 50 %, 60 %) ya responden aunque el monto total aún esté en blanco, y la barra lateral dejó de renderizar un botón deshabilitado en modo local.',
          'El botón (?) de la barra superior y «Iniciar recorrido» ahora abren el recorrido en tarjetas en cualquier ruta, incluido Inicio.',
          'Actualización automática inmediata cuando la tasa USDT seguía en 1,00 junto con respaldo dual en ve.dolarapi.com.',
          'Barra superior e inferior opacas sin difuminado bajo la barra de estado en iPhone/iOS PWA.',
          'Cierre automático de la hoja "Más" al navegar entre rutas y mejor ajuste de filtros en pantallas pequeñas.',
        ],
      },
    ],
  },
  {
    version: '1.0.0-beta.3',
    date: '2026-12-16',
    title: 'Identidad Marea, selector de tasa y gráficos accesibles',
    sections: [
      {
        category: 'added',
        items: [
          'Portada pública interactiva, páginas legales (/privacidad y /terminos) y navegación directa a /acceso y /registro.',
          'Selector de tasa de referencia en Inicio (USD, EUR y USDT) con banderas e iconos vectoriales propios.',
          'Resumen diario de ingresos menos gastos en Movimientos sin contar transferencias internas.',
          'Modo privacidad completo para ocultar saldos en gráficos, alertas y etiquetas accesibles.',
        ],
      },
      {
        category: 'changed',
        items: [
          'Rebranding completo a Marea con nueva paleta azul, tabla marea_states en Supabase y migración automática desde localStorage previo.',
          'Reemplazo de "Patrimonio neto" por "Saldo total" en toda la aplicación.',
        ],
      },
      {
        category: 'fixed',
        items: [
          'Cuentas archivadas o excluidas del total ya no alteran el Saldo total.',
          'Validaciones visibles y manejo correcto del foco al abrir y cerrar modales.',
        ],
      },
    ],
  },
  {
    version: '1.0.0-beta.2',
    date: '2026-12-16',
    title: 'Google OAuth, gráficos propios y salto de rendimiento',
    sections: [
      {
        category: 'added',
        items: [
          'Inicio de sesión con Google (OAuth) y soporte SMTP con Resend en Supabase Auth.',
          'Gráficos SVG/HTML propios para flujo de caja, dona por categoría y evolución mensual.',
          'Suite inicial de tests unitarios con Vitest y verificación de código con Biome.',
        ],
      },
      {
        category: 'changed',
        items: [
          'Eliminación de Recharts reduciendo el paquete inicial móvil en más de 450 KB.',
          'Actualización del stack a React 19, TypeScript 7, Vite 8 y Tailwind CSS 4.',
        ],
      },
    ],
  },
  {
    version: '1.0.0-beta.1',
    date: '2026-12-15',
    title: 'Primera versión pública de Marea',
    sections: [
      {
        category: 'added',
        items: [
          'Módulos de Inicio, Movimientos, Cuentas multidivisa, Presupuestos, Metas, Deudas y cobros, Analíticas, Recurrentes, Categorías y Ajustes.',
          'PWA instalable con soporte sin conexión y respaldo JSON exportable/importable.',
          'Sincronización segura en la nube con Supabase Auth y Row Level Security.',
        ],
      },
    ],
  },
];
