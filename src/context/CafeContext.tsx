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
  addDaysToDateKey,
  addItemToCart,
  authenticateAccount,
  buildOrderFromCart,
  canAdminCancelOrder,
  canCancelOrder,
  DEFAULT_MIN_LEAD_MINUTES,
  formatDateKey,
  generateQuarterHourTimeOptions,
  getLiveServerSnapshot,
  getSlotOnlineOrderCount,
  isValidSlotInterval,
  reconcileCartWithMenu,
  registerAccount,
  sortPickupSlots,
  transitionOrderStatus,
  updateCartItemQuantity,
  type ServerTimeSnapshot,
} from '../domain/cafeLogic';
import {
  createInitialCafeState,
  DEFAULT_CUSTOMER_ORDER_ID,
  DEFAULT_DEMO_CART,
  DEFAULT_SERVER_START_MINUTES,
  DEMO_ACCOUNTS,
} from '../domain/seedData';
import { playCafeChime } from '../domain/sound';
import type {
  AuthUser,
  CafeState,
  CartItem,
  ItemCustomization,
  MenuAddon,
  MenuItem,
  Order,
  OrderRating,
  PaymentMethod,
  PickupSlot,
  ToastMessage,
  UserRole,
  Voucher,
} from '../domain/types';

const STORAGE_KEY = 'educafe_itpln_state_v4';
const USER_STORAGE_KEY = 'educafe_itpln_user_v2';
const CART_STORAGE_KEY = 'educafe_itpln_cart_v3';
const SOUND_STORAGE_KEY = 'educafe_itpln_sound_v1';
const BROADCAST_CHANNEL_NAME = 'educafe_itpln_sync_v4';

export interface PlaceOrderInput {
  slotId: string;
  paymentMethod?: PaymentMethod;
  voucherCode?: string;
  orderNote?: string;
}

export interface WalkInOrderInput {
  customerName: string;
  items: CartItem[];
  slotId: string;
  paymentMethod: PaymentMethod;
  orderNote?: string;
}

export interface MenuItemFormInput {
  name: string;
  category: string;
  price: number;
  variantPrices?: Record<string, number>;
  stock: number;
  description?: string;
  prepMinutes?: number;
  isActive?: boolean;
  isBestSeller?: boolean;
  isNew?: boolean;
  hasDrinkOptions?: boolean;
  addons?: MenuAddon[];
}

interface CafeContextValue {
  state: CafeState;
  serverTime: ServerTimeSnapshot;
  currentUser: AuthUser | null;
  cart: CartItem[];
  activeCustomerOrderId: string | null;
  setActiveCustomerOrderId: (orderId: string | null) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  soundEnabled: boolean;
  toggleSound: () => void;

  // Auth & Demo role access
  loginWithCredentials: (params: {
    mode: 'masuk' | 'daftar';
    name?: string;
    unitOrNim?: string;
    email: string;
    password: string;
  }) => { error?: string };
  loginAsDemoRole: (role: UserRole) => void;
  switchRole: (role: UserRole) => void;
  logout: () => void;

  // Customer cart & orders
  addToCart: (
    menuItemId: string,
    customization?: ItemCustomization,
    quantity?: number
  ) => void;
  updateCartQty: (cartKeyOrMenuItemId: string, delta: number) => void;
  removeCartItem: (cartKey: string) => void;
  clearCart: () => void;
  reorderFromOrder: (orderId: string) => { addedCount: number; skippedNames: string[] };
  placeOrder: (input: string | PlaceOrderInput) => { order?: Order; error?: string };
  cancelCustomerOrder: (orderId: string, reason?: string) => void;
  rateCustomerOrder: (
    orderId: string,
    stars: OrderRating['stars'],
    comment?: string
  ) => void;

  // Admin orders & POS
  adminProcessOrder: (orderId: string) => void;
  adminMarkReady: (orderId: string) => void;
  adminCompleteOrder: (orderId: string) => void;
  adminCancelOrder: (orderId: string, reason: string) => { error?: string };
  adminCreateWalkInOrder: (input: WalkInOrderInput) => { order?: Order; error?: string };

  // Barista KDS
  baristaStartOrder: (orderId: string) => void;
  baristaMarkReady: (orderId: string) => void;
  baristaRecallOrder: (orderId: string) => void;
  baristaCompleteOrder: (orderId: string) => void;

  // Admin menu & categories
  addCategory: (categoryName: string) => { error?: string };
  deleteCategory: (categoryName: string) => { error?: string };
  addMenuItem: (input: MenuItemFormInput) => { error?: string };
  updateMenuItem: (id: string, input: MenuItemFormInput) => { error?: string };
  adjustMenuStock: (id: string, delta: number) => void;
  toggleMenuItemActive: (id: string) => void;
  deleteMenuItem: (id: string) => { error?: string };

  // Admin slots, vouchers & store settings
  addPickupSlot: (input: {
    dateLabel: string;
    startTime: string;
    capacity: number;
  }) => { error?: string };
  updatePickupSlot: (
    id: string,
    input: { dateLabel: string; startTime: string; capacity: number }
  ) => { error?: string };
  toggleSlotClosed: (id: string) => void;
  deletePickupSlot: (id: string) => { error?: string };
  generateBatchSlots: (input: {
    dateLabel: string;
    startHour: number;
    endHour: number;
    capacity: number;
  }) => { createdCount: number };
  updateMinLeadMinutes: (minutes: number) => { error?: string };
  toggleStoreOpen: (closedMessage?: string) => void;
  addVoucher: (input: Omit<Voucher, 'isActive'>) => { error?: string };
  toggleVoucherActive: (code: string) => void;
  deleteVoucher: (code: string) => void;

  // Server clock & demo controls
  setSimulatedServerTime: (minutes: number) => void;
  advanceSimulatedServerMinutes: (deltaMinutes: number) => void;
  syncToRealClock: () => void;
  simulateNextDay: () => void;
  resetDemoData: () => void;
}

const CafeContext = createContext<CafeContextValue | null>(null);

function isValidPersistedState(parsed: unknown): parsed is CafeState {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as Partial<CafeState>;
  return (
    Array.isArray(candidate.accounts) &&
    Array.isArray(candidate.menuItems) &&
    Array.isArray(candidate.slots) &&
    Array.isArray(candidate.orders) &&
    Array.isArray(candidate.categories) &&
    Array.isArray(candidate.vouchers) &&
    Boolean(candidate.storeStatus && typeof candidate.storeStatus.isOpen === 'boolean') &&
    typeof candidate.minLeadMinutes === 'number' &&
    typeof candidate.orderSequenceDate === 'string' &&
    typeof candidate.dailyOrderSequence === 'number' &&
    Boolean(
      candidate.serverClock &&
        typeof candidate.serverClock.date === 'string' &&
        typeof candidate.serverClock.baseMinutes === 'number' &&
        typeof candidate.serverClock.anchorRealMs === 'number'
    )
  );
}

function loadPersistedState(): CafeState {
  if (typeof window === 'undefined') return createInitialCafeState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCafeState();
    const parsed: unknown = JSON.parse(raw);
    if (isValidPersistedState(parsed)) {
      return {
        ...parsed,
        slots: sortPickupSlots(parsed.slots),
      };
    }
  } catch {
    // Ignore storage read errors and fall back to deterministic seed state
  }
  return createInitialCafeState();
}

function loadPersistedCart(): CartItem[] {
  if (typeof window === 'undefined') return DEFAULT_DEMO_CART;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === null) return DEFAULT_DEMO_CART;
    const parsed = JSON.parse(raw) as CartItem[];
    if (Array.isArray(parsed)) {
      return parsed.filter((c) => c && typeof c.key === 'string' && typeof c.menuItemId === 'string');
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_DEMO_CART;
}

function loadInitialUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const roleParam = params.get('role');
  if (roleParam === 'pelanggan' || roleParam === 'admin' || roleParam === 'barista') {
    return { ...DEMO_ACCOUNTS[roleParam] };
  }
  if (params.get('autostart') === '1') {
    return { ...DEMO_ACCOUNTS.pelanggan };
  }
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && parsed.email && parsed.role) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function loadInitialSound(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function CafeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CafeState>(loadPersistedState);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(loadInitialUser);
  const [cart, setCart] = useState<CartItem[]>(loadPersistedCart);
  const [activeCustomerOrderId, setActiveCustomerOrderId] = useState<string | null>(
    DEFAULT_CUSTOMER_ORDER_ID
  );
  const [clockTickMs, setClockTickMs] = useState<number>(() => Date.now());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(loadInitialSound);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const skipNextBroadcastRef = useRef<boolean>(false);
  const prevReadyIdsRef = useRef<Set<string>>(
    new Set(state.orders.filter((o) => o.status === 'Siap diambil').map((o) => o.id))
  );
  const prevOrderIdsRef = useRef<Set<string>>(new Set(state.orders.map((o) => o.id)));

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SOUND_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      if (next) playCafeChime('success');
      return next;
    });
  }, []);

  // Tick every 10 seconds so the simulated server clock stays fresh in the UI
  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockTickMs(Date.now());
    }, 10_000);
    return () => window.clearInterval(timer);
  }, []);

  // Cross-tab real-time synchronization via BroadcastChannel + storage fallback
  useEffect(() => {
    const applyIncoming = (incoming: unknown) => {
      if (isValidPersistedState(incoming)) {
        skipNextBroadcastRef.current = true;
        setState({
          ...incoming,
          slots: sortPickupSlots(incoming.slots),
        });
        setClockTickMs(Date.now());
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        applyIncoming(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed cross-tab updates
      }
    };
    window.addEventListener('storage', handleStorage);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        bc.onmessage = (evt) => {
          if (evt.data?.type === 'STATE_SYNC') {
            applyIncoming(evt.data.payload);
          }
        };
        channelRef.current = bc;
      } catch {
        // Ignore if BroadcastChannel unsupported
      }
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      if (bc) bc.close();
      channelRef.current = null;
    };
  }, []);

  // Persist state & broadcast to other open tabs
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
    if (skipNextBroadcastRef.current) {
      skipNextBroadcastRef.current = false;
      return;
    }
    try {
      channelRef.current?.postMessage({ type: 'STATE_SYNC', payload: state });
    } catch {
      // Ignore broadcast errors
    }
  }, [state]);

  // Trigger audio + live toast when another tab marks customer's order ready or creates a new KDS order
  useEffect(() => {
    const currentReadyIds = new Set(
      state.orders.filter((o) => o.status === 'Siap diambil').map((o) => o.id)
    );
    const currentOrderIds = new Set(state.orders.map((o) => o.id));

    if (currentUser?.role === 'pelanggan') {
      const email = currentUser.email.toLowerCase();
      for (const order of state.orders) {
        const belongs =
          order.customerEmail.toLowerCase() === email ||
          order.id === activeCustomerOrderId ||
          order.id === DEFAULT_CUSTOMER_ORDER_ID;
        if (
          belongs &&
          order.status === 'Siap diambil' &&
          !prevReadyIdsRef.current.has(order.id)
        ) {
          if (soundEnabled) playCafeChime('ready');
          pushToast({
            title: `Pesanan No. ${order.code} siap diambil!`,
            description: `Tunjukkan No. Order ${order.code} (PIN ${order.pickupPin}) di counter EduCafe.`,
            tone: 'success',
          });
        }
      }
    } else if (currentUser?.role === 'barista' || currentUser?.role === 'admin') {
      for (const order of state.orders) {
        if (
          !prevOrderIdsRef.current.has(order.id) &&
          order.status === 'Diterima'
        ) {
          if (soundEnabled) playCafeChime('new-order');
          pushToast({
            title: `Pesanan baru No. ${order.code} masuk!`,
            description: `${order.customerName} · Slot ${order.slotTime}`,
            tone: 'warning',
          });
        }
      }
    }

    prevReadyIdsRef.current = currentReadyIds;
    prevOrderIdsRef.current = currentOrderIds;
  }, [state.orders, currentUser, activeCustomerOrderId, soundEnabled, pushToast]);

  const serverTime = useMemo(
    () => getLiveServerSnapshot(state.serverClock, clockTickMs),
    [state.serverClock, clockTickMs]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      if (currentUser) {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        window.localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUser]);

  // Keep cart synchronized with live stock & active status changes from Admin
  useEffect(() => {
    setCart((prevCart) => {
      const reconciled = reconcileCartWithMenu(prevCart, state.menuItems);
      return reconciled.changed ? reconciled.cart : prevCart;
    });
  }, [state.menuItems]);

  const value = useMemo<CafeContextValue>(() => {
    const loginWithCredentials: CafeContextValue['loginWithCredentials'] = (params) => {
      if (params.mode === 'daftar') {
        const result = registerAccount({
          name: params.name ?? '',
          email: params.email,
          password: params.password,
          unitOrNim: params.unitOrNim,
          accounts: state.accounts,
        });
        if (result.error || !result.account || !result.user) {
          return { error: result.error ?? 'Gagal mendaftar akun.' };
        }
        setState((prev) => ({
          ...prev,
          accounts: [...prev.accounts, result.account!],
        }));
        setCurrentUser(result.user);
        pushToast({
          title: `Selamat datang, ${result.user.name}!`,
          description: 'Akun berhasil dibuat dan langsung masuk.',
          tone: 'success',
        });
        return {};
      }

      const authResult = authenticateAccount({
        email: params.email,
        password: params.password,
        accounts: state.accounts,
      });
      if (authResult.error || !authResult.user) {
        return { error: authResult.error ?? 'Gagal masuk.' };
      }
      setCurrentUser(authResult.user);
      pushToast({
        title: `Masuk sebagai ${authResult.user.name}`,
        tone: 'success',
      });
      return {};
    };

    const loginAsDemoRole = (role: UserRole) => {
      setCurrentUser({ ...DEMO_ACCOUNTS[role] });
    };

    const switchRole = (role: UserRole) => {
      setCurrentUser({ ...DEMO_ACCOUNTS[role] });
      const label =
        role === 'pelanggan' ? 'Pelanggan' : role === 'admin' ? 'Admin' : 'Barista';
      pushToast({
        title: `Beralih ke tampilan ${label}`,
        tone: 'info',
      });
    };

    const logout = () => {
      setCurrentUser(null);
    };

    const addToCart: CafeContextValue['addToCart'] = (
      menuItemId,
      customization,
      quantity = 1
    ) => {
      const product = state.menuItems.find((m) => m.id === menuItemId);
      if (!product) return;
      setCart((prev) => addItemToCart(prev, product, customization, quantity));
      pushToast({
        title: `${product.name} ditambahkan`,
        description:
          customization?.temperature || customization?.addons?.length
            ? [
                customization.temperature,
                customization.sugarLevel,
                ...(customization.addons ?? []).map((a) => `+${a.name}`),
              ]
                .filter(Boolean)
                .join(' · ')
            : undefined,
        tone: 'success',
      });
    };

    const updateCartQty = (cartKeyOrMenuItemId: string, delta: number) => {
      const target =
        cart.find((c) => c.key === cartKeyOrMenuItemId) ??
        cart.find((c) => c.menuItemId === cartKeyOrMenuItemId);
      if (!target) return;
      const product = state.menuItems.find((m) => m.id === target.menuItemId);
      const maxStock = product && product.isActive !== false ? product.stock : 0;
      setCart((prev) => updateCartItemQuantity(prev, target.key, delta, maxStock));
    };

    const removeCartItem = (cartKey: string) => {
      setCart((prev) => prev.filter((c) => c.key !== cartKey));
    };

    const clearCart = () => {
      setCart([]);
    };

    const reorderFromOrder = (orderId: string) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return { addedCount: 0, skippedNames: [] };

      let nextCart = [...cart];
      let addedCount = 0;
      const skippedNames: string[] = [];

      for (const line of target.items) {
        const product = state.menuItems.find((m) => m.id === line.menuItemId);
        if (!product || product.stock <= 0 || product.isActive === false) {
          skippedNames.push(line.name);
          continue;
        }
        const beforeCount = nextCart.reduce((s, i) => s + i.quantity, 0);
        nextCart = addItemToCart(
          nextCart,
          product,
          {
            temperature: line.temperature,
            sugarLevel: line.sugarLevel,
            addons: line.addons,
            note: line.note,
          },
          line.quantity
        );
        const afterCount = nextCart.reduce((s, i) => s + i.quantity, 0);
        if (afterCount > beforeCount) {
          addedCount += afterCount - beforeCount;
        } else {
          skippedNames.push(line.name);
        }
      }

      setCart(nextCart);
      if (addedCount > 0) {
        pushToast({
          title: `${addedCount} item dimasukkan ke keranjang`,
          description:
            skippedNames.length > 0
              ? `Tidak tersedia: ${skippedNames.join(', ')}`
              : 'Siap pilih jadwal pickup baru.',
          tone: 'success',
        });
      } else {
        pushToast({
          title: 'Item pesanan sebelumnya sedang habis',
          tone: 'error',
        });
      }
      return { addedCount, skippedNames };
    };

    const placeOrder: CafeContextValue['placeOrder'] = (input) => {
      const normalized: PlaceOrderInput =
        typeof input === 'string' ? { slotId: input } : input;

      const slot = state.slots.find((s) => s.id === normalized.slotId);
      if (!slot) {
        return { error: 'Pilih jadwal pickup terlebih dahulu.' };
      }
      const user = currentUser ?? DEMO_ACCOUNTS.pelanggan;
      const nowMs = Date.now();
      const freshServer = getLiveServerSnapshot(state.serverClock, nowMs);
      setClockTickMs(nowMs);

      const result = buildOrderFromCart({
        cart,
        menuItems: state.menuItems,
        slot,
        orders: state.orders,
        customerName: user.name,
        customerEmail: user.email,
        customerUnit: user.unitOrNim,
        orderSequenceDate: state.orderSequenceDate,
        dailyOrderSequence: state.dailyOrderSequence,
        serverDate: freshServer.date,
        serverMinutes: freshServer.minutes,
        minLeadMinutes: state.minLeadMinutes,
        storeStatus: state.storeStatus,
        paymentMethod: normalized.paymentMethod ?? 'qris',
        voucherCode: normalized.voucherCode,
        vouchers: state.vouchers,
        orderNote: normalized.orderNote,
        source: 'online',
        nowMs,
      });

      if (result.error || !result.order) {
        return { error: result.error || 'Gagal membuat pesanan.' };
      }

      const createdOrder = result.order;
      const nextSeq = result.nextDailySequence ?? createdOrder.dailySequence;
      const seqDate = result.sequenceDate ?? createdOrder.orderDate;

      setState((prev) => {
        const qtyById = new Map<string, number>();
        for (const line of createdOrder.items) {
          qtyById.set(line.menuItemId, (qtyById.get(line.menuItemId) ?? 0) + line.quantity);
        }
        return {
          ...prev,
          menuItems: prev.menuItems.map((item) => {
            const orderedQty = qtyById.get(item.id) ?? 0;
            return orderedQty > 0
              ? { ...item, stock: Math.max(0, item.stock - orderedQty) }
              : item;
          }),
          orders: [createdOrder, ...prev.orders],
          orderSequenceDate: seqDate,
          dailyOrderSequence: nextSeq,
        };
      });
      setCart([]);
      setActiveCustomerOrderId(createdOrder.id);
      if (soundEnabled) playCafeChime('success');
      pushToast({
        title: `Pesanan No. ${createdOrder.code} dikonfirmasi!`,
        description: `Jadwal ${createdOrder.slotDateLabel} ${createdOrder.slotTime} · PIN ${createdOrder.pickupPin}`,
        tone: 'success',
      });
      return { order: createdOrder };
    };

    const cancelCustomerOrder = (orderId: string, reason?: string) => {
      const nowMs = Date.now();
      let cancelledCode: string | null = null;
      let refunded = false;

      setState((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target || !canCancelOrder(target.status)) return prev;

        cancelledCode = target.code;
        refunded = target.paymentStatus === 'Lunas';

        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        const qtyById = new Map<string, number>();
        for (const line of target.items) {
          qtyById.set(line.menuItemId, (qtyById.get(line.menuItemId) ?? 0) + line.quantity);
        }

        const note =
          reason?.trim() ||
          (refunded
            ? 'Dibatalkan pelanggan sebelum diproses (otomatis refund)'
            : 'Dibatalkan pelanggan sebelum diproses');

        return {
          ...prev,
          menuItems: prev.menuItems.map((item) => {
            const restoreQty = qtyById.get(item.id) ?? 0;
            return restoreQty > 0 ? { ...item, stock: item.stock + restoreQty } : item;
          }),
          orders: prev.orders.map((order) =>
            order.id === orderId
              ? transitionOrderStatus(
                  order,
                  'Dibatalkan',
                  'Pelanggan',
                  freshServer.timeLabel,
                  note
                )
              : order
          ),
        };
      });

      if (cancelledCode) {
        pushToast({
          title: `Pesanan No. ${cancelledCode} dibatalkan`,
          description: refunded
            ? 'Slot dikosongkan, stok dikembalikan, dan pembayaran ditandai Refund.'
            : 'Slot pickup dan stok otomatis dikembalikan.',
          tone: 'info',
        });
      }
    };

    const rateCustomerOrder = (
      orderId: string,
      stars: OrderRating['stars'],
      comment?: string
    ) => {
      const nowMs = Date.now();
      const freshServer = getLiveServerSnapshot(state.serverClock, nowMs);
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) =>
          order.id === orderId && order.status === 'Selesai'
            ? {
                ...order,
                rating: {
                  stars,
                  comment: comment?.trim() || undefined,
                  ratedAt: `${freshServer.date} ${freshServer.timeLabel}`,
                },
              }
            : order
        ),
      }));
      pushToast({
        title: 'Terima kasih atas ulasanmu!',
        description: `Penilaian ${stars}/5 berhasil disimpan.`,
        tone: 'success',
      });
    };

    const adminProcessOrder = (orderId: string) => {
      const nowMs = Date.now();
      const target = state.orders.find((o) => o.id === orderId);
      setState((prev) => {
        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        return {
          ...prev,
          orders: prev.orders.map((order) =>
            order.id === orderId && order.status === 'Diterima'
              ? transitionOrderStatus(order, 'Diproses', 'Admin', freshServer.timeLabel)
              : order
          ),
        };
      });
      if (target) {
        pushToast({
          title: `Order #${target.code} mulai diproses`,
          description: 'Pembatalan pelanggan otomatis dikunci.',
          tone: 'info',
        });
      }
    };

    const adminMarkReady = (orderId: string) => {
      const nowMs = Date.now();
      const target = state.orders.find((o) => o.id === orderId);
      setState((prev) => {
        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        return {
          ...prev,
          orders: prev.orders.map((order) =>
            order.id === orderId &&
            (order.status === 'Diterima' || order.status === 'Diproses')
              ? transitionOrderStatus(order, 'Siap diambil', 'Admin', freshServer.timeLabel)
              : order
          ),
        };
      });
      if (target) {
        pushToast({
          title: `Order #${target.code} siap diambil`,
          description: 'Notifikasi otomatis terkirim ke halaman pelanggan.',
          tone: 'success',
        });
      }
    };

    const adminCompleteOrder = (orderId: string) => {
      const nowMs = Date.now();
      const target = state.orders.find((o) => o.id === orderId);
      setState((prev) => {
        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        return {
          ...prev,
          orders: prev.orders.map((order) =>
            order.id === orderId && order.status === 'Siap diambil'
              ? transitionOrderStatus(
                  order,
                  'Selesai',
                  'Admin',
                  freshServer.timeLabel,
                  order.paymentStatus === 'Bayar di Kasir'
                    ? 'Pembayaran tunai diterima & pesanan diserahkan'
                    : 'Pesanan diserahkan ke pelanggan'
                )
              : order
          ),
        };
      });
      if (target) {
        pushToast({
          title: `Order #${target.code} selesai`,
          description:
            target.paymentStatus === 'Bayar di Kasir'
              ? 'Pembayaran kasir tercatat Lunas.'
              : undefined,
          tone: 'success',
        });
      }
    };

    const adminCancelOrder = (orderId: string, reason: string) => {
      const cleaned = reason.trim();
      if (cleaned.length < 3) {
        return { error: 'Masukkan alasan pembatalan minimal 3 karakter.' };
      }
      const target = state.orders.find((o) => o.id === orderId);
      if (!target || !canAdminCancelOrder(target.status)) {
        return { error: 'Pesanan pada status ini tidak dapat dibatalkan.' };
      }

      const nowMs = Date.now();
      setState((prev) => {
        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        const qtyById = new Map<string, number>();
        for (const line of target.items) {
          qtyById.set(line.menuItemId, (qtyById.get(line.menuItemId) ?? 0) + line.quantity);
        }
        return {
          ...prev,
          menuItems: prev.menuItems.map((item) => {
            const restoreQty = qtyById.get(item.id) ?? 0;
            return restoreQty > 0 ? { ...item, stock: item.stock + restoreQty } : item;
          }),
          orders: prev.orders.map((order) =>
            order.id === orderId
              ? transitionOrderStatus(
                  order,
                  'Dibatalkan',
                  'Admin',
                  freshServer.timeLabel,
                  cleaned
                )
              : order
          ),
        };
      });

      pushToast({
        title: `Order #${target.code} dibatalkan Admin`,
        description: 'Stok & slot pickup otomatis dikembalikan.',
        tone: 'warning',
      });
      return {};
    };

    const adminCreateWalkInOrder: CafeContextValue['adminCreateWalkInOrder'] = (input) => {
      const slot =
        state.slots.find((s) => s.id === input.slotId) ?? state.slots[0];
      if (!slot) {
        return { error: 'Tidak ada slot pickup tersedia.' };
      }
      const nowMs = Date.now();
      const freshServer = getLiveServerSnapshot(state.serverClock, nowMs);
      setClockTickMs(nowMs);

      const result = buildOrderFromCart({
        cart: input.items,
        menuItems: state.menuItems,
        slot,
        orders: state.orders,
        customerName: input.customerName.trim() || 'Pelanggan Kasir',
        customerEmail: 'walkin@educafe.itpln.ac.id',
        customerUnit: 'Walk-in Counter',
        orderSequenceDate: state.orderSequenceDate,
        dailyOrderSequence: state.dailyOrderSequence,
        serverDate: freshServer.date,
        serverMinutes: freshServer.minutes,
        minLeadMinutes: state.minLeadMinutes,
        paymentMethod: input.paymentMethod,
        orderNote: input.orderNote,
        source: 'kasir',
        nowMs,
      });

      if (result.error || !result.order) {
        return { error: result.error ?? 'Gagal membuat pesanan walk-in.' };
      }

      const createdOrder = result.order;
      setState((prev) => {
        const qtyById = new Map<string, number>();
        for (const line of createdOrder.items) {
          qtyById.set(line.menuItemId, (qtyById.get(line.menuItemId) ?? 0) + line.quantity);
        }
        return {
          ...prev,
          menuItems: prev.menuItems.map((item) => {
            const orderedQty = qtyById.get(item.id) ?? 0;
            return orderedQty > 0
              ? { ...item, stock: Math.max(0, item.stock - orderedQty) }
              : item;
          }),
          orders: [createdOrder, ...prev.orders],
          orderSequenceDate: result.sequenceDate ?? createdOrder.orderDate,
          dailyOrderSequence: result.nextDailySequence ?? createdOrder.dailySequence,
        };
      });

      pushToast({
        title: `Pesanan Kasir #${createdOrder.code} dibuat`,
        description: 'Langsung masuk ke antrian layar Barista.',
        tone: 'success',
      });
      return { order: createdOrder };
    };

    const baristaStartOrder = (orderId: string) => {
      const nowMs = Date.now();
      const target = state.orders.find((o) => o.id === orderId);
      setState((prev) => {
        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        return {
          ...prev,
          orders: prev.orders.map((order) =>
            order.id === orderId && order.status === 'Diterima'
              ? transitionOrderStatus(
                  order,
                  'Diproses',
                  'Barista',
                  freshServer.timeLabel,
                  'Sedang diracik di bar'
                )
              : order
          ),
        };
      });
      if (target) {
        pushToast({
          title: `Mulai membuat No. ${target.code}`,
          tone: 'info',
        });
      }
    };

    const baristaMarkReady = (orderId: string) => {
      const nowMs = Date.now();
      const target = state.orders.find((o) => o.id === orderId);
      setState((prev) => {
        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        return {
          ...prev,
          orders: prev.orders.map((order) =>
            order.id === orderId &&
            (order.status === 'Diterima' || order.status === 'Diproses')
              ? transitionOrderStatus(order, 'Siap diambil', 'Barista', freshServer.timeLabel)
              : order
          ),
        };
      });
      if (target) {
        if (soundEnabled) playCafeChime('ready');
        pushToast({
          title: `No. ${target.code} siap diambil`,
          description: 'Notifikasi langsung terkirim ke pelanggan.',
          tone: 'success',
        });
      }
    };

    const baristaRecallOrder = (orderId: string) => {
      const nowMs = Date.now();
      const target = state.orders.find((o) => o.id === orderId);
      setState((prev) => {
        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        return {
          ...prev,
          orders: prev.orders.map((order) =>
            order.id === orderId && order.status === 'Siap diambil'
              ? transitionOrderStatus(
                  order,
                  'Diproses',
                  'Barista',
                  freshServer.timeLabel,
                  'Dikembalikan ke antrian bar'
                )
              : order
          ),
        };
      });
      if (target) {
        pushToast({
          title: `No. ${target.code} dikembalikan ke Perlu dibuat`,
          tone: 'warning',
        });
      }
    };

    const baristaCompleteOrder = (orderId: string) => {
      const nowMs = Date.now();
      const target = state.orders.find((o) => o.id === orderId);
      if (!target || target.status !== 'Siap diambil') return;
      if (target.paymentStatus === 'Bayar di Kasir') {
        pushToast({
          title: `No. ${target.code} belum dibayar`,
          description: 'Arahkan pelanggan ke Kasir/Admin untuk pelunasan tunai.',
          tone: 'warning',
        });
        return;
      }
      setState((prev) => {
        const freshServer = getLiveServerSnapshot(prev.serverClock, nowMs);
        return {
          ...prev,
          orders: prev.orders.map((order) =>
            order.id === orderId && order.status === 'Siap diambil'
              ? transitionOrderStatus(
                  order,
                  'Selesai',
                  'Barista',
                  freshServer.timeLabel,
                  'Diambil langsung di meja pickup bar'
                )
              : order
          ),
        };
      });
      pushToast({
        title: `No. ${target.code} telah diserahkan`,
        tone: 'success',
      });
    };

    const addCategory = (categoryName: string) => {
      const cleaned = categoryName.trim();
      if (cleaned.length < 2) {
        return { error: 'Nama kategori minimal 2 karakter.' };
      }
      if (state.categories.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
        return { error: 'Kategori sudah tersedia.' };
      }
      setState((prev) => ({
        ...prev,
        categories: [...prev.categories, cleaned],
      }));
      pushToast({ title: `Kategori "${cleaned}" ditambahkan`, tone: 'success' });
      return {};
    };

    const deleteCategory = (categoryName: string) => {
      const inUse = state.menuItems.some((m) => m.category === categoryName);
      if (inUse) {
        return {
          error: `Kategori "${categoryName}" masih memiliki produk. Pindahkan atau hapus produk terlebih dahulu.`,
        };
      }
      setState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c !== categoryName),
      }));
      pushToast({ title: `Kategori "${categoryName}" dihapus`, tone: 'info' });
      return {};
    };

    const addMenuItem: CafeContextValue['addMenuItem'] = (input) => {
      const cleanedName = input.name.trim();
      if (cleanedName.length < 2) {
        return { error: 'Nama produk minimal 2 karakter.' };
      }
      if (!Number.isFinite(input.price) || input.price <= 0) {
        return { error: 'Harga produk harus lebih dari Rp 0.' };
      }
      if (!Number.isFinite(input.stock) || input.stock < 0) {
        return { error: 'Stok tidak boleh bernilai negatif.' };
      }
      const isDrink =
        input.hasDrinkOptions ??
        (input.category.toLowerCase().includes('coffee') ||
          input.category.toLowerCase().includes('tea') ||
          input.category.toLowerCase().includes('kopi') ||
          input.category.toLowerCase().includes('minum'));

      const cleanedVariantPrices =
        input.variantPrices && Object.keys(input.variantPrices).length > 0
          ? input.variantPrices
          : undefined;
      const tempOptions = cleanedVariantPrices
        ? Object.keys(cleanedVariantPrices)
        : isDrink
          ? ['Iced', 'Hot']
          : undefined;

      const newProduct: MenuItem = {
        id: `menu-${Date.now()}`,
        name: cleanedName,
        category: input.category,
        price: Math.round(input.price),
        variantPrices: cleanedVariantPrices,
        stock: Math.round(input.stock),
        monogram: cleanedName.charAt(0).toUpperCase(),
        description: input.description?.trim() || undefined,
        prepMinutes: input.prepMinutes ? Math.max(1, Math.round(input.prepMinutes)) : 4,
        isActive: input.isActive ?? true,
        isBestSeller: input.isBestSeller ?? false,
        isNew: input.isNew ?? false,
        temperatureOptions: tempOptions,
        sugarOptions: isDrink ? ['Normal', 'Less Sugar', 'No Sugar'] : undefined,
        addons: input.addons ?? [],
      };
      setState((prev) => ({
        ...prev,
        menuItems: [...prev.menuItems, newProduct],
      }));
      pushToast({ title: `Produk "${cleanedName}" ditambahkan`, tone: 'success' });
      return {};
    };

    const updateMenuItem: CafeContextValue['updateMenuItem'] = (id, input) => {
      const cleanedName = input.name.trim();
      if (cleanedName.length < 2) {
        return { error: 'Nama produk minimal 2 karakter.' };
      }
      if (!Number.isFinite(input.price) || input.price <= 0) {
        return { error: 'Harga produk harus lebih dari Rp 0.' };
      }
      if (!Number.isFinite(input.stock) || input.stock < 0) {
        return { error: 'Stok tidak boleh bernilai negatif.' };
      }
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((item) => {
          if (item.id !== id) return item;
          const keepDrinkOpts =
            input.hasDrinkOptions !== undefined
              ? input.hasDrinkOptions
              : Boolean(item.temperatureOptions?.length);
          const nextVariantPrices =
            input.variantPrices && Object.keys(input.variantPrices).length > 0
              ? input.variantPrices
              : keepDrinkOpts
                ? item.variantPrices
                : undefined;
          const nextTempOptions = nextVariantPrices
            ? Object.keys(nextVariantPrices)
            : keepDrinkOpts
              ? item.temperatureOptions ?? ['Iced', 'Hot']
              : undefined;
          return {
            ...item,
            name: cleanedName,
            category: input.category,
            price: Math.round(input.price),
            variantPrices: nextVariantPrices,
            stock: Math.round(input.stock),
            monogram: cleanedName.charAt(0).toUpperCase(),
            description: input.description?.trim() || undefined,
            prepMinutes: input.prepMinutes
              ? Math.max(1, Math.round(input.prepMinutes))
              : item.prepMinutes,
            isActive: input.isActive ?? item.isActive ?? true,
            isBestSeller: input.isBestSeller ?? item.isBestSeller ?? false,
            isNew: input.isNew ?? item.isNew ?? false,
            temperatureOptions: nextTempOptions,
            sugarOptions: keepDrinkOpts
              ? item.sugarOptions ?? ['Normal', 'Less Sugar', 'No Sugar']
              : undefined,
          };
        }),
      }));
      pushToast({ title: `Produk "${cleanedName}" diperbarui`, tone: 'success' });
      return {};
    };

    const adjustMenuStock = (id: string, delta: number) => {
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((item) =>
          item.id === id
            ? { ...item, stock: Math.max(0, item.stock + delta) }
            : item
        ),
      }));
    };

    const toggleMenuItemActive = (id: string) => {
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((item) =>
          item.id === id ? { ...item, isActive: item.isActive === false } : item
        ),
      }));
    };

    const deleteMenuItem = (id: string) => {
      const usedInActiveOrder = state.orders.some(
        (o) =>
          o.status !== 'Selesai' &&
          o.status !== 'Dibatalkan' &&
          o.items.some((i) => i.menuItemId === id)
      );
      if (usedInActiveOrder) {
        return {
          error: 'Produk masih ada di pesanan aktif. Nonaktifkan atau set stok 0 sebagai gantinya.',
        };
      }
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.filter((item) => item.id !== id),
      }));
      pushToast({ title: 'Produk dihapus dari katalog', tone: 'info' });
      return {};
    };

    const addPickupSlot: CafeContextValue['addPickupSlot'] = (input) => {
      const cleanedTime = input.startTime.trim().replace(':', '.');
      if (!cleanedTime || !isValidSlotInterval(cleanedTime)) {
        return { error: 'Jam slot harus kelipatan 15 menit (contoh: 12.00, 12.15, 12.30).' };
      }
      if (!Number.isFinite(input.capacity) || input.capacity < 1) {
        return { error: 'Kapasitas pesanan minimal 1.' };
      }
      const duplicate = state.slots.some(
        (s) => s.dateLabel === input.dateLabel && s.startTime === cleanedTime
      );
      if (duplicate) {
        return { error: `Slot ${input.dateLabel} pukul ${cleanedTime} sudah ada.` };
      }
      const newSlot: PickupSlot = {
        id: `slot-${Date.now()}`,
        dateLabel: input.dateLabel,
        startTime: cleanedTime,
        capacity: Math.round(input.capacity),
        baseBookings: 0,
        isClosed: false,
      };
      setState((prev) => ({
        ...prev,
        slots: sortPickupSlots([...prev.slots, newSlot]),
      }));
      return {};
    };

    const updatePickupSlot: CafeContextValue['updatePickupSlot'] = (id, input) => {
      const cleanedTime = input.startTime.trim().replace(':', '.');
      if (!cleanedTime || !isValidSlotInterval(cleanedTime)) {
        return { error: 'Jam slot harus kelipatan 15 menit (contoh: 12.00, 12.15, 12.30).' };
      }
      if (!Number.isFinite(input.capacity) || input.capacity < 1) {
        return { error: 'Kapasitas pesanan minimal 1.' };
      }
      const duplicate = state.slots.some(
        (s) => s.id !== id && s.dateLabel === input.dateLabel && s.startTime === cleanedTime
      );
      if (duplicate) {
        return { error: `Slot ${input.dateLabel} pukul ${cleanedTime} sudah ada.` };
      }
      setState((prev) => ({
        ...prev,
        slots: sortPickupSlots(
          prev.slots.map((slot) =>
            slot.id === id
              ? {
                  ...slot,
                  dateLabel: input.dateLabel,
                  startTime: cleanedTime,
                  capacity: Math.round(input.capacity),
                }
              : slot
          )
        ),
      }));
      return {};
    };

    const toggleSlotClosed = (id: string) => {
      setState((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.id === id ? { ...slot, isClosed: !slot.isClosed } : slot
        ),
      }));
    };

    const deletePickupSlot = (id: string) => {
      const slot = state.slots.find((s) => s.id === id);
      if (!slot) return { error: 'Slot tidak ditemukan.' };
      const onlineCount = getSlotOnlineOrderCount(slot, state.orders);
      if (onlineCount > 0) {
        return {
          error: `Slot ${slot.startTime} masih memiliki ${onlineCount} pesanan aktif. Tutup slot sementara sebagai gantinya.`,
        };
      }
      setState((prev) => ({
        ...prev,
        slots: prev.slots.filter((s) => s.id !== id),
      }));
      pushToast({ title: `Slot ${slot.dateLabel} ${slot.startTime} dihapus`, tone: 'info' });
      return {};
    };

    const generateBatchSlots: CafeContextValue['generateBatchSlots'] = (input) => {
      const times = generateQuarterHourTimeOptions(input.startHour, input.endHour);
      const existingKeys = new Set(
        state.slots.map((s) => `${s.dateLabel}|${s.startTime}`)
      );
      const newSlots: PickupSlot[] = [];
      let counter = 0;
      for (const time of times) {
        if (existingKeys.has(`${input.dateLabel}|${time}`)) continue;
        newSlots.push({
          id: `slot-batch-${Date.now()}-${counter++}`,
          dateLabel: input.dateLabel,
          startTime: time,
          capacity: Math.max(1, Math.round(input.capacity)),
          baseBookings: 0,
          isClosed: false,
        });
      }
      if (newSlots.length > 0) {
        setState((prev) => ({
          ...prev,
          slots: sortPickupSlots([...prev.slots, ...newSlots]),
        }));
        pushToast({
          title: `${newSlots.length} slot baru dibuat`,
          description: `${input.dateLabel} (${times[0]}–${times[times.length - 1]})`,
          tone: 'success',
        });
      }
      return { createdCount: newSlots.length };
    };

    const updateMinLeadMinutes: CafeContextValue['updateMinLeadMinutes'] = (minutes) => {
      if (!Number.isFinite(minutes) || minutes < 0 || minutes > 120) {
        return { error: 'Lama jeda minimal harus antara 0 sampai 120 menit.' };
      }
      const rounded = Math.round(minutes);
      setState((prev) => ({
        ...prev,
        minLeadMinutes: rounded,
      }));
      return {};
    };

    const toggleStoreOpen = (closedMessage?: string) => {
      setState((prev) => {
        const nextOpen = !prev.storeStatus.isOpen;
        return {
          ...prev,
          storeStatus: {
            ...prev.storeStatus,
            isOpen: nextOpen,
            closedMessage:
              closedMessage?.trim() || prev.storeStatus.closedMessage,
          },
        };
      });
      pushToast({
        title: state.storeStatus.isOpen
          ? 'Pemesanan online dijeda sementara'
          : 'EduCafe kembali dibuka untuk pemesanan',
        tone: state.storeStatus.isOpen ? 'warning' : 'success',
      });
    };

    const addVoucher: CafeContextValue['addVoucher'] = (input) => {
      const code = input.code.trim().toUpperCase().replace(/\s+/g, '');
      if (code.length < 3) {
        return { error: 'Kode promo minimal 3 karakter.' };
      }
      if (state.vouchers.some((v) => v.code.toUpperCase() === code)) {
        return { error: `Kode promo "${code}" sudah terdaftar.` };
      }
      if (!Number.isFinite(input.value) || input.value <= 0) {
        return { error: 'Nilai potongan harus lebih dari 0.' };
      }
      const newVoucher: Voucher = {
        ...input,
        code,
        isActive: true,
      };
      setState((prev) => ({
        ...prev,
        vouchers: [...prev.vouchers, newVoucher],
      }));
      pushToast({ title: `Promo ${code} diaktifkan`, tone: 'success' });
      return {};
    };

    const toggleVoucherActive = (code: string) => {
      setState((prev) => ({
        ...prev,
        vouchers: prev.vouchers.map((v) =>
          v.code === code ? { ...v, isActive: !v.isActive } : v
        ),
      }));
    };

    const deleteVoucher = (code: string) => {
      setState((prev) => ({
        ...prev,
        vouchers: prev.vouchers.filter((v) => v.code !== code),
      }));
    };

    const setSimulatedServerTime = (minutes: number) => {
      const nowMs = Date.now();
      const clamped = Math.max(0, Math.min(1439, Math.round(minutes)));
      setState((prev) => {
        const current = getLiveServerSnapshot(prev.serverClock, nowMs);
        return {
          ...prev,
          serverClock: {
            date: current.date,
            baseMinutes: clamped,
            anchorRealMs: nowMs,
          },
        };
      });
      setClockTickMs(nowMs);
    };

    const advanceSimulatedServerMinutes = (deltaMinutes: number) => {
      const nowMs = Date.now();
      setState((prev) => {
        const current = getLiveServerSnapshot(prev.serverClock, nowMs);
        const rawNext = current.minutes + Math.round(deltaMinutes);
        const dayShift = Math.floor(rawNext / 1440);
        const nextMinutes = ((rawNext % 1440) + 1440) % 1440;
        const nextDate =
          dayShift === 0 ? current.date : addDaysToDateKey(current.date, dayShift);
        return {
          ...prev,
          serverClock: {
            date: nextDate,
            baseMinutes: nextMinutes,
            anchorRealMs: nowMs,
          },
        };
      });
      setClockTickMs(nowMs);
    };

    const syncToRealClock = () => {
      const now = new Date();
      const nowMs = now.getTime();
      const minutes = now.getHours() * 60 + now.getMinutes();
      setState((prev) => ({
        ...prev,
        serverClock: {
          date: formatDateKey(now),
          baseMinutes: minutes,
          anchorRealMs: nowMs,
        },
      }));
      setClockTickMs(nowMs);
      pushToast({
        title: 'Jam server disinkronkan ke waktu nyata',
        tone: 'info',
      });
    };

    const simulateNextDay = () => {
      const nowMs = Date.now();
      setState((prev) => {
        const current = getLiveServerSnapshot(prev.serverClock, nowMs);
        const nextDate = addDaysToDateKey(current.date, 1);
        return {
          ...prev,
          serverClock: {
            date: nextDate,
            baseMinutes: DEFAULT_SERVER_START_MINUTES,
            anchorRealMs: nowMs,
          },
        };
      });
      setClockTickMs(nowMs);
      pushToast({
        title: 'Simulasi hari berikutnya aktif',
        description: 'Nomor order berikutnya akan otomatis reset ke 001.',
        tone: 'info',
      });
    };

    const resetDemoData = () => {
      const nowMs = Date.now();
      const fresh = createInitialCafeState(nowMs);
      setState(fresh);
      setClockTickMs(nowMs);
      setCart(DEFAULT_DEMO_CART.map((item) => ({ ...item })));
      setActiveCustomerOrderId(DEFAULT_CUSTOMER_ORDER_ID);
      pushToast({
        title: 'Data prototipe dikembalikan ke awal',
        tone: 'info',
      });
    };

    return {
      state: {
        ...state,
        minLeadMinutes: state.minLeadMinutes ?? DEFAULT_MIN_LEAD_MINUTES,
      },
      serverTime,
      currentUser,
      cart,
      activeCustomerOrderId,
      setActiveCustomerOrderId,
      toasts,
      pushToast,
      dismissToast,
      soundEnabled,
      toggleSound,
      loginWithCredentials,
      loginAsDemoRole,
      switchRole,
      logout,
      addToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      reorderFromOrder,
      placeOrder,
      cancelCustomerOrder,
      rateCustomerOrder,
      adminProcessOrder,
      adminMarkReady,
      adminCompleteOrder,
      adminCancelOrder,
      adminCreateWalkInOrder,
      baristaStartOrder,
      baristaMarkReady,
      baristaRecallOrder,
      baristaCompleteOrder,
      addCategory,
      deleteCategory,
      addMenuItem,
      updateMenuItem,
      adjustMenuStock,
      toggleMenuItemActive,
      deleteMenuItem,
      addPickupSlot,
      updatePickupSlot,
      toggleSlotClosed,
      deletePickupSlot,
      generateBatchSlots,
      updateMinLeadMinutes,
      toggleStoreOpen,
      addVoucher,
      toggleVoucherActive,
      deleteVoucher,
      setSimulatedServerTime,
      advanceSimulatedServerMinutes,
      syncToRealClock,
      simulateNextDay,
      resetDemoData,
    };
  }, [
    state,
    serverTime,
    currentUser,
    cart,
    activeCustomerOrderId,
    toasts,
    soundEnabled,
    pushToast,
    dismissToast,
    toggleSound,
  ]);

  return <CafeContext.Provider value={value}>{children}</CafeContext.Provider>;
}

export function useCafe(): CafeContextValue {
  const ctx = useContext(CafeContext);
  if (!ctx) {
    throw new Error('useCafe must be used inside CafeProvider');
  }
  return ctx;
}
