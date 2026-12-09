import type {
  CartItem,
  MenuItem,
  Order,
  OrderLineItem,
  OrderStatus,
  PickupSlot,
  UserRole,
} from './types';

export function formatRupiah(amount: number): string {
  const formatted = Math.max(0, Math.round(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp ${formatted}`;
}

export function formatTimeStamp(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}.${minutes}`;
}

export function generateOrderCode(index: number): string {
  if (index < 26) {
    return `[${String.fromCharCode(65 + index)}]`;
  }
  return `[#${index + 1}]`;
}

export function parseSlotMinutes(startTime: string): number {
  const normalized = startTime.replace(':', '.');
  const [hStr, mStr] = normalized.split('.');
  const hours = Number.parseInt(hStr || '0', 10);
  const mins = Number.parseInt(mStr || '0', 10);
  return (Number.isNaN(hours) ? 0 : hours) * 60 + (Number.isNaN(mins) ? 0 : mins);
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
  nextOrderIndex: number;
  timeStamp?: string;
}): { order?: Order; error?: string } {
  const {
    cart,
    menuItems,
    slot,
    orders,
    customerName,
    customerEmail,
    nextOrderIndex,
    timeStamp = formatTimeStamp(),
  } = params;

  if (cart.length === 0) {
    return { error: 'Keranjang masih kosong.' };
  }

  if (isSlotFull(slot, orders)) {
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
  const code = generateOrderCode(nextOrderIndex);

  const order: Order = {
    id: `order-${Date.now()}-${nextOrderIndex}`,
    code,
    customerName,
    customerEmail,
    slotId: slot.id,
    slotTime: slot.startTime,
    slotDateLabel: slot.dateLabel,
    items: lineItems,
    total,
    status: 'Diterima',
    history: [{ status: 'Diterima', time: timeStamp, actor: 'Sistem' }],
    createdAt: Date.now(),
  };

  return { order };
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
