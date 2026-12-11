import type {
  AuthUser,
  CartItem,
  ItemCustomization,
  MenuItem,
  Order,
  OrderLineItem,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PickupSlot,
  RegisteredAccount,
  SelectedAddon,
  ServerClockConfig,
  StoreStatus,
  UserRole,
  Voucher,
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
 * Generates a deterministic 4-digit pickup verification PIN from seed inputs.
 */
export function generatePickupPin(seedText: string): string {
  let hash = 5381;
  for (let i = 0; i < seedText.length; i++) {
    hash = ((hash << 5) + hash + seedText.charCodeAt(i)) >>> 0;
  }
  const pinNum = 1000 + (hash % 9000);
  return String(pinNum);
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

export function getSlotOnlineOrderCount(slot: PickupSlot, orders: Order[]): number {
  return orders.filter(
    (order) => order.slotId === slot.id && order.status !== 'Dibatalkan'
  ).length;
}

/**
 * Active orders count toward pickup slot capacity.
 * Cancelled orders ('Dibatalkan') automatically release the slot.
 */
export function getSlotUsedCount(slot: PickupSlot, orders: Order[]): number {
  return slot.baseBookings + getSlotOnlineOrderCount(slot, orders);
}

export function getSlotRemaining(slot: PickupSlot, orders: Order[]): number {
  return Math.max(0, slot.capacity - getSlotUsedCount(slot, orders));
}

export function isSlotFull(slot: PickupSlot, orders: Order[]): boolean {
  return getSlotRemaining(slot, orders) <= 0;
}

export interface SlotAvailability {
  onlineCount: number;
  walkInCount: number;
  used: number;
  remaining: number;
  isFull: boolean;
  isClosed: boolean;
  isStoreClosed: boolean;
  isPast: boolean;
  isTooSoon: boolean;
  isSelectable: boolean;
  reason?: 'store_closed' | 'closed' | 'past' | 'too_soon' | 'full';
  earliestSlotMinutes: number;
  earliestSlotTime: string;
}

export function getSlotAvailability(
  slot: PickupSlot,
  orders: Order[],
  serverMinutes: number,
  minLeadMinutes: number,
  storeIsOpen: boolean = true
): SlotAvailability {
  const onlineCount = getSlotOnlineOrderCount(slot, orders);
  const walkInCount = slot.baseBookings;
  const used = onlineCount + walkInCount;
  const remaining = Math.max(0, slot.capacity - used);
  const full = remaining <= 0;
  const closed = Boolean(slot.isClosed);
  const storeClosed = !storeIsOpen;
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
  if (storeClosed) reason = 'store_closed';
  else if (closed) reason = 'closed';
  else if (isPast) reason = 'past';
  else if (isTooSoon) reason = 'too_soon';
  else if (full) reason = 'full';

  return {
    onlineCount,
    walkInCount,
    used,
    remaining,
    isFull: full,
    isClosed: closed,
    isStoreClosed: storeClosed,
    isPast,
    isTooSoon,
    isSelectable: !storeClosed && !closed && !isPast && !isTooSoon && !full,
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

// ---------------------------------------------------------------------------
// Cart & Customization Logic (with Cross-Variant Shared Stock Enforcement)
// ---------------------------------------------------------------------------

export function getDefaultCustomization(menuItem: MenuItem): ItemCustomization {
  return {
    temperature: menuItem.temperatureOptions?.[0],
    sugarLevel: menuItem.sugarOptions?.[0],
    addons: [],
    note: '',
  };
}

export function buildCartItemKey(
  menuItemId: string,
  customization?: ItemCustomization
): string {
  const temp = (customization?.temperature ?? '').trim().toLowerCase();
  const sugar = (customization?.sugarLevel ?? '').trim().toLowerCase();
  const addonIds = (customization?.addons ?? [])
    .map((a) => a.id)
    .sort()
    .join(',');
  const note = (customization?.note ?? '').trim().toLowerCase();
  return `${menuItemId}|t:${temp}|s:${sugar}|a:${addonIds}|n:${note}`;
}

export function getVariantBasePrice(
  product: MenuItem,
  temperature?: string
): number {
  if (temperature && product.variantPrices && product.variantPrices[temperature] !== undefined) {
    return product.variantPrices[temperature];
  }
  return product.price;
}

export function getUnitPriceWithAddons(
  basePrice: number,
  addons?: SelectedAddon[]
): number {
  const addonTotal = (addons ?? []).reduce((sum, a) => sum + Math.max(0, a.price), 0);
  return basePrice + addonTotal;
}

export function formatCustomizationSummary(item: ItemCustomization): string {
  const parts: string[] = [];
  if (item.temperature) parts.push(item.temperature);
  if (item.sugarLevel) parts.push(item.sugarLevel);
  if (item.addons && item.addons.length > 0) {
    parts.push(...item.addons.map((a) => `+${a.name}`));
  }
  return parts.join(' · ');
}

export function getTotalQtyInCartForProduct(cart: CartItem[], menuItemId: string): number {
  return cart.reduce(
    (sum, entry) => (entry.menuItemId === menuItemId ? sum + entry.quantity : sum),
    0
  );
}

export function calculateCartTotal(cart: CartItem[], menuItems: MenuItem[]): number {
  const itemMap = new Map(menuItems.map((m) => [m.id, m]));
  return cart.reduce((sum, entry) => {
    const product = itemMap.get(entry.menuItemId);
    if (!product) return sum;
    const basePrice = getVariantBasePrice(product, entry.temperature);
    const unitPrice = getUnitPriceWithAddons(basePrice, entry.addons);
    return sum + unitPrice * entry.quantity;
  }, 0);
}

export function calculateCartItemCount(cart: CartItem[]): number {
  return cart.reduce((sum, entry) => sum + entry.quantity, 0);
}

export function addItemToCart(
  cart: CartItem[],
  menuItem: MenuItem,
  customization?: ItemCustomization,
  qtyToAdd: number = 1
): CartItem[] {
  if (menuItem.stock <= 0 || menuItem.isActive === false) {
    return cart;
  }
  const safeAdd = Math.max(1, Math.floor(qtyToAdd));
  const currentProductTotal = getTotalQtyInCartForProduct(cart, menuItem.id);
  const availableToAdd = Math.max(0, menuItem.stock - currentProductTotal);
  if (availableToAdd <= 0) {
    return cart;
  }
  const actualAdd = Math.min(safeAdd, availableToAdd);

  const normalized: ItemCustomization = {
    temperature: customization?.temperature ?? menuItem.temperatureOptions?.[0],
    sugarLevel: customization?.sugarLevel ?? menuItem.sugarOptions?.[0],
    addons: customization?.addons ? [...customization.addons] : [],
    note: customization?.note?.trim() || '',
  };

  const key = buildCartItemKey(menuItem.id, normalized);
  const existing = cart.find((c) => c.key === key);
  if (existing) {
    return cart.map((c) =>
      c.key === key ? { ...c, quantity: c.quantity + actualAdd } : c
    );
  }
  return [
    ...cart,
    {
      key,
      menuItemId: menuItem.id,
      quantity: actualAdd,
      ...normalized,
    },
  ];
}

export function updateCartItemQuantity(
  cart: CartItem[],
  cartKeyOrMenuItemId: string,
  delta: number,
  maxStock: number
): CartItem[] {
  const target =
    cart.find((c) => c.key === cartKeyOrMenuItemId) ??
    cart.find((c) => c.menuItemId === cartKeyOrMenuItemId);
  if (!target) return cart;

  const otherQtySameProduct = cart.reduce(
    (sum, entry) =>
      entry.menuItemId === target.menuItemId && entry.key !== target.key
        ? sum + entry.quantity
        : sum,
    0
  );
  const maxAllowedForLine = Math.max(0, maxStock - otherQtySameProduct);

  return cart
    .map((c) => {
      if (c.key !== target.key) return c;
      const nextQty = Math.min(maxAllowedForLine, c.quantity + delta);
      return { ...c, quantity: nextQty };
    })
    .filter((c) => c.quantity > 0);
}

/**
 * Reconciles cart quantities whenever Admin edits stock or deactivates a product,
 * enforcing shared stock across multiple customized lines of the same product.
 */
export function reconcileCartWithMenu(
  cart: CartItem[],
  menuItems: MenuItem[]
): { cart: CartItem[]; changed: boolean } {
  const itemMap = new Map(menuItems.map((m) => [m.id, m]));
  const remainingStock = new Map(
    menuItems.map((m) => [m.id, m.isActive === false ? 0 : Math.max(0, m.stock)])
  );

  let changed = false;
  const nextCart: CartItem[] = [];

  for (const entry of cart) {
    const product = itemMap.get(entry.menuItemId);
    const avail = remainingStock.get(entry.menuItemId) ?? 0;
    if (!product || avail <= 0) {
      changed = true;
      continue;
    }
    const clampedQty = Math.min(entry.quantity, avail);
    if (clampedQty !== entry.quantity) {
      changed = true;
    }
    remainingStock.set(entry.menuItemId, avail - clampedQty);
    nextCart.push(clampedQty === entry.quantity ? entry : { ...entry, quantity: clampedQty });
  }

  return { cart: changed ? nextCart : cart, changed };
}

// ---------------------------------------------------------------------------
// Voucher / Promo Evaluation
// ---------------------------------------------------------------------------

export interface VoucherEvaluation {
  valid: boolean;
  voucher?: Voucher;
  discount: number;
  error?: string;
}

export function evaluateVoucher(
  codeInput: string | undefined,
  subtotal: number,
  vouchers: Voucher[]
): VoucherEvaluation {
  const cleaned = (codeInput ?? '').trim().toUpperCase();
  if (!cleaned) {
    return { valid: false, discount: 0 };
  }
  const voucher = vouchers.find((v) => v.code.toUpperCase() === cleaned);
  if (!voucher) {
    return { valid: false, discount: 0, error: `Kode promo "${cleaned}" tidak ditemukan.` };
  }
  if (!voucher.isActive) {
    return { valid: false, discount: 0, error: `Promo "${voucher.code}" sedang tidak aktif.` };
  }
  if (subtotal < voucher.minSubtotal) {
    return {
      valid: false,
      discount: 0,
      error: `Minimal belanja ${formatRupiah(voucher.minSubtotal)} untuk memakai promo ${voucher.code}.`,
    };
  }
  let rawDiscount =
    voucher.type === 'percent'
      ? Math.round((subtotal * voucher.value) / 100)
      : Math.round(voucher.value);
  if (voucher.maxDiscount && voucher.maxDiscount > 0) {
    rawDiscount = Math.min(rawDiscount, voucher.maxDiscount);
  }
  const discount = Math.max(0, Math.min(subtotal, rawDiscount));
  return { valid: true, voucher, discount };
}

// ---------------------------------------------------------------------------
// Order Creation & Lifecycle State Machine
// ---------------------------------------------------------------------------

export function canCancelOrder(status: OrderStatus): boolean {
  return status === 'Diterima';
}

export function canAdminCancelOrder(status: OrderStatus): boolean {
  return status === 'Diterima' || status === 'Diproses';
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'qris':
      return 'QRIS EduCafe';
    case 'ewallet':
      return 'E-Wallet';
    case 'kasir':
      return 'Bayar di Kasir';
  }
}

export function buildOrderFromCart(params: {
  cart: CartItem[];
  menuItems: MenuItem[];
  slot: PickupSlot;
  orders: Order[];
  customerName: string;
  customerEmail: string;
  customerUnit?: string;
  orderSequenceDate: string;
  dailyOrderSequence: number;
  serverDate: string;
  serverMinutes: number;
  minLeadMinutes: number;
  storeStatus?: StoreStatus;
  paymentMethod?: PaymentMethod;
  voucherCode?: string;
  vouchers?: Voucher[];
  orderNote?: string;
  source?: OrderSource;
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
    customerUnit,
    orderSequenceDate,
    dailyOrderSequence,
    serverDate,
    serverMinutes,
    minLeadMinutes,
    storeStatus,
    paymentMethod = 'qris',
    voucherCode,
    vouchers = [],
    orderNote,
    source = 'online',
    nowMs = Date.now(),
  } = params;

  if (cart.length === 0) {
    return { error: 'Keranjang masih kosong.' };
  }

  const isWalkIn = source === 'kasir';
  const storeIsOpen = storeStatus ? storeStatus.isOpen : true;
  if (!isWalkIn && !storeIsOpen) {
    return {
      error:
        storeStatus?.closedMessage ||
        'EduCafe sedang tutup sementara dan belum menerima pesanan online.',
    };
  }

  const serverTimeLabel = formatMinutesAsTime(serverMinutes);

  // Re-validate pickup slot against authoritative server clock at confirmation time (for online orders)
  if (!isWalkIn) {
    const availability = getSlotAvailability(
      slot,
      orders,
      serverMinutes,
      minLeadMinutes,
      storeIsOpen
    );

    if (availability.isClosed) {
      return {
        error: `Slot pukul ${slot.startTime} sedang ditutup oleh Admin. Pilih slot lain.`,
      };
    }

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
  }

  const itemMap = new Map(menuItems.map((m) => [m.id, m]));
  // Aggregate total requested quantity per menuItemId across customized lines
  const requestedByProduct = new Map<string, number>();
  for (const entry of cart) {
    requestedByProduct.set(
      entry.menuItemId,
      (requestedByProduct.get(entry.menuItemId) ?? 0) + entry.quantity
    );
  }

  for (const [productId, totalQty] of requestedByProduct.entries()) {
    const product = itemMap.get(productId);
    if (!product || product.stock <= 0 || product.isActive === false) {
      return {
        error: `${product?.name ?? 'Menu'} sedang habis atau tidak tersedia. Perbarui keranjang kamu.`,
      };
    }
    if (totalQty > product.stock) {
      return {
        error: `Stok ${product.name} hanya tersisa ${product.stock}.`,
      };
    }
  }

  const lineItems: OrderLineItem[] = cart.map((entry) => {
    const product = itemMap.get(entry.menuItemId)!;
    const basePrice = getVariantBasePrice(product, entry.temperature);
    const unitPrice = getUnitPriceWithAddons(basePrice, entry.addons);
    return {
      lineKey: entry.key || buildCartItemKey(product.id, entry),
      menuItemId: product.id,
      name: product.name,
      basePrice,
      price: unitPrice,
      quantity: entry.quantity,
      temperature: entry.temperature,
      sugarLevel: entry.sugarLevel,
      addons: entry.addons ? [...entry.addons] : [],
      note: entry.note?.trim() || undefined,
    };
  });

  const subtotal = lineItems.reduce((sum, line) => sum + line.price * line.quantity, 0);

  let discount = 0;
  let appliedVoucherCode: string | undefined;
  if (voucherCode && voucherCode.trim()) {
    const evalResult = evaluateVoucher(voucherCode, subtotal, vouchers);
    if (!evalResult.valid) {
      return { error: evalResult.error ?? 'Kode promo tidak valid.' };
    }
    discount = evalResult.discount;
    appliedVoucherCode = evalResult.voucher?.code;
  }

  const total = Math.max(0, subtotal - discount);
  const dailySequence = getNextDailyOrderSequence({
    orders,
    orderSequenceDate,
    dailyOrderSequence,
    serverDate,
  });
  const code = formatOrderNumber(dailySequence);
  const pickupPin = generatePickupPin(`${serverDate}-${code}-${customerEmail}-${nowMs}`);

  const paymentStatus: PaymentStatus =
    paymentMethod === 'kasir' && !isWalkIn ? 'Bayar di Kasir' : 'Lunas';

  const initialActor: 'Sistem' | 'Admin' = isWalkIn ? 'Admin' : 'Sistem';
  const initialNote = isWalkIn
    ? `Pesanan walk-in kasir (${getPaymentMethodLabel(paymentMethod)} · Lunas)`
    : paymentStatus === 'Lunas'
      ? `Pembayaran ${getPaymentMethodLabel(paymentMethod)} terverifikasi`
      : 'Menunggu pembayaran tunai di kasir saat pengambilan';

  const order: Order = {
    id: `order-${serverDate}-${code}-${nowMs}`,
    code,
    pickupPin,
    orderDate: serverDate,
    dailySequence,
    source,
    customerName: customerName.trim() || 'Pelanggan Walk-in',
    customerEmail,
    customerUnit,
    slotId: slot.id,
    slotTime: slot.startTime,
    slotDateLabel: slot.dateLabel,
    items: lineItems,
    subtotal,
    discount,
    voucherCode: appliedVoucherCode,
    total,
    paymentMethod,
    paymentStatus,
    orderNote: orderNote?.trim() || undefined,
    status: 'Diterima',
    history: [
      {
        status: 'Diterima',
        time: serverTimeLabel,
        actor: initialActor,
        note: initialNote,
      },
    ],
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
  timeStamp: string = formatTimeStamp(),
  note?: string
): Order {
  if (order.status === nextStatus) {
    return order;
  }
  // Customer may only cancel while status === 'Diterima'
  if (nextStatus === 'Dibatalkan' && actor === 'Pelanggan' && !canCancelOrder(order.status)) {
    return order;
  }
  // Admin may only cancel while status is 'Diterima' or 'Diproses'
  if (nextStatus === 'Dibatalkan' && actor === 'Admin' && !canAdminCancelOrder(order.status)) {
    return order;
  }
  // Completed or cancelled orders are terminal
  if (order.status === 'Selesai' || order.status === 'Dibatalkan') {
    return order;
  }

  let nextPaymentStatus = order.paymentStatus;
  let cancelReason = order.cancelReason;

  if (nextStatus === 'Dibatalkan') {
    if (order.paymentStatus === 'Lunas') {
      nextPaymentStatus = 'Refund';
    }
    if (note) {
      cancelReason = note;
    }
  } else if (nextStatus === 'Selesai' && order.paymentStatus === 'Bayar di Kasir') {
    nextPaymentStatus = 'Lunas';
  }

  return {
    ...order,
    status: nextStatus,
    paymentStatus: nextPaymentStatus,
    cancelReason,
    history: [
      ...order.history,
      {
        status: nextStatus,
        time: timeStamp,
        actor,
        note,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Barista KDS Queues, Urgency & Batch Aggregator
// ---------------------------------------------------------------------------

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
      const dateDiff =
        (a.slotDateLabel === 'Hari ini' ? 0 : 1) -
        (b.slotDateLabel === 'Hari ini' ? 0 : 1);
      if (dateDiff !== 0) return dateDiff;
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

export type OrderUrgency = 'overdue' | 'urgent' | 'normal';

export function getOrderUrgency(order: Order, serverMinutes: number): OrderUrgency {
  if (order.slotDateLabel !== 'Hari ini') return 'normal';
  const diff = parseSlotMinutes(order.slotTime) - serverMinutes;
  if (diff <= 0) return 'overdue';
  if (diff <= 15) return 'urgent';
  return 'normal';
}

export interface BaristaItemBatchSummary {
  label: string;
  quantity: number;
}

export function getBaristaItemSummary(orders: Order[]): BaristaItemBatchSummary[] {
  const counts = new Map<string, number>();
  for (const order of orders) {
    for (const item of order.items) {
      const label = item.temperature ? `${item.name} (${item.temperature})` : item.name;
      counts.set(label, (counts.get(label) ?? 0) + item.quantity);
    }
  }
  return [...counts.entries()]
    .map(([label, quantity]) => ({ label, quantity }))
    .sort((a, b) => b.quantity - a.quantity || a.label.localeCompare(b.label));
}

export function summarizeOrderItems(order: Order, includeQty = false): string {
  return order.items
    .map((line) => (includeQty ? `${line.quantity} × ${line.name}` : line.name))
    .join(', ');
}

// ---------------------------------------------------------------------------
// Analytics & Reporting Engine (Admin Dashboard)
// ---------------------------------------------------------------------------

export interface DailyAnalyticsSummary {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  grossRevenue: number;
  paidRevenue: number;
  pendingKasirRevenue: number;
  totalDiscountGiven: number;
  averageOrderValue: number;
  averageRating: number | null;
  ratingCount: number;
  paymentBreakdown: {
    qris: { count: number; total: number };
    ewallet: { count: number; total: number };
    kasir: { count: number; total: number };
  };
  topItems: Array<{ name: string; quantity: number; revenue: number }>;
  slotDemand: Array<{ slotLabel: string; used: number; capacity: number; onlineCount: number }>;
}

export function computeDailyAnalytics(
  orders: Order[],
  slots: PickupSlot[]
): DailyAnalyticsSummary {
  const nonCancelled = orders.filter((o) => o.status !== 'Dibatalkan');
  const activeOrders = orders.filter(
    (o) => o.status === 'Diterima' || o.status === 'Diproses' || o.status === 'Siap diambil'
  ).length;
  const completedOrders = orders.filter((o) => o.status === 'Selesai').length;
  const cancelledOrders = orders.filter((o) => o.status === 'Dibatalkan').length;

  let grossRevenue = 0;
  let paidRevenue = 0;
  let pendingKasirRevenue = 0;
  let totalDiscountGiven = 0;

  const paymentBreakdown = {
    qris: { count: 0, total: 0 },
    ewallet: { count: 0, total: 0 },
    kasir: { count: 0, total: 0 },
  };

  const itemStats = new Map<string, { name: string; quantity: number; revenue: number }>();

  for (const order of nonCancelled) {
    grossRevenue += order.total;
    totalDiscountGiven += order.discount || 0;
    if (order.paymentStatus === 'Lunas') {
      paidRevenue += order.total;
    } else if (order.paymentStatus === 'Bayar di Kasir') {
      pendingKasirRevenue += order.total;
    }

    const bucket = paymentBreakdown[order.paymentMethod] ?? paymentBreakdown.qris;
    bucket.count += 1;
    bucket.total += order.total;

    for (const line of order.items) {
      const current = itemStats.get(line.name) ?? {
        name: line.name,
        quantity: 0,
        revenue: 0,
      };
      current.quantity += line.quantity;
      current.revenue += line.price * line.quantity;
      itemStats.set(line.name, current);
    }
  }

  const ratedOrders = orders.filter((o) => Boolean(o.rating));
  const ratingCount = ratedOrders.length;
  const averageRating =
    ratingCount > 0
      ? Number(
          (
            ratedOrders.reduce((sum, o) => sum + (o.rating?.stars ?? 0), 0) / ratingCount
          ).toFixed(1)
        )
      : null;

  const topItems = [...itemStats.values()]
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 6);

  const slotDemand = sortPickupSlots(slots).map((slot) => ({
    slotLabel: `${slot.dateLabel === 'Hari ini' ? '' : `${slot.dateLabel} `}${slot.startTime}`,
    used: getSlotUsedCount(slot, orders),
    capacity: slot.capacity,
    onlineCount: getSlotOnlineOrderCount(slot, orders),
  }));

  return {
    totalOrders: orders.length,
    activeOrders,
    completedOrders,
    cancelledOrders,
    grossRevenue,
    paidRevenue,
    pendingKasirRevenue,
    totalDiscountGiven,
    averageOrderValue:
      nonCancelled.length > 0 ? Math.round(grossRevenue / nonCancelled.length) : 0,
    averageRating,
    ratingCount,
    paymentBreakdown,
    topItems,
    slotDemand,
  };
}

export function exportOrdersToCsv(orders: Order[]): string {
  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'No Order',
    'Tanggal',
    'Sumber',
    'Pelanggan',
    'Email',
    'Slot Pickup',
    'Item',
    'Subtotal',
    'Diskon',
    'Voucher',
    'Total',
    'Metode Bayar',
    'Status Bayar',
    'Status Pesanan',
    'PIN',
  ];

  const rows = orders.map((o) => [
    o.code,
    o.orderDate,
    o.source,
    o.customerName,
    o.customerEmail,
    `${o.slotDateLabel} ${o.slotTime}`,
    summarizeOrderItems(o, true),
    o.subtotal,
    o.discount,
    o.voucherCode ?? '',
    o.total,
    getPaymentMethodLabel(o.paymentMethod),
    o.paymentStatus,
    o.status,
    o.pickupPin,
  ]);

  return [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
}

// ---------------------------------------------------------------------------
// Authentication & Account Registry Logic
// ---------------------------------------------------------------------------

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

export function authenticateAccount(params: {
  email: string;
  password: string;
  accounts: RegisteredAccount[];
}): { user?: AuthUser; error?: string } {
  const validationError = validateAuthInput({
    mode: 'masuk',
    email: params.email,
    password: params.password,
  });
  if (validationError) return { error: validationError };

  const normalizedEmail = params.email.trim().toLowerCase();
  const existing = params.accounts.find(
    (acc) => acc.email.toLowerCase() === normalizedEmail
  );

  if (!existing) {
    return {
      error:
        'Email belum terdaftar. Silakan daftar akun baru, atau gunakan tombol "Coba langsung" di samping tanpa login.',
    };
  }

  if (existing.password !== params.password) {
    return {
      error:
        'Password tidak sesuai. (Untuk akun demo, gunakan password: educafe123 atau klik tombol "Coba langsung".)',
    };
  }

  return {
    user: {
      name: existing.name,
      email: existing.email,
      role: existing.role,
      unitOrNim: existing.unitOrNim,
      phone: existing.phone,
    },
  };
}

export function registerAccount(params: {
  name: string;
  email: string;
  password: string;
  unitOrNim?: string;
  accounts: RegisteredAccount[];
  nowMs?: number;
}): { account?: RegisteredAccount; user?: AuthUser; error?: string } {
  const validationError = validateAuthInput({
    mode: 'daftar',
    name: params.name,
    email: params.email,
    password: params.password,
  });
  if (validationError) return { error: validationError };

  const normalizedEmail = params.email.trim().toLowerCase();
  if (params.accounts.some((acc) => acc.email.toLowerCase() === normalizedEmail)) {
    return {
      error: 'Email sudah terdaftar. Silakan pindah ke tab Masuk.',
    };
  }

  const role = resolveRoleFromEmail(normalizedEmail);
  const account: RegisteredAccount = {
    id: `acc-${params.nowMs ?? Date.now()}`,
    name: params.name.trim(),
    email: normalizedEmail,
    role,
    unitOrNim: params.unitOrNim?.trim() || undefined,
    password: params.password,
    createdAt: params.nowMs ?? Date.now(),
  };

  return {
    account,
    user: {
      name: account.name,
      email: account.email,
      role: account.role,
      unitOrNim: account.unitOrNim,
    },
  };
}
