import {
  Activity,
  AlertTriangle,
  Apple,
  ArrowLeftRight,
  Award,
  Baby,
  Banknote,
  BarChart3,
  Bike,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Bus,
  CakeSlice,
  Camera,
  Car,
  Clapperboard,
  Coffee,
  Coins,
  Compass,
  CreditCard,
  CupSoda,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Fuel,
  Gamepad2,
  Gem,
  Gift,
  Glasses,
  Globe,
  GraduationCap,
  Handshake,
  Heart,
  HeartPulse,
  HelpCircle,
  Home,
  KeyRound,
  Landmark,
  Laptop,
  Layers,
  LifeBuoy,
  Lightbulb,
  Lock,
  type LucideIcon,
  MapPin,
  Mountain,
  Music,
  Package,
  PartyPopper,
  PawPrint,
  PiggyBank,
  Pill,
  Pizza,
  Plane,
  Plug,
  PlusCircle,
  Receipt,
  Repeat,
  Rocket,
  Scissors,
  Shield,
  Ship,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Store,
  Sun,
  Tag,
  Target,
  TrainFront,
  TrendingDown,
  TrendingUp,
  Trophy,
  Tv,
  Umbrella,
  Users,
  Utensils,
  Wallet,
  Watch,
  Wifi,
  Wine,
  Wrench,
} from 'lucide-react';

export interface IconEntry {
  id: string;
  label: string;
  icon: LucideIcon;
  category: IconCategoryId;
}

export type IconCategoryId =
  'food' | 'transport' | 'home' | 'health' | 'shopping' | 'leisure' | 'work' | 'finance';

export const ICON_CATEGORIES: { id: IconCategoryId; label: string }[] = [
  { id: 'food', label: 'Comida' },
  { id: 'transport', label: 'Transporte' },
  { id: 'home', label: 'Hogar' },
  { id: 'health', label: 'Salud' },
  { id: 'shopping', label: 'Compras' },
  { id: 'leisure', label: 'Ocio y familia' },
  { id: 'work', label: 'Trabajo' },
  { id: 'finance', label: 'Finanzas y metas' },
];

export const ICON_ENTRIES: IconEntry[] = [
  // Comida
  { id: 'shopping-cart', label: 'Mercado', icon: ShoppingCart, category: 'food' },
  { id: 'utensils', label: 'Comida', icon: Utensils, category: 'food' },
  { id: 'coffee', label: 'Café', icon: Coffee, category: 'food' },
  { id: 'pizza', label: 'Comida rápida', icon: Pizza, category: 'food' },
  { id: 'cup-soda', label: 'Bebidas', icon: CupSoda, category: 'food' },
  { id: 'wine', label: 'Salidas y bebidas', icon: Wine, category: 'food' },
  { id: 'apple', label: 'Frutas y víveres', icon: Apple, category: 'food' },
  { id: 'cake-slice', label: 'Postres', icon: CakeSlice, category: 'food' },

  // Transporte
  { id: 'car', label: 'Carro', icon: Car, category: 'transport' },
  { id: 'fuel', label: 'Gasolina', icon: Fuel, category: 'transport' },
  { id: 'bus', label: 'Transporte público', icon: Bus, category: 'transport' },
  { id: 'bike', label: 'Bicicleta', icon: Bike, category: 'transport' },
  { id: 'plane', label: 'Vuelos', icon: Plane, category: 'transport' },
  { id: 'train-front', label: 'Tren o metro', icon: TrainFront, category: 'transport' },
  { id: 'ship', label: 'Barco', icon: Ship, category: 'transport' },
  { id: 'map-pin', label: 'Ubicación', icon: MapPin, category: 'transport' },
  { id: 'compass', label: 'Explorar', icon: Compass, category: 'transport' },
  { id: 'mountain', label: 'Viajes', icon: Mountain, category: 'transport' },

  // Hogar
  { id: 'home', label: 'Vivienda', icon: Home, category: 'home' },
  { id: 'lightbulb', label: 'Electricidad y servicios', icon: Lightbulb, category: 'home' },
  { id: 'droplets', label: 'Agua', icon: Droplets, category: 'home' },
  { id: 'wifi', label: 'Internet', icon: Wifi, category: 'home' },
  { id: 'smartphone', label: 'Teléfono', icon: Smartphone, category: 'home' },
  { id: 'tv', label: 'Televisión y streaming', icon: Tv, category: 'home' },
  { id: 'plug', label: 'Energía', icon: Plug, category: 'home' },
  { id: 'wrench', label: 'Reparaciones', icon: Wrench, category: 'home' },
  { id: 'key-round', label: 'Alquiler o llaves', icon: KeyRound, category: 'home' },

  // Salud
  { id: 'stethoscope', label: 'Consulta médica', icon: Stethoscope, category: 'health' },
  { id: 'pill', label: 'Farmacia', icon: Pill, category: 'health' },
  { id: 'heart-pulse', label: 'Salud', icon: HeartPulse, category: 'health' },
  { id: 'dumbbell', label: 'Gimnasio', icon: Dumbbell, category: 'health' },
  { id: 'activity', label: 'Bienestar', icon: Activity, category: 'health' },
  { id: 'smile', label: 'Cuidado personal', icon: Smile, category: 'health' },
  { id: 'sparkles', label: 'Estética', icon: Sparkles, category: 'health' },
  { id: 'brain', label: 'Terapia', icon: Brain, category: 'health' },

  // Compras
  { id: 'shopping-bag', label: 'Compras', icon: ShoppingBag, category: 'shopping' },
  { id: 'shirt', label: 'Ropa', icon: Shirt, category: 'shopping' },
  { id: 'footprints', label: 'Calzado', icon: Footprints, category: 'shopping' },
  { id: 'watch', label: 'Accesorios', icon: Watch, category: 'shopping' },
  { id: 'gem', label: 'Lujo o joyas', icon: Gem, category: 'shopping' },
  { id: 'glasses', label: 'Óptica', icon: Glasses, category: 'shopping' },
  { id: 'scissors', label: 'Barbería o peluquería', icon: Scissors, category: 'shopping' },
  { id: 'tag', label: 'Ventas y etiquetas', icon: Tag, category: 'shopping' },

  // Ocio y familia
  { id: 'book-open', label: 'Educación', icon: BookOpen, category: 'leisure' },
  { id: 'graduation-cap', label: 'Estudios', icon: GraduationCap, category: 'leisure' },
  { id: 'party-popper', label: 'Ocio y eventos', icon: PartyPopper, category: 'leisure' },
  { id: 'clapperboard', label: 'Cine', icon: Clapperboard, category: 'leisure' },
  { id: 'gamepad-2', label: 'Videojuegos', icon: Gamepad2, category: 'leisure' },
  { id: 'music', label: 'Música', icon: Music, category: 'leisure' },
  { id: 'camera', label: 'Fotografía', icon: Camera, category: 'leisure' },
  { id: 'users', label: 'Familia', icon: Users, category: 'leisure' },
  { id: 'baby', label: 'Bebé', icon: Baby, category: 'leisure' },
  { id: 'heart', label: 'Pareja o afecto', icon: Heart, category: 'leisure' },
  { id: 'paw-print', label: 'Mascotas', icon: PawPrint, category: 'leisure' },
  { id: 'umbrella', label: 'Vacaciones', icon: Umbrella, category: 'leisure' },
  { id: 'sun', label: 'Playa y verano', icon: Sun, category: 'leisure' },

  // Trabajo
  { id: 'briefcase', label: 'Salario y empleo', icon: Briefcase, category: 'work' },
  { id: 'laptop', label: 'Freelance y equipo', icon: Laptop, category: 'work' },
  { id: 'globe', label: 'Remesas y exterior', icon: Globe, category: 'work' },
  { id: 'handshake', label: 'Cobros y acuerdos', icon: Handshake, category: 'work' },
  { id: 'store', label: 'Negocio', icon: Store, category: 'work' },
  { id: 'building-2', label: 'Empresa', icon: Building2, category: 'work' },
  { id: 'award', label: 'Reconocimiento', icon: Award, category: 'work' },
  { id: 'gift', label: 'Bonos y regalos', icon: Gift, category: 'work' },
  { id: 'plus-circle', label: 'Otros ingresos', icon: PlusCircle, category: 'work' },

  // Finanzas y metas
  { id: 'wallet', label: 'Billetera', icon: Wallet, category: 'finance' },
  { id: 'credit-card', label: 'Tarjetas y deudas', icon: CreditCard, category: 'finance' },
  { id: 'landmark', label: 'Banco', icon: Landmark, category: 'finance' },
  { id: 'piggy-bank', label: 'Ahorro', icon: PiggyBank, category: 'finance' },
  { id: 'coins', label: 'Monedas', icon: Coins, category: 'finance' },
  { id: 'banknote', label: 'Efectivo', icon: Banknote, category: 'finance' },
  { id: 'trending-up', label: 'Intereses e inversión', icon: TrendingUp, category: 'finance' },
  { id: 'trending-down', label: 'Baja o gasto', icon: TrendingDown, category: 'finance' },
  { id: 'bar-chart-3', label: 'Reportes', icon: BarChart3, category: 'finance' },
  { id: 'receipt', label: 'Recibos', icon: Receipt, category: 'finance' },
  { id: 'target', label: 'Meta', icon: Target, category: 'finance' },
  { id: 'shield', label: 'Fondo de emergencia', icon: Shield, category: 'finance' },
  { id: 'life-buoy', label: 'Respaldo', icon: LifeBuoy, category: 'finance' },
  { id: 'lock', label: 'Reserva', icon: Lock, category: 'finance' },
  { id: 'trophy', label: 'Logro', icon: Trophy, category: 'finance' },
  { id: 'rocket', label: 'Proyecto', icon: Rocket, category: 'finance' },
  { id: 'star', label: 'Favorito', icon: Star, category: 'finance' },
  { id: 'flame', label: 'Prioridad', icon: Flame, category: 'finance' },
  { id: 'layers', label: 'Categorías', icon: Layers, category: 'finance' },
  { id: 'package', label: 'Otros', icon: Package, category: 'finance' },
  { id: 'arrow-left-right', label: 'Transferencia', icon: ArrowLeftRight, category: 'finance' },
  { id: 'repeat', label: 'Recurrente', icon: Repeat, category: 'finance' },
  { id: 'alert-triangle', label: 'Aviso', icon: AlertTriangle, category: 'finance' },
  { id: 'help-circle', label: 'Sin categoría', icon: HelpCircle, category: 'finance' },
];

const ENTRY_BY_ID = new Map(ICON_ENTRIES.map((entry) => [entry.id, entry]));

/** Mapea emojis Unicode heredados de versiones previas a los nuevos iconos vectoriales. */
export const LEGACY_EMOJI_MAP: Record<string, string> = {
  '🛒': 'shopping-cart',
  '🍔': 'utensils',
  '☕': 'coffee',
  '🚗': 'car',
  '⛽': 'fuel',
  '🚌': 'bus',
  '🚲': 'bike',
  '🏠': 'home',
  '💡': 'lightbulb',
  '💧': 'droplets',
  '🌐': 'wifi',
  '📱': 'smartphone',
  '🩺': 'stethoscope',
  '💊': 'pill',
  '📚': 'book-open',
  '🎓': 'graduation-cap',
  '🎉': 'party-popper',
  '🎬': 'clapperboard',
  '🎮': 'gamepad-2',
  '🎵': 'music',
  '🛍️': 'shopping-bag',
  '👕': 'shirt',
  '👟': 'footprints',
  '👨‍👩‍👧': 'users',
  '❤️': 'heart',
  '🐶': 'paw-print',
  '🐱': 'paw-print',
  '💳': 'credit-card',
  '🏦': 'landmark',
  '💰': 'banknote',
  '💸': 'coins',
  '💼': 'briefcase',
  '💻': 'laptop',
  '🌎': 'globe',
  '✈️': 'plane',
  '🏖️': 'umbrella',
  '🏔️': 'mountain',
  '🏷️': 'tag',
  '📈': 'trending-up',
  '📉': 'trending-down',
  '📊': 'bar-chart-3',
  '🎁': 'gift',
  '🤝': 'handshake',
  '🛠️': 'wrench',
  '🏋️': 'dumbbell',
  '🧘': 'smile',
  '🍼': 'baby',
  '🧾': 'receipt',
  '🔒': 'lock',
  '🛡️': 'shield',
  '🛟': 'life-buoy',
  '⭐': 'star',
  '🔥': 'flame',
  '📦': 'package',
  '➕': 'plus-circle',
  '💎': 'gem',
  '🚀': 'rocket',
  '🏆': 'trophy',
  '🎯': 'target',
  '📌': 'map-pin',
  '🗂️': 'layers',
  '🐷': 'piggy-bank',
  '⚠️': 'alert-triangle',
  '🔁': 'repeat',
  '⇄': 'arrow-left-right',
  '🧭': 'compass',
  '❔': 'help-circle',
};

function stripVariationSelectors(value: string): string {
  return value.replace(/\uFE0F/g, '').trim();
}

const STRIPPED_LEGACY_MAP = new Map(
  Object.entries(LEGACY_EMOJI_MAP).map(([emoji, id]) => [stripVariationSelectors(emoji), id]),
);

export function resolveIconName(value: string | undefined | null, fallback = 'package'): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (ENTRY_BY_ID.has(trimmed)) return trimmed;
  const direct = LEGACY_EMOJI_MAP[trimmed];
  if (direct) return direct;
  const stripped = STRIPPED_LEGACY_MAP.get(stripVariationSelectors(trimmed));
  if (stripped) return stripped;
  return fallback;
}

export function getIconEntry(value: string | undefined | null, fallback = 'package'): IconEntry {
  const id = resolveIconName(value, fallback);
  return ENTRY_BY_ID.get(id) ?? ENTRY_BY_ID.get('package')!;
}

/** Opciones visibles en los selectores de categorías y metas (sin iconos puramente internos). */
export const PICKABLE_ICONS = ICON_ENTRIES.filter(
  (entry) =>
    !['arrow-left-right', 'repeat', 'alert-triangle', 'help-circle', 'trending-down'].includes(
      entry.id,
    ),
);
