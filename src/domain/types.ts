export type UserRole = 'pelanggan' | 'admin' | 'barista';

export interface AuthUser {
  name: string;
  email: string;
  role: UserRole;
}

export type OrderStatus =
  | 'Diterima'
  | 'Diproses'
  | 'Siap diambil'
  | 'Selesai'
  | 'Dibatalkan';

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  monogram: string;
}

export interface PickupSlot {
  id: string;
  dateLabel: string; // e.g., "Hari ini", "Besok"
  startTime: string; // 15-minute interval, e.g., "12.00", "12.15"
  capacity: number;
  /**
   * Baseline bookings from other campus orders outside the visible sample list
   * so seeded occupancy matches realistic cafe load while still reacting
   * accurately to new or cancelled orders.
   */
  baseBookings: number;
}

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  time: string; // e.g., "11.58"
  actor: 'Sistem' | 'Admin' | 'Barista' | 'Pelanggan';
}

export interface Order {
  id: string;
  /** Easy-to-read daily order number, e.g. "001", resetting to "001" every day. */
  code: string;
  /** YYYY-MM-DD server date when the order was created. */
  orderDate: string;
  /** Numeric daily sequence starting at 1 each day. */
  dailySequence: number;
  customerName: string;
  customerEmail: string;
  slotId: string;
  slotTime: string;
  slotDateLabel: string;
  items: OrderLineItem[];
  total: number;
  status: OrderStatus;
  history: OrderStatusHistoryEntry[];
  createdAt: number;
}

export interface CartItem {
  menuItemId: string;
  quantity: number;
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
  categories: string[];
  menuItems: MenuItem[];
  slots: PickupSlot[];
  orders: Order[];
  /** Minimum lead time in minutes between order creation and earliest pickup slot (default 15). */
  minLeadMinutes: number;
  /** Server date (YYYY-MM-DD) for which dailyOrderSequence applies. */
  orderSequenceDate: string;
  /** Last issued daily sequence number for orderSequenceDate. */
  dailyOrderSequence: number;
  /** Authoritative simulated server clock. */
  serverClock: ServerClockConfig;
}
