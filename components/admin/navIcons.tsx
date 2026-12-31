import { createElement } from "react";
import {
  BadgePercent,
  Boxes,
  ClipboardList,
  FileText,
  FolderTree,
  HelpCircle,
  Image as ImageIcon,
  KeyRound,
  Languages,
  LayoutDashboard,
  LayoutTemplate,
  Layers,
  type LucideIcon,
  Mail,
  MessageSquare,
  Newspaper,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tags,
  Trophy,
  Upload,
  UserRound,
  Users,
  Warehouse,
} from "lucide-react";

/** Lucide icon per permission-task code (menu groups and screens). Unknown codes get a neutral sparkle. */
const ICONS: Record<string, LucideIcon> = {
  DASHBOARD: LayoutDashboard,
  USER_MANAGEMENT: ShieldCheck,
  USERS: Users,
  ROLES: KeyRound,
  PERMISSION_TASKS: ClipboardList,
  CATALOG: Package,
  PRODUCTS: Boxes,
  CATEGORIES: FolderTree,
  BRANDS: Tags,
  COLLECTIONS: Layers,
  BEST_SELLERS: Trophy,
  INVENTORY: Warehouse,
  BULK_UPLOAD: Upload,
  SALES: ShoppingBag,
  ORDERS: ShoppingBag,
  CUSTOMERS: UserRound,
  COUPONS: BadgePercent,
  REVIEWS: Star,
  CONTENT: FileText,
  BANNERS: ImageIcon,
  PAGES: Newspaper,
  PAGE_BUILDER: LayoutTemplate,
  FAQS: HelpCircle,
  SITE_SETTINGS: Settings,
  TRANSLATIONS: Languages,
  ENGAGEMENT: Mail,
  NEWSLETTER: Mail,
  CONTACT_INQUIRIES: MessageSquare,
};

export function navIcon(code: string | null | undefined): LucideIcon {
  return (code && ICONS[code.toUpperCase()]) || Sparkles;
}

/** Renders the menu icon for a permission-task code (a stable component, not one created during render). */
export function NavIcon({ code, className }: { code: string | null | undefined; className?: string }) {
  return createElement(navIcon(code), { className, "aria-hidden": true });
}
