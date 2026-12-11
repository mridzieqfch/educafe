export type UserRole = 'pelanggan' | 'admin' | 'barista';

export interface AuthUser {
  name: string;
  email: string;
  role: UserRole;
  unitOrNim?: string;
  phone?: string;
}

export interface RegisteredAccount extends AuthUser {
  id: string;
  password: string;
  createdAt: number;
}

export type OrderStatus =
  | 'Diterima'
  | 'Diproses'
  | 'Siap diambil'
  | 'Selesai'
  | 'Dibatalkan';

export type PaymentMethod = 'qris' | 'kasir' | 'ewallet';

export type PaymentStatus = 'Lunas' | 'Bayar di Kasir' | 'Refund';

export type OrderSource = 'online' | 'kasir';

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
  /** Optional per-variant base prices, e.g. { Iced: 17000, Hot: 15000, '1 Liter': 80000 } */
  variantPrices?: Record<string, number>;
  stock: number;
  monogram: string;
  description?: string;
  prepMinutes?: number;
  isActive?: boolean;
  isBestSeller?: boolean;
  isNew?: boolean;
  temperatureOptions?: string[];
  sugarOptions?: string[];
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

export interface PickupSlot {
  id: string;
  dateLabel: string; // e.g., "Hari ini", "Besok"
  startTime: string; // 15-minute interval, e.g., "12.00", "12.15"
  capacity: number;
  /**
   * Offline / walk-in baseline bookings outside the online queue
   * so slot occupancy reflects realistic campus cafe load.
   */
  baseBookings: number;
  /** Admin can temporarily close a slot without deleting it. */
  isClosed?: boolean;
}

export interface OrderLineItem extends ItemCustomization {
  lineKey: string;
  menuItemId: string;
  name: string;
  basePrice: number;
  price: number; // unit price including add-ons
  quantity: number;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  time: string; // e.g., "11.58"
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
  /** Easy-to-read daily order number, e.g. "001", resetting to "001" every day. */
  code: string;
  /** 4-digit pickup verification PIN shown on customer ticket. */
  pickupPin: string;
  /** YYYY-MM-DD server date when the order was created. */
  orderDate: string;
  /** Numeric daily sequence starting at 1 each day. */
  dailySequence: number;
  source: OrderSource;
  customerName: string;
  customerEmail: string;
  customerUnit?: string;
  slotId: string;
  slotTime: string;
  slotDateLabel: string;
  items: OrderLineItem[];
  subtotal: number;
  discount: number;
  voucherCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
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

/**
 * Simulated authoritative server clock used for slot lead-time validation,
 * order timestamps, and daily order-number resets.
 */
export interface ServerClockConfig {
  /** YYYY-MM-DD date on the server. */
  date: string;
  /** Base minutes from midnight (0..1439) at anchorRealMs. */
  baseMinutes: number;
  /** Real epoch ms when baseMinutes was set, so time advances smoothly. */
  anchorRealMs: number;
}

export interface CafeState {
  accounts: RegisteredAccount[];
  categories: string[];
  menuItems: MenuItem[];
  slots: PickupSlot[];
  orders: Order[];
  vouchers: Voucher[];
  storeStatus: StoreStatus;
  /** Minimum lead time in minutes between order creation and earliest pickup slot (default 15). */
  minLeadMinutes: number;
  /** Server date (YYYY-MM-DD) for which dailyOrderSequence applies. */
  orderSequenceDate: string;
  /** Last issued daily sequence number for orderSequenceDate. */
  dailyOrderSequence: number;
  /** Authoritative simulated server clock. */
  serverClock: ServerClockConfig;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
