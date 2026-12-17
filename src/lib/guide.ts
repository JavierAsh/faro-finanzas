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

export interface TourCard {
  id: string;
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  actionLabel?: string;
  to?: string;
  actionType?: 'navigate' | 'voice' | 'transaction';
}

export const WELCOME_SEEN_KEY = 'marea:guide:welcome-seen';
export const SEEN_SECTIONS_KEY = 'marea:guide:seen-sections';

export const WELCOME_TOUR_STEPS: TourCard[] = [
  {
    id: 'welcome-overview',
    badge: 'Inicio',
    title: 'Tu dinero en un solo lugar',
    description:
      'Marea reúne tus cuentas en bolívares, dólares, euros y cripto con conversión automática y tasas al día.',
    actionLabel: 'Ir a Cuentas',
    to: '/accounts?new=1',
    actionType: 'navigate',
    bullets: [
      'En Inicio ves tu Saldo total y puedes alternar entre USD, EUR y USDT al instante.',
      'En la fila superior puedes desplegar y elegir qué conversión de tasa quieres ver siempre.',
      'Cada cuenta conserva su moneda real; las tasas solo convierten los totales.',
    ],
  },
  {
    id: 'welcome-calculator',
    badge: 'Cobros y tasas',
    title: 'Calculadora y datos de pago al instante',
    description:
      'Convierte cualquier monto desde Inicio y envíalo junto a tu Pago Móvil o billetera en un toque.',
    actionLabel: 'Configurar datos de pago',
    to: '/settings#datos-pago',
    actionType: 'navigate',
    bullets: [
      'Guarda tu Pago Móvil, banco, cédula, teléfono o Zelle en Ajustes.',
      'Activa o esconde la calculadora en Inicio cuando tú quieras.',
      'Pulsa Copiar o Compartir para enviar el monto convertido y tus datos listos.',
    ],
  },
  {
    id: 'welcome-voice',
    badge: 'Dictado por voz',
    title: 'Registra movimientos hablando',
    description:
      'Usa el botón Dictar en la barra superior (o la tecla V) para anotar egresos, ingresos o transferencias.',
    actionLabel: 'Probar dictado por voz',
    actionType: 'voice',
    bullets: [
      'Di frases naturales como «Gasté 15 dólares en café con Banesco».',
      'Si dictas en dólares sobre una cuenta en bolívares, Marea convierte el monto automáticamente.',
      'Al crear un egreso también puedes activar garantía del producto y adjuntar captura local.',
    ],
  },
  {
    id: 'welcome-cashea',
    badge: 'Cashea y garantías',
    title: 'Controla cuotas de Cashea y garantías',
    description:
      'Lleva tu línea disponible, inicial (desde 0%), cuotas cada 14 días y vencimientos de garantías.',
    actionLabel: 'Abrir Cashea',
    to: '/cashea',
    actionType: 'navigate',
    bullets: [
      'En Cashea ves tu calendario quincenal y puedes ocultar o mostrar el acceso en la barra lateral.',
      'En Garantías llevas la fecha límite, tienda y factura de tus compras protegidas.',
      'Los vencimientos próximos aparecen en la campana de recordatorios.',
    ],
  },
  {
    id: 'welcome-manual',
    badge: 'Ayuda siempre a mano',
    title: 'Recorrido en cada sección y Manual',
    description:
      'La primera vez que entras a una sección verás su recorrido rápido en tarjetas, y puedes repetirlo cuando quieras.',
    actionLabel: 'Abrir Manual completo',
    to: '/guide',
    actionType: 'navigate',
    bullets: [
      'Toca el botón (?) en la barra superior en cualquier pantalla para volver a ver sus tarjetas.',
      'En Analíticas tienes la gráfica diaria de tus bolívares frente a la tasa que elijas.',
      'Los comprobantes adjuntos se comprimen y guardan solo en tu dispositivo (coste cero).',
    ],
  },
];

export const SECTION_GUIDES: SectionGuide[] = [
  {
    id: 'dashboard',
    path: '/',
    title: 'Inicio',
    summary:
      'Aquí tienes el resumen de tu dinero: saldo total convertido, tus tarjetas elegidas y acciones rápidas.',
    steps: [
      'Alterna entre USD, EUR y USDT sobre el Saldo total para adaptar los bolívares a la tasa elegida (USD y USDT valen lo mismo en cuentas internacionales).',
      'Abajo puedes elegir qué tarjetas deseas ver en Inicio (cuentas, calculadora, categorías, flujo, etc.) y mantener siempre el saldo total arriba.',
      'Revisa «Tus cuentas» y «Movimientos recientes» para consultar tus movimientos al instante.',
    ],
    tip: 'Toca «Elegir tarjetas» al final de Inicio para activar la calculadora de conversión, presupuestos o alertas cuando los necesites.',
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

export function buildSectionCards(guide: SectionGuide): TourCard[] {
  return [
    {
      id: `${guide.id}-1`,
      badge: `${guide.title} · Tarjeta 1 de 3`,
      title: `Qué haces en ${guide.title}`,
      description: guide.summary,
      bullets: guide.steps.slice(0, 1),
    },
    {
      id: `${guide.id}-2`,
      badge: `${guide.title} · Tarjeta 2 de 3`,
      title: 'Cómo usarlo paso a paso',
      description: 'Sigue estos puntos para aprovechar esta sección al máximo:',
      bullets: guide.steps,
    },
    {
      id: `${guide.id}-3`,
      badge: `${guide.title} · Tarjeta 3 de 3`,
      title: 'Consejo clave',
      description: guide.tip,
      bullets: ['Puedes volver a abrir estas tarjetas cuando quieras tocando el botón (?) arriba.'],
      actionLabel: 'Ver Manual completo',
      to: `/guide#${guide.id}`,
      actionType: 'navigate',
    },
  ];
}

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
