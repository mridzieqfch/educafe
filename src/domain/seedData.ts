import { DEFAULT_MIN_LEAD_MINUTES, formatDateKey } from './cafeLogic';
import type { AuthUser, CafeState, MenuItem, Order, PickupSlot } from './types';

export const DEFAULT_CUSTOMER_ORDER_ID = 'order-004';
export const DEFAULT_SERVER_START_MINUTES = 12 * 60; // 12.00 WIB

export const DEMO_ACCOUNTS: Record<'pelanggan' | 'admin' | 'barista', AuthUser> = {
  pelanggan: {
    name: 'Raka Pratama',
    email: 'raka.pratama@itpln.ac.id',
    role: 'pelanggan',
  },
  admin: {
    name: 'Siti Rahma',
    email: 'admin@itpln.ac.id',
    role: 'admin',
  },
  barista: {
    name: 'Dimas Arya',
    email: 'barista@itpln.ac.id',
    role: 'barista',
  },
};

export const INITIAL_CATEGORIES: string[] = ['Kopi', 'Non-kopi', 'Makanan'];

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  {
    id: 'menu-kopi-susu',
    name: 'Kopi Susu',
    category: 'Kopi',
    price: 15000,
    stock: 14,
    monogram: 'K',
  },
  {
    id: 'menu-americano',
    name: 'Americano',
    category: 'Kopi',
    price: 12000,
    stock: 10,
    monogram: 'A',
  },
  {
    id: 'menu-teh-tarik',
    name: 'Teh Tarik',
    category: 'Non-kopi',
    price: 16000,
    stock: 9,
    monogram: 'T',
  },
  {
    id: 'menu-cokelat-panas',
    name: 'Cokelat Panas',
    category: 'Non-kopi',
    price: 18000,
    stock: 0,
    monogram: 'C',
  },
  {
    id: 'menu-roti-bakar',
    name: 'Roti Bakar',
    category: 'Makanan',
    price: 14000,
    stock: 7,
    monogram: 'R',
  },
];

// 15-minute pickup slots with realistic occupancy:
// 12.00: Order 002 (active), Order 001 (Dibatalkan -> 0) => 1 active + 3 baseBookings = 4 dari 8
// 12.15: Order 003 (active), Order 004 (active) => 2 active + 4 baseBookings = 6 dari 8 (Sisa 2)
// 12.30: 0 active + 8 baseBookings = 8 dari 8 (Penuh)
// 12.45: Order 005 (active) => 1 active + 1 baseBookings = 2 dari 8 (Sisa 6)
// 13.00: 0 active + 1 baseBookings = 1 dari 8 (Sisa 7)
// 13.15: 0 active + 0 baseBookings = 0 dari 8 (Sisa 8)
export const INITIAL_SLOTS: PickupSlot[] = [
  {
    id: 'slot-1200',
    dateLabel: 'Hari ini',
    startTime: '12.00',
    capacity: 8,
    baseBookings: 3,
  },
  {
    id: 'slot-1215',
    dateLabel: 'Hari ini',
    startTime: '12.15',
    capacity: 8,
    baseBookings: 4,
  },
  {
    id: 'slot-1230',
    dateLabel: 'Hari ini',
    startTime: '12.30',
    capacity: 8,
    baseBookings: 8,
  },
  {
    id: 'slot-1245',
    dateLabel: 'Hari ini',
    startTime: '12.45',
    capacity: 8,
    baseBookings: 1,
  },
  {
    id: 'slot-1300',
    dateLabel: 'Hari ini',
    startTime: '13.00',
    capacity: 8,
    baseBookings: 1,
  },
  {
    id: 'slot-1315',
    dateLabel: 'Hari ini',
    startTime: '13.15',
    capacity: 8,
    baseBookings: 0,
  },
];

export function createInitialOrders(todayDate: string): Order[] {
  return [
    {
      id: 'order-005',
      code: '005',
      orderDate: todayDate,
      dailySequence: 5,
      customerName: 'Ayu Lestari',
      customerEmail: 'ayu.lestari@itpln.ac.id',
      slotId: 'slot-1245',
      slotTime: '12.45',
      slotDateLabel: 'Hari ini',
      items: [
        { menuItemId: 'menu-teh-tarik', name: 'Teh Tarik', price: 16000, quantity: 1 },
      ],
      total: 16000,
      status: 'Diterima',
      history: [{ status: 'Diterima', time: '11.59', actor: 'Sistem' }],
      createdAt: 1700000120000,
    },
    {
      id: DEFAULT_CUSTOMER_ORDER_ID,
      code: '004',
      orderDate: todayDate,
      dailySequence: 4,
      customerName: 'Raka Pratama',
      customerEmail: 'raka.pratama@itpln.ac.id',
      slotId: 'slot-1215',
      slotTime: '12.15',
      slotDateLabel: 'Hari ini',
      items: [
        { menuItemId: 'menu-kopi-susu', name: 'Kopi Susu', price: 15000, quantity: 1 },
        { menuItemId: 'menu-teh-tarik', name: 'Teh Tarik', price: 16000, quantity: 1 },
      ],
      total: 31000,
      status: 'Diterima',
      history: [{ status: 'Diterima', time: '11.58', actor: 'Sistem' }],
      createdAt: 1700000100000,
    },
    {
      id: 'order-003',
      code: '003',
      orderDate: todayDate,
      dailySequence: 3,
      customerName: 'Nadia Putri',
      customerEmail: 'nadia.putri@itpln.ac.id',
      slotId: 'slot-1215',
      slotTime: '12.15',
      slotDateLabel: 'Hari ini',
      items: [
        { menuItemId: 'menu-americano', name: 'Americano', price: 12000, quantity: 1 },
      ],
      total: 12000,
      status: 'Diproses',
      history: [
        { status: 'Diterima', time: '11.50', actor: 'Sistem' },
        { status: 'Diproses', time: '11.55', actor: 'Admin' },
      ],
      createdAt: 1700000080000,
    },
    {
      id: 'order-002',
      code: '002',
      orderDate: todayDate,
      dailySequence: 2,
      customerName: 'Budi Santoso',
      customerEmail: 'budi.santoso@itpln.ac.id',
      slotId: 'slot-1200',
      slotTime: '12.00',
      slotDateLabel: 'Hari ini',
      items: [
        { menuItemId: 'menu-roti-bakar', name: 'Roti Bakar', price: 14000, quantity: 1 },
        { menuItemId: 'menu-kopi-susu', name: 'Kopi Susu', price: 15000, quantity: 1 },
      ],
      total: 29000,
      status: 'Siap diambil',
      history: [
        { status: 'Diterima', time: '11.42', actor: 'Sistem' },
        { status: 'Diproses', time: '11.46', actor: 'Admin' },
        { status: 'Siap diambil', time: '11.54', actor: 'Barista' },
      ],
      createdAt: 1700000040000,
    },
    {
      id: 'order-001',
      code: '001',
      orderDate: todayDate,
      dailySequence: 1,
      customerName: 'Fajar Hidayat',
      customerEmail: 'fajar.hidayat@itpln.ac.id',
      slotId: 'slot-1200',
      slotTime: '12.00',
      slotDateLabel: 'Hari ini',
      items: [
        { menuItemId: 'menu-kopi-susu', name: 'Kopi Susu', price: 15000, quantity: 1 },
      ],
      total: 15000,
      status: 'Dibatalkan',
      history: [
        { status: 'Diterima', time: '11.35', actor: 'Sistem' },
        { status: 'Dibatalkan', time: '11.39', actor: 'Pelanggan' },
      ],
      createdAt: 1700000020000,
    },
  ];
}

export function createInitialCafeState(nowMs: number = Date.now()): CafeState {
  const todayDate = formatDateKey(new Date(nowMs));
  return {
    categories: [...INITIAL_CATEGORIES],
    menuItems: INITIAL_MENU_ITEMS.map((item) => ({ ...item })),
    slots: INITIAL_SLOTS.map((slot) => ({ ...slot })),
    orders: createInitialOrders(todayDate),
    minLeadMinutes: DEFAULT_MIN_LEAD_MINUTES,
    orderSequenceDate: todayDate,
    dailyOrderSequence: 5, // Next order today will be 006; resets to 001 on next day
    serverClock: {
      date: todayDate,
      baseMinutes: DEFAULT_SERVER_START_MINUTES, // 12.00
      anchorRealMs: nowMs,
    },
  };
}
