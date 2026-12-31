import {
  LayoutDashboardIcon,
  BellIcon,
  UsersIcon,
  FileTextIcon,
  PackageIcon,
  PaletteIcon,
  FactoryIcon,
  WarehouseIcon,
  LayersIcon,
  ShirtIcon,
  TruckIcon,
  ReceiptIcon,
  WalletIcon,
  TrendingUpIcon,
  BarChart3Icon,
  UserCogIcon,
  ShieldCheckIcon,
  StoreIcon,
  BarcodeIcon,
  ScissorsIcon,
  PackageCheckIcon,
  CalendarClockIcon,
  LandmarkIcon,
  CalculatorIcon,
  ClipboardListIcon
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Role } from '../types/api';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: Role[] | 'ALL';
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const zevoraNavGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboardIcon, roles: 'ALL' },
      { to: '/notifications', label: 'Notifications', icon: BellIcon, roles: 'ALL' }
    ]
  },
  {
    label: 'Sales',
    items: [
      { to: '/customers', label: 'Customers', icon: UsersIcon, roles: ['ADMIN', 'SALES', 'ACCOUNTS', 'DELIVERY', 'PRODUCTION'] },
      { to: '/quotations', label: 'Quotations', icon: FileTextIcon, roles: ['ADMIN', 'SALES', 'ACCOUNTS'] },
      { to: '/orders', label: 'Orders', icon: PackageIcon, roles: ['ADMIN', 'SALES', 'PRODUCTION', 'STORE_KEEPER', 'ACCOUNTS', 'DELIVERY'] }
    ]
  },
  {
    label: 'Operations',
    items: [
      { to: '/artwork', label: 'Artwork', icon: PaletteIcon, roles: ['ADMIN', 'SALES', 'PRODUCTION'] },
      { to: '/production', label: 'Production', icon: FactoryIcon, roles: ['ADMIN', 'SALES', 'PRODUCTION'] },
      { to: '/inventory', label: 'Inventory', icon: WarehouseIcon, roles: ['ADMIN', 'STORE_KEEPER', 'SALES', 'PRODUCTION'] },
      { to: '/materials', label: 'Materials', icon: LayersIcon, roles: ['ADMIN', 'STORE_KEEPER', 'ACCOUNTS', 'SALES', 'PRODUCTION'] },
      { to: '/catalog', label: 'Product catalogue', icon: ShirtIcon, roles: 'ALL' },
      { to: '/delivery', label: 'Delivery', icon: TruckIcon, roles: ['ADMIN', 'DELIVERY', 'SALES'] }
    ]
  },
  {
    label: 'Finance',
    items: [
      { to: '/invoices', label: 'Invoices', icon: ReceiptIcon, roles: ['ADMIN', 'ACCOUNTS'] },
      { to: '/bills', label: 'Bills', icon: FileTextIcon, roles: ['ADMIN', 'ACCOUNTS'] },
      { to: '/payments', label: 'Payments', icon: WalletIcon, roles: ['ADMIN', 'ACCOUNTS'] },
      { to: '/profit', label: 'Profit & expenses', icon: TrendingUpIcon, roles: ['ADMIN', 'ACCOUNTS'] },
      { to: '/reports', label: 'Reports', icon: BarChart3Icon, roles: ['ADMIN', 'SALES', 'ACCOUNTS'] }
    ]
  },
  {
    label: 'Administration',
    items: [
      { to: '/users', label: 'Staff & roles', icon: UserCogIcon, roles: ['ADMIN'] },
      { to: '/audit-log', label: 'Audit log', icon: ShieldCheckIcon, roles: ['ADMIN'] }
    ]
  }
];

export const gemoraNavGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/gemora', label: 'Dashboard', icon: LayoutDashboardIcon, roles: 'ALL' },
      { to: '/gemora/notifications', label: 'Notifications', icon: BellIcon, roles: 'ALL' }
    ]
  },
  {
    label: 'Wholesale & Sales',
    items: [
      { to: '/gemora/shops', label: 'Shops', icon: StoreIcon, roles: ['ADMIN', 'SALES', 'SALESMAN', 'ACCOUNTS', 'DELIVERY', 'PRODUCTION', 'STORE_KEEPER'] },
      { to: '/gemora/order-requests', label: 'Order requests', icon: ClipboardListIcon, roles: ['ADMIN', 'SALES', 'SALESMAN', 'PRODUCTION', 'STORE_KEEPER', 'ACCOUNTS', 'DELIVERY'] }
    ]
  },
  {
    label: 'Catalog & Stock',
    items: [
      { to: '/gemora/products', label: 'Products & barcodes', icon: BarcodeIcon, roles: 'ALL' },
      { to: '/gemora/stock', label: 'Stock & cutting', icon: ScissorsIcon, roles: ['ADMIN', 'STORE_KEEPER', 'SALESMAN', 'SALES', 'PRODUCTION', 'PRODUCT_MANAGER', 'ACCOUNTS'] },
      { to: '/gemora/samples', label: 'Samples', icon: PackageCheckIcon, roles: ['ADMIN', 'PRODUCT_MANAGER', 'STORE_KEEPER', 'SALES', 'PRODUCTION', 'DELIVERY'] }
    ]
  },
  {
    label: 'Operations',
    items: [
      { to: '/gemora/suppliers', label: 'Suppliers & supply', icon: CalendarClockIcon, roles: ['ADMIN', 'STORE_KEEPER', 'PRODUCTION', 'ACCOUNTS'] },
      { to: '/gemora/production', label: 'Production', icon: FactoryIcon, roles: ['ADMIN', 'PRODUCTION', 'SALES', 'DELIVERY', 'STORE_KEEPER'] },
      { to: '/gemora/deliveries', label: 'Delivery', icon: TruckIcon, roles: ['ADMIN', 'DELIVERY', 'SALES', 'ACCOUNTS'] }
    ]
  },
  {
    label: 'Finance',
    items: [
      { to: '/gemora/payments', label: 'Payments & stages', icon: WalletIcon, roles: ['ADMIN', 'ACCOUNTS', 'SALES'] },
      { to: '/gemora/cheques', label: 'Cheques', icon: LandmarkIcon, roles: ['ADMIN', 'ACCOUNTS'] },
      { to: '/gemora/costs', label: 'Costs', icon: CalculatorIcon, roles: ['ADMIN', 'ACCOUNTS'] },
      { to: '/gemora/reports', label: 'Reports', icon: BarChart3Icon, roles: ['ADMIN', 'ACCOUNTS'] }
    ]
  },
  {
    label: 'Administration',
    items: [
      { to: '/gemora/users', label: 'Staff & roles', icon: UserCogIcon, roles: ['ADMIN'] },
      { to: '/gemora/audit-log', label: 'Audit log', icon: ShieldCheckIcon, roles: ['ADMIN'] }
    ]
  }
];

export const navGroups = zevoraNavGroups;

export function canAccess(item: NavItem, role?: Role, isSuperuser = false): boolean {
  if (isSuperuser) return true;
  if (item.roles === 'ALL') return true;
  return !!role && item.roles.includes(role);
}
