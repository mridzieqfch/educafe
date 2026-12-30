import {
  createDefaultSlotBaselineLoads,
  formatMinutesAsTime,
  formatTimeFromDate,
  generatePickupPin,
  MANUAL_QUEUE_BASELINE_MINUTES,
} from './cafeLogic';
import type { CafeState, MenuAddon, MenuItem, Order, Voucher } from './types';

export const INITIAL_CATEGORIES: string[] = [
  'Coffee',
  'Non Coffee',
  'Tea',
  'Pastry',
  'Bread',
  'Waffle',
  'Pudding',
  'Bottle',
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
const STANDARD_ICE = ['Normal Ice', 'Less Ice', 'No Ice'];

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
    stock: params.stock ?? 18,
    description: params.description,
    prepMinutes: params.prepMinutes ?? 4,
    isActive: true,
    isBestSeller: params.isBestSeller ?? false,
    isNew: params.isNew ?? false,
    temperatureOptions,
    sugarOptions: params.sugarOptions ?? STANDARD_SUGAR,
    iceOptions: params.iced !== undefined ? STANDARD_ICE : undefined,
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
    stock: params.stock ?? 12,
    description: params.description,
    prepMinutes: params.prepMinutes ?? 3,
    isActive: true,
    isBestSeller: params.isBestSeller ?? false,
    isNew: params.isNew ?? false,
    addons: params.addons ?? [],
  };
}

/**
 * Full real EduCafe ITPLN menu (43 items across 8 categories + official Add Ons).
 */
export const INITIAL_MENU_ITEMS: MenuItem[] = [
  // ===================== COFFEE (17 items) =====================
  makeDrink({
    id: 'menu-edu-coffee',
    name: 'Edu Coffee',
    category: 'Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 24,
    prepMinutes: 4,
    isBestSeller: true,
    description: 'Signature kopi susu gula aren andalan EduCafe ITPLN.',
  }),
  makeDrink({
    id: 'menu-butterscotch-sea-salt',
    name: 'Butterscotch Sea Salt',
    category: 'Coffee',
    iced: 24000,
    stock: 14,
    prepMinutes: 5,
    isBestSeller: true,
    description: 'Butterscotch latte dingin dengan foam sea salt gurih favorit.',
  }),
  makeDrink({
    id: 'menu-americano',
    name: 'Americano',
    category: 'Coffee',
    iced: 13000,
    hot: 11000,
    liter: 60000,
    stock: 20,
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
    id: 'menu-mont-blanc',
    name: 'Mont Blanc',
    category: 'Coffee',
    iced: 22000,
    stock: 10,
    prepMinutes: 5,
    isNew: true,
    description: 'Kopi dingin spesial dengan cream dingin manis aromatik di atasnya.',
  }),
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
    id: 'menu-affogato',
    name: 'Affogato',
    category: 'Coffee',
    iced: 14000,
    stock: 10,
    prepMinutes: 4,
    sugarOptions: ['Normal'],
    description: 'Es krim vanila lembut disiram shot espresso panas.',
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
    id: 'menu-caramel-macchiato',
    name: 'Caramel Macchiato',
    category: 'Coffee',
    iced: 24000,
    stock: 10,
    prepMinutes: 5,
    description: 'Susu vanila berlapis espresso dengan topping saus karamel.',
  }),

  // ===================== NON COFFEE (5 items) =====================
  makeDrink({
    id: 'menu-matcha-latte',
    name: 'Matcha Latte',
    category: 'Non Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 14,
    prepMinutes: 4,
    isBestSeller: true,
    description: 'Green tea matcha Jepang autentik dengan susu segar creamy.',
  }),
  makeDrink({
    id: 'menu-choco-latte',
    name: 'Choco Latte',
    category: 'Non Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 14,
    prepMinutes: 4,
    isBestSeller: true,
    description: 'Cokelat pekat creamy favorit untuk teman belajar.',
  }),
  makeDrink({
    id: 'menu-red-velvet-latte',
    name: 'Red Velvet Latte',
    category: 'Non Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 12,
    prepMinutes: 4,
    description: 'Minuman red velvet lembut dengan sentuhan cokelat dan susu.',
  }),
  makeDrink({
    id: 'menu-taro-latte',
    name: 'Taro Latte',
    category: 'Non Coffee',
    iced: 17000,
    hot: 15000,
    liter: 80000,
    stock: 12,
    prepMinutes: 4,
    description: 'Taro manis wangi berpadu susu segar yang lembut.',
  }),
  makeDrink({
    id: 'menu-cookies-cream',
    name: 'Cookies & Cream',
    category: 'Non Coffee',
    iced: 17000,
    liter: 80000,
    stock: 10,
    prepMinutes: 4,
    description: 'Susu creamy dingin dengan remahan biskuit cokelat renyah.',
  }),

  // ===================== TEA (3 items) =====================
  makeDrink({
    id: 'menu-thai-tea',
    name: 'Thai Tea',
    category: 'Tea',
    iced: 17000,
    liter: 60000,
    stock: 16,
    prepMinutes: 4,
    isBestSeller: true,
    description: 'Teh Thailand autentik dengan susu creamy yang legit.',
  }),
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

  // ===================== PASTRY (4 items) =====================
  makeFood({
    id: 'menu-croissant-butter',
    name: 'Croissant Butter',
    category: 'Pastry',
    price: 11000,
    stock: 10,
    prepMinutes: 3,
    isBestSeller: true,
    description: 'Croissant berlapis renyah dengan aroma mentega hangat.',
  }),
  makeFood({
    id: 'menu-croissant-cheese',
    name: 'Croissant Cheese',
    category: 'Pastry',
    price: 15000,
    stock: 8,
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
    stock: 0, // Out-of-stock showcase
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
    isNew: true,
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
    stock: 3, // Low stock example for Admin alert
    prepMinutes: 2,
    description: 'Pudding rasa kopi aromatik dengan vla keju lembut.',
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

/**
 * Realistic background campus orders so Barista KDS and Admin Dashboard look alive
 * immediately upon opening, while keeping Customer's "Pesanan Saya" clean for live testing.
 */
export function createSeedOrders(now: Date = new Date()): Order[] {
  const nowMs = now.getTime();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const tMinus18 = formatTimeFromDate(new Date(nowMs - 18 * 60_000));
  const tMinus14 = formatTimeFromDate(new Date(nowMs - 14 * 60_000));
  const tMinus10 = formatTimeFromDate(new Date(nowMs - 10 * 60_000));
  const tMinus6 = formatTimeFromDate(new Date(nowMs - 6 * 60_000));
  const tMinus3 = formatTimeFromDate(new Date(nowMs - 3 * 60_000));
  const tMinus1 = formatTimeFromDate(new Date(nowMs - 1 * 60_000));

  return [
    {
      id: 'seed-order-003',
      code: 'A-003',
      pickupPin: generatePickupPin('seed-003'),
      dailySequence: 3,
      source: 'online',
      customerName: 'Nadia Putri',
      customerUnit: 'Teknik Elektro · 2022',
      pickupType: 'terjadwal',
      pickupLabel: `Ambil pukul ${formatMinutesAsTime(nowMins + 5)} WIB`,
      pickupTime: formatMinutesAsTime(nowMins + 5),
      estimatedWaitMinutes: 5,
      items: [
        {
          lineKey: 'menu-edu-coffee|t:iced|s:less sugar|i:normal ice|a:|n:',
          menuItemId: 'menu-edu-coffee',
          name: 'Edu Coffee',
          category: 'Coffee',
          basePrice: 17000,
          price: 17000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'Less Sugar',
          iceLevel: 'Normal Ice',
        },
        {
          lineKey: 'menu-croissant-butter|t:|s:|i:|a:|n:',
          menuItemId: 'menu-croissant-butter',
          name: 'Croissant Butter',
          category: 'Pastry',
          basePrice: 11000,
          price: 11000,
          quantity: 1,
        },
      ],
      subtotal: 28000,
      discount: 2800,
      voucherCode: 'ITPLN10',
      total: 25200,
      paymentMethod: 'qris',
      paymentStatus: 'Lunas',
      status: 'Diproses',
      history: [
        {
          status: 'Diterima',
          time: tMinus3,
          actor: 'Sistem',
          note: 'Pembayaran QRIS terverifikasi otomatis',
        },
        { status: 'Diproses', time: tMinus1, actor: 'Barista' },
      ],
      createdAt: nowMs - 3 * 60_000,
    },
    {
      id: 'seed-order-002',
      code: 'A-002',
      pickupPin: generatePickupPin('seed-002'),
      dailySequence: 2,
      source: 'online',
      customerName: 'Budi Santoso',
      customerUnit: 'Dosen Teknik Mesin',
      pickupType: 'terjadwal',
      pickupLabel: `Ambil pukul ${formatMinutesAsTime(nowMins)} WIB`,
      pickupTime: formatMinutesAsTime(nowMins),
      estimatedWaitMinutes: 4,
      items: [
        {
          lineKey: 'menu-americano|t:iced|s:no sugar|i:less ice|a:|n:',
          menuItemId: 'menu-americano',
          name: 'Americano',
          category: 'Coffee',
          basePrice: 13000,
          price: 13000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'No Sugar',
          iceLevel: 'Less Ice',
        },
      ],
      subtotal: 13000,
      discount: 0,
      total: 13000,
      paymentMethod: 'ewallet',
      ewalletProvider: 'GoPay',
      paymentStatus: 'Lunas',
      status: 'Siap diambil',
      history: [
        {
          status: 'Diterima',
          time: tMinus10,
          actor: 'Sistem',
          note: 'Pembayaran E-Wallet (GoPay) terverifikasi otomatis',
        },
        { status: 'Diproses', time: tMinus6, actor: 'Barista' },
        { status: 'Siap diambil', time: tMinus3, actor: 'Barista' },
      ],
      createdAt: nowMs - 10 * 60_000,
    },
    {
      id: 'seed-order-001',
      code: 'A-001',
      pickupPin: generatePickupPin('seed-001'),
      dailySequence: 1,
      source: 'online',
      customerName: 'Ayu Lestari',
      customerUnit: 'Sistem Informasi · 2023',
      pickupType: 'terjadwal',
      pickupLabel: `Ambil pukul ${formatMinutesAsTime(nowMins - 12)} WIB`,
      pickupTime: formatMinutesAsTime(nowMins - 12),
      estimatedWaitMinutes: 4,
      items: [
        {
          lineKey: 'menu-matcha-latte|t:iced|s:normal|i:normal ice|a:|n:',
          menuItemId: 'menu-matcha-latte',
          name: 'Matcha Latte',
          category: 'Non Coffee',
          basePrice: 17000,
          price: 17000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'Normal',
          iceLevel: 'Normal Ice',
        },
        {
          lineKey: 'menu-thai-tea|t:iced|s:less sugar|i:normal ice|a:|n:',
          menuItemId: 'menu-thai-tea',
          name: 'Thai Tea',
          category: 'Tea',
          basePrice: 17000,
          price: 17000,
          quantity: 1,
          temperature: 'Iced',
          sugarLevel: 'Less Sugar',
          iceLevel: 'Normal Ice',
        },
      ],
      subtotal: 34000,
      discount: 5000,
      voucherCode: 'PAGI5K',
      total: 29000,
      paymentMethod: 'qris',
      paymentStatus: 'Lunas',
      status: 'Selesai',
      rating: {
        stars: 5,
        comment: 'Cepat banget gak perlu ngantre panjang lagi di Edu!',
        ratedAt: tMinus10,
      },
      history: [
        {
          status: 'Diterima',
          time: tMinus18,
          actor: 'Sistem',
          note: 'Pembayaran QRIS terverifikasi otomatis',
        },
        { status: 'Diproses', time: tMinus14, actor: 'Barista' },
        { status: 'Siap diambil', time: tMinus10, actor: 'Barista' },
        { status: 'Selesai', time: tMinus6, actor: 'Barista' },
      ],
      createdAt: nowMs - 18 * 60_000,
    },
  ];
}

export function createInitialCafeState(now: Date = new Date()): CafeState {
  return {
    categories: [...INITIAL_CATEGORIES],
    menuItems: INITIAL_MENU_ITEMS.map((item) => ({
      ...item,
      variantPrices: item.variantPrices ? { ...item.variantPrices } : undefined,
      temperatureOptions: item.temperatureOptions ? [...item.temperatureOptions] : undefined,
      sugarOptions: item.sugarOptions ? [...item.sugarOptions] : undefined,
      iceOptions: item.iceOptions ? [...item.iceOptions] : undefined,
      addons: item.addons ? item.addons.map((a) => ({ ...a })) : undefined,
    })),
    orders: createSeedOrders(now),
    vouchers: INITIAL_VOUCHERS.map((v) => ({ ...v })),
    storeStatus: {
      isOpen: true,
      closedMessage:
        'EduCafe ITPLN sedang jeda istirahat sementara. Pemesanan akan dibuka kembali segera.',
      openHoursLabel: '08.00 – 17.00 WIB',
    },
    dailyOrderSequence: 3, // Next customer order will be A-004
    manualBaselineMinutes: MANUAL_QUEUE_BASELINE_MINUTES,
    slotBaselineLoads: createDefaultSlotBaselineLoads(now),
  };
}
