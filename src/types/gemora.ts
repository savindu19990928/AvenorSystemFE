import type { Money } from './api';

export interface GemoraPaymentStageTemplate {
  stage_name: string;
  percentage: number | string;
  due_date?: string | null;
}

export interface GemoraShopContact {
  id: number;
  shop: number;
  name: string;
  designation?: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  is_primary: boolean;
  notes?: string;
  created_at?: string;
}

export interface GemoraShop {
  id: number;
  shop_code: string;
  shop_name: string;
  owner_name?: string;
  contact_person?: string;
  phone: string;
  secondary_phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  city?: string;
  district?: string;
  postal_code?: string;
  business_registration_no?: string;
  tax_number?: string;
  credit_limit?: Money;
  default_payment_stages?: GemoraPaymentStageTemplate[];
  notes?: string;
  is_active: boolean;
  total_order_value?: Money;
  total_confirmed_paid?: Money;
  total_pending_incoming?: Money;
  outstanding_balance?: Money;
  contacts?: GemoraShopContact[];
  created_at?: string;
  updated_at?: string;
}

export type GemoraProductCategory =
  | 'TSHIRT'
  | 'SHIRT'
  | 'POLO'
  | 'DRESS'
  | 'TROUSERS'
  | 'DENIM'
  | 'HOODIE'
  | 'JACKET'
  | 'ACTIVEWEAR'
  | 'KIDS'
  | 'OTHER';

export interface GemoraStock {
  id: number;
  variant: number;
  variant_sku?: string;
  variant_barcode?: string;
  variant_size?: string;
  variant_color?: string;
  product?: number;
  product_id?: number;
  product_name?: string;
  style_number?: string;
  quantity_on_hand: number;
  reserved_quantity: number;
  available_quantity: number;
  reorder_level: number;
  is_low_stock?: boolean;
  unit_cost?: Money;
  warehouse_location?: string;
  notes?: string;
  updated_at?: string;
}

export interface GemoraProductVariant {
  id: number;
  product: number;
  product_name?: string;
  style_number?: string;
  size: string;
  color: string;
  sku: string;
  barcode: string;
  wholesale_price?: Money | null;
  estimated_unit_cost?: Money | null;
  effective_price?: Money;
  effective_cost?: Money;
  is_active: boolean;
  stock?: GemoraStock | null;
  created_at?: string;
}

export interface GemoraProduct {
  id: number;
  style_number: string;
  name: string;
  category: GemoraProductCategory;
  fabric_details?: string;
  gsm?: string;
  wholesale_price: Money;
  estimated_unit_cost: Money;
  description?: string;
  is_active: boolean;
  has_stock_created?: boolean;
  variants?: GemoraProductVariant[];
  created_at?: string;
  updated_at?: string;
}

export type GemoraReservationStatus = 'RESERVED' | 'ISSUED' | 'RELEASED';

export interface GemoraStockReservation {
  id: number;
  order_request?: number;
  request_number?: string;
  stock?: number;
  variant?: number;
  variant_sku?: string;
  variant_barcode?: string;
  product_name?: string;
  style_number?: string;
  size?: string;
  color?: string;
  quantity: number;
  status: GemoraReservationStatus | string;
  notes?: string;
  created_at?: string;
}

export interface GemoraStockMovement {
  id: number;
  stock?: number;
  variant_sku?: string;
  variant_barcode?: string;
  product_name?: string;
  style_number?: string;
  movement_type: string;
  movement_type_display?: string;
  quantity: number;
  unit_cost?: Money;
  reference?: string;
  order_request?: number | null;
  request_number?: string | null;
  logged_by_name?: string;
  notes?: string;
  timestamp?: string;
  created_at?: string;
}

export type GemoraExtraCuttingStatus = 'AVAILABLE' | 'PARTIALLY_USED' | 'FULLY_USED' | 'SCRAPPED';

export interface GemoraExtraCutting {
  id: number;
  batch_id?: string;
  cutting_batch_id?: string;
  product: number;
  product_name?: string;
  style_number?: string;
  variant?: number | null;
  variant_sku?: string;
  variant_barcode?: string;
  size?: string;
  color?: string;
  stage_completed?: string;
  fabric_resource?: number | null;
  fabric_resource_name?: string;
  source_order_request?: number | null;
  source_request_number?: string | null;
  quantity_cut: number;
  quantity_used?: number;
  quantity_damaged?: number;
  quantity_available: number;
  estimated_cost?: Money;
  status: GemoraExtraCuttingStatus | string;
  notes?: string;
  created_at?: string;
}

export interface GemoraSample {
  id: number;
  sample_code: string;
  product: number;
  product_name?: string;
  style_number?: string;
  variant?: number | null;
  variant_sku?: string;
  variant_barcode?: string;
  size?: string;
  color?: string;
  quantity_created: number;
  quantity_available: number;
  notes?: string;
  created_by_name?: string;
  created_at?: string;
}

export type GemoraSampleRequestStatus = 'REQUESTED' | 'APPROVED' | 'DELIVERED' | 'RETURNED' | 'CANCELLED';

export interface GemoraSampleRequest {
  id: number;
  sample: number;
  sample_code?: string;
  product?: number;
  product_name?: string;
  style_number?: string;
  variant_sku?: string;
  size?: string;
  color?: string;
  shop: number;
  shop_name?: string;
  shop_code?: string;
  quantity: number;
  is_requested: boolean;
  is_delivered: boolean;
  status: GemoraSampleRequestStatus | string;
  requested_at?: string;
  requested_by_name?: string;
  delivered_at?: string | null;
  delivered_by_name?: string;
  received_by_name?: string;
  delivery_notes?: string;
  shop_feedback?: string;
  notes?: string;
  created_at?: string;
}

export interface GemoraSupplier {
  id: number;
  supplier_code?: string;
  name: string;
  contact_person?: string;
  phone?: string;
  secondary_phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  city?: string;
  payment_terms?: string;
  bank_details?: string;
  notes?: string;
  is_active: boolean;
  total_supplied_amount?: Money;
  total_paid_confirmed?: Money;
  total_pending_payable?: Money;
  outstanding_payable?: Money;
  created_at?: string;
}

export type GemoraResourceType = 'FABRIC' | 'ACCESSORY' | 'TRIM' | 'PACKAGING' | 'CONSUMABLE' | 'OTHER';

export interface GemoraResource {
  id: number;
  name: string;
  resource_type: GemoraResourceType;
  resource_type_display?: string;
  unit_of_measurement: string;
  current_stock_quantity: string | number;
  reorder_level: string | number;
  unit_cost: Money;
  is_low_stock?: boolean;
  supplier?: number | null;
  supplier_name?: string;
  notes?: string;
  is_active?: boolean;
  created_at?: string;
}

export type GemoraSupplyStatus = 'SCHEDULED' | 'IN_TRANSIT' | 'RECEIVED' | 'DELAYED' | 'CANCELLED';

export interface GemoraResourceSupply {
  id: number;
  supply_number?: string;
  supplier: number;
  supplier_name?: string;
  resource: number;
  resource_name?: string;
  resource_type?: string;
  unit_of_measurement?: string;
  quantity: string | number;
  unit_cost: Money;
  total_amount: Money;
  paid_amount?: Money;
  balance_amount?: Money;
  expected_supply_date: string;
  actual_supply_date?: string | null;
  payment_due_date?: string | null;
  status: GemoraSupplyStatus | string;
  payment_status?: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | string;
  stock_applied?: boolean;
  reference_number?: string;
  delay_reason?: string;
  notes?: string;
  created_at?: string;
}

export type GemoraOrderRequestStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'IN_PRODUCTION'
  | 'READY_FOR_DELIVERY'
  | 'DELIVERY'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface GemoraOrderRequestItem {
  id?: number;
  product: number;
  product_name?: string;
  style_number?: string;
  variant?: number | null;
  variant_sku?: string;
  variant_barcode?: string;
  size?: string;
  color?: string;
  quantity: number;
  unit_price?: Money;
  total_price?: Money;
  estimated_unit_cost?: Money;
}

export type GemoraPaymentStageStatus = 'PENDING' | 'AWAITING_CONFIRMATION' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';

export interface GemoraPaymentStage {
  id: number;
  order_request: number;
  request_number?: string;
  shop?: number;
  shop_name?: string;
  stage_number: number;
  stage_name: string;
  percentage: string | number;
  expected_amount: Money;
  paid_amount: Money;
  pending_amount?: Money;
  due_date?: string | null;
  status: GemoraPaymentStageStatus | string;
  notes?: string;
}

export type GemoraProductionStageName =
  | 'CUTTING'
  | 'PRINTING'
  | 'EMBROIDERY'
  | 'SEWING'
  | 'FINISHING'
  | 'SEWING_FINISHING'
  | 'QUALITY_CHECK'
  | 'PACKING';

export interface GemoraProductionStage {
  id: number;
  production_job?: number;
  stage_name: GemoraProductionStageName | string;
  stage_name_display?: string;
  sequence_order?: number;
  target_quantity?: number;
  input_quantity?: number;
  completed_quantity: number;
  extra_quantity?: number;
  extra_pieces?: number;
  damaged_quantity?: number;
  damaged_reason?: string;
  quantity_to_inventory?: number;
  quantity_to_next_stage?: number;
  missing_quantity?: number;
  is_missing_restricted?: boolean;
  status: string;
  assigned_staff_name?: string;
  start_time?: string;
  completion_time?: string;
  notes?: string;
}

export interface GemoraProductionJob {
  id: number;
  job_number?: string;
  order_request?: number;
  request_number?: string;
  shop_name?: string;
  status: string;
  stages: GemoraProductionStage[];
  created_at?: string;
}

export interface GemoraDelivery {
  id: number;
  delivery_number: string;
  order_request: number;
  request_number?: string;
  shop?: number;
  shop_name?: string;
  shop_phone?: string;
  delivery_address?: string;
  status: string;
  status_display?: string;
  courier_name?: string;
  tracking_number?: string;
  dispatched_date?: string | null;
  estimated_delivery_date?: string | null;
  actual_delivery_date?: string | null;
  recipient_name?: string;
  delivery_notes?: string;
  created_at?: string;
}

export interface GemoraDeliveryNote {
  document_title?: string;
  delivery_number: string;
  request_number?: string;
  order_id?: string;
  brand?: { name: string; company?: string; positioning?: string };
  shop?: {
    shop_code?: string;
    shop_name?: string;
    contact_person?: string;
    phone?: string;
    address?: string;
    city?: string;
  };
  customer?: {
    company_name?: string;
    contact_person?: string;
    phone?: string;
    delivery_address?: string;
  };
  dispatch_details?: {
    courier_name?: string;
    tracking_number?: string;
    dispatched_date?: string;
    estimated_delivery_date?: string;
    status?: string;
  };
  items?: {
    style_number?: string;
    product_name: string;
    sku?: string;
    barcode?: string;
    size?: string;
    color?: string;
    colour?: string;
    quantity: number;
  }[];
  total_packages_or_pieces?: number;
  total_pieces?: number;
  delivery_notes?: string;
  special_instructions?: string;
  issued_at?: string;
}

export type GemoraPaymentConfirmationStatus = 'PENDING' | 'CONFIRMED' | 'BOUNCED' | 'CANCELLED';

export type GemoraChequeStatus =
  | 'RECEIVED_OR_ISSUED'
  | 'POST_DATED_HOLDING'
  | 'DEPOSITED'
  | 'AVAILABLE_FOR_CLEARANCE'
  | 'CLEARED'
  | 'BOUNCED'
  | 'CANCELLED';

export interface GemoraCheque {
  id: number;
  cheque_record_id?: string;
  direction: 'INCOMING' | 'OUTGOING';
  cheque_number: string;
  bank_name: string;
  branch_name?: string;
  account_holder_name?: string;
  amount: Money;
  issue_date?: string;
  cheque_date?: string;
  available_date: string;
  deposited_date?: string | null;
  cleared_date?: string | null;
  is_post_dated?: boolean;
  status: GemoraChequeStatus | string;
  shop?: number | null;
  shop_name?: string;
  supplier?: number | null;
  supplier_name?: string;
  incoming_payment?: number | null;
  supplier_payment?: number | null;
  notes?: string;
  created_at?: string;
}

export interface GemoraIncomingPayment {
  id: number;
  payment_id?: string;
  order_request: number;
  request_number?: string;
  shop?: number;
  shop_name?: string;
  payment_stage?: number | null;
  stage_name?: string;
  amount: Money;
  payment_method: string;
  reference_number?: string;
  payment_date?: string;
  confirmation_status: GemoraPaymentConfirmationStatus | string;
  is_money_on_account: boolean;
  confirmed_at?: string | null;
  confirmed_by_name?: string;
  bank_account_reference?: string;
  cheque?: number | GemoraCheque | null;
  cheque_details?: Partial<GemoraCheque> | null;
  cheque_number?: string;
  cheque_available_date?: string;
  notes?: string;
  recorded_by_name?: string;
  created_at?: string;
}

export interface GemoraSupplierPayment {
  id: number;
  payment_id?: string;
  supplier: number;
  supplier_name?: string;
  resource_supply?: number | null;
  supply_number?: string;
  amount: Money;
  payment_method: string;
  reference_number?: string;
  payment_date?: string;
  due_date?: string | null;
  confirmation_status: GemoraPaymentConfirmationStatus | string;
  is_money_on_account: boolean;
  confirmed_at?: string | null;
  confirmed_by_name?: string;
  bank_account_reference?: string;
  cheque?: number | GemoraCheque | null;
  cheque_details?: Partial<GemoraCheque> | null;
  cheque_number?: string;
  cheque_available_date?: string;
  notes?: string;
  recorded_by_name?: string;
  created_at?: string;
}

export type GemoraCostCategory = 'BUSINESS' | 'RESOURCES' | 'PRODUCTION';

export interface GemoraCost {
  id: number;
  cost_number?: string;
  cost_category: GemoraCostCategory;
  is_estimated: boolean;
  title: string;
  description?: string;
  amount: Money;
  cost_date: string;
  order_request?: number | null;
  request_number?: string | null;
  production_job?: number | null;
  supplier?: number | null;
  supplier_name?: string | null;
  reference_number?: string;
  notes?: string;
  recorded_by_name?: string;
  created_at?: string;
}

export interface GemoraOrderRequest {
  id: number;
  request_number: string;
  shop: number;
  shop_name?: string;
  shop_code?: string;
  status: GemoraOrderRequestStatus | string;
  expected_delivery_date?: string;
  production_process_order?: string[];
  start_from_stage?: string | null;
  subtotal?: Money;
  discount_amount?: Money;
  tax_amount?: Money;
  delivery_charges?: Money;
  total_amount: Money;
  paid_amount: Money;
  pending_confirmation_amount?: Money;
  balance_amount: Money;
  notes?: string;
  rejection_reason?: string;
  cancellation_reason?: string;
  created_by?: number;
  created_by_name?: string;
  approved_by_name?: string;
  approved_at?: string | null;
  items?: GemoraOrderRequestItem[];
  payment_stages?: GemoraPaymentStage[];
  stock_reservations?: GemoraStockReservation[];
  production_job?: GemoraProductionJob | null;
  deliveries?: GemoraDelivery[];
  incoming_payments?: GemoraIncomingPayment[];
  resource_allocations?: {
    id: number;
    resource?: number;
    resource_name?: string;
    quantity_used: string | number;
    unit_of_measurement?: string;
    cost?: Money;
    notes?: string;
    created_at?: string;
  }[];
  created_at?: string;
  updated_at?: string;
}

export type GemoraNotificationFilter = 'all' | 'payments_incoming' | 'payments_outgoing';

export interface GemoraNotification {
  id: number;
  title: string;
  message: string;
  category?: string;
  alert_type?: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | string;
  reference_id?: string | null;
  order_id?: string | null;
  request_number?: string | null;
  target_role?: string;
  is_read: boolean;
  created_at: string;
}

export interface GemoraAlert {
  type?: string;
  category?: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | string;
  title: string;
  message: string;
  reference_id?: string | null;
  request_number?: string | null;
  due_date?: string | null;
  amount?: Money | null;
  target_role?: string;
}

export interface GemoraAlertsResponse {
  filter?: string;
  total_alerts: number;
  alerts: GemoraAlert[];
}

export interface GemoraReportPeriodFilter {
  period?: string;
  date_from?: string | null;
  date_to?: string | null;
}

export interface GemoraDashboardReport {
  brand?: string;
  period_filter?: GemoraReportPeriodFilter;
  total_shops?: number;
  total_orders?: number;
  total_order_requests?: number;
  total_units?: number;
  arrived_income?: Money;
  total_arrived_income?: Money;
  pending_incoming?: Money;
  total_pending_incoming?: Money;
  outgoing_payments?: Money;
  pending_outgoing?: Money;
  total_pending_outgoing?: Money;
  total_actual_costs?: Money;
  total_estimated_costs?: Money;
  estimated_profit?: Money;
  actual_cash_profit?: Money;
  low_stock_count?: number;
  pending_sample_requests?: number;
  active_deliveries?: number;
  orders_by_status?: Record<string, number>;
  kpis?: Record<string, string | number>;
  [key: string]: unknown;
}

export interface GemoraPaymentsReport {
  brand?: string;
  report_name?: string;
  period_filter?: GemoraReportPeriodFilter;
  summary: {
    arrived_incoming_total: Money;
    pending_incoming_total: Money;
    outgoing_payments_total: Money;
    pending_outgoing_total: Money;
    net_arrived_cash_flow: Money;
    projected_net_cash_flow: Money;
  };
  arrived_incoming_payments?: {
    total_amount: Money;
    count: number;
    by_method?: Record<string, Money>;
    records?: Record<string, unknown>[];
  };
  pending_incoming_payments?: {
    unconfirmed_recorded_payments_total: Money;
    unrecorded_order_balance_total: Money;
    total_pending_incoming: Money;
    unconfirmed_payments?: Record<string, unknown>[];
    unpaid_order_balances?: Record<string, unknown>[];
  };
  outgoing_payments?: {
    confirmed_supplier_payments_total: Money;
    direct_cost_entries_total: Money;
    total_outgoing_payments: Money;
    supplier_payments?: Record<string, unknown>[];
    direct_cost_outflows?: Record<string, unknown>[];
  };
  pending_outgoing_payments?: {
    unconfirmed_supplier_payments_total: Money;
    unrecorded_supply_balance_total: Money;
    total_pending_outgoing: Money;
    unconfirmed_supplier_payments?: Record<string, unknown>[];
    unpaid_supply_balances?: Record<string, unknown>[];
  };
  cheques_summary?: {
    incoming?: Record<string, unknown>;
    outgoing?: Record<string, unknown>;
  };
}

export interface GemoraCostIncomeProfitReport {
  brand?: string;
  report_name?: string;
  period_filter?: GemoraReportPeriodFilter;
  income: {
    estimated_income: Money;
    actual_arrived_income: Money;
    pending_income: Money;
  };
  estimated_costs: {
    business_cost: Money;
    resources_cost: Money;
    production_cost: Money;
    order_items_estimated_cost: Money;
    total_estimated_cost: Money;
  };
  actual_costs: {
    business_cost: Money;
    resources_cost: Money;
    resources_breakdown?: {
      manual_resource_cost_entries?: Money;
      resource_supplies_total?: Money;
    };
    production_cost: Money;
    total_actual_cost: Money;
  };
  variances?: {
    business_cost_variance?: Money;
    resources_cost_variance?: Money;
    production_cost_variance?: Money;
    total_cost_variance?: Money;
  };
  profit: {
    estimated_profit: Money;
    estimated_profit_margin_percent: number;
    actual_accrual_profit: Money;
    actual_accrual_margin_percent: number;
    actual_cash_profit: Money;
    actual_cash_margin_percent: number;
  };
  orders_breakdown?: Record<string, unknown>[];
}

export interface GemoraGrowthReport {
  brand?: string;
  report_name?: string;
  period_filter?: GemoraReportPeriodFilter;
  comparison_period?: GemoraReportPeriodFilter;
  granularity?: string;
  current_period?: Record<string, string | number>;
  previous_period?: Record<string, string | number>;
  growth_percentages?: Record<string, number | null>;
  summary?: Record<string, unknown>;
  time_series?: Record<string, unknown>[];
  top_shops?: Record<string, unknown>[];
  top_products_by_style?: Record<string, unknown>[];
  top_salesmen?: Record<string, unknown>[];
  [key: string]: unknown;
}

export type GemoraGenericReport = Record<string, unknown>;
