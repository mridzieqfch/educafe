export type StaffRole = 'barista' | 'admin';

export type OrderStatus =
  | 'Diterima'
  | 'Diproses'
  | 'Siap diambil'
  | 'Selesai'
  | 'Dibatalkan';

export type PaymentMethod = 'qris' | 'ewallet';

export type EwalletProvider = 'GoPay' | 'OVO' | 'DANA' | 'ShopeePay';

export type PaymentStatus = 'Lunas' | 'Refund';

export type OrderSource = 'online' | 'kasir';

export type PickupType = 'sekarang' | 'terjadwal';

export interface CustomerProfile {
  name: string;
  unitOrNim: string;
}

export interface MenuAddon {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  variantPrices?: Record<string, number>;
  stock: number;
  description?: string;
  prepMinutes: number;
  isActive: boolean;
  isBestSeller?: boolean;
  isNew?: boolean;
  temperatureOptions?: string[];
  sugarOptions?: string[];
  iceOptions?: string[];
  addons?: MenuAddon[];
}

export interface SelectedAddon {
  id: string;
  name: string;
  price: number;
}

export interface ItemCustomization {
  temperature?: string;
  sugarLevel?: string;
  iceLevel?: string;
  addons?: SelectedAddon[];
  note?: string;
}

export interface CartItem extends ItemCustomization {
  key: string;
  menuItemId: string;
  quantity: number;
}

export interface Voucher {
  code: string;
  title: string;
  description: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  maxDiscount?: number;
  isActive: boolean;
}

export interface DynamicPickupSlot {
  id: string;
  /** Bucket key, e.g. "21.45" */
  bucketKey: string;
  /** Window start label, e.g. "21.45" */
  startLabel: string;
  /** Window end label, e.g. "21.59" */
  endLabel: string;
  /** Human readable range, e.g. "21.45 – 21.59" */
  rangeLabel: string;
  /** Earliest valid pickup time inside this window (e.g. "21.46" for first window, "22.00" for next) */
  timeLabel: string;
  minutesFromMidnight: number;
  offsetMinutes: number; // >= 15
  capacity: number; // 10
  baselineUsed: number;
  onlineUsed: number;
  used: number;
  remaining: number;
  isFull: boolean;
}

export interface OrderLineItem extends ItemCustomization {
  lineKey: string;
  menuItemId: string;
  name: string;
  category: string;
  basePrice: number;
  price: number; // unit price including add-ons
  quantity: number;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  time: string;
  actor: 'Sistem' | 'Admin' | 'Barista' | 'Pelanggan';
  note?: string;
}

export interface OrderRating {
  stars: 1 | 2 | 3 | 4 | 5;
  comment?: string;
  ratedAt: string;
}

export interface Order {
  id: string;
  /** Short readable queue number, e.g. "A-004" */
  code: string;
  /** 4-digit pickup verification PIN */
  pickupPin: string;
  dailySequence: number;
  source: OrderSource;
  customerName: string;
  customerUnit?: string;
  pickupType: PickupType;
  /** e.g. "Secepatnya (~5 mnt)" or "14.30 WIB" */
  pickupLabel: string;
  /** Target slot time string for sorting, e.g. "14.30" */
  pickupTime: string;
  /** Estimated wait minutes when ordered (for FlexSim comparison metrics) */
  estimatedWaitMinutes: number;
  items: OrderLineItem[];
  subtotal: number;
  discount: number;
  voucherCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
  ewalletProvider?: EwalletProvider;
  paymentStatus: PaymentStatus;
  orderNote?: string;
  status: OrderStatus;
  cancelReason?: string;
  rating?: OrderRating;
  history: OrderStatusHistoryEntry[];
  createdAt: number;
}

export interface StoreStatus {
  isOpen: boolean;
  closedMessage: string;
  openHoursLabel: string;
}

export interface CafeState {
  categories: string[];
  menuItems: MenuItem[];
  orders: Order[];
  vouchers: Voucher[];
  storeStatus: StoreStatus;
  dailyOrderSequence: number;
  /** Baseline average waiting time in minutes observed before web ordering (FlexSim study) */
  manualBaselineMinutes: number;
  /** Per-slot initial queue load keyed by HH.MM (e.g. first slot starts at 8/10) */
  slotBaselineLoads: Record<string, number>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
