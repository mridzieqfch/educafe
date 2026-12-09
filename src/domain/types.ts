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
  startTime: string; // e.g., "12.00", "12.15"
  capacity: number;
  /**
   * Baseline bookings from other campus orders outside the visible sample list
   * so seeded occupancy matches the concept tables (e.g. 4 dari 8, 6 dari 8, 8 dari 8, 2 dari 8)
   * while still reacting accurately to new or cancelled orders.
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
  code: string; // e.g., "[A]", "[B]", "[C]", "[D]", "[E]"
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

export interface CafeState {
  categories: string[];
  menuItems: MenuItem[];
  slots: PickupSlot[];
  orders: Order[];
  nextOrderIndex: number;
}
