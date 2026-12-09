import type {
  CartItem,
  MenuItem,
  Order,
  OrderLineItem,
  OrderStatus,
  PickupSlot,
  ServerClockConfig,
  UserRole,
} from './types';

export const SLOT_INTERVAL_MINUTES = 15;
export const DEFAULT_MIN_LEAD_MINUTES = 15;

export function formatRupiah(amount: number): string {
  const formatted = Math.max(0, Math.round(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp ${formatted}`;
}

export function formatMinutesAsTime(totalMinutes: number): string {
  const normalized = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}.${String(mins).padStart(2, '0')}`;
}

export function formatTimeStamp(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}.${minutes}`;
}

export function formatDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  const base = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  base.setUTCDate(base.getUTCDate() + days);
  const year = base.getUTCFullYear();
  const month = String(base.getUTCMonth() + 1).padStart(2, '0');
  const day = String(base.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface ServerTimeSnapshot {
  date: string;
  minutes: number;
  timeLabel: string;
}

/**
 * Computes current authoritative server time from ServerClockConfig.
 * Uses server clock anchor rather than trusting device time directly.
 */
export function getLiveServerSnapshot(
  clock: ServerClockConfig,
  nowMs: number = Date.now()
): ServerTimeSnapshot {
  const elapsedMinutes = Math.max(0, Math.floor((nowMs - clock.anchorRealMs) / 60_000));
  const rawMinutes = clock.baseMinutes + elapsedMinutes;
  const dayOffset = Math.floor(rawMinutes / 1440);
  const minutes = ((rawMinutes % 1440) + 1440) % 1440;
  const date = dayOffset === 0 ? clock.date : addDaysToDateKey(clock.date, dayOffset);
  return {
    date,
    minutes,
    timeLabel: formatMinutesAsTime(minutes),
  };
}

/**
 * Formats a daily order sequence number into a clean, readable order number:
 * 1 -> "001", 2 -> "002", ..., 999 -> "999", 1000 -> "1000".
 */
export function formatOrderNumber(sequence: number): string {
  const safeSeq = Math.max(1, Math.floor(sequence));
  return String(safeSeq).padStart(3, '0');
}

/**
 * Returns the next unique order sequence for the given server date.
 * Automatically resets to 1 ("001") whenever the server date changes to a new day.
 */
export function getNextDailyOrderSequence(params: {
  orders: Order[];
  orderSequenceDate: string;
  dailyOrderSequence: number;
  serverDate: string;
}): number {
  const { orders, orderSequenceDate, dailyOrderSequence, serverDate } = params;
  const maxExistingForDate = orders.reduce((max, order) => {
    if (order.orderDate !== serverDate) return max;
    return Math.max(max, order.dailySequence || 0);
  }, 0);

  if (orderSequenceDate !== serverDate) {
    return maxExistingForDate + 1;
  }
  return Math.max(dailyOrderSequence, maxExistingForDate) + 1;
}

export function parseSlotMinutes(startTime: string): number {
  const normalized = startTime.replace(':', '.');
  const [hStr, mStr] = normalized.split('.');
  const hours = Number.parseInt(hStr || '0', 10);
  const mins = Number.parseInt(mStr || '0', 10);
  return (Number.isNaN(hours) ? 0 : hours) * 60 + (Number.isNaN(mins) ? 0 : mins);
}

export function isValidSlotInterval(
  startTime: string,
  intervalMinutes: number = SLOT_INTERVAL_MINUTES
): boolean {
  const match = /^(\d{2})[.:](\d{2})$/.exec(startTime.trim());
  if (!match) return false;
  const hours = Number.parseInt(match[1], 10);
  const mins = Number.parseInt(match[2], 10);
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return false;
  return mins % intervalMinutes === 0;
}

export function generateQuarterHourTimeOptions(
  startHour: number = 8,
  endHour: number = 17
): string[] {
  const options: string[] = [];
  for (let h = startHour; h <= endHour; h++) {
    for (let m = 0; m < 60; m += SLOT_INTERVAL_MINUTES) {
      if (h === endHour && m > 0) break;
      options.push(`${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`);
    }
  }
  return options;
}

/**
 * Computes the earliest 15-minute slot boundary >= (serverMinutes + minLeadMinutes).
 * Examples (minLeadMinutes = 15):
 * - 12.00 + 15m = 12.15 -> earliest slot 12.15
 * - 12.10 + 15m = 12.25 -> earliest slot 12.30 (since 12.25 is not a 15-min slot)
 */
export function getEarliestPickupSlotMinutes(
  serverMinutes: number,
  minLeadMinutes: number,
  intervalMinutes: number = SLOT_INTERVAL_MINUTES
): number {
  const safeLead = Math.max(0, Math.round(minLeadMinutes));
  const minRequired = serverMinutes + safeLead;
  return Math.ceil(minRequired / intervalMinutes) * intervalMinutes;
}

export function sortPickupSlots(slots: PickupSlot[]): PickupSlot[] {
  const dateRank = (label: string): number => {
    if (label === 'Hari ini') return 0;
    if (label === 'Besok') return 1;
    return 2;
  };
  return [...slots].sort((a, b) => {
    const rankDiff = dateRank(a.dateLabel) - dateRank(b.dateLabel);
    if (rankDiff !== 0) return rankDiff;
    return parseSlotMinutes(a.startTime) - parseSlotMinutes(b.startTime);
  });
}

/**
 * Active orders count toward pickup slot capacity.
 * Cancelled orders ('Dibatalkan') automatically release the slot.
 */
export function getSlotUsedCount(slot: PickupSlot, orders: Order[]): number {
  const activeOrderCount = orders.filter(
    (order) => order.slotId === slot.id && order.status !== 'Dibatalkan'
  ).length;
  return slot.baseBookings + activeOrderCount;
}

export function getSlotRemaining(slot: PickupSlot, orders: Order[]): number {
  return Math.max(0, slot.capacity - getSlotUsedCount(slot, orders));
}

export function isSlotFull(slot: PickupSlot, orders: Order[]): boolean {
  return getSlotRemaining(slot, orders) <= 0;
}

export interface SlotAvailability {
  used: number;
  remaining: number;
  isFull: boolean;
  isPast: boolean;
  isTooSoon: boolean;
  isSelectable: boolean;
  reason?: 'past' | 'too_soon' | 'full';
  earliestSlotMinutes: number;
  earliestSlotTime: string;
}

export function getSlotAvailability(
  slot: PickupSlot,
  orders: Order[],
  serverMinutes: number,
  minLeadMinutes: number
): SlotAvailability {
  const used = getSlotUsedCount(slot, orders);
  const remaining = Math.max(0, slot.capacity - used);
  const full = remaining <= 0;
  const earliestSlotMinutes = getEarliestPickupSlotMinutes(serverMinutes, minLeadMinutes);
  const earliestSlotTime = formatMinutesAsTime(earliestSlotMinutes);

  const isToday = slot.dateLabel === 'Hari ini';
  const slotMinutes = parseSlotMinutes(slot.startTime);
  const isPast = isToday && slotMinutes < serverMinutes;
  const isTooSoon =
    isToday &&
    !isPast &&
    (earliestSlotMinutes >= 1440 || slotMinutes < earliestSlotMinutes);

  let reason: SlotAvailability['reason'];
  if (isPast) reason = 'past';
  else if (isTooSoon) reason = 'too_soon';
  else if (full) reason = 'full';

  return {
    used,
    remaining,
    isFull: full,
    isPast,
    isTooSoon,
    isSelectable: !isPast && !isTooSoon && !full,
    reason,
    earliestSlotMinutes,
    earliestSlotTime,
  };
}

/**
 * Returns true if the current server time is still earlier than the order's scheduled slot.
 */
export function isBeforeScheduledSlot(order: Order, serverMinutes: number): boolean {
  if (order.slotDateLabel !== 'Hari ini') return true;
  return serverMinutes < parseSlotMinutes(order.slotTime);
}

/**
 * Returns true if the order was marked 'Siap diambil' prior to its scheduled pickup slot.
 */
export function wasMarkedReadyEarly(order: Order): boolean {
  const readyEntry = [...order.history]
    .reverse()
    .find((entry) => entry.status === 'Siap diambil');
  if (!readyEntry) return false;
  if (order.slotDateLabel !== 'Hari ini') return true;
  return parseSlotMinutes(readyEntry.time) < parseSlotMinutes(order.slotTime);
}

/**
 * Slot time is not mandatory for pickup: if Barista or Admin already marked the order
 * 'Siap diambil' before the scheduled slot, the customer is allowed to pick it up immediately.
 */
export function canPickUpEarlyNow(order: Order, serverMinutes: number): boolean {
  if (order.status !== 'Siap diambil') return false;
  return isBeforeScheduledSlot(order, serverMinutes) || wasMarkedReadyEarly(order);
}

export function calculateCartTotal(cart: CartItem[], menuItems: MenuItem[]): number {
  const itemMap = new Map(menuItems.map((m) => [m.id, m]));
  return cart.reduce((sum, entry) => {
    const product = itemMap.get(entry.menuItemId);
    if (!product) return sum;
    return sum + product.price * entry.quantity;
  }, 0);
}

export function calculateCartItemCount(cart: CartItem[]): number {
  return cart.reduce((sum, entry) => sum + entry.quantity, 0);
}

export function addItemToCart(
  cart: CartItem[],
  menuItem: MenuItem
): CartItem[] {
  if (menuItem.stock <= 0) {
    return cart;
  }
  const existing = cart.find((c) => c.menuItemId === menuItem.id);
  if (existing) {
    if (existing.quantity >= menuItem.stock) {
      return cart;
    }
    return cart.map((c) =>
      c.menuItemId === menuItem.id ? { ...c, quantity: c.quantity + 1 } : c
    );
  }
  return [...cart, { menuItemId: menuItem.id, quantity: 1 }];
}

export function updateCartItemQuantity(
  cart: CartItem[],
  menuItemId: string,
  delta: number,
  maxStock: number
): CartItem[] {
  return cart
    .map((c) => {
      if (c.menuItemId !== menuItemId) return c;
      const nextQty = Math.min(maxStock, c.quantity + delta);
      return { ...c, quantity: nextQty };
    })
    .filter((c) => c.quantity > 0);
}

export function canCancelOrder(status: OrderStatus): boolean {
  return status === 'Diterima';
}

export function buildOrderFromCart(params: {
  cart: CartItem[];
  menuItems: MenuItem[];
  slot: PickupSlot;
  orders: Order[];
  customerName: string;
  customerEmail: string;
  orderSequenceDate: string;
  dailyOrderSequence: number;
  serverDate: string;
  serverMinutes: number;
  minLeadMinutes: number;
  nowMs?: number;
}): {
  order?: Order;
  nextDailySequence?: number;
  sequenceDate?: string;
  error?: string;
} {
  const {
    cart,
    menuItems,
    slot,
    orders,
    customerName,
    customerEmail,
    orderSequenceDate,
    dailyOrderSequence,
    serverDate,
    serverMinutes,
    minLeadMinutes,
    nowMs = Date.now(),
  } = params;

  if (cart.length === 0) {
    return { error: 'Keranjang masih kosong.' };
  }

  // Re-validate pickup slot against authoritative server clock at confirmation time
  const availability = getSlotAvailability(slot, orders, serverMinutes, minLeadMinutes);
  const serverTimeLabel = formatMinutesAsTime(serverMinutes);

  if (availability.isPast) {
    return {
      error: `Slot pukul ${slot.startTime} sudah lewat menurut jam server (${serverTimeLabel}). Pilih slot mulai pukul ${availability.earliestSlotTime}.`,
    };
  }

  if (availability.isTooSoon) {
    if (availability.earliestSlotMinutes >= 1440) {
      return {
        error: `Menurut jam server (${serverTimeLabel}), jadwal hari ini sudah tidak memenuhi jeda minimal ${minLeadMinutes} menit. Pilih slot untuk Besok.`,
      };
    }
    return {
      error: `Slot pukul ${slot.startTime} tidak memenuhi jeda minimal ${minLeadMinutes} menit berdasarkan jam server (${serverTimeLabel}). Pilih slot paling cepat pukul ${availability.earliestSlotTime}.`,
    };
  }

  if (availability.isFull) {
    return { error: `Slot pukul ${slot.startTime} sudah penuh. Pilih slot lain.` };
  }

  const itemMap = new Map(menuItems.map((m) => [m.id, m]));
  const lineItems: OrderLineItem[] = [];

  for (const entry of cart) {
    const product = itemMap.get(entry.menuItemId);
    if (!product || product.stock <= 0) {
      return {
        error: `${product?.name ?? 'Menu'} sedang habis. Perbarui keranjang kamu.`,
      };
    }
    if (entry.quantity > product.stock) {
      return {
        error: `Stok ${product.name} hanya tersisa ${product.stock}.`,
      };
    }
    lineItems.push({
      menuItemId: product.id,
      name: product.name,
      price: product.price,
      quantity: entry.quantity,
    });
  }

  const total = lineItems.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const dailySequence = getNextDailyOrderSequence({
    orders,
    orderSequenceDate,
    dailyOrderSequence,
    serverDate,
  });
  const code = formatOrderNumber(dailySequence);

  const order: Order = {
    id: `order-${serverDate}-${code}-${nowMs}`,
    code,
    orderDate: serverDate,
    dailySequence,
    customerName,
    customerEmail,
    slotId: slot.id,
    slotTime: slot.startTime,
    slotDateLabel: slot.dateLabel,
    items: lineItems,
    total,
    status: 'Diterima',
    history: [{ status: 'Diterima', time: serverTimeLabel, actor: 'Sistem' }],
    createdAt: nowMs,
  };

  return {
    order,
    nextDailySequence: dailySequence,
    sequenceDate: serverDate,
  };
}

export function transitionOrderStatus(
  order: Order,
  nextStatus: OrderStatus,
  actor: 'Admin' | 'Barista' | 'Pelanggan',
  timeStamp: string = formatTimeStamp()
): Order {
  if (order.status === nextStatus) {
    return order;
  }
  if (nextStatus === 'Dibatalkan' && !canCancelOrder(order.status)) {
    return order;
  }
  return {
    ...order,
    status: nextStatus,
    history: [...order.history, { status: nextStatus, time: timeStamp, actor }],
  };
}

export function getBaristaQueues(orders: Order[]): {
  perluDibuat: Order[];
  siapDiambil: Order[];
} {
  const statusWeight: Record<OrderStatus, number> = {
    Diproses: 0,
    Diterima: 1,
    'Siap diambil': 2,
    Selesai: 3,
    Dibatalkan: 4,
  };

  const perluDibuat = orders
    .filter((o) => o.status === 'Diterima' || o.status === 'Diproses')
    .sort((a, b) => {
      const timeDiff = parseSlotMinutes(a.slotTime) - parseSlotMinutes(b.slotTime);
      if (timeDiff !== 0) return timeDiff;
      const statusDiff = statusWeight[a.status] - statusWeight[b.status];
      if (statusDiff !== 0) return statusDiff;
      return a.createdAt - b.createdAt;
    });

  const siapDiambil = orders
    .filter((o) => o.status === 'Siap diambil')
    .sort((a, b) => parseSlotMinutes(a.slotTime) - parseSlotMinutes(b.slotTime));

  return { perluDibuat, siapDiambil };
}

export function summarizeOrderItems(order: Order, includeQty = false): string {
  return order.items
    .map((line) => (includeQty ? `${line.quantity} × ${line.name}` : line.name))
    .join(', ');
}

export function resolveRoleFromEmail(email: string): UserRole {
  const lower = email.trim().toLowerCase();
  if (lower.startsWith('admin')) return 'admin';
  if (lower.startsWith('barista')) return 'barista';
  return 'pelanggan';
}

export function validateAuthInput(params: {
  mode: 'masuk' | 'daftar';
  name?: string;
  email: string;
  password: string;
}): string | null {
  const email = params.email.trim();
  if (params.mode === 'daftar' && (!params.name || params.name.trim().length < 2)) {
    return 'Masukkan nama lengkap minimal 2 karakter.';
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Masukkan alamat email yang valid (contoh: nama@itpln.ac.id).';
  }
  if (params.password.length < 8) {
    return 'Password minimal 8 karakter.';
  }
  return null;
}

export function deriveDisplayNameFromEmail(email: string): string {
  const prefix = email.split('@')[0] || 'Pengguna';
  return prefix
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
