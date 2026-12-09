import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  addItemToCart,
  buildOrderFromCart,
  canCancelOrder,
  deriveDisplayNameFromEmail,
  resolveRoleFromEmail,
  transitionOrderStatus,
  updateCartItemQuantity,
  validateAuthInput,
} from '../domain/cafeLogic';
import { createInitialCafeState, DEMO_ACCOUNTS } from '../domain/seedData';
import type {
  AuthUser,
  CafeState,
  CartItem,
  MenuItem,
  Order,
  PickupSlot,
  UserRole,
} from '../domain/types';

const STORAGE_KEY = 'educafe_itpln_state_v1';
const USER_STORAGE_KEY = 'educafe_itpln_user_v1';
const CART_STORAGE_KEY = 'educafe_itpln_cart_v1';

const DEFAULT_DEMO_CART: CartItem[] = [
  { menuItemId: 'menu-kopi-susu', quantity: 1 },
  { menuItemId: 'menu-teh-tarik', quantity: 1 },
];

interface CafeContextValue {
  state: CafeState;
  currentUser: AuthUser | null;
  cart: CartItem[];
  activeCustomerOrderId: string | null;
  setActiveCustomerOrderId: (orderId: string | null) => void;
  loginWithCredentials: (params: {
    mode: 'masuk' | 'daftar';
    name?: string;
    email: string;
    password: string;
  }) => { error?: string };
  loginAsDemoRole: (role: UserRole) => void;
  switchRole: (role: UserRole) => void;
  logout: () => void;
  addToCart: (menuItemId: string) => void;
  updateCartQty: (menuItemId: string, delta: number) => void;
  clearCart: () => void;
  placeOrder: (slotId: string) => { order?: Order; error?: string };
  cancelCustomerOrder: (orderId: string) => void;
  adminProcessOrder: (orderId: string) => void;
  adminCompleteOrder: (orderId: string) => void;
  baristaMarkReady: (orderId: string) => void;
  addCategory: (categoryName: string) => { error?: string };
  addMenuItem: (input: {
    name: string;
    category: string;
    price: number;
    stock: number;
  }) => { error?: string };
  updateMenuItem: (
    id: string,
    input: { name: string; category: string; price: number; stock: number }
  ) => { error?: string };
  addPickupSlot: (input: {
    dateLabel: string;
    startTime: string;
    capacity: number;
  }) => { error?: string };
  updatePickupSlot: (
    id: string,
    input: { dateLabel: string; startTime: string; capacity: number }
  ) => { error?: string };
  resetDemoData: () => void;
}

const CafeContext = createContext<CafeContextValue | null>(null);

function loadPersistedState(): CafeState {
  if (typeof window === 'undefined') return createInitialCafeState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCafeState();
    const parsed = JSON.parse(raw) as CafeState;
    if (
      parsed &&
      Array.isArray(parsed.menuItems) &&
      Array.isArray(parsed.slots) &&
      Array.isArray(parsed.orders) &&
      Array.isArray(parsed.categories)
    ) {
      return parsed;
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
      return parsed;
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
    return DEMO_ACCOUNTS[roleParam];
  }
  if (params.get('autostart') === '1') {
    return DEMO_ACCOUNTS.pelanggan;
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

export function CafeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CafeState>(loadPersistedState);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(loadInitialUser);
  const [cart, setCart] = useState<CartItem[]>(loadPersistedCart);
  const [activeCustomerOrderId, setActiveCustomerOrderId] = useState<string | null>('order-a');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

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

  // Keep cart synchronized with live stock changes from Admin
  useEffect(() => {
    setCart((prevCart) => {
      const itemMap = new Map(state.menuItems.map((m) => [m.id, m]));
      let changed = false;
      const nextCart: CartItem[] = [];
      for (const entry of prevCart) {
        const product = itemMap.get(entry.menuItemId);
        if (!product || product.stock <= 0) {
          changed = true;
          continue;
        }
        if (entry.quantity > product.stock) {
          changed = true;
          nextCart.push({ ...entry, quantity: product.stock });
        } else {
          nextCart.push(entry);
        }
      }
      return changed ? nextCart : prevCart;
    });
  }, [state.menuItems]);

  const value = useMemo<CafeContextValue>(() => {
    const loginWithCredentials: CafeContextValue['loginWithCredentials'] = (params) => {
      const validationError = validateAuthInput(params);
      if (validationError) {
        return { error: validationError };
      }
      const normalizedEmail = params.email.trim().toLowerCase();
      const role = resolveRoleFromEmail(normalizedEmail);
      const displayName =
        params.mode === 'daftar' && params.name?.trim()
          ? params.name.trim()
          : role === 'admin'
            ? DEMO_ACCOUNTS.admin.name
            : role === 'barista'
              ? DEMO_ACCOUNTS.barista.name
              : deriveDisplayNameFromEmail(normalizedEmail);

      setCurrentUser({
        name: displayName,
        email: normalizedEmail,
        role,
      });
      return {};
    };

    const loginAsDemoRole = (role: UserRole) => {
      setCurrentUser({ ...DEMO_ACCOUNTS[role] });
    };

    const switchRole = (role: UserRole) => {
      setCurrentUser({ ...DEMO_ACCOUNTS[role] });
    };

    const logout = () => {
      setCurrentUser(null);
    };

    const addToCart = (menuItemId: string) => {
      const product = state.menuItems.find((m) => m.id === menuItemId);
      if (!product) return;
      setCart((prev) => addItemToCart(prev, product));
    };

    const updateCartQty = (menuItemId: string, delta: number) => {
      const product = state.menuItems.find((m) => m.id === menuItemId);
      const maxStock = product ? product.stock : 0;
      setCart((prev) => updateCartItemQuantity(prev, menuItemId, delta, maxStock));
    };

    const clearCart = () => {
      setCart([]);
    };

    const placeOrder = (slotId: string) => {
      const slot = state.slots.find((s) => s.id === slotId);
      if (!slot) {
        return { error: 'Pilih jadwal pickup terlebih dahulu.' };
      }
      const user = currentUser ?? DEMO_ACCOUNTS.pelanggan;
      const result = buildOrderFromCart({
        cart,
        menuItems: state.menuItems,
        slot,
        orders: state.orders,
        customerName: user.name,
        customerEmail: user.email,
        nextOrderIndex: state.nextOrderIndex,
      });

      if (result.error || !result.order) {
        return { error: result.error || 'Gagal membuat pesanan.' };
      }

      const createdOrder = result.order;
      setState((prev) => {
        const qtyById = new Map(createdOrder.items.map((i) => [i.menuItemId, i.quantity]));
        return {
          ...prev,
          menuItems: prev.menuItems.map((item) => {
            const orderedQty = qtyById.get(item.id) ?? 0;
            return orderedQty > 0
              ? { ...item, stock: Math.max(0, item.stock - orderedQty) }
              : item;
          }),
          orders: [createdOrder, ...prev.orders],
          nextOrderIndex: prev.nextOrderIndex + 1,
        };
      });
      setCart([]);
      setActiveCustomerOrderId(createdOrder.id);
      return { order: createdOrder };
    };

    const cancelCustomerOrder = (orderId: string) => {
      setState((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target || !canCancelOrder(target.status)) return prev;

        const qtyById = new Map(target.items.map((i) => [i.menuItemId, i.quantity]));
        return {
          ...prev,
          menuItems: prev.menuItems.map((item) => {
            const restoreQty = qtyById.get(item.id) ?? 0;
            return restoreQty > 0 ? { ...item, stock: item.stock + restoreQty } : item;
          }),
          orders: prev.orders.map((order) =>
            order.id === orderId
              ? transitionOrderStatus(order, 'Dibatalkan', 'Pelanggan')
              : order
          ),
        };
      });
    };

    const adminProcessOrder = (orderId: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) =>
          order.id === orderId && order.status === 'Diterima'
            ? transitionOrderStatus(order, 'Diproses', 'Admin')
            : order
        ),
      }));
    };

    const adminCompleteOrder = (orderId: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) =>
          order.id === orderId && order.status === 'Siap diambil'
            ? transitionOrderStatus(order, 'Selesai', 'Admin')
            : order
        ),
      }));
    };

    const baristaMarkReady = (orderId: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) =>
          order.id === orderId &&
          (order.status === 'Diterima' || order.status === 'Diproses')
            ? transitionOrderStatus(order, 'Siap diambil', 'Barista')
            : order
        ),
      }));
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
      const newProduct: MenuItem = {
        id: `menu-${Date.now()}`,
        name: cleanedName,
        category: input.category,
        price: Math.round(input.price),
        stock: Math.round(input.stock),
        monogram: cleanedName.charAt(0).toUpperCase(),
      };
      setState((prev) => ({
        ...prev,
        menuItems: [...prev.menuItems, newProduct],
      }));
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
        menuItems: prev.menuItems.map((item) =>
          item.id === id
            ? {
                ...item,
                name: cleanedName,
                category: input.category,
                price: Math.round(input.price),
                stock: Math.round(input.stock),
                monogram: cleanedName.charAt(0).toUpperCase(),
              }
            : item
        ),
      }));
      return {};
    };

    const addPickupSlot: CafeContextValue['addPickupSlot'] = (input) => {
      const cleanedTime = input.startTime.trim();
      if (!cleanedTime) {
        return { error: 'Pilih jam mulai slot pickup.' };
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
      };
      setState((prev) => ({
        ...prev,
        slots: [...prev.slots, newSlot],
      }));
      return {};
    };

    const updatePickupSlot: CafeContextValue['updatePickupSlot'] = (id, input) => {
      if (!Number.isFinite(input.capacity) || input.capacity < 1) {
        return { error: 'Kapasitas pesanan minimal 1.' };
      }
      setState((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.id === id
            ? {
                ...slot,
                dateLabel: input.dateLabel,
                startTime: input.startTime,
                capacity: Math.round(input.capacity),
              }
            : slot
        ),
      }));
      return {};
    };

    const resetDemoData = () => {
      const fresh = createInitialCafeState();
      setState(fresh);
      setCart([
        { menuItemId: 'menu-kopi-susu', quantity: 1 },
        { menuItemId: 'menu-teh-tarik', quantity: 1 },
      ]);
      setActiveCustomerOrderId('order-a');
    };

    return {
      state,
      currentUser,
      cart,
      activeCustomerOrderId,
      setActiveCustomerOrderId,
      loginWithCredentials,
      loginAsDemoRole,
      switchRole,
      logout,
      addToCart,
      updateCartQty,
      clearCart,
      placeOrder,
      cancelCustomerOrder,
      adminProcessOrder,
      adminCompleteOrder,
      baristaMarkReady,
      addCategory,
      addMenuItem,
      updateMenuItem,
      addPickupSlot,
      updatePickupSlot,
      resetDemoData,
    };
  }, [state, currentUser, cart, activeCustomerOrderId]);

  return <CafeContext.Provider value={value}>{children}</CafeContext.Provider>;
}

export function useCafe(): CafeContextValue {
  const ctx = useContext(CafeContext);
  if (!ctx) {
    throw new Error('useCafe must be used inside CafeProvider');
  }
  return ctx;
}
