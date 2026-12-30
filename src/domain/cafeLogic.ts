import type {
  CartItem,
  DynamicPickupSlot,
  EwalletProvider,
  ItemCustomization,
  MenuItem,
  Order,
  OrderLineItem,
  OrderStatus,
  PaymentMethod,
  PickupType,
  SelectedAddon,
  Voucher,
} from './types';

export const MANUAL_QUEUE_BASELINE_MINUTES = 15;
export const MIN_PICKUP_LEAD_MINUTES = 15;
export const SLOT_INTERVAL_MINUTES = 15;
export const SLOT_CAPACITY = 10;

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function formatTimeFromDate(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}.${mm}`;
}

export function formatMinutesAsTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
  const mm = String(normalized % 60).padStart(2, '0');
  return `${hh}.${mm}`;
}

export function parseTimeToMinutes(raw?: string): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2})[:.](\d{2})$/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (!Number.isInteger(hh) || !Number.isInteger(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return null;
  }
  return hh * 60 + mm;
}

/**
 * Normalizes user-chosen time strings like "12:15" or "12.15" into "12.15".
 * Returns null if empty or invalid.
 */
export function normalizePickupTime(raw?: string): string | null {
  const mins = parseTimeToMinutes(raw);
  if (mins === null) return null;
  return formatMinutesAsTime(mins);
}

export function getBucketStartMinutes(totalMinutes: number): number {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  return Math.floor(normalized / SLOT_INTERVAL_MINUTES) * SLOT_INTERVAL_MINUTES;
}

export function getBucketKeyForTime(rawTime?: string): string | null {
  const mins = parseTimeToMinutes(rawTime);
  if (mins === null) return null;
  return formatMinutesAsTime(getBucketStartMinutes(mins));
}

export function formatOrderCode(sequence: number): string {
  return `A-${String(sequence).padStart(3, '0')}`;
}

export function generatePickupPin(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = 1000 + (Math.abs(hash) % 9000);
  return String(code);
}

export function getVariantBasePrice(item: MenuItem, temperature?: string): number {
  if (temperature && item.variantPrices && item.variantPrices[temperature] !== undefined) {
    return item.variantPrices[temperature];
  }
  return item.price;
}

export function getUnitPriceWithAddons(
  basePrice: number,
  addons?: SelectedAddon[]
): number {
  const addonSum = (addons ?? []).reduce((sum, addon) => sum + addon.price, 0);
  return basePrice + addonSum;
}

export function buildCartItemKey(
  menuItemId: string,
  customization?: ItemCustomization
): string {
  const temp = (customization?.temperature ?? '').trim().toLowerCase();
  const sugar = (customization?.sugarLevel ?? '').trim().toLowerCase();
  const ice = (customization?.iceLevel ?? '').trim().toLowerCase();
  const addonIds = (customization?.addons ?? [])
    .map((a) => a.id)
    .sort()
    .join(',');
  const note = (customization?.note ?? '').trim().toLowerCase();
  return `${menuItemId}|t:${temp}|s:${sugar}|i:${ice}|a:${addonIds}|n:${note}`;
}

export function getDefaultCustomization(item: MenuItem): ItemCustomization {
  const temperature = item.temperatureOptions?.[0];
  const sugarLevel = item.sugarOptions?.[0];
  const iceLevel =
    temperature === 'Iced' && item.iceOptions?.length ? item.iceOptions[0] : undefined;
  return {
    temperature,
    sugarLevel,
    iceLevel,
    addons: [],
    note: '',
  };
}

export function formatCustomizationSummary(item: ItemCustomization): string {
  const parts: string[] = [];
  if (item.temperature) parts.push(item.temperature);
  if (item.sugarLevel) parts.push(item.sugarLevel);
  if (item.iceLevel && item.temperature === 'Iced') parts.push(item.iceLevel);
  if (item.addons && item.addons.length > 0) {
    parts.push(`+ ${item.addons.map((a) => a.name).join(', ')}`);
  }
  if (item.note && item.note.trim().length > 0) {
    parts.push(`"${item.note.trim()}"`);
  }
  return parts.join(' · ');
}

export function getTotalQtyInCartForProduct(
  cart: CartItem[],
  menuItemId: string
): number {
  return cart
    .filter((entry) => entry.menuItemId === menuItemId)
    .reduce((sum, entry) => sum + entry.quantity, 0);
}

export function calculateCartItemCount(cart: CartItem[]): number {
  return cart.reduce((sum, entry) => sum + entry.quantity, 0);
}

export function calculateCartTotal(cart: CartItem[], menuItems: MenuItem[]): number {
  const map = new Map(menuItems.map((m) => [m.id, m]));
  return cart.reduce((sum, entry) => {
    const product = map.get(entry.menuItemId);
    if (!product) return sum;
    const basePrice = getVariantBasePrice(product, entry.temperature);
    const unitPrice = getUnitPriceWithAddons(basePrice, entry.addons);
    return sum + unitPrice * entry.quantity;
  }, 0);
}

export function addItemToCart(
  cart: CartItem[],
  menuItem: MenuItem,
  customization?: ItemCustomization,
  quantity: number = 1
): { cart: CartItem[]; error?: string } {
  if (!menuItem.isActive) {
    return { cart, error: `${menuItem.name} sedang tidak tersedia.` };
  }
  if (menuItem.stock <= 0) {
    return { cart, error: `${menuItem.name} sedang habis.` };
  }

  const totalExisting = getTotalQtyInCartForProduct(cart, menuItem.id);
  const addQty = Math.max(1, quantity);
  if (totalExisting + addQty > menuItem.stock) {
    return {
      cart,
      error: `Stok ${menuItem.name} tersisa ${menuItem.stock} porsi.`,
    };
  }

  const merged: ItemCustomization = {
    temperature: customization?.temperature ?? menuItem.temperatureOptions?.[0],
    sugarLevel: customization?.sugarLevel ?? menuItem.sugarOptions?.[0],
    iceLevel:
      (customization?.temperature ?? menuItem.temperatureOptions?.[0]) === 'Iced'
        ? customization?.iceLevel ?? menuItem.iceOptions?.[0]
        : undefined,
    addons: customization?.addons ? [...customization.addons] : [],
    note: customization?.note?.trim() ?? '',
  };

  const key = buildCartItemKey(menuItem.id, merged);
  const idx = cart.findIndex((entry) => entry.key === key);

  if (idx >= 0) {
    const next = cart.map((entry, i) =>
      i === idx ? { ...entry, quantity: entry.quantity + addQty } : entry
    );
    return { cart: next };
  }

  return {
    cart: [
      ...cart,
      {
        key,
        menuItemId: menuItem.id,
        quantity: addQty,
        ...merged,
      },
    ],
  };
}

export function updateCartItemQuantity(
  cart: CartItem[],
  itemKey: string,
  delta: number,
  menuItems: MenuItem[]
): { cart: CartItem[]; error?: string } {
  const target = cart.find((entry) => entry.key === itemKey);
  if (!target) return { cart };

  const nextQty = target.quantity + delta;
  if (nextQty <= 0) {
    return { cart: cart.filter((entry) => entry.key !== itemKey) };
  }

  const product = menuItems.find((m) => m.id === target.menuItemId);
  if (!product) {
    return { cart: cart.filter((entry) => entry.key !== itemKey) };
  }

  if (delta > 0) {
    const currentTotal = getTotalQtyInCartForProduct(cart, product.id);
    if (currentTotal + delta > product.stock) {
      return {
        cart,
        error: `Stok ${product.name} tersisa ${product.stock} porsi.`,
      };
    }
  }

  return {
    cart: cart.map((entry) =>
      entry.key === itemKey ? { ...entry, quantity: nextQty } : entry
    ),
  };
}

export function reconcileCartWithMenu(
  cart: CartItem[],
  menuItems: MenuItem[]
): CartItem[] {
  const map = new Map(menuItems.map((m) => [m.id, m]));
  const usedByProduct = new Map<string, number>();
  const result: CartItem[] = [];

  for (const entry of cart) {
    const product = map.get(entry.menuItemId);
    if (!product || !product.isActive || product.stock <= 0) continue;
    const already = usedByProduct.get(product.id) ?? 0;
    const available = product.stock - already;
    if (available <= 0) continue;
    const clampedQty = Math.min(entry.quantity, available);
    usedByProduct.set(product.id, already + clampedQty);
    result.push({ ...entry, quantity: clampedQty });
  }

  return result;
}

export function evaluateVoucher(
  rawCode: string,
  subtotal: number,
  vouchers: Voucher[]
): { valid: boolean; discount: number; voucher?: Voucher; error?: string } {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) return { valid: false, discount: 0 };

  const voucher = vouchers.find((v) => v.code.toUpperCase() === normalized);
  if (!voucher || !voucher.isActive) {
    return { valid: false, discount: 0, error: 'Kode promo tidak ditemukan atau tidak aktif.' };
  }
  if (subtotal < voucher.minSubtotal) {
    return {
      valid: false,
      discount: 0,
      error: `Minimal belanja ${formatRupiah(voucher.minSubtotal)} untuk kode ${voucher.code}.`,
    };
  }

  const rawDiscount =
    voucher.type === 'percent'
      ? Math.round((subtotal * voucher.value) / 100)
      : voucher.value;
  const capped =
    voucher.maxDiscount !== undefined
      ? Math.min(rawDiscount, voucher.maxDiscount)
      : rawDiscount;

  return {
    valid: true,
    discount: Math.min(subtotal, Math.max(0, capped)),
    voucher,
  };
}

/**
 * Creates initial demo baseline loads anchored to the upcoming 15-minute quota buckets:
 * First bucket (containing now + 15 min) starts at 8/10 (2 remaining) so presenters
 * can demonstrate reaching 10/10 and overflowing to the next 15-minute window.
 */
export function createDefaultSlotBaselineLoads(now: Date = new Date()): Record<string, number> {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const minPickupMinutes = currentMinutes + MIN_PICKUP_LEAD_MINUTES;
  const firstBucketStart = getBucketStartMinutes(minPickupMinutes);

  return {
    [formatMinutesAsTime(firstBucketStart)]: 8,
    [formatMinutesAsTime(firstBucketStart + SLOT_INTERVAL_MINUTES)]: 3,
    [formatMinutesAsTime(firstBucketStart + SLOT_INTERVAL_MINUTES * 2)]: 1,
  };
}

/**
 * Generates upcoming 15-minute quota windows starting from the bucket containing (now + 15 min).
 * Example: at 21.31, min pickup is 21.46 -> first bucket is 21.45 - 21.59 (earliest pick 21.46),
 * next bucket is 22.00 - 22.14 (earliest pick 22.00), each capped at 10 orders.
 */
export function generateUpcomingPickupSlots(
  orders: Order[],
  now: Date = new Date(),
  count: number = 8,
  slotBaselineLoads?: Record<string, number>
): DynamicPickupSlot[] {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const minPickupMinutes = currentMinutes + MIN_PICKUP_LEAD_MINUTES;
  const firstBucketStart = getBucketStartMinutes(minPickupMinutes);

  const activeOrders = orders.filter(
    (o) => o.status !== 'Dibatalkan' && o.status !== 'Selesai'
  );

  // Check if any persisted baseline matches the current upcoming window; if not, seed the current window
  const windowKeys: string[] = [];
  for (let i = 0; i < count; i++) {
    windowKeys.push(formatMinutesAsTime(firstBucketStart + i * SLOT_INTERVAL_MINUTES));
  }
  const hasMatchingBaseline =
    slotBaselineLoads &&
    windowKeys.some((key) => (slotBaselineLoads[key] ?? 0) > 0);
  const effectiveBaselines = hasMatchingBaseline
    ? slotBaselineLoads!
    : createDefaultSlotBaselineLoads(now);

  const slots: DynamicPickupSlot[] = [];
  for (let i = 0; i < count; i++) {
    const bucketStart = firstBucketStart + i * SLOT_INTERVAL_MINUTES;
    const bucketEnd = bucketStart + SLOT_INTERVAL_MINUTES - 1;
    const bucketKey = formatMinutesAsTime(bucketStart);
    const endLabel = formatMinutesAsTime(bucketEnd);

    // For the first bucket, earliest selectable minute is exact (now + 15m), e.g., 21.46 inside 21.45-21.59
    const earliestMins = i === 0 ? Math.max(bucketStart, minPickupMinutes) : bucketStart;
    const timeLabel = formatMinutesAsTime(earliestMins);

    const onlineUsed = activeOrders.filter(
      (o) => getBucketKeyForTime(o.pickupTime) === bucketKey
    ).length;
    const baselineUsed = effectiveBaselines[bucketKey] ?? 0;
    const used = Math.min(SLOT_CAPACITY, onlineUsed + baselineUsed);
    const remaining = Math.max(0, SLOT_CAPACITY - used);

    slots.push({
      id: `slot-${bucketKey.replace('.', '')}`,
      bucketKey,
      startLabel: bucketKey,
      endLabel,
      rangeLabel: `${bucketKey} – ${endLabel}`,
      timeLabel,
      minutesFromMidnight: earliestMins % 1440,
      offsetMinutes: earliestMins - currentMinutes,
      capacity: SLOT_CAPACITY,
      baselineUsed,
      onlineUsed,
      used,
      remaining,
      isFull: remaining === 0,
    });
  }
  return slots;
}

export interface PickupTimeValidationResult {
  valid: boolean;
  normalizedTime?: string;
  slot?: DynamicPickupSlot;
  earliestValidTime: string;
  error?: string;
}

/**
 * Validates any free-form pickup time chosen by the customer (e.g. "21:46" or "21.46"):
 * 1. Must be at least 15 minutes after `now`.
 * 2. Its 15-minute quota bucket must have < 10 active orders; if full, directs customer
 *    to the next available 15-minute window.
 */
export function validateChosenPickupTime(
  rawTime: string,
  orders: Order[],
  now: Date = new Date(),
  slotBaselineLoads?: Record<string, number>
): PickupTimeValidationResult {
  const slots = generateUpcomingPickupSlots(orders, now, 12, slotBaselineLoads);
  const firstAvailable = slots.find((s) => !s.isFull) ?? slots[0];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const minPickupLabel = formatMinutesAsTime(currentMinutes + MIN_PICKUP_LEAD_MINUTES);
  const earliestValidTime = firstAvailable?.timeLabel ?? minPickupLabel;

  const chosenMins = parseTimeToMinutes(rawTime);
  if (chosenMins === null) {
    return {
      valid: false,
      earliestValidTime,
      error: 'Silakan pilih waktu pengambilan terlebih dahulu.',
    };
  }

  // Compute forward minute difference from now (handles midnight wrap cleanly)
  const diffFromNow = (chosenMins - currentMinutes + 1440) % 1440;
  // Treat differences > 12 hours as past times (e.g. user typed earlier clock time today)
  if (diffFromNow < MIN_PICKUP_LEAD_MINUTES || diffFromNow > 12 * 60) {
    return {
      valid: false,
      earliestValidTime,
      error: `Waktu pengambilan minimal ${MIN_PICKUP_LEAD_MINUTES} menit dari sekarang (paling cepat pukul ${minPickupLabel} WIB).`,
    };
  }

  const normalizedTime = formatMinutesAsTime(chosenMins);
  const bucketKey = formatMinutesAsTime(getBucketStartMinutes(chosenMins));

  // Check if chosen time falls in one of the upcoming monitored buckets
  const matchedSlot = slots.find((s) => s.bucketKey === bucketKey);
  if (matchedSlot) {
    if (matchedSlot.isFull) {
      const nextAvailable =
        slots.find((s) => !s.isFull && s.offsetMinutes > matchedSlot.offsetMinutes) ??
        firstAvailable;
      return {
        valid: false,
        earliestValidTime,
        slot: matchedSlot,
        error: `Kuota rentang ${matchedSlot.rangeLabel} WIB sudah penuh (${SLOT_CAPACITY}/${SLOT_CAPACITY}). Paling cepat bisa diambil pukul ${nextAvailable?.timeLabel ?? earliestValidTime} WIB.`,
      };
    }
    return { valid: true, normalizedTime, slot: matchedSlot, earliestValidTime };
  }

  // If chosen time is > 3 hours ahead (beyond 12 preview slots), still check its 15-min bucket capacity
  const activeInBucket = orders.filter(
    (o) =>
      o.status !== 'Dibatalkan' &&
      o.status !== 'Selesai' &&
      getBucketKeyForTime(o.pickupTime) === bucketKey
  ).length;
  const baseline = slotBaselineLoads?.[bucketKey] ?? 0;
  const used = Math.min(SLOT_CAPACITY, activeInBucket + baseline);
  if (used >= SLOT_CAPACITY) {
    const nextStart = formatMinutesAsTime(getBucketStartMinutes(chosenMins) + SLOT_INTERVAL_MINUTES);
    return {
      valid: false,
      earliestValidTime,
      error: `Kuota rentang ${bucketKey} WIB sudah penuh (${SLOT_CAPACITY}/${SLOT_CAPACITY}). Pilih mulai pukul ${nextStart} WIB.`,
    };
  }

  return { valid: true, normalizedTime, earliestValidTime };
}

/**
 * Checks whether an order marked "Siap diambil" was finished earlier than its scheduled pickup time.
 */
export function getEarlyPickupInfo(
  order: Order,
  now: Date = new Date()
): { isEarly: boolean; minutesEarlier: number } {
  if (order.status !== 'Siap diambil') return { isEarly: false, minutesEarlier: 0 };
  const targetMins = parseTimeToMinutes(order.pickupTime);
  if (targetMins === null) return { isEarly: false, minutesEarlier: 0 };
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const diff = (targetMins - nowMins + 1440) % 1440;
  if (diff >= 1 && diff <= 180) {
    return { isEarly: true, minutesEarlier: diff };
  }
  return { isEarly: false, minutesEarlier: 0 };
}

/**
 * Estimates express online wait time based on active Barista queue and items prep time.
 * Typically 3–7 minutes (significantly faster than 15-minute manual queue observation).
 */
export function estimateExpressWaitMinutes(
  orders: Order[],
  cart: CartItem[] = [],
  menuItems: MenuItem[] = []
): number {
  const activeQueueCount = orders.filter(
    (o) => o.status === 'Diterima' || o.status === 'Diproses'
  ).length;
  const menuMap = new Map(menuItems.map((m) => [m.id, m]));
  const maxItemPrep = cart.reduce((max, c) => {
    const m = menuMap.get(c.menuItemId);
    return Math.max(max, m?.prepMinutes ?? 3);
  }, 3);

  const queueOverhead = Math.min(4, Math.floor(activeQueueCount * 1.1));
  return Math.max(3, Math.min(9, maxItemPrep + queueOverhead));
}

export function getPaymentMethodLabel(
  method: PaymentMethod,
  ewalletProvider?: EwalletProvider
): string {
  switch (method) {
    case 'qris':
      return 'QRIS';
    case 'ewallet':
      return ewalletProvider ? `E-Wallet (${ewalletProvider})` : 'E-Wallet';
  }
}

export function canCancelOrder(status: OrderStatus): boolean {
  return status === 'Diterima';
}

export function summarizeOrderItems(order: Order): string {
  return order.items
    .map((item) => {
      const temp = item.temperature ? ` (${item.temperature})` : '';
      return `${item.quantity}x ${item.name}${temp}`;
    })
    .join(', ');
}

export function buildOrderFromCart(params: {
  cart: CartItem[];
  menuItems: MenuItem[];
  orders: Order[];
  vouchers: Voucher[];
  slotBaselineLoads?: Record<string, number>;
  dailySequence: number;
  customerName: string;
  customerUnit?: string;
  pickupType: PickupType;
  scheduledSlotTime?: string;
  paymentMethod: PaymentMethod;
  ewalletProvider?: EwalletProvider;
  voucherCode?: string;
  orderNote?: string;
  source?: 'online' | 'kasir';
  now?: Date;
}): { order?: Order; updatedMenuItems?: MenuItem[]; error?: string } {
  const {
    cart,
    menuItems,
    orders,
    vouchers,
    slotBaselineLoads,
    dailySequence,
    customerName,
    customerUnit,
    pickupType,
    scheduledSlotTime,
    paymentMethod,
    ewalletProvider,
    voucherCode,
    orderNote,
    source = 'online',
    now = new Date(),
  } = params;

  if (cart.length === 0) {
    return { error: 'Keranjang masih kosong.' };
  }

  const trimmedName = customerName.trim();
  if (trimmedName.length < 2) {
    return { error: 'Masukkan nama pemesan minimal 2 karakter.' };
  }

  const menuMap = new Map(menuItems.map((m) => [m.id, m]));
  const totalRequestedByProduct = new Map<string, number>();

  for (const entry of cart) {
    const product = menuMap.get(entry.menuItemId);
    if (!product || !product.isActive) {
      return { error: 'Ada menu yang tidak lagi tersedia di keranjang.' };
    }
    const prev = totalRequestedByProduct.get(product.id) ?? 0;
    const next = prev + entry.quantity;
    if (next > product.stock) {
      return { error: `Stok ${product.name} tidak mencukupi (tersisa ${product.stock}).` };
    }
    totalRequestedByProduct.set(product.id, next);
  }

  const lineItems: OrderLineItem[] = cart.map((entry) => {
    const product = menuMap.get(entry.menuItemId)!;
    const basePrice = getVariantBasePrice(product, entry.temperature);
    const unitPrice = getUnitPriceWithAddons(basePrice, entry.addons);
    return {
      lineKey: entry.key,
      menuItemId: product.id,
      name: product.name,
      category: product.category,
      basePrice,
      price: unitPrice,
      quantity: entry.quantity,
      temperature: entry.temperature,
      sugarLevel: entry.sugarLevel,
      iceLevel: entry.iceLevel,
      addons: entry.addons ? [...entry.addons] : undefined,
      note: entry.note,
    };
  });

  const subtotal = lineItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const voucherResult = voucherCode
    ? evaluateVoucher(voucherCode, subtotal, vouchers)
    : { valid: false, discount: 0 };
  const discount = voucherResult.valid ? voucherResult.discount : 0;
  const total = Math.max(0, subtotal - discount);

  const estimatedWaitMinutes = estimateExpressWaitMinutes(orders, cart, menuItems);
  let pickupTime = formatTimeFromDate(now);

  if (source === 'online') {
    const validation = validateChosenPickupTime(
      scheduledSlotTime ?? '',
      orders,
      now,
      slotBaselineLoads
    );
    if (!validation.valid || !validation.normalizedTime) {
      return { error: validation.error ?? 'Silakan pilih waktu pengambilan yang valid.' };
    }
    pickupTime = validation.normalizedTime;
  }

  const pickupLabel =
    source === 'kasir' ? 'Langsung di Kasir' : `Ambil pukul ${pickupTime} WIB`;

  const code = formatOrderCode(dailySequence);
  const id = `order-${now.getTime()}-${dailySequence}`;
  const timeNow = formatTimeFromDate(now);

  const order: Order = {
    id,
    code,
    pickupPin: generatePickupPin(`${id}-${code}`),
    dailySequence,
    source,
    customerName: trimmedName,
    customerUnit: customerUnit?.trim() || undefined,
    pickupType,
    pickupLabel,
    pickupTime,
    estimatedWaitMinutes,
    items: lineItems,
    subtotal,
    discount,
    voucherCode: voucherResult.valid ? voucherResult.voucher?.code : undefined,
    total,
    paymentMethod,
    ewalletProvider: paymentMethod === 'ewallet' ? ewalletProvider ?? 'GoPay' : undefined,
    paymentStatus: 'Lunas',
    orderNote: orderNote?.trim() || undefined,
    status: 'Diterima',
    history: [
      {
        status: 'Diterima',
        time: timeNow,
        actor: source === 'kasir' ? 'Admin' : 'Sistem',
        note: `Pembayaran ${getPaymentMethodLabel(paymentMethod, ewalletProvider)} terverifikasi otomatis`,
      },
    ],
    createdAt: now.getTime(),
  };

  const updatedMenuItems = menuItems.map((item) => {
    const used = totalRequestedByProduct.get(item.id);
    if (!used) return item;
    return { ...item, stock: Math.max(0, item.stock - used) };
  });

  return { order, updatedMenuItems };
}

export function transitionOrderStatus(params: {
  order: Order;
  nextStatus: OrderStatus;
  actor: 'Sistem' | 'Admin' | 'Barista' | 'Pelanggan';
  timeLabel: string;
  note?: string;
}): Order {
  const { order, nextStatus, actor, timeLabel, note } = params;
  if (order.status === nextStatus) return order;

  let paymentStatus = order.paymentStatus;
  if (nextStatus === 'Dibatalkan' && order.paymentStatus === 'Lunas') {
    paymentStatus = 'Refund';
  }

  return {
    ...order,
    status: nextStatus,
    paymentStatus,
    cancelReason: nextStatus === 'Dibatalkan' ? note ?? order.cancelReason : order.cancelReason,
    history: [
      ...order.history,
      {
        status: nextStatus,
        time: timeLabel,
        actor,
        note,
      },
    ],
  };
}

export interface BaristaBatchItem {
  label: string;
  quantity: number;
}

export function getBaristaBatchSummary(orders: Order[]): BaristaBatchItem[] {
  const counts = new Map<string, number>();
  for (const order of orders) {
    if (order.status !== 'Diterima' && order.status !== 'Diproses') continue;
    for (const item of order.items) {
      const variant = item.temperature ? ` (${item.temperature})` : '';
      const key = `${item.name}${variant}`;
      counts.set(key, (counts.get(key) ?? 0) + item.quantity);
    }
  }
  return [...counts.entries()]
    .map(([label, quantity]) => ({ label, quantity }))
    .sort((a, b) => b.quantity - a.quantity);
}
