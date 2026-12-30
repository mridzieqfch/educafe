import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  addItemToCart,
  buildOrderFromCart,
  canCancelOrder,
  formatTimeFromDate,
  getEarlyPickupInfo,
  reconcileCartWithMenu,
  transitionOrderStatus,
  updateCartItemQuantity,
} from '../domain/cafeLogic';
import { createInitialCafeState, DRINK_ADDONS } from '../domain/seedData';
import { playCafeChime } from '../domain/sound';
import type {
  CafeState,
  CartItem,
  CustomerProfile,
  EwalletProvider,
  ItemCustomization,
  MenuItem,
  Order,
  OrderRating,
  OrderStatus,
  PaymentMethod,
  PickupType,
  StaffRole,
  ToastMessage,
} from '../domain/types';

const STATE_STORAGE_KEY = 'educafe_itpln_state_v7';
const CART_STORAGE_KEY = 'educafe_itpln_cart_v5';
const PROFILE_STORAGE_KEY = 'educafe_itpln_profile_v5';
const MY_ORDERS_STORAGE_KEY = 'educafe_itpln_my_orders_v5';
const SOUND_STORAGE_KEY = 'educafe_itpln_sound_v5';
const STAFF_SESSION_KEY = 'educafe_itpln_staff_session_v6';
const BROADCAST_CHANNEL_NAME = 'educafe_itpln_live_v5';

export const STAFF_PINS: Record<StaffRole, { pin: string; name: string; label: string }> = {
  barista: {
    pin: '1111',
    name: 'Barista EduCafe',
    label: 'Layar Antrean Barista (KDS)',
  },
  admin: {
    pin: '2222',
    name: 'Admin EduCafe',
    label: 'Dashboard Operasional Admin',
  },
};

export interface PlaceOrderInput {
  customerName: string;
  customerUnit?: string;
  pickupTime: string;
  paymentMethod: PaymentMethod;
  ewalletProvider?: EwalletProvider;
  voucherCode?: string;
  orderNote?: string;
}

export interface WalkInOrderInput {
  customerName: string;
  items: CartItem[];
  paymentMethod: PaymentMethod;
  orderNote?: string;
}

export interface NewMenuItemInput {
  name: string;
  category: string;
  price: number;
  stock: number;
  description?: string;
  prepMinutes?: number;
  hasDrinkOptions?: boolean;
}

interface CafeContextValue {
  state: CafeState;
  now: Date;
  staffRole: StaffRole | null;
  loginStaffWithPin: (
    pin: string,
    requiredRole?: StaffRole
  ) => { ok: boolean; role?: StaffRole; error?: string };
  logoutStaff: () => void;
  customerProfile: CustomerProfile;
  updateCustomerProfile: (profile: CustomerProfile) => void;
  cart: CartItem[];
  myOrderIds: string[];
  activeOrderId: string | null;
  setActiveOrderId: (orderId: string | null) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  soundEnabled: boolean;
  toggleSound: () => void;

  // Customer actions
  addToCart: (
    menuItemId: string,
    customization?: ItemCustomization,
    quantity?: number
  ) => { ok: boolean; error?: string };
  updateCartQty: (itemKey: string, delta: number) => void;
  removeCartItem: (itemKey: string) => void;
  clearCart: () => void;
  placeOrder: (input: PlaceOrderInput) => { order?: Order; error?: string };
  cancelMyOrder: (orderId: string) => void;
  reorderFromOrder: (orderId: string) => number;
  rateOrder: (orderId: string, stars: OrderRating['stars'], comment?: string) => void;

  // Barista & Admin order actions
  updateOrderStatus: (
    orderId: string,
    nextStatus: OrderStatus,
    actor: 'Barista' | 'Admin',
    note?: string
  ) => void;
  createWalkInOrder: (input: WalkInOrderInput) => { order?: Order; error?: string };

  // Admin menu, store, promo actions
  adjustMenuStock: (menuItemId: string, delta: number) => void;
  toggleMenuActive: (menuItemId: string) => void;
  addMenuItem: (input: NewMenuItemInput) => { ok: boolean; error?: string };
  toggleStoreOpen: () => void;
  toggleVoucherActive: (code: string) => void;
  resetDemoData: () => void;
}

const CafeContext = createContext<CafeContextValue | null>(null);

function isStaffPortalHash(hash: string): boolean {
  const clean = hash.replace(/^#\/?/, '').toLowerCase().split('?')[0];
  return clean === 'staff' || clean === 'barista' || clean === 'admin';
}

function loadStaffSession(): StaffRole | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.sessionStorage.getItem(STAFF_SESSION_KEY);
    if (saved === 'barista' || saved === 'admin') return saved;
  } catch {
    // ignore
  }
  return null;
}

function loadState(): CafeState {
  if (typeof window === 'undefined') return createInitialCafeState();
  try {
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return createInitialCafeState();
    const parsed = JSON.parse(raw) as Partial<CafeState>;
    if (
      parsed &&
      Array.isArray(parsed.menuItems) &&
      parsed.menuItems.length > 0 &&
      Array.isArray(parsed.orders) &&
      Array.isArray(parsed.vouchers)
    ) {
      const fallback = createInitialCafeState();
      return {
        ...fallback,
        ...parsed,
        storeStatus: {
          ...fallback.storeStatus,
          ...(parsed.storeStatus ?? {}),
        },
      };
    }
  } catch {
    // fallback to fresh state
  }
  return createInitialCafeState();
}

function loadCart(menuItems: MenuItem[]): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    if (Array.isArray(parsed)) {
      return reconcileCartWithMenu(parsed, menuItems);
    }
  } catch {
    // ignore
  }
  return [];
}

function loadProfile(): CustomerProfile {
  if (typeof window === 'undefined') return { name: '', unitOrNim: '' };
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CustomerProfile>;
      return {
        name: typeof parsed.name === 'string' ? parsed.name : '',
        unitOrNim: typeof parsed.unitOrNim === 'string' ? parsed.unitOrNim : '',
      };
    }
  } catch {
    // ignore
  }
  return { name: '', unitOrNim: '' };
}

function loadMyOrderIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MY_ORDERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((id): id is string => typeof id === 'string');
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function loadSoundPref(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function CafeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CafeState>(() => loadState());
  const [now, setNow] = useState<Date>(() => new Date());
  const [staffRole, setStaffRole] = useState<StaffRole | null>(() => loadStaffSession());
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(() => loadProfile());
  const [cart, setCart] = useState<CartItem[]>(() => loadCart(loadState().menuItems));
  const [myOrderIds, setMyOrderIds] = useState<string[]>(() => loadMyOrderIds());
  const [activeOrderId, setActiveOrderId] = useState<string | null>(() => {
    const ids = loadMyOrderIds();
    return ids[0] ?? null;
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundPref());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const staffRoleRef = useRef(staffRole);
  staffRoleRef.current = staffRole;

  const myOrderIdsRef = useRef(myOrderIds);
  myOrderIdsRef.current = myOrderIds;

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  const channelRef = useRef<BroadcastChannel | null>(null);
  const tabIdRef = useRef(`tab-${Math.random().toString(36).slice(2, 9)}`);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // Real-time clock ticker (every 15 seconds)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  // Persist customer local preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(customerProfile));
    } catch {
      // ignore
    }
  }, [customerProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MY_ORDERS_STORAGE_KEY, JSON.stringify(myOrderIds));
    } catch {
      // ignore
    }
  }, [myOrderIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled));
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  // Keep cart valid if menu stock/active changes from Admin tab
  useEffect(() => {
    setCart((prev) => reconcileCartWithMenu(prev, state.menuItems));
  }, [state.menuItems]);

  const commitState = useCallback(
    (updater: (prev: CafeState) => CafeState, meta?: { event?: string; orderCode?: string }) => {
      setState((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        try {
          channelRef.current?.postMessage({
            sender: tabIdRef.current,
            state: next,
            meta,
          });
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  // React to incoming state updates from other browser tabs
  const applyRemoteState = useCallback(
    (nextState: CafeState, meta?: { event?: string; orderCode?: string }) => {
      const prevOrders = stateRef.current.orders;
      const prevMap = new Map(prevOrders.map((o) => [o.id, o]));
      const inStaffPortal =
        typeof window !== 'undefined' && isStaffPortalHash(window.location.hash);

      // Detect newly added order for authenticated Barista / Admin tab
      const newOrders = nextState.orders.filter((o) => !prevMap.has(o.id));
      if (newOrders.length > 0 && inStaffPortal && staffRoleRef.current !== null) {
        const latest = newOrders[0];
        if (soundRef.current) playCafeChime('new-order');
        pushToast({
          title: `Pesanan Baru ${latest.code}`,
          description: `${latest.customerName} · ${latest.pickupLabel}`,
          tone: 'info',
        });
      }

      // Detect customer's own order turning "Siap diambil" on Customer tab
      if (!inStaffPortal) {
        const myIds = new Set(myOrderIdsRef.current);
        for (const order of nextState.orders) {
          const prev = prevMap.get(order.id);
          if (
            prev &&
            prev.status !== 'Siap diambil' &&
            order.status === 'Siap diambil' &&
            myIds.has(order.id)
          ) {
            if (soundRef.current) playCafeChime('ready');
            const early = getEarlyPickupInfo(order, new Date());
            pushToast({
              title: early.isEarly
                ? `Pesanan ${order.code} Siap Lebih Awal!`
                : `Pesanan ${order.code} Siap Diambil!`,
              description: early.isEarly
                ? `Selesai ${early.minutesEarlier} mnt lebih cepat dari jadwal ${order.pickupTime} WIB · PIN ${order.pickupPin}.`
                : `Tunjukkan PIN ${order.pickupPin} di counter EduCafe ITPLN.`,
              tone: 'success',
            });
          }
        }
      }

      if (meta?.event === 'reset') {
        setMyOrderIds([]);
        setActiveOrderId(null);
        setCart([]);
      }

      setState(nextState);
    },
    [pushToast]
  );

  // Cross-tab BroadcastChannel + localStorage fallback sync
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (event) => {
        const data = event.data as {
          sender?: string;
          state?: CafeState;
          meta?: { event?: string; orderCode?: string };
        };
        if (!data || data.sender === tabIdRef.current || !data.state) return;
        applyRemoteState(data.state, data.meta);
      };
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STATE_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as CafeState;
          applyRemoteState(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
      channelRef.current = null;
    };
  }, [applyRemoteState]);

  const loginStaffWithPin = useCallback(
    (
      pin: string,
      requiredRole?: StaffRole
    ): { ok: boolean; role?: StaffRole; error?: string } => {
      const cleaned = pin.trim();
      let matchedRole: StaffRole | null = null;
      if (cleaned === STAFF_PINS.barista.pin) matchedRole = 'barista';
      if (cleaned === STAFF_PINS.admin.pin) matchedRole = 'admin';

      if (!matchedRole) {
        return { ok: false, error: 'PIN Staff tidak valid. Periksa kembali PIN Anda.' };
      }

      if (requiredRole && matchedRole !== requiredRole) {
        return {
          ok: false,
          error: `Halaman ini khusus ${requiredRole === 'admin' ? 'Admin' : 'Barista'}. Masukkan PIN yang sesuai.`,
        };
      }

      setStaffRole(matchedRole);
      try {
        window.sessionStorage.setItem(STAFF_SESSION_KEY, matchedRole);
      } catch {
        // ignore
      }
      pushToast({
        title: `Masuk sebagai ${matchedRole === 'admin' ? 'Admin' : 'Barista'}`,
        description: STAFF_PINS[matchedRole].label,
        tone: 'success',
      });
      return { ok: true, role: matchedRole };
    },
    [pushToast]
  );

  const logoutStaff = useCallback(() => {
    setStaffRole(null);
    try {
      window.sessionStorage.removeItem(STAFF_SESSION_KEY);
    } catch {
      // ignore
    }
    pushToast({
      title: 'Berhasil keluar dari sesi Staff',
      tone: 'info',
    });
  }, [pushToast]);

  const updateCustomerProfile = useCallback((profile: CustomerProfile) => {
    setCustomerProfile(profile);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev);
  }, []);

  const addToCart = useCallback(
    (menuItemId: string, customization?: ItemCustomization, quantity: number = 1) => {
      const product = stateRef.current.menuItems.find((m) => m.id === menuItemId);
      if (!product) return { ok: false, error: 'Menu tidak ditemukan.' };
      let errorMsg: string | undefined;
      setCart((prev) => {
        const res = addItemToCart(prev, product, customization, quantity);
        if (res.error) {
          errorMsg = res.error;
          return prev;
        }
        return res.cart;
      });
      if (errorMsg) {
        pushToast({ title: 'Tidak bisa menambahkan', description: errorMsg, tone: 'warning' });
        return { ok: false, error: errorMsg };
      }
      pushToast({
        title: `${product.name} ditambahkan`,
        description: `${quantity}x masuk ke keranjang`,
        tone: 'success',
      });
      return { ok: true };
    },
    [pushToast]
  );

  const updateCartQty = useCallback(
    (itemKey: string, delta: number) => {
      let errorMsg: string | undefined;
      setCart((prev) => {
        const res = updateCartItemQuantity(prev, itemKey, delta, stateRef.current.menuItems);
        if (res.error) {
          errorMsg = res.error;
          return prev;
        }
        return res.cart;
      });
      if (errorMsg) {
        pushToast({ title: 'Batas stok tercapai', description: errorMsg, tone: 'warning' });
      }
    },
    [pushToast]
  );

  const removeCartItem = useCallback((itemKey: string) => {
    setCart((prev) => prev.filter((item) => item.key !== itemKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const placeOrder = useCallback(
    (input: PlaceOrderInput): { order?: Order; error?: string } => {
      const current = stateRef.current;
      if (!current.storeStatus.isOpen) {
        return { error: current.storeStatus.closedMessage };
      }

      const nextSequence = current.dailyOrderSequence + 1;
      const result = buildOrderFromCart({
        cart,
        menuItems: current.menuItems,
        orders: current.orders,
        vouchers: current.vouchers,
        slotBaselineLoads: current.slotBaselineLoads,
        dailySequence: nextSequence,
        customerName: input.customerName,
        customerUnit: input.customerUnit,
        pickupType: 'terjadwal',
        scheduledSlotTime: input.pickupTime,
        paymentMethod: input.paymentMethod,
        ewalletProvider: input.ewalletProvider,
        voucherCode: input.voucherCode,
        orderNote: input.orderNote,
        source: 'online',
        now: new Date(),
      });

      if (result.error || !result.order || !result.updatedMenuItems) {
        return { error: result.error ?? 'Gagal membuat pesanan.' };
      }

      const createdOrder = result.order;
      const nextMenu = result.updatedMenuItems;

      commitState(
        (prev) => ({
          ...prev,
          menuItems: nextMenu,
          orders: [createdOrder, ...prev.orders],
          dailyOrderSequence: nextSequence,
        }),
        { event: 'new-order', orderCode: createdOrder.code }
      );

      setCustomerProfile({
        name: input.customerName.trim(),
        unitOrNim: input.customerUnit?.trim() ?? '',
      });
      setMyOrderIds((prev) => [createdOrder.id, ...prev.filter((id) => id !== createdOrder.id)]);
      setActiveOrderId(createdOrder.id);
      setCart([]);

      if (soundRef.current) playCafeChime('success');
      pushToast({
        title: `Pesanan ${createdOrder.code} berhasil dibuat!`,
        description: `Langsung masuk antrean Barista · ${createdOrder.pickupLabel}`,
        tone: 'success',
      });

      return { order: createdOrder };
    },
    [cart, commitState, pushToast]
  );

  const cancelMyOrder = useCallback(
    (orderId: string) => {
      const target = stateRef.current.orders.find((o) => o.id === orderId);
      if (!target) return;
      if (!canCancelOrder(target.status)) {
        pushToast({
          title: 'Pesanan tidak dapat dibatalkan',
          description: 'Pesanan sudah mulai diracik oleh barista.',
          tone: 'warning',
        });
        return;
      }

      const timeLabel = formatTimeFromDate(new Date());
      commitState((prev) => {
        const restockMap = new Map<string, number>();
        for (const item of target.items) {
          restockMap.set(item.menuItemId, (restockMap.get(item.menuItemId) ?? 0) + item.quantity);
        }
        return {
          ...prev,
          menuItems: prev.menuItems.map((m) =>
            restockMap.has(m.id) ? { ...m, stock: m.stock + (restockMap.get(m.id) ?? 0) } : m
          ),
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? transitionOrderStatus({
                  order: o,
                  nextStatus: 'Dibatalkan',
                  actor: 'Pelanggan',
                  timeLabel,
                  note:
                    o.paymentStatus === 'Lunas'
                      ? 'Dibatalkan pelanggan sebelum diproses (otomatis refund)'
                      : 'Dibatalkan pelanggan sebelum diproses',
                })
              : o
          ),
        };
      });

      pushToast({
        title: `Pesanan ${target.code} dibatalkan`,
        description:
          target.paymentStatus === 'Lunas'
            ? 'Dana pembayaran otomatis dikembalikan.'
            : 'Stok menu telah dikembalikan.',
        tone: 'info',
      });
    },
    [commitState, pushToast]
  );

  const reorderFromOrder = useCallback(
    (orderId: string): number => {
      const target = stateRef.current.orders.find((o) => o.id === orderId);
      if (!target) return 0;

      let addedCount = 0;
      let nextCart = [...cart];
      const menuMap = new Map(stateRef.current.menuItems.map((m) => [m.id, m]));

      for (const line of target.items) {
        const product = menuMap.get(line.menuItemId);
        if (!product || !product.isActive || product.stock <= 0) continue;
        const res = addItemToCart(
          nextCart,
          product,
          {
            temperature: line.temperature,
            sugarLevel: line.sugarLevel,
            iceLevel: line.iceLevel,
            addons: line.addons,
            note: line.note,
          },
          line.quantity
        );
        if (!res.error) {
          nextCart = res.cart;
          addedCount += line.quantity;
        }
      }

      if (addedCount > 0) {
        setCart(nextCart);
        pushToast({
          title: 'Item ditambahkan ke keranjang',
          description: `${addedCount} item dari pesanan ${target.code} siap dipesan ulang.`,
          tone: 'success',
        });
      } else {
        pushToast({
          title: 'Menu sedang tidak tersedia',
          description: 'Stok item pada pesanan sebelumnya sedang habis.',
          tone: 'warning',
        });
      }
      return addedCount;
    },
    [cart, pushToast]
  );

  const rateOrder = useCallback(
    (orderId: string, stars: OrderRating['stars'], comment?: string) => {
      const ratedAt = formatTimeFromDate(new Date());
      commitState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                rating: {
                  stars,
                  comment: comment?.trim() || undefined,
                  ratedAt,
                },
              }
            : o
        ),
      }));
      pushToast({
        title: 'Terima kasih atas ulasanmu!',
        description: `Rating ${stars}/5 berhasil tersimpan.`,
        tone: 'success',
      });
    },
    [commitState, pushToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus, actor: 'Barista' | 'Admin', note?: string) => {
      const target = stateRef.current.orders.find((o) => o.id === orderId);
      if (!target || target.status === nextStatus) return;

      const timeLabel = formatTimeFromDate(new Date());
      commitState((prev) => {
        let nextMenu = prev.menuItems;
        if (nextStatus === 'Dibatalkan' && target.status !== 'Dibatalkan') {
          const restockMap = new Map<string, number>();
          for (const item of target.items) {
            restockMap.set(item.menuItemId, (restockMap.get(item.menuItemId) ?? 0) + item.quantity);
          }
          nextMenu = prev.menuItems.map((m) =>
            restockMap.has(m.id) ? { ...m, stock: m.stock + (restockMap.get(m.id) ?? 0) } : m
          );
        }

        return {
          ...prev,
          menuItems: nextMenu,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? transitionOrderStatus({ order: o, nextStatus, actor, timeLabel, note })
              : o
          ),
        };
      });

      if (nextStatus === 'Siap diambil' && soundRef.current) {
        playCafeChime('ready');
      }

      const earlyInfo =
        nextStatus === 'Siap diambil'
          ? getEarlyPickupInfo({ ...target, status: 'Siap diambil' }, new Date())
          : { isEarly: false, minutesEarlier: 0 };

      pushToast({
        title: `Pesanan ${target.code} → ${nextStatus}`,
        description:
          nextStatus === 'Siap diambil'
            ? earlyInfo.isEarly
              ? `Selesai ${earlyInfo.minutesEarlier} mnt lebih awal — notifikasi langsung terkirim ke ${target.customerName}.`
              : `Notifikasi ambil terkirim ke ${target.customerName}.`
            : `${target.customerName} · diperbarui oleh ${actor}`,
        tone: nextStatus === 'Dibatalkan' ? 'warning' : 'success',
      });
    },
    [commitState, pushToast]
  );

  const createWalkInOrder = useCallback(
    (input: WalkInOrderInput): { order?: Order; error?: string } => {
      const current = stateRef.current;
      const nextSequence = current.dailyOrderSequence + 1;
      const res = buildOrderFromCart({
        cart: input.items,
        menuItems: current.menuItems,
        orders: current.orders,
        vouchers: current.vouchers,
        dailySequence: nextSequence,
        customerName: input.customerName,
        customerUnit: 'Walk-in Kasir',
        pickupType: 'sekarang',
        paymentMethod: input.paymentMethod,
        orderNote: input.orderNote,
        source: 'kasir',
        now: new Date(),
      });

      if (res.error || !res.order || !res.updatedMenuItems) {
        return { error: res.error ?? 'Gagal mencatat pesanan kasir.' };
      }

      const created = res.order;
      const updatedMenu = res.updatedMenuItems;

      commitState(
        (prev) => ({
          ...prev,
          menuItems: updatedMenu,
          orders: [created, ...prev.orders],
          dailyOrderSequence: nextSequence,
        }),
        { event: 'new-order', orderCode: created.code }
      );

      pushToast({
        title: `Pesanan Kasir ${created.code} dicatat`,
        description: `${created.customerName} masuk antrean Barista.`,
        tone: 'success',
      });
      return { order: created };
    },
    [commitState, pushToast]
  );

  const adjustMenuStock = useCallback(
    (menuItemId: string, delta: number) => {
      commitState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((m) =>
          m.id === menuItemId ? { ...m, stock: Math.max(0, m.stock + delta) } : m
        ),
      }));
    },
    [commitState]
  );

  const toggleMenuActive = useCallback(
    (menuItemId: string) => {
      commitState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((m) =>
          m.id === menuItemId ? { ...m, isActive: !m.isActive } : m
        ),
      }));
    },
    [commitState]
  );

  const addMenuItem = useCallback(
    (input: NewMenuItemInput): { ok: boolean; error?: string } => {
      const trimmedName = input.name.trim();
      if (trimmedName.length < 2) {
        return { ok: false, error: 'Nama menu minimal 2 karakter.' };
      }
      if (!Number.isFinite(input.price) || input.price < 1000) {
        return { ok: false, error: 'Harga minimal Rp 1.000.' };
      }

      const isDrink =
        input.hasDrinkOptions ?? ['Coffee', 'Non Coffee', 'Tea'].includes(input.category);

      const newItem: MenuItem = {
        id: `menu-custom-${Date.now()}`,
        name: trimmedName,
        category: input.category,
        price: Math.round(input.price),
        variantPrices: isDrink
          ? { Iced: Math.round(input.price), Hot: Math.max(5000, Math.round(input.price) - 2000) }
          : undefined,
        stock: Math.max(0, Math.round(input.stock)),
        description: input.description?.trim() || `Menu baru ${trimmedName} khas EduCafe ITPLN.`,
        prepMinutes: input.prepMinutes ?? (isDrink ? 4 : 3),
        isActive: true,
        isNew: true,
        temperatureOptions: isDrink ? ['Iced', 'Hot'] : undefined,
        sugarOptions: isDrink ? ['Normal', 'Less Sugar', 'No Sugar'] : undefined,
        iceOptions: isDrink ? ['Normal Ice', 'Less Ice', 'No Ice'] : undefined,
        addons: isDrink ? DRINK_ADDONS.map((a) => ({ ...a })) : [],
      };

      commitState((prev) => ({
        ...prev,
        menuItems: [newItem, ...prev.menuItems],
      }));

      pushToast({
        title: `${newItem.name} ditambahkan`,
        description: 'Langsung tampil di katalog Pelanggan.',
        tone: 'success',
      });
      return { ok: true };
    },
    [commitState, pushToast]
  );

  const toggleStoreOpen = useCallback(() => {
    const nextOpen = !stateRef.current.storeStatus.isOpen;
    commitState((prev) => ({
      ...prev,
      storeStatus: {
        ...prev.storeStatus,
        isOpen: nextOpen,
      },
    }));
    pushToast({
      title: nextOpen ? 'EduCafe kembali menerima order' : 'Pemesanan online dijeda',
      tone: nextOpen ? 'success' : 'warning',
    });
  }, [commitState, pushToast]);

  const toggleVoucherActive = useCallback(
    (code: string) => {
      commitState((prev) => ({
        ...prev,
        vouchers: prev.vouchers.map((v) =>
          v.code === code ? { ...v, isActive: !v.isActive } : v
        ),
      }));
    },
    [commitState]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialCafeState(new Date());
    commitState(() => fresh, { event: 'reset' });
    setCart([]);
    setMyOrderIds([]);
    setActiveOrderId(null);
    pushToast({
      title: 'Data demo berhasil direset',
      description: 'Menu, stok, dan antrean kembali ke kondisi awal yang bersih.',
      tone: 'info',
    });
  }, [commitState, pushToast]);

  const value = useMemo<CafeContextValue>(
    () => ({
      state,
      now,
      staffRole,
      loginStaffWithPin,
      logoutStaff,
      customerProfile,
      updateCustomerProfile,
      cart,
      myOrderIds,
      activeOrderId,
      setActiveOrderId,
      toasts,
      pushToast,
      dismissToast,
      soundEnabled,
      toggleSound,
      addToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      placeOrder,
      cancelMyOrder,
      reorderFromOrder,
      rateOrder,
      updateOrderStatus,
      createWalkInOrder,
      adjustMenuStock,
      toggleMenuActive,
      addMenuItem,
      toggleStoreOpen,
      toggleVoucherActive,
      resetDemoData,
    }),
    [
      state,
      now,
      staffRole,
      loginStaffWithPin,
      logoutStaff,
      customerProfile,
      updateCustomerProfile,
      cart,
      myOrderIds,
      activeOrderId,
      toasts,
      pushToast,
      dismissToast,
      soundEnabled,
      toggleSound,
      addToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      placeOrder,
      cancelMyOrder,
      reorderFromOrder,
      rateOrder,
      updateOrderStatus,
      createWalkInOrder,
      adjustMenuStock,
      toggleMenuActive,
      addMenuItem,
      toggleStoreOpen,
      toggleVoucherActive,
      resetDemoData,
    ]
  );

  return <CafeContext.Provider value={value}>{children}</CafeContext.Provider>;
}

export function useCafe(): CafeContextValue {
  const ctx = useContext(CafeContext);
  if (!ctx) throw new Error('useCafe must be used within CafeProvider');
  return ctx;
}
