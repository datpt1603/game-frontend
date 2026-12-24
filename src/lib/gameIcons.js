import {
  AlertCircle,
  Coffee,
  Coins,
  Check,
  Egg,
  Gift,
  House,
  Megaphone,
  Play,
  Plus,
  RefreshCw,
  Smartphone,
  Sprout,
  Star,
  Store,
  Ticket,
  Timer,
  Trophy,
  UserRound,
  Users,
  Wallet,
  Warehouse,
  Wheat,
} from "lucide-react";

const DEFAULT_GAME_ICONS = Object.freeze({
  mainCurrency: Coins,
  subCurrency: Sprout,
  building: House,
  farmBg: null,
  avatar: "/images/avatar-farmer.png",
});

const GAME_ICON_MAP = Object.freeze({
  coffee: Object.freeze({
    mainCurrency: Coffee,
    subCurrency: Sprout,
    building: Warehouse,
    farmBg: "/images/coffee-farm-bg.png",
    avatar: "/images/avatar-farmer.png",
  }),
  chicken: Object.freeze({
    mainCurrency: Egg,
    subCurrency: Wheat,
    building: House,
    farmBg: null,
    avatar: "/images/avatar-farmer.png",
  }),
});

export const UI_ICONS = Object.freeze({
  plus: Plus,
  level: Star,
  check: Check,
  harvest: Wheat,
  ad: Play,
  speedup: Timer,
  farm: House,
  shop: Store,
  tasks: Gift,
  friends: Users,
  friend: UserRound,
  withdraw: Wallet,
  exchange: RefreshCw,
  giftCode: Ticket,
  mobile: Smartphone,
  channels: Megaphone,
  trophy: Trophy,
  error: AlertCircle,
});

export function resolveGameIcons(game) {
  const iconKey = game?.theme_config?.icon || game?.slug;
  return GAME_ICON_MAP[iconKey] || DEFAULT_GAME_ICONS;
}
