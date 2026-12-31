import type {
  GemoraCostCategory,
  GemoraNotificationFilter,
  GemoraProductCategory,
  GemoraProductionStageName,
  GemoraResourceType
} from '../types/gemora';

export const GEMORA_PRODUCT_CATEGORIES: { value: GemoraProductCategory; label: string }[] = [
  { value: 'TSHIRT', label: 'T-shirt' },
  { value: 'SHIRT', label: 'Shirt' },
  { value: 'POLO', label: 'Polo' },
  { value: 'DRESS', label: 'Dress' },
  { value: 'TROUSERS', label: 'Trousers' },
  { value: 'DENIM', label: 'Denim' },
  { value: 'HOODIE', label: 'Hoodie' },
  { value: 'JACKET', label: 'Jacket' },
  { value: 'ACTIVEWEAR', label: 'Activewear' },
  { value: 'KIDS', label: 'Kids' },
  { value: 'OTHER', label: 'Other' }
];

export const GEMORA_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL', '7XL', 'Free'];

export const GEMORA_PRODUCTION_STAGES: { value: GemoraProductionStageName; label: string }[] = [
  { value: 'CUTTING', label: 'Cutting' },
  { value: 'PRINTING', label: 'Printing' },
  { value: 'EMBROIDERY', label: 'Embroidery' },
  { value: 'SEWING', label: 'Sewing' },
  { value: 'FINISHING', label: 'Finishing' },
  { value: 'SEWING_FINISHING', label: 'Sewing & Finishing' },
  { value: 'QUALITY_CHECK', label: 'Quality Check' },
  { value: 'PACKING', label: 'Packing' }
];

export const GEMORA_DEFAULT_PROCESS_ORDER: GemoraProductionStageName[] = [
  'CUTTING',
  'SEWING',
  'FINISHING',
  'QUALITY_CHECK',
  'PACKING'
];

export const GEMORA_ORDER_REQUEST_STATUSES = [
  'PENDING_APPROVAL',
  'APPROVED',
  'IN_PRODUCTION',
  'READY_FOR_DELIVERY',
  'DELIVERY',
  'DELIVERED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED'
];

export const GEMORA_EXTRA_CUTTING_STATUSES = ['AVAILABLE', 'PARTIALLY_USED', 'FULLY_USED', 'SCRAPPED'];

export const GEMORA_SAMPLE_REQUEST_STATUSES = ['REQUESTED', 'APPROVED', 'DELIVERED', 'RETURNED', 'CANCELLED'];

export const GEMORA_RESOURCE_TYPES: { value: GemoraResourceType; label: string }[] = [
  { value: 'FABRIC', label: 'Fabric (kg)' },
  { value: 'ACCESSORY', label: 'Accessory' },
  { value: 'TRIM', label: 'Trim' },
  { value: 'PACKAGING', label: 'Packaging' },
  { value: 'CONSUMABLE', label: 'Consumable' },
  { value: 'OTHER', label: 'Other' }
];

export const GEMORA_SUPPLY_STATUSES = ['SCHEDULED', 'IN_TRANSIT', 'RECEIVED', 'DELAYED', 'CANCELLED'];

export const GEMORA_DELIVERY_STATUSES = ['READY', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const GEMORA_PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'CARD', label: 'Card' },
  { value: 'ONLINE', label: 'Online transfer' }
];

export const GEMORA_CHEQUE_STATUSES = [
  'RECEIVED_OR_ISSUED',
  'POST_DATED_HOLDING',
  'DEPOSITED',
  'AVAILABLE_FOR_CLEARANCE',
  'CLEARED',
  'BOUNCED',
  'CANCELLED'
];

export const GEMORA_COST_CATEGORIES: { value: GemoraCostCategory; label: string; description: string }[] = [
  { value: 'BUSINESS', label: 'Business cost', description: 'Rent, utilities, admin, marketing, salaries' },
  { value: 'RESOURCES', label: 'Resources cost', description: 'Fabric, trims, accessories, packaging' },
  { value: 'PRODUCTION', label: 'Production cost', description: 'Cutting, sewing, finishing, QC, labor' }
];

export const GEMORA_NOTIFICATION_FILTERS: { value: GemoraNotificationFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'payments_incoming', label: 'Payments incoming' },
  { value: 'payments_outgoing', label: 'Payments outgoing' }
];

export const GEMORA_REPORT_PERIODS = [
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'today', label: 'Today' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
  { value: 'this_quarter', label: 'This quarter' },
  { value: 'this_year', label: 'This year' },
  { value: 'all_time', label: 'All time' },
  { value: 'custom', label: 'Custom period' }
];

export const GEMORA_GROWTH_GRANULARITIES = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' }
];
