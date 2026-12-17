export interface SectionGuide {
  id: string;
  path: string;
  title: string;
  summary: string;
  steps: string[];
  tip: string;
  keywords: string[];
  autoTour?: boolean;
}

export interface TourStep {
  id: string;
  target?: string;
  title: string;
  description: string;
  radius?: number;
  padding?: number;
}

export const WELCOME_SEEN_KEY = 'marea:guide:welcome-seen';
export const SEEN_SECTIONS_KEY = 'marea:guide:seen-sections';

export const SECTION_TOUR_STEPS: Record<string, TourStep[]> = {
  '/': [
    {
      id: 'home-rate',
      target: 'tour-rate-control',
      title: 'Tasa de referencia',
      description:
        'Elige aquí qué tasa entre divisas y bolívares ver arriba, o actualiza BCV y paralelo al instante.',
      radius: 12,
      padding: 6,
    },
    {
      id: 'home-balance',
      target: 'tour-hero-balance',
      title: 'Tu saldo total',
      description:
        'Suma todas tus cuentas. Cambia entre USD, EUR y USDT arriba para adaptar tus bolívares a la tasa elegida.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'home-calc',
      target: 'tour-calculator-btn',
      title: 'Calculadora y cobros',
      description:
        'Toca aquí para convertir entre divisas internacionales y bolívares y compartir tus datos de pago.',
      radius: 999,
      padding: 6,
    },
    {
      id: 'home-accounts',
      target: 'tour-home-accounts',
      title: 'Mis cuentas',
      description:
        'Aquí ves el saldo actual de tus bancos, efectivo y billeteras. Toca cualquiera para editarla.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'home-recent',
      target: 'tour-home-recent',
      title: 'Movimientos recientes',
      description:
        'Tus últimos ingresos, egresos y transferencias. Toca uno para modificarlo o ver su comprobante.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'home-customize',
      target: 'tour-home-customize',
      title: 'Arma tu Inicio',
      description:
        'Activa o quita presupuestos, gráficas, próximos pagos o avisos cuando quieras sin recargar esta pantalla.',
      radius: 999,
      padding: 6,
    },
  ],
  '/transactions': [
    {
      id: 'tx-summary',
      target: 'tour-tx-summary',
      title: 'Resumen del período',
      description:
        'Muestra cuánto entró, cuánto salió y el balance neto según los filtros que tengas activos.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'tx-controls',
      target: 'tour-tx-controls',
      title: 'Busca y filtra',
      description:
        'Filtra por egresos, ingresos o transferencias, cuenta, categoría o rango de fechas.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'tx-new',
      target: 'tour-new-tx',
      title: 'Registra en segundos',
      description:
        'Crea un movimiento con garantía y captura local, o dicta hablando con el botón de voz.',
      radius: 18,
      padding: 6,
    },
  ],
  '/accounts': [
    {
      id: 'acc-summary',
      target: 'tour-accounts-summary',
      title: 'Total por moneda',
      description:
        'Consulta tu saldo consolidado y cuánto tienes separado en bolívares, dólares, euros o USDT.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'acc-list',
      target: 'tour-accounts-list',
      title: 'Tus cuentas',
      description:
        'Crea bancos nacionales o plataformas internacionales con su logo, color y saldo inicial.',
      radius: 20,
      padding: 6,
    },
  ],
  '/cashea': [
    {
      id: 'cashea-tabs',
      target: 'tour-cashea-tabs',
      title: 'Compras y calendario',
      description:
        'Alterna entre compras activas, el calendario quincenal de cuotas o tu historial pagado.',
      radius: 18,
      padding: 6,
    },
    {
      id: 'cashea-summary',
      target: 'tour-cashea-summary',
      title: 'Línea y cuotas',
      description:
        'Revisa lo que debes, tu próxima cuota cada 14 días y cuánto cupo disponible te queda en Cashea.',
      radius: 22,
      padding: 4,
    },
  ],
  '/warranties': [
    {
      id: 'warr-tabs',
      target: 'tour-warranties-tabs',
      title: 'Control de garantías',
      description:
        'Separa las vigentes, las que vencen en 30 días y las ya expiradas, o registra una nueva.',
      radius: 18,
      padding: 6,
    },
    {
      id: 'warr-summary',
      target: 'tour-warranties-summary',
      title: 'Recordatorios automáticos',
      description:
        'Marea guarda la tienda, factura o serial y te avisa 15 días antes de que expire cada cobertura.',
      radius: 22,
      padding: 4,
    },
  ],
  '/budgets': [
    {
      id: 'bud-controls',
      target: 'tour-budgets-controls',
      title: 'Presupuestos por mes',
      description:
        'Cambia de mes para revisar el historial o define un límite mensual por categoría de egreso.',
      radius: 18,
      padding: 6,
    },
    {
      id: 'bud-summary',
      target: 'tour-budgets-summary',
      title: 'Ritmo de gasto',
      description:
        'Las barras cambian a ámbar al llegar al 85 % y a rojo si superas el tope mensual.',
      radius: 22,
      padding: 4,
    },
  ],
  '/goals': [
    {
      id: 'goals-summary',
      target: 'tour-goals-summary',
      title: 'Metas de ahorro',
      description:
        'Crea un objetivo con su monto meta y registra abonos o retiros sin afectar el historial diario.',
      radius: 22,
      padding: 4,
    },
  ],
  '/debts': [
    {
      id: 'debts-tabs',
      target: 'tour-debts-tabs',
      title: 'Cobros y deudas',
      description:
        'Cambia entre «Me deben» y «Debo» para llevar todo lo que no corresponde a Cashea.',
      radius: 18,
      padding: 6,
    },
    {
      id: 'debts-summary',
      target: 'tour-debts-summary',
      title: 'Abonos conectados',
      description:
        'Cada abono o cobro parcial puede descontarse o sumarse directo a la cuenta que elijas.',
      radius: 22,
      padding: 4,
    },
  ],
  '/analytics': [
    {
      id: 'ana-periods',
      target: 'tour-analytics-periods',
      title: 'Período de análisis',
      description: 'Cambia rápido entre este mes, el mes pasado o los últimos 3, 6 o 12 meses.',
      radius: 18,
      padding: 6,
    },
    {
      id: 'ana-kpis',
      target: 'tour-analytics-kpis',
      title: 'Resumen comparativo',
      description:
        'Revisa tus ingresos, egresos, tasa de ahorro y promedio diario frente al período anterior.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'ana-ves',
      target: 'tour-analytics-ves',
      title: 'Bolívares vs. tasa',
      description: 'Sigue día a día cuánto rinde tu dinero en Bs. comparado con USD, EUR o USDT.',
      radius: 22,
      padding: 4,
    },
  ],
  '/recurring': [
    {
      id: 'rec-summary',
      target: 'tour-recurring-summary',
      title: 'Pagos recurrentes',
      description:
        'Programa alquiler, servicios o suscripciones; agrega su dominio web para ver el logo y automatiza el registro.',
      radius: 22,
      padding: 4,
    },
  ],
  '/shopping': [
    {
      id: 'shop-lists',
      target: 'tour-shopping-lists',
      title: 'Listas de compras',
      description:
        'Organiza distintas listas con su moneda y un presupuesto opcional antes de ir al supermercado.',
      radius: 18,
      padding: 6,
    },
    {
      id: 'shop-items',
      target: 'tour-shopping-items',
      title: 'Carrito en tiempo real',
      description:
        'Escribe o dicta productos con precio; al marcar lo que llevas podrás registrarlo todo como un egreso.',
      radius: 22,
      padding: 4,
    },
  ],
  '/categories': [
    {
      id: 'cat-header',
      target: 'tour-categories-header',
      title: 'Categorías personalizadas',
      description:
        'Crea o edita categorías de egresos e ingresos con iconos vectoriales y colores propios.',
      radius: 18,
      padding: 6,
    },
  ],
  '/settings': [
    {
      id: 'set-nav',
      target: 'tour-settings-nav',
      title: 'Atajos de Ajustes',
      description:
        'Salta directo a tu perfil, tasas, datos de pago, invitación a amigos o respaldos.',
      radius: 999,
      padding: 6,
    },
    {
      id: 'set-profile',
      target: 'tour-settings-profile',
      title: 'Datos personales',
      description:
        'Guarda tu nombre, correo, teléfono y fecha de nacimiento en este dispositivo y la nube.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'set-rates',
      target: 'tour-settings-rates',
      title: 'Monedas y tasas',
      description:
        'Actualiza BCV y USDT paralelo en un toque o ajusta manualmente la tasa que necesites.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'set-payment',
      target: 'tour-settings-payment',
      title: 'Tus datos de pago',
      description:
        'Guarda tu Pago Móvil, cédula o billeteras para copiarlos con el monto desde la Calculadora.',
      radius: 22,
      padding: 4,
    },
    {
      id: 'set-invite',
      target: 'tour-settings-invite',
      title: 'Invita a tus amigos',
      description: 'Comparte Marea con tu familia o amigos por WhatsApp o enlace directo.',
      radius: 22,
      padding: 4,
    },
  ],
};

export function getSectionTourSteps(pathname: string): TourStep[] {
  return SECTION_TOUR_STEPS[pathname] ?? [];
}

export const SECTION_GUIDES: SectionGuide[] = [
  {
    id: 'dashboard',
    path: '/',
    title: 'Inicio',
    summary:
      'Aquí tienes el resumen de tu dinero: saldo total convertido, tus tarjetas elegidas y acciones rápidas.',
    steps: [
      'Alterna entre USD, EUR y USDT sobre el Saldo total para adaptar los bolívares a la tasa elegida (USD y USDT valen lo mismo en cuentas internacionales).',
      'Abajo puedes tocar «Elegir tarjetas» para activar o quitar bloques sin recargar el panel.',
      'Usa el botón «Calculadora» para convertir entre divisas y bolívares y compartir tus datos de pago.',
    ],
    tip: 'Toca «Elegir tarjetas» al final de Inicio para activar presupuestos, gráficas o alertas cuando los necesites.',
    keywords: ['inicio', 'dashboard', 'saldo total', 'calculadora', 'tasas', 'privacidad'],
    autoTour: true,
  },
  {
    id: 'transactions',
    path: '/transactions',
    title: 'Movimientos',
    summary:
      'Consulta, filtra y edita todos tus egresos, ingresos y transferencias agrupados por día.',
    steps: [
      'Filtra por tipo (Egresos, Ingresos, Transferencias), cuenta, categoría o fechas.',
      'Al crear o editar un egreso puedes activar la gestión de garantía y adjuntar una foto del comprobante.',
      'Usa Dictar (tecla V) o Nuevo movimiento (tecla N) para registrar en segundos.',
    ],
    tip: 'Los comprobantes se comprimen y guardan localmente en tu navegador sin consumir espacio en la nube.',
    keywords: [
      'movimientos',
      'egresos',
      'ingresos',
      'transferencias',
      'comprobante',
      'garantia',
      'voz',
    ],
    autoTour: true,
  },
  {
    id: 'accounts',
    path: '/accounts',
    title: 'Cuentas',
    summary:
      'Organiza tus bancos venezolanos, efectivo, billeteras digitales y cuentas cripto por ámbito nacional o internacional.',
    steps: [
      'Pulsa «Nueva cuenta», elige Nacional (bolívares) o Internacional (divisas) y selecciona tu entidad.',
      'Indica tu saldo real actual para que Marea parta desde ahí con precisión.',
      'Si una cuenta no forma parte de tu dinero disponible, desmarca incluir en Saldo total.',
    ],
    tip: 'Las cuentas que ya no uses se pueden archivar sin perder su historial de movimientos.',
    keywords: ['cuentas', 'bancos', 'banesco', 'zinli', 'binance', 'efectivo', 'archivar'],
    autoTour: true,
  },
  {
    id: 'cashea',
    path: '/cashea',
    title: 'Cashea',
    summary:
      'Registra tus compras a cuotas cada 14 días, controla tu línea disponible y descuenta cada pago de tus cuentas.',
    steps: [
      'Configura tu nivel, cupo total en USD y si quieres mostrar Cashea en la barra lateral.',
      'Registra la compra con la inicial (0%, 40%, 50%, 60% o libre) y la cantidad de cuotas.',
      'Cuando llegue la fecha, pulsa «Pagar» para marcar la cuota y registrarla opcionalmente en tu cuenta.',
    ],
    tip: 'Usa la pestaña «Calendario» para saber exactamente cuánto reunir en cada quincena.',
    keywords: ['cashea', 'cuotas', 'inicial', 'quincenal', 'linea', 'credito'],
    autoTour: true,
  },
  {
    id: 'warranties',
    path: '/warranties',
    title: 'Garantías',
    summary:
      'Lleva el control de garantías de tus productos con fecha de vencimiento, comercio, factura y serial.',
    steps: [
      'Activa «Gestionar garantía de producto» directamente al crear un egreso, o agrega una aquí.',
      'Revisa las pestañas Vigentes, Por vencer y Vencidas para saber qué compras siguen cubiertas.',
      'Anota el número de factura o serial para tenerlo a mano si necesitas hacer un reclamo.',
    ],
    tip: 'Marea te avisa en la campana de recordatorios 15 días antes de que expire cada garantía.',
    keywords: ['garantias', 'productos', 'factura', 'serial', 'vencimiento'],
    autoTour: true,
  },
  {
    id: 'budgets',
    path: '/budgets',
    title: 'Presupuestos',
    summary:
      'Define un tope mensual por categoría para detectar a tiempo cuando estás gastando de más.',
    steps: [
      'Pulsa «Nuevo presupuesto», elige una categoría de egreso y fija el monto límite mensual.',
      'Sigue las barras: pasan a ámbar al llegar al 85 % y a rojo cuando superas el límite.',
      'Puedes fijar límites en dólares aunque pagues en bolívares; Marea convierte cada movimiento.',
    ],
    tip: 'Los avisos de presupuesto aparecen automáticamente en la campana de notificaciones.',
    keywords: ['presupuestos', 'limites', 'mensual', 'alertas', 'categorias'],
    autoTour: true,
  },
  {
    id: 'goals',
    path: '/goals',
    title: 'Metas',
    summary:
      'Aparta dinero con un objetivo claro (emergencias, viajes, equipos) y sigue tu porcentaje de avance.',
    steps: [
      'Crea una meta con su monto objetivo, moneda, icono y una fecha estimada opcional.',
      'Cada vez que apartes dinero, toca «Abonar» para sumar el aporte al historial de la meta.',
      'Si necesitas usar parte de ese ahorro antes de tiempo, registra un retiro sin borrar tu progreso.',
    ],
    tip: 'Separar metas de tus cuentas te permite llevar ahorros específicos dentro de una misma billetera.',
    keywords: ['metas', 'ahorro', 'abonos', 'retiros', 'objetivos'],
    autoTour: true,
  },
  {
    id: 'debts',
    path: '/debts',
    title: 'Deudas y cobros',
    summary:
      'Lleva el control de lo que prestaste («Me deben») y lo que debes («Debo») fuera de Cashea.',
    steps: [
      'Cambia entre «Me deben» y «Debo» en la parte superior según el tipo de registro.',
      'Registra el monto total, la persona o comercio y una fecha de vencimiento opcional.',
      'Cada abono o cobro parcial se puede vincular a una cuenta para actualizar tu saldo real.',
    ],
    tip: 'Para compras en cuotas cada 14 días usa la sección Cashea.',
    keywords: ['deudas', 'cobros', 'prestamos', 'abonos', 'vencimientos'],
    autoTour: true,
  },
  {
    id: 'analytics',
    path: '/analytics',
    title: 'Analíticas',
    summary:
      'Compara ingresos y egresos, mira cómo cambia tu dinero en bolívares frente a la tasa elegida y detecta hábitos.',
    steps: [
      'Elige el período arriba (mes actual, mes anterior, últimos 3, 6 o 12 meses, o este año).',
      'En «Evolución de tus bolívares vs. tasa», selecciona USD, EUR o USDT para comparar día a día.',
      'Explora el flujo de caja, la dona por categoría y tus mayores egresos del período.',
    ],
    tip: 'Cada actualización de tasas guarda un registro diario para enriquecer la gráfica comparativa de bolívares.',
    keywords: ['analiticas', 'graficas', 'bolivares', 'tasa', 'linea', 'flujo', 'dona'],
    autoTour: true,
  },
  {
    id: 'recurring',
    path: '/recurring',
    title: 'Recurrentes',
    summary:
      'Automatiza pagos e ingresos repetitivos como alquiler, internet, telefonía, sueldo o suscripciones.',
    steps: [
      'Crea un recurrente eligiendo frecuencia (diario, semanal, quincenal, mensual o anual) y próxima fecha.',
      'Activa «Registrar automáticamente» si quieres que Marea cree el movimiento al abrir la app ese día.',
      'Para montos variables en bolívares, déjalo manual y confírmalo con «Registrar ahora».',
    ],
    tip: 'Si agregas el dominio del servicio (como netflix.com o cantv.com.ve), Marea muestra su logotipo.',
    keywords: ['recurrentes', 'suscripciones', 'servicios', 'automatico', 'frecuencia'],
    autoTour: true,
  },
  {
    id: 'shopping',
    path: '/shopping',
    title: 'Lista de compras',
    summary:
      'Calcula el total de tu mercado en tiempo real mientras compras y registra el total como egreso.',
    steps: [
      'Crea una lista con su moneda y un presupuesto opcional para no pasarte en caja.',
      'Agrega productos escribiendo o tocando el micrófono (ej. «2 kilos de harina pan a 1,40»).',
      'Marca lo que metes al carrito y al pagar toca «Registrar compra» para descontarlo de tu cuenta.',
    ],
    tip: 'Ves el equivalente en bolívares y dólares de cada lista en vivo.',
    keywords: ['compras', 'mercado', 'carrito', 'lista', 'rial', 'supermercado', 'voz'],
    autoTour: true,
  },
  {
    id: 'categories',
    path: '/categories',
    title: 'Categorías',
    summary: 'Personaliza las etiquetas, colores e iconos vectoriales de tus ingresos y egresos.',
    steps: [
      'Alterna entre categorías de Gasto/Egreso e Ingreso para revisar las existentes.',
      'Crea nuevas categorías con más de 130 iconos vectoriales y colores propios.',
      'Si eliminas una categoría en uso, Marea reasigna sus movimientos a «Otros» para no perder datos.',
    ],
    tip: 'Nombres claros ayudan a que el dictado por voz clasifique tus movimientos automáticamente.',
    keywords: ['categorias', 'iconos', 'etiquetas', 'colores'],
    autoTour: true,
  },
  {
    id: 'settings',
    path: '/settings',
    title: 'Ajustes',
    summary:
      'Configura tus datos personales (correo, teléfono y fecha de nacimiento), tasas, datos de pago, invita amigos y respaldos.',
    steps: [
      'Completa tu nombre, correo, número de teléfono y fecha de nacimiento en Datos personales.',
      'Agrega tus métodos de Pago Móvil o billeteras en «Datos de pago» y ajusta tasas oficial/USDT.',
      'Comparte Marea con tus contactos desde «Invita a tus amigos» o exporta respaldos JSON.',
    ],
    tip: 'También puedes restaurar los recorridos guiados desde el Manual si quieres ver las tarjetas al entrar.',
    keywords: [
      'ajustes',
      'perfil',
      'telefono',
      'nacimiento',
      'correo',
      'tasas',
      'datos de pago',
      'invitar',
      'cashea',
      'calculadora',
      'respaldo',
      'json',
    ],
    autoTour: true,
  },
  {
    id: 'guide',
    path: '/guide',
    title: 'Manual y guía',
    summary:
      'Consulta cualquier flujo paso a paso, repasa los comandos de dictado por voz y reinicia los recorridos.',
    steps: [
      'Usa el buscador superior para encontrar rápido cómo hacer cualquier tarea.',
      'Toca «Iniciar recorrido» para repasar las tarjetas de bienvenida de Marea.',
      'Toca «Restaurar recorridos» para que cada sección vuelva a mostrarte su guía al entrar.',
    ],
    tip: 'El botón (?) de la barra superior siempre abre el recorrido de tarjetas de la sección actual.',
    keywords: ['manual', 'guia', 'ayuda', 'recorrido', 'atajos'],
    autoTour: false,
  },
  {
    id: 'changelog',
    path: '/changelog',
    title: 'Novedades',
    summary: 'Consulta las mejoras, correcciones y nuevas funciones agregadas en cada versión.',
    steps: ['Filtra por «Todo», «Nuevo», «Mejoras» o «Correcciones» según lo que quieras revisar.'],
    tip: 'Marea está en fase beta activa y recibe mejoras continuas sin afectar tus datos guardados.',
    keywords: ['novedades', 'changelog', 'versiones', 'actualizaciones'],
    autoTour: false,
  },
  {
    id: 'support',
    path: '/support',
    title: 'Soporte',
    summary:
      'Resuelve dudas frecuentes, copia un diagnóstico técnico seguro y accede a los canales de contacto.',
    steps: [
      'Revisa las preguntas frecuentes para dudas rápidas sobre tasas, PWA o respaldos.',
      'Copia el resumen técnico (sin saldos ni datos privados) si necesitas reportar un problema.',
    ],
    tip: 'Si buscas explicaciones paso a paso de cada pantalla, entra en Manual y guía.',
    keywords: ['soporte', 'faq', 'preguntas', 'diagnostico', 'contacto'],
    autoTour: false,
  },
];

export function findSectionGuide(pathname: string): SectionGuide | undefined {
  return SECTION_GUIDES.slice()
    .sort((a, b) => b.path.length - a.path.length)
    .find((g) =>
      g.path === '/' ? pathname === '/' : pathname === g.path || pathname.startsWith(`${g.path}/`),
    );
}

export function isWelcomeTourSeen(): boolean {
  try {
    return localStorage.getItem(WELCOME_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeTourSeen(seen = true): void {
  try {
    if (seen) localStorage.setItem(WELCOME_SEEN_KEY, '1');
    else localStorage.removeItem(WELCOME_SEEN_KEY);
  } catch {
    // ignorar almacenamiento bloqueado
  }
}

export function loadSeenSectionGuides(): string[] {
  try {
    const raw = localStorage.getItem(SEEN_SECTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSeenSectionGuides(ids: string[]): void {
  try {
    localStorage.setItem(SEEN_SECTIONS_KEY, JSON.stringify(ids));
  } catch {
    // ignorar almacenamiento bloqueado
  }
}
