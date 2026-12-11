import {
  buildCartItemKey,
  DEFAULT_MIN_LEAD_MINUTES,
  formatDateKey,
  generatePickupPin,
} from './cafeLogic';
import type {
  AuthUser,
  CafeState,
  CartItem,
  MenuAddon,
  MenuItem,
  Order,
  PickupSlot,
  RegisteredAccount,
  Voucher,
} from './types';

export const DEFAULT_CUSTOMER_ORDER_ID = 'order-004';
export const DEFAULT_SERVER_START_MINUTES = 12 * 60; // 12.00 WIB
export const DEMO_PASSWORD = 'educafe123';

export const DEMO_ACCOUNTS: Record<'pelanggan' | 'admin' | 'barista', AuthUser> = {
  pelanggan: {
    name: 'Raka Pratama',
    email: 'raka.pratama@itpln.ac.id',
    role: 'pelanggan',
    unitOrNim: '202331042 · Teknik Informatika',
  },
  admin: {
    name: 'Siti Rahma',
    email: 'admin@itpln.ac.id',
    role: 'admin',
    unitOrNim: 'Pengelola EduCafe ITPLN',
  },
  barista: {
    name: 'Dimas Arya',
    email: 'barista@itpln.ac.id',
    role: 'barista',
    unitOrNim: 'Barista Shift Siang',
  },
};

export const INITIAL_ACCOUNTS: RegisteredAccount[] = [
  {
    id: 'acc-pelanggan-raka',
    ...DEMO_ACCOUNTS.pelanggan,
    password: DEMO_PASSWORD,
    createdAt: 1700000000000,
  },
  {
    id: 'acc-admin-siti',
    ...DEMO_ACCOUNTS.admin,
    password: DEMO_PASSWORD,
    createdAt: 1700000000001,
  },
  {
    id: 'acc-barista-dimas',
    ...DEMO_ACCOUNTS.barista,
    password: DEMO_PASSWORD,
    createdAt: 1700000000002,
  },
  {
    id: 'acc-pelanggan-nadia',
    name: 'Nadia Putri',
    email: 'nadia.putri@itpln.ac.id',
    role: 'pelanggan',
    unitOrNim: '202211018 · Teknik Elektro',
    password: DEMO_PASSWORD,
    createdAt: 1700000000003,
  },
];

export const INITIAL_CATEGORIES: string[] = [
  'Coffee',
  'Non Coffee',
  'Tea',
  'Bottle',
  'Pastry',
  'Bread',
  'Waffle',
  'Pudding',
];

/** Official Add On list from the EduCafe ITPLN Menu board */
export const DRINK_ADDONS: MenuAddon[] = [
  { id: 'addon-espresso', name: 'Espresso Single Shot', price: 5000 },
  { id: 'addon-whip-cream', name: 'Whip Cream', price: 5000 },
  { id: 'addon-crumble-oreo', name: 'Crumble Oreo', price: 3000 },
  { id: 'addon-lychee', name: 'Lychee', price: 3000 },
  { id: 'addon-ice-cream', name: 'Ice Cream', price: 3000 },
  { id: 'addon-up-size', name: 'Up Size', price: 5000 },
];

const STANDARD_SUGAR = ['Normal', 'Less Sugar', 'No Sugar'];

function makeDrink(params: {
  id: string;
  name: string;
  category: 'Coffee' | 'Non Coffee' | 'Tea';
  description: string;
  iced?: number;
  hot?: number;
  liter?: number;
  stock?: number;
  prepMinutes?: number;
  isBestSeller?: boolean;
  isNew?: boolean;
  sugarOptions?: string[];
  addons?: MenuAddon[];
}): MenuItem {
  const variantPrices: Record<string, number> = {};
  const temperatureOptions: string[] = [];

  if (params.iced !== undefined) {
    temperatureOptions.push('Iced');
    variantPrices['Iced'] = params.iced;
  }
  if (params.hot !== undefined) {
    temperatureOptions.push('Hot');
    variantPrices['Hot'] = params.hot;
  }
  if (params.liter !== undefined) {
    temperatureOptions.push('1 Liter');
    variantPrices['1 Liter'] = params.liter;
  }

  const defaultPrice = params.iced ?? params.hot ?? params.liter ?? 15000;

  return {
    id: params.id,
    name: params.name,
    category: params.category,
    price: defaultPrice,
    variantPrices,
    stock: params.stock ?? 15,
    monogram: params.name.charAt(0).toUpperCase(),
    description: params.description,
    prepMinutes: params.prepMinutes ?? 4,
    isActive: true,
    isBestSeller: params.isBestSeller ?? false,
    isNew: params.isNew ?? false,
    temperatureOptions,
    sugarOptions: params.sugarOptions ?? STANDARD_SUGAR,
    addons: params.addons ?? DRINK_ADDONS.map((a) => ({ ...a })),
  };
}

function makeFood(params: {
  id: string;
  name: string;
  category: 'Bottle' | 'Pastry' | 'Bread' | 'Waffle' | 'Pudding';
  price: number;
  description: string;
  stock?: number;
  prepMinutes?: number;
  isBestSeller?: boolean;
  isNew?: boolean;
  addons?: MenuAddon[];
}): MenuItem {
  return {
    id: params.id,
    name: params.name,
    category: params.category,
    price: params.price,
    stock: params.stock ?? 10,
    monogram: params.name.charAt(0).toUpperCase(),
    description: params.description,
    prepMinutes: params.prepMinutes ?? 3,
    isActive: true,
    isBestSeller: params.isBestSeller ?? false,
    isNew: params.isNew ?? false,
    addons: params.addons ?? [],
  };
}

/**
 * Full real EduCafe ITPLN menu (43 items across 8 categories + official Add Ons)
 * transcribed directly from the official EduCafe ITPLN menu board.
 */
export const INITIAL_MENU_ITEMS: MenuItem[] = [
  // ===================== COFFEE (17 items) =====================
  makeDrink({
    id: 'menu-tubruk',
    name: 'Tubruk',
    category: 'Coffee',
    hot: 6000,
    stock: 18,
    prepMinutes: 3,
    description: 'Kopi hitam seduh tubruk klasik khas kampus dengan aroma pekat.',
  }),
  makeDrink({
    id: 'menu-espresso-single',
    name: 'Espresso Single Shot',
    category: 'Coffee',
    hot: 7000,
    stock: 20,
    prepMinutes: 2,
    sugarOptions: ['No Sugar', 'Less Sugar', 'Normal'],
    description: 'Ekstraksi single shot espresso pekat untuk booster energi kuliah.',
  }),
  makeDrink({
    id: 'menu-americano',
    name: 'Americano',
    category: 'Coffee',
    iced: 13000,
    hot: 11000,
    liter: 60000,
    stock: 16,
    prepMinutes: 3,
    isBestSeller: true,
    sugarOptions: ['No Sugar', 'Less Sugar', 'Normal'],
    description: 'Espresso house blend dengan air mineral, rasa bersih dan seimbang.',
  }),
  makeDrink({
    id: 'menu-berrycano',
    name: 'Berrycano',
    category: 'Coffee',
    iced: 17000,
    liter: 80000,
    stock: 12,
    prepMinutes: 4,
    isNew: true,
    description: 'Americano dingin segar berpadu manis asam sirup berry.',
  }),
  makeDrink({
    id: 'menu-orangecano',
    name: 'Orangecano',
    category: 'Coffee',
    iced: 17000,
    liter: 80000,
    stock: 12,
    prepMinutes: 4,
    isNew: true,
    description: 'Espresso dingin dengan sentuhan jeruk citrus yang menyegarkan.',
  }),
  makeDrink({
    id: 'menu-affogato',
    name: 'Affogato',
    category: 'Coffee',
    iced: 14000,
    stock: 9,
    prepMinutes: 4,
    sugarOptions: ['Normal'],
    description: 'Es krim vanila lembut disiram shot espresso panas.',
  }),
  makeDrink({
    id: 'menu-edu-coffee',
    name: 'Edu Coffee',
    category: 'Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 20,
    prepMinutes: 4,
    isBestSeller: true,
    description: 'Signature kopi susu gula aren andalan EduCafe ITPLN.',
  }),
  makeDrink({
    id: 'menu-cappucino',
    name: 'Cappucino',
    category: 'Coffee',
    iced: 18000,
    hot: 16000,
    liter: 85000,
    stock: 14,
    prepMinutes: 4,
    description: 'Espresso dengan susu creamy dan lapisan microfoam tebal.',
  }),
  makeDrink({
    id: 'menu-caffe-latte',
    name: 'Caffe Latte',
    category: 'Coffee',
    iced: 18000,
    hot: 16000,
    liter: 85000,
    stock: 14,
    prepMinutes: 4,
    description: 'Perpaduan seimbang espresso dan susu segar yang lembut.',
  }),
  makeDrink({
    id: 'menu-butterscotch-latte',
    name: 'Butterscotch Latte',
    category: 'Coffee',
    iced: 20000,
    hot: 18000,
    liter: 95000,
    stock: 12,
    prepMinutes: 5,
    description: 'Latte creamy dengan aroma butterscotch manis gurih.',
  }),
  makeDrink({
    id: 'menu-vanilla-latte',
    name: 'Vanilla Latte',
    category: 'Coffee',
    iced: 20000,
    hot: 18000,
    liter: 95000,
    stock: 12,
    prepMinutes: 5,
    description: 'Espresso dan susu segar berpadu manis lembut sirup vanila.',
  }),
  makeDrink({
    id: 'menu-spanish-latte',
    name: 'Spanish Latte',
    category: 'Coffee',
    iced: 20000,
    hot: 18000,
    liter: 95000,
    stock: 12,
    prepMinutes: 5,
    description: 'Kopi susu kaya rasa dengan susu kental manis ala Spanyol.',
  }),
  makeDrink({
    id: 'menu-moccacino-latte',
    name: 'Moccacino Latte',
    category: 'Coffee',
    iced: 20000,
    hot: 18000,
    liter: 95000,
    stock: 11,
    prepMinutes: 5,
    description: 'Kombinasi espresso, cokelat premium, dan susu segar.',
  }),
  makeDrink({
    id: 'menu-salted-caramel-latte',
    name: 'Salted Caramel Latte',
    category: 'Coffee',
    iced: 20000,
    hot: 18000,
    liter: 95000,
    stock: 11,
    prepMinutes: 5,
    description: 'Latte manis gurih dengan saus salted caramel lembut.',
  }),
  makeDrink({
    id: 'menu-mont-blanc',
    name: 'Mont Blanc',
    category: 'Coffee',
    iced: 22000,
    stock: 8,
    prepMinutes: 5,
    isNew: true,
    description: 'Kopi dingin spesial dengan cream dingin manis aromatik di atasnya.',
  }),
  makeDrink({
    id: 'menu-caramel-macchiato',
    name: 'Caramel Macchiato',
    category: 'Coffee',
    iced: 24000,
    stock: 9,
    prepMinutes: 5,
    description: 'Susu vanila berlapis espresso dengan topping saus karamel.',
  }),
  makeDrink({
    id: 'menu-butterscotch-sea-salt',
    name: 'Butterscotch Sea Salt',
    category: 'Coffee',
    iced: 24000,
    stock: 10,
    prepMinutes: 5,
    isBestSeller: true,
    description: 'Butterscotch latte dingin dengan foam sea salt gurih favorit.',
  }),

  // ===================== NON COFFEE (5 items) =====================
  makeDrink({
    id: 'menu-matcha-latte',
    name: 'Matcha Latte',
    category: 'Non Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 3, // Low stock example for Admin restock alert
    prepMinutes: 4,
    isBestSeller: true,
    description: 'Green tea matcha Jepang autentik dengan susu segar creamy.',
  }),
  makeDrink({
    id: 'menu-red-velvet-latte',
    name: 'Red Velvet Latte',
    category: 'Non Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 10,
    prepMinutes: 4,
    description: 'Minuman red velvet lembut dengan sentuhan cokelat dan susu.',
  }),
  makeDrink({
    id: 'menu-choco-latte',
    name: 'Choco Latte',
    category: 'Non Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 12,
    prepMinutes: 4,
    isBestSeller: true,
    description: 'Cokelat pekat creamy favorit untuk teman belajar.',
  }),
  makeDrink({
    id: 'menu-taro-latte',
    name: 'Taro Latte',
    category: 'Non Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 10,
    prepMinutes: 4,
    description: 'Taro manis wangi berpadu susu segar yang lembut.',
  }),
  makeDrink({
    id: 'menu-cookies-cream',
    name: 'Cookies & Cream',
    category: 'Non Coffee',
    iced: 17000,
    liter: 80000,
    stock: 9,
    prepMinutes: 4,
    description: 'Susu creamy dingin dengan remahan biskuit cokelat renyah.',
  }),

  // ===================== TEA (3 items) =====================
  makeDrink({
    id: 'menu-lemon-tea',
    name: 'Lemon Tea',
    category: 'Tea',
    iced: 9000,
    hot: 7000,
    liter: 40000,
    stock: 18,
    prepMinutes: 3,
    description: 'Teh seduh segar dengan perasan lemon yang menyegarkan.',
  }),
  makeDrink({
    id: 'menu-lychee-tea',
    name: 'Lychee Tea',
    category: 'Tea',
    iced: 9000,
    hot: 7000,
    liter: 40000,
    stock: 16,
    prepMinutes: 3,
    description: 'Teh manis wangi berpadu rasa buah leci segar.',
  }),
  makeDrink({
    id: 'menu-thai-tea',
    name: 'Thai Tea',
    category: 'Tea',
    iced: 17000,
    liter: 60000,
    stock: 14,
    prepMinutes: 4,
    isBestSeller: true,
    description: 'Teh Thailand autentik dengan susu creamy yang legit.',
  }),

  // ===================== BOTTLE (1 item) =====================
  makeFood({
    id: 'menu-air-mineral',
    name: 'Air Mineral',
    category: 'Bottle',
    price: 6000,
    stock: 25,
    prepMinutes: 1,
    description: 'Air mineral botol dingin siap minum.',
  }),

  // ===================== PASTRY (4 items) =====================
  makeFood({
    id: 'menu-croissant-butter',
    name: 'Croissant Butter',
    category: 'Pastry',
    price: 11000,
    stock: 8,
    prepMinutes: 3,
    description: 'Croissant berlapis renyah dengan aroma mentega hangat.',
  }),
  makeFood({
    id: 'menu-croissant-cheese',
    name: 'Croissant Cheese',
    category: 'Pastry',
    price: 15000,
    stock: 7,
    prepMinutes: 3,
    description: 'Croissant renyah dengan isian dan taburan keju gurih.',
  }),
  makeFood({
    id: 'menu-croissant-almond',
    name: 'Croissant Almond',
    category: 'Pastry',
    price: 17000,
    stock: 6,
    prepMinutes: 3,
    description: 'Croissant manis gurih dengan topping irisan kacang almond panggang.',
  }),
  makeFood({
    id: 'menu-danish-chocolate',
    name: 'Danish Chocolate',
    category: 'Pastry',
    price: 15000,
    stock: 0, // Out-of-stock example for Habis state demo
    prepMinutes: 3,
    description: 'Pastry danish renyah berisi batang cokelat lumer.',
  }),

  // ===================== BREAD (6 items) =====================
  makeFood({
    id: 'menu-bread-korean-cheese',
    name: 'Bread Korean Cheese',
    category: 'Bread',
    price: 9000,
    stock: 10,
    prepMinutes: 3,
    description: 'Roti lembut ala Korea dengan krim keju gurih.',
  }),
  makeFood({
    id: 'menu-bread-cheese-cake',
    name: 'Bread Cheese Cake',
    category: 'Bread',
    price: 9000,
    stock: 10,
    prepMinutes: 3,
    description: 'Roti empuk dengan isian lembut rasa cheese cake.',
  }),
  makeFood({
    id: 'menu-bread-abon',
    name: 'Bread Abon',
    category: 'Bread',
    price: 9000,
    stock: 10,
    prepMinutes: 3,
    description: 'Roti lembut gurih dengan taburan abon sapi melimpah.',
  }),
  makeFood({
    id: 'menu-bread-almond',
    name: 'Bread Almond',
    category: 'Bread',
    price: 9000,
    stock: 9,
    prepMinutes: 3,
    description: 'Roti manis lembut dengan taburan almond panggang.',
  }),
  makeFood({
    id: 'menu-bread-nugget-sosis',
    name: 'Bread Nugget Sosis',
    category: 'Bread',
    price: 9000,
    stock: 9,
    prepMinutes: 3,
    description: 'Roti gurih berisi potongan nugget dan sosis mengenyangkan.',
  }),
  makeFood({
    id: 'menu-bread-coffee',
    name: 'Bread Coffee',
    category: 'Bread',
    price: 9000,
    stock: 10,
    prepMinutes: 3,
    description: 'Roti hangat dengan lapisan topping krim kopi wangi.',
  }),

  // ===================== WAFFLE (4 items) =====================
  makeFood({
    id: 'menu-waffle-caramel',
    name: 'Waffle Caramel',
    category: 'Waffle',
    price: 12000,
    stock: 8,
    prepMinutes: 5,
    description: 'Waffle panggang hangat renyah dengan siraman saus karamel.',
    addons: [
      { id: 'addon-ice-cream', name: 'Ice Cream', price: 3000 },
      { id: 'addon-whip-cream', name: 'Whip Cream', price: 5000 },
    ],
  }),
  makeFood({
    id: 'menu-waffle-chocolate',
    name: 'Waffle Chocolate',
    category: 'Waffle',
    price: 12000,
    stock: 8,
    prepMinutes: 5,
    description: 'Waffle panggang hangat dengan saus cokelat pekat.',
    addons: [
      { id: 'addon-ice-cream', name: 'Ice Cream', price: 3000 },
      { id: 'addon-crumble-oreo', name: 'Crumble Oreo', price: 3000 },
    ],
  }),
  makeFood({
    id: 'menu-waffle-strawberry',
    name: 'Waffle Strawberry',
    category: 'Waffle',
    price: 12000,
    stock: 7,
    prepMinutes: 5,
    description: 'Waffle hangat manis segar dengan selai stroberi.',
    addons: [
      { id: 'addon-ice-cream', name: 'Ice Cream', price: 3000 },
      { id: 'addon-whip-cream', name: 'Whip Cream', price: 5000 },
    ],
  }),
  makeFood({
    id: 'menu-waffle-pistachio',
    name: 'Waffle Pistachio',
    category: 'Waffle',
    price: 13000,
    stock: 6,
    prepMinutes: 5,
    description: 'Waffle hangat spesial dengan saus pistachio creamy.',
    addons: [{ id: 'addon-ice-cream', name: 'Ice Cream', price: 3000 }],
  }),

  // ===================== PUDDING (3 items) =====================
  makeFood({
    id: 'menu-pudding-matcha-cheese',
    name: 'Pudding Matcha Cheese',
    category: 'Pudding',
    price: 10000,
    stock: 8,
    prepMinutes: 2,
    description: 'Pudding matcha lembut dengan vla keju gurih.',
  }),
  makeFood({
    id: 'menu-pudding-chocolate-cheese',
    name: 'Pudding Chocolate Cheese',
    category: 'Pudding',
    price: 10000,
    stock: 8,
    prepMinutes: 2,
    description: 'Pudding cokelat silky dipadu saus keju creamy.',
  }),
  makeFood({
    id: 'menu-pudding-coffee-cheese',
    name: 'Pudding Coffee Cheese',
    category: 'Pudding',
    price: 11000,
    stock: 7,
    prepMinutes: 2,
    description: 'Pudding rasa kopi aromatik dengan vla keju lembut.',
  }),
];

export const INITIAL_VOUCHERS: Voucher[] = [
  {
    code: 'ITPLN10',
    title: 'Diskon Civitas 10%',
    description: 'Potongan 10% (maks. Rp 8.000) min. belanja Rp 20.000.',
    type: 'percent',
    value: 10,
    minSubtotal: 20000,
    maxDiscount: 8000,
    isActive: true,
  },
  {
    code: 'PAGI5K',
    title: 'Hemat Rp 5.000',
    description: 'Potongan langsung Rp 5.000 untuk transaksi min. Rp 25.000.',
    type: 'fixed',
    value: 5000,
    minSubtotal: 25000,
    isActive: true,
  },
  {
    code: 'NGOPI3K',
    title: 'Promo Ngopi Rp 3.000',
    description: 'Potongan langsung Rp 3.000 tanpa minimal belanja.',
    type: 'fixed',
    value: 3000,
    minSubtotal: 0,
    isActive: true,
  },
];

// 15-minute pickup slots with realistic occupancy:
// 12.00: Order 002 (active), Order 001 (Dibatalkan -> 0) => 1 online + 3 walk-in = 4 dari 8
// 12.15: Order 003 (active), Order 004 (active) => 2 online + 4 walk-in = 6 dari 8 (Sisa 2)
// 12.30: 0 online + 8 walk-in = 8 dari 8 (Penuh)
// 12.45: Order 005 (active) => 1 online + 1 walk-in = 2 dari 8 (Sisa 6)
// 13.00: 0 online + 1 walk-in = 1 dari 8 (Sisa 7)
// 13.15: 0 online + 0 walk-in = 0 dari 8 (Sisa 8)
export const INITIAL_SLOTS: PickupSlot[] = [
  {
    id: 'slot-1200',
    dateLabel: 'Hari ini',
    startTime: '12.00',
    capacity: 8,
    baseBookings: 3,
    isClosed: false,
  },
  {
    id: 'slot-1215',
    dateLabel: 'Hari ini',
    startTime: '12.15',
    capacity: 8,
    baseBookings: 4,
    isClosed: false,
  },
  {
    id: 'slot-1230',
    dateLabel: 'Hari ini',
    startTime: '12.30',
    capacity: 8,
    baseBookings: 8,
    isClosed: false,
  },
  {
    id: 'slot-1245',
    dateLabel: 'Hari ini',
    startTime: '12.45',
    capacity: 8,
    baseBookings: 1,
    isClosed: false,
  },
  {
    id: 'slot-1300',
    dateLabel: 'Hari ini',
    startTime: '13.00',
    capacity: 8,
    baseBookings: 1,
    isClosed: false,
  },
  {
    id: 'slot-1315',
    dateLabel: 'Hari ini',
    startTime: '13.15',
    capacity: 8,
    baseBookings: 0,
    isClosed: false,
  },
  {
    id: 'slot-besok-0900',
    dateLabel: 'Besok',
    startTime: '09.00',
    capacity: 10,
    baseBookings: 0,
    isClosed: false,
  },
];

export const DEFAULT_DEMO_CART: CartItem[] = [
  {
    key: buildCartItemKey('menu-edu-coffee', {
      temperature: 'Iced',
      sugarLevel: 'Normal',
      addons: [],
      note: '',
    }),
    menuItemId: 'menu-edu-coffee',
    quantity: 1,
    temperature: 'Iced',
    sugarLevel: 'Normal',
    addons: [],
    note: '',
  },
  {
    key: buildCartItemKey('menu-thai-tea', {
      temperature: 'Iced',
      sugarLevel: 'Normal',
      addons: [],
      note: '',
    }),
    menuItemId: 'menu-thai-tea',
    quantity: 1,
    temperature: 'Iced',
    sugarLevel: 'Normal',
    addons: [],
    note: '',
  },
];

export function createInitialOrders(todayDate: string): Order[] {
  return [
    {
      id: 'order-005',
      code: '005',
      pickupPin: generatePickupPin(`${todayDate}-005`),
      orderDate: todayDate,
      dailySequence: 5,
      source: 'online',
      customerName: 'Ayu Lestari',
      customerEmail: 'ayu.lestari@itpln.ac.id',
      customerUnit: '202312019 · Sistem Informasi',
      slotId: 'slot-1245',
      slotTime: '12.45',
      slotDateLabel: 'Hari ini',
      items: [
        {
          lineKey: 'menu-thai-tea|t:iced|s:less sugar|a:|n:',
          menuItemId: 'menu-thai-tea',
          name: 'Thai Tea',
          basePrice: 17000,
          price: 17000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'Less Sugar',
        },
      ],
      subtotal: 17000,
      discount: 0,
      total: 17000,
      paymentMethod: 'kasir',
      paymentStatus: 'Bayar di Kasir',
      status: 'Diterima',
      history: [
        {
          status: 'Diterima',
          time: '11.59',
          actor: 'Sistem',
          note: 'Menunggu pembayaran tunai di kasir saat pengambilan',
        },
      ],
      createdAt: 1700000120000,
    },
    {
      id: DEFAULT_CUSTOMER_ORDER_ID,
      code: '004',
      pickupPin: generatePickupPin(`${todayDate}-004`),
      orderDate: todayDate,
      dailySequence: 4,
      source: 'online',
      customerName: 'Raka Pratama',
      customerEmail: 'raka.pratama@itpln.ac.id',
      customerUnit: '202331042 · Teknik Informatika',
      slotId: 'slot-1215',
      slotTime: '12.15',
      slotDateLabel: 'Hari ini',
      items: [
        {
          lineKey: 'menu-edu-coffee|t:iced|s:less sugar|a:|n:es sedikit',
          menuItemId: 'menu-edu-coffee',
          name: 'Edu Coffee',
          basePrice: 17000,
          price: 17000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'Less Sugar',
          note: 'Es sedikit',
        },
        {
          lineKey: 'menu-thai-tea|t:iced|s:normal|a:|n:',
          menuItemId: 'menu-thai-tea',
          name: 'Thai Tea',
          basePrice: 17000,
          price: 17000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'Normal',
        },
      ],
      subtotal: 34000,
      discount: 0,
      total: 34000,
      paymentMethod: 'qris',
      paymentStatus: 'Lunas',
      orderNote: 'Ambil pas istirahat kuliah Gedung A',
      status: 'Diterima',
      history: [
        {
          status: 'Diterima',
          time: '11.58',
          actor: 'Sistem',
          note: 'Pembayaran QRIS EduCafe terverifikasi',
        },
      ],
      createdAt: 1700000100000,
    },
    {
      id: 'order-003',
      code: '003',
      pickupPin: generatePickupPin(`${todayDate}-003`),
      orderDate: todayDate,
      dailySequence: 3,
      source: 'online',
      customerName: 'Nadia Putri',
      customerEmail: 'nadia.putri@itpln.ac.id',
      customerUnit: '202211018 · Teknik Elektro',
      slotId: 'slot-1215',
      slotTime: '12.15',
      slotDateLabel: 'Hari ini',
      items: [
        {
          lineKey: 'menu-americano|t:iced|s:no sugar|a:addon-espresso|n:',
          menuItemId: 'menu-americano',
          name: 'Americano',
          basePrice: 13000,
          price: 18000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'No Sugar',
          addons: [{ id: 'addon-espresso', name: 'Espresso Single Shot', price: 5000 }],
        },
      ],
      subtotal: 18000,
      discount: 0,
      total: 18000,
      paymentMethod: 'ewallet',
      paymentStatus: 'Lunas',
      status: 'Diproses',
      history: [
        {
          status: 'Diterima',
          time: '11.50',
          actor: 'Sistem',
          note: 'Pembayaran E-Wallet terverifikasi',
        },
        { status: 'Diproses', time: '11.55', actor: 'Admin' },
      ],
      createdAt: 1700000080000,
    },
    {
      id: 'order-002',
      code: '002',
      pickupPin: generatePickupPin(`${todayDate}-002`),
      orderDate: todayDate,
      dailySequence: 2,
      source: 'online',
      customerName: 'Budi Santoso',
      customerEmail: 'budi.santoso@itpln.ac.id',
      customerUnit: 'Dosen Teknik Mesin',
      slotId: 'slot-1200',
      slotTime: '12.00',
      slotDateLabel: 'Hari ini',
      items: [
        {
          lineKey: 'menu-croissant-butter|t:|s:|a:|n:',
          menuItemId: 'menu-croissant-butter',
          name: 'Croissant Butter',
          basePrice: 11000,
          price: 11000,
          quantity: 1,
        },
        {
          lineKey: 'menu-edu-coffee|t:hot|s:less sugar|a:|n:',
          menuItemId: 'menu-edu-coffee',
          name: 'Edu Coffee',
          basePrice: 15000,
          price: 15000,
          quantity: 1,
          temperature: 'Hot',
          sugarLevel: 'Less Sugar',
        },
      ],
      subtotal: 26000,
      discount: 2600,
      voucherCode: 'ITPLN10',
      total: 23400,
      paymentMethod: 'qris',
      paymentStatus: 'Lunas',
      status: 'Siap diambil',
      history: [
        {
          status: 'Diterima',
          time: '11.42',
          actor: 'Sistem',
          note: 'Pembayaran QRIS EduCafe terverifikasi',
        },
        { status: 'Diproses', time: '11.46', actor: 'Admin' },
        { status: 'Siap diambil', time: '11.54', actor: 'Barista' },
      ],
      createdAt: 1700000040000,
    },
    {
      id: 'order-001',
      code: '001',
      pickupPin: generatePickupPin(`${todayDate}-001`),
      orderDate: todayDate,
      dailySequence: 1,
      source: 'online',
      customerName: 'Fajar Hidayat',
      customerEmail: 'fajar.hidayat@itpln.ac.id',
      slotId: 'slot-1200',
      slotTime: '12.00',
      slotDateLabel: 'Hari ini',
      items: [
        {
          lineKey: 'menu-edu-coffee|t:iced|s:normal|a:|n:',
          menuItemId: 'menu-edu-coffee',
          name: 'Edu Coffee',
          basePrice: 17000,
          price: 17000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'Normal',
        },
      ],
      subtotal: 17000,
      discount: 0,
      total: 17000,
      paymentMethod: 'qris',
      paymentStatus: 'Refund',
      status: 'Dibatalkan',
      cancelReason: 'Dibatalkan pelanggan sebelum diproses',
      history: [
        {
          status: 'Diterima',
          time: '11.35',
          actor: 'Sistem',
          note: 'Pembayaran QRIS EduCafe terverifikasi',
        },
        {
          status: 'Dibatalkan',
          time: '11.39',
          actor: 'Pelanggan',
          note: 'Dibatalkan pelanggan sebelum diproses (otomatis refund)',
        },
      ],
      createdAt: 1700000020000,
    },
  ];
}

export function createInitialCafeState(nowMs: number = Date.now()): CafeState {
  const todayDate = formatDateKey(new Date(nowMs));
  return {
    accounts: INITIAL_ACCOUNTS.map((acc) => ({ ...acc })),
    categories: [...INITIAL_CATEGORIES],
    menuItems: INITIAL_MENU_ITEMS.map((item) => ({
      ...item,
      variantPrices: item.variantPrices ? { ...item.variantPrices } : undefined,
      temperatureOptions: item.temperatureOptions ? [...item.temperatureOptions] : undefined,
      sugarOptions: item.sugarOptions ? [...item.sugarOptions] : undefined,
      addons: item.addons ? item.addons.map((a) => ({ ...a })) : undefined,
    })),
    slots: INITIAL_SLOTS.map((slot) => ({ ...slot })),
    orders: createInitialOrders(todayDate),
    vouchers: INITIAL_VOUCHERS.map((v) => ({ ...v })),
    storeStatus: {
      isOpen: true,
      closedMessage:
        'EduCafe ITPLN sedang jeda istirahat sementara. Pesanan online akan dibuka kembali segera.',
      openHoursLabel: '08.00 – 17.00 WIB',
    },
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
