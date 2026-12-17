export interface SectionGuide {
  id: string;
  path: string;
  title: string;
  summary: string;
  steps: string[];
  tip: string;
  keywords: string[];
}

export interface WelcomeTourStep {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  to?: string;
  actionType?: 'navigate' | 'voice' | 'transaction';
  bullets: string[];
}

export const WELCOME_SEEN_KEY = 'marea:guide:welcome-seen';
export const DISMISSED_GUIDES_KEY = 'marea:guide:dismissed-sections';

export const WELCOME_TOUR_STEPS: WelcomeTourStep[] = [
  {
    id: 'welcome-overview',
    title: 'Tu dinero en un solo lugar',
    description:
      'Marea reúne tus cuentas en bolívares, dólares, euros y cripto con conversión automática y tasas al día.',
    actionLabel: 'Ir a Cuentas',
    to: '/accounts?new=1',
    actionType: 'navigate',
    bullets: [
      'En Inicio ves tu Saldo total y puedes cambiar entre USD, EUR y USDT al instante.',
      'Cada cuenta conserva su moneda real; las tasas solo convierten los totales.',
      'Empieza creando tu banco nacional, efectivo o billetera internacional.',
    ],
  },
  {
    id: 'welcome-voice',
    title: 'Registra gastos hablando o con un toque',
    description:
      'Usa el botón Dictar en la barra superior (o la tecla V) para registrar movimientos con tu voz.',
    actionLabel: 'Probar dictado por voz',
    actionType: 'voice',
    bullets: [
      'Di frases naturales como «Gasté 15 dólares en café con Banesco».',
      'Si hablas en dólares pero pagas desde una cuenta en bolívares, Marea convierte el monto.',
      'También puedes usar «Nuevo movimiento» (o la tecla N) para crear gastos, ingresos y transferencias.',
    ],
  },
  {
    id: 'welcome-cashea',
    title: 'Controla tus cuotas de Cashea',
    description:
      'Lleva tu línea disponible, inicial pagada y el calendario quincenal de cada compra en Cashea.',
    actionLabel: 'Abrir Cashea',
    to: '/cashea',
    actionType: 'navigate',
    bullets: [
      'Configura tu línea de compra y nivel para saber cuánto crédito tienes disponible.',
      'Cada compra genera sus cuotas cada 14 días automáticamente.',
      'Al pagar una cuota puedes descontarla directo de tu cuenta en bolívares o divisas.',
    ],
  },
  {
    id: 'welcome-planning',
    title: 'Presupuestos, metas y lista de compras',
    description:
      'Planifica el mes sin sorpresas con límites por categoría, pagos recurrentes y carrito de mercado.',
    actionLabel: 'Ver Lista de compras',
    to: '/shopping',
    actionType: 'navigate',
    bullets: [
      'Los presupuestos te avisan en la campana cuando alcanzas el 85 % del límite.',
      'La Lista de compras calcula lo que metes al carrito en vivo antes de pasar por caja.',
      'En Recurrentes puedes automatizar alquiler, internet o suscripciones.',
    ],
  },
  {
    id: 'welcome-manual',
    title: 'Ayuda en cada pantalla cuando la necesites',
    description:
      'Cada sección tiene su guía rápida y puedes abrir el Manual completo desde la barra lateral o el botón de ayuda.',
    actionLabel: 'Abrir Manual completo',
    to: '/guide',
    actionType: 'navigate',
    bullets: [
      'Toca el icono de ayuda (?) en la barra superior para mostrar u ocultar la guía de la pantalla actual.',
      'En Ajustes puedes activar el modo oscuro, ocultar tus montos y exportar respaldos JSON.',
      'Todos tus datos funcionan sin conexión en modo local o sincronizados con tu cuenta.',
    ],
  },
];

export const SECTION_GUIDES: SectionGuide[] = [
  {
    id: 'dashboard',
    path: '/',
    title: 'Cómo usar Inicio',
    summary:
      'Aquí tienes la foto general de tu dinero: saldo total convertido, flujo del mes, cuentas y vencimientos.',
    steps: [
      'Alterna entre USD, EUR y USDT arriba del Saldo total para ver tu equivalente en bolívares según cada tasa.',
      'Toca el botón de ojo si estás en un lugar público para ocultar todos los montos de la pantalla.',
      'Revisa «Para no olvidar» y «Próximos vencimientos» para adelantarte a cuotas de Cashea, deudas y servicios.',
    ],
    tip: 'Si tu espacio aún está vacío, crea primero una cuenta para desbloquear los gráficos y resúmenes.',
    keywords: ['inicio', 'dashboard', 'saldo total', 'tasas', 'privacidad', 'resumen'],
  },
  {
    id: 'transactions',
    path: '/transactions',
    title: 'Cómo usar Movimientos',
    summary:
      'Consulta, busca y edita todos tus ingresos, gastos y transferencias agrupados por día.',
    steps: [
      'Filtra por tipo, cuenta, categoría o rango de fechas desde la barra superior de filtros.',
      'Toca cualquier fila para editar el monto, cambiar la categoría, corregir la fecha o eliminarlo.',
      'Usa el botón Dictar (tecla V) o Nuevo movimiento (tecla N) para anotar movimientos en segundos.',
    ],
    tip: 'El resumen diario muestra tu balance neto del día (ingresos menos gastos) sin contar transferencias internas.',
    keywords: ['movimientos', 'gastos', 'ingresos', 'transferencias', 'filtros', 'dictado', 'voz'],
  },
  {
    id: 'accounts',
    path: '/accounts',
    title: 'Cómo usar Cuentas',
    summary:
      'Organiza tus bancos venezolanos, efectivo, billeteras digitales y cuentas cripto por ámbito nacional o internacional.',
    steps: [
      'Pulsa «Nueva cuenta», elige Nacional (bolívares) o Internacional (divisas) y selecciona tu banco o billetera.',
      'Indica tu saldo real actual para que Marea parta desde ahí con precisión.',
      'Si tienes una cuenta que no quieres sumar al total (como ahorros de terceros), desmarca incluir en Saldo total.',
    ],
    tip: 'Las cuentas que ya no uses se pueden archivar sin perder su historial de movimientos.',
    keywords: ['cuentas', 'bancos', 'banesco', 'zinli', 'binance', 'efectivo', 'archivar'],
  },
  {
    id: 'cashea',
    path: '/cashea',
    title: 'Cómo controlar tus pagos en Cashea',
    summary:
      'Registra tus compras a cuotas cada 14 días, revisa tu línea disponible y descuenta cada pago de tus cuentas.',
    steps: [
      'Configura tu línea de compra y nivel arriba a la derecha para ver cuánto cupo tienes disponible.',
      'Toca «Nueva compra» con el comercio, el total, la inicial y el número de cuotas (3, 6, 9 o 12).',
      'Cuando llegue la fecha, pulsa «Pagar cuota» y elige si quieres registrar el gasto en bolívares o divisas desde una cuenta.',
    ],
    tip: 'Usa la pestaña «Calendario de cuotas» para saber exactamente cuánto debes reunir en cada quincena.',
    keywords: [
      'cashea',
      'cuotas',
      'inicial',
      'quincenal',
      'linea',
      'credito',
      'farmatodo',
      'multimax',
    ],
  },
  {
    id: 'budgets',
    path: '/budgets',
    title: 'Cómo usar Presupuestos',
    summary:
      'Define un tope mensual por categoría para detectar a tiempo cuando estás gastando de más.',
    steps: [
      'Pulsa «Nuevo presupuesto», elige una categoría de gasto y fija el monto límite mensual.',
      'Sigue las barras de progreso: pasan a ámbar al llegar al 85 % y a rojo si superas el límite.',
      'Puedes fijar límites en dólares aunque tus compras del día a día sean en bolívares; Marea convierte todo automáticamente.',
    ],
    tip: 'Los avisos de presupuesto aparecen automáticamente en la campana de notificaciones.',
    keywords: ['presupuestos', 'limites', 'mensual', 'alertas', 'categorias'],
  },
  {
    id: 'goals',
    path: '/goals',
    title: 'Cómo usar Metas',
    summary:
      'Aparta dinero con un objetivo claro (emergencias, viajes, equipos) y sigue tu porcentaje de avance.',
    steps: [
      'Crea una meta con su monto objetivo, moneda, icono y una fecha estimada opcional.',
      'Cada vez que apartes dinero, toca «Abonar» para sumar el aporte al historial de la meta.',
      'Si necesitas usar parte de ese ahorro antes de tiempo, registra un retiro sin borrar tu progreso previo.',
    ],
    tip: 'Separar metas de tus cuentas te permite llevar ahorros específicos aunque estén guardados en una misma billetera.',
    keywords: ['metas', 'ahorro', 'abonos', 'retiros', 'objetivos'],
  },
  {
    id: 'debts',
    path: '/debts',
    title: 'Cómo usar Deudas y cobros',
    summary:
      'Lleva el control de lo que prestaste («Me deben») y lo que debes («Debo») fuera de Cashea.',
    steps: [
      'Cambia entre «Me deben» y «Debo» en la parte superior según el tipo de registro.',
      'Registra el monto total, la persona o comercio y una fecha de vencimiento opcional.',
      'Cada abono o cobro parcial se puede vincular a una cuenta para actualizar tu saldo real al mismo tiempo.',
    ],
    tip: 'Para compras por cuotas quincenales de Cashea, usa la sección dedicada de Cashea en la barra lateral.',
    keywords: ['deudas', 'cobros', 'prestamos', 'abonos', 'vencimientos'],
  },
  {
    id: 'analytics',
    path: '/analytics',
    title: 'Cómo usar Analíticas',
    summary:
      'Compara tus ingresos y gastos entre períodos, detecta en qué categorías se va el dinero y revisa tu evolución.',
    steps: [
      'Elige el período arriba (mes actual, mes anterior, últimos 3, 6 o 12 meses, o este año).',
      'Explora el flujo de caja y la dona por categoría pasando el cursor o navegando con el teclado.',
      'Revisa tus mayores gastos e insights automáticos para encontrar oportunidades de ahorro.',
    ],
    tip: 'Las transferencias entre tus propias cuentas no inflan los gráficos de ingresos ni de gastos.',
    keywords: ['analiticas', 'graficos', 'flujo', 'dona', 'reportes', 'insights'],
  },
  {
    id: 'recurring',
    path: '/recurring',
    title: 'Cómo usar Recurrentes',
    summary:
      'Automatiza pagos e ingresos repetitivos como alquiler, internet, telefonía, sueldo o suscripciones.',
    steps: [
      'Crea un recurrente eligiendo su frecuencia (diario, semanal, quincenal, mensual o anual) y la próxima fecha.',
      'Activa «Registrar automáticamente» si quieres que Marea cree el movimiento al abrir la app ese día.',
      'Para pagos cuyo monto varía en bolívares, deja el registro automático desactivado y confírmalo con «Registrar ahora».',
    ],
    tip: 'Si agregas el dominio del servicio (como netflix.com o cantv.com.ve), Marea muestra su logotipo.',
    keywords: ['recurrentes', 'suscripciones', 'servicios', 'automatico', 'frecuencia'],
  },
  {
    id: 'shopping',
    path: '/shopping',
    title: 'Cómo usar Lista de compras',
    summary:
      'Calcula el total de tu mercado en tiempo real mientras caminas por los pasillos y registra la compra como gasto.',
    steps: [
      'Crea una lista con su moneda y un presupuesto opcional para no pasarte en caja.',
      'Agrega productos escribiendo o tocando el micrófono (ej. «2 kilos de harina pan a 1,40»).',
      'Marca lo que metes al carrito y al pagar toca «Registrar compra» para descontarlo de tu cuenta.',
    ],
    tip: 'Puedes ver el equivalente en bolívares y dólares de cada lista al instante.',
    keywords: ['compras', 'mercado', 'carrito', 'lista', 'rial', 'supermercado', 'voz'],
  },
  {
    id: 'categories',
    path: '/categories',
    title: 'Cómo usar Categorías',
    summary: 'Personaliza las etiquetas, colores e iconos vectoriales de tus ingresos y gastos.',
    steps: [
      'Alterna entre categorías de Gasto e Ingreso para revisar las existentes.',
      'Crea nuevas categorías con más de 130 iconos vectoriales y colores propios.',
      'Si eliminas una categoría en uso, Marea reasigna automáticamente sus movimientos a «Otros» para no perder datos.',
    ],
    tip: 'Los nombres claros de categorías ayudan también a que el dictado por voz clasifique tus gastos mejor.',
    keywords: ['categorias', 'iconos', 'etiquetas', 'colores'],
  },
  {
    id: 'settings',
    path: '/settings',
    title: 'Cómo usar Ajustes',
    summary:
      'Configura tasas de cambio, moneda base, apariencia oscura, privacidad, sincronización en la nube y respaldos.',
    steps: [
      'Actualiza las tasas BCV y USDT paralelo con un toque o ajusta una tasa manual tocando su valor.',
      'Activa el tema oscuro o «Ocultar montos» cuando revises tus cuentas frente a otras personas.',
      'Exporta un respaldo JSON periódicamente si usas Marea en modo local sin cuenta.',
    ],
    tip: 'También puedes restaurar las guías de todas las secciones o abrir el Manual desde esta pantalla.',
    keywords: ['ajustes', 'tasas', 'bcv', 'usdt', 'tema', 'oscuro', 'respaldo', 'json', 'nube'],
  },
  {
    id: 'guide',
    path: '/guide',
    title: 'Manual completo de Marea',
    summary:
      'Consulta cualquier flujo paso a paso, repasa los comandos de dictado por voz y reinicia el recorrido de bienvenida.',
    steps: [
      'Usa el buscador superior para encontrar rápido cómo hacer cualquier tarea (Cashea, tasas, voz, respaldos).',
      'Toca «Iniciar recorrido de bienvenida» si quieres repasar la guía guiada desde el inicio.',
      'Usa «Mostrar guías en cada sección» para volver a ver los consejos rápidos al entrar a cada módulo.',
    ],
    tip: 'Puedes abrir el botón de ayuda (?) en la barra superior desde cualquier sección para ver su guía al instante.',
    keywords: ['manual', 'guia', 'ayuda', 'tutorial', 'recorrido', 'atajos'],
  },
  {
    id: 'changelog',
    path: '/changelog',
    title: 'Novedades de Marea',
    summary: 'Consulta las mejoras, correcciones y nuevas funciones agregadas en cada versión.',
    steps: ['Filtra por «Todo», «Nuevo», «Mejoras» o «Correcciones» según lo que quieras revisar.'],
    tip: 'Marea está en fase beta activa y recibe mejoras continuas sin afectar tus datos guardados.',
    keywords: ['novedades', 'changelog', 'versiones', 'actualizaciones'],
  },
  {
    id: 'support',
    path: '/support',
    title: 'Centro de soporte',
    summary:
      'Resuelve dudas frecuentes, copia un diagnóstico técnico seguro y accede a los canales de contacto.',
    steps: [
      'Revisa las preguntas frecuentes para dudas rápidas sobre tasas, PWA o respaldos.',
      'Copia el resumen técnico (sin saldos ni datos privados) si necesitas reportar un problema.',
    ],
    tip: 'Si buscas explicaciones paso a paso de cada pantalla, entra en Manual y guía.',
    keywords: ['soporte', 'faq', 'preguntas', 'diagnostico', 'contacto'],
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

export function loadDismissedSectionGuides(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_GUIDES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveDismissedSectionGuides(ids: string[]): void {
  try {
    localStorage.setItem(DISMISSED_GUIDES_KEY, JSON.stringify(ids));
  } catch {
    // ignorar almacenamiento bloqueado
  }
}
