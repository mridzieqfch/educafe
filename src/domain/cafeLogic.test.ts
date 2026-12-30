import assert from 'node:assert/strict';
import {
  addItemToCart,
  buildOrderFromCart,
  calculateCartTotal,
  estimateExpressWaitMinutes,
  evaluateVoucher,
  generateUpcomingPickupSlots,
  getEarlyPickupInfo,
  normalizePickupTime,
  SLOT_CAPACITY,
  transitionOrderStatus,
  updateCartItemQuantity,
  validateChosenPickupTime,
} from './cafeLogic';
import { createInitialCafeState } from './seedData';

// Exact client scenario: ordering at 21.31
const testNow = new Date('2026-12-30T21:31:00+07:00');
const state = createInitialCafeState(testNow);
const eduCoffee = state.menuItems.find((m) => m.id === 'menu-edu-coffee')!;

// 1. Cart addition & variant pricing
const addRes = addItemToCart(
  [],
  eduCoffee,
  {
    temperature: 'Iced',
    sugarLevel: 'Less Sugar',
    iceLevel: 'Normal Ice',
    addons: [{ id: 'addon-espresso', name: 'Espresso Single Shot', price: 5000 }],
  },
  2
);
assert.equal(addRes.error, undefined);
assert.equal(addRes.cart.length, 1);
assert.equal(calculateCartTotal(addRes.cart, state.menuItems), (17000 + 5000) * 2);

// 2. Quantity update
const decRes = updateCartItemQuantity(addRes.cart, addRes.cart[0].key, -1, state.menuItems);
assert.equal(decRes.cart[0].quantity, 1);

// 3. Voucher evaluation
const vRes = evaluateVoucher('ITPLN10', 44000, state.vouchers);
assert.equal(vRes.valid, true);
assert.equal(vRes.discount, 4400);

// 4. Exact client rule: at 21.31 -> 21.46 (+15m) is ALLOWED, 21.45 (<15m) is REJECTED
assert.equal(normalizePickupTime('21:46'), '21.46');
assert.equal(normalizePickupTime(''), null);

const slots = generateUpcomingPickupSlots(state.orders, testNow, 6, state.slotBaselineLoads);
assert.equal(slots[0].rangeLabel, '21.45 – 21.59');
assert.equal(slots[0].timeLabel, '21.46'); // exact +15m, NOT forced to 22.00
assert.equal(slots[0].capacity, SLOT_CAPACITY);
assert.equal(slots[0].used, 8);
assert.equal(slots[0].remaining, 2);

const tooSoon = validateChosenPickupTime('21:45', state.orders, testNow, state.slotBaselineLoads);
assert.equal(tooSoon.valid, false);
assert.ok(tooSoon.error?.includes('minimal 15 menit'));

const exactFifteen = validateChosenPickupTime('21:46', state.orders, testNow, state.slotBaselineLoads);
assert.equal(exactFifteen.valid, true);
assert.equal(exactFifteen.normalizedTime, '21.46');

// 5. Two orders inside 21.45-21.59 (21.46 and 21.52) fill the 10/10 quota
const orderRes = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: state.menuItems,
  orders: state.orders,
  vouchers: state.vouchers,
  slotBaselineLoads: state.slotBaselineLoads,
  dailySequence: state.dailyOrderSequence + 1,
  customerName: 'Rizky Pratama',
  customerUnit: 'TI 2023',
  pickupType: 'terjadwal',
  scheduledSlotTime: '21:46',
  paymentMethod: 'qris',
  voucherCode: 'ITPLN10',
  now: testNow,
});
assert.equal(orderRes.error, undefined);
assert.ok(orderRes.order);
assert.equal(orderRes.order.code, 'A-004');
assert.equal(orderRes.order.pickupTime, '21.46');
assert.equal(orderRes.order.pickupLabel, 'Ambil pukul 21.46 WIB');
assert.equal(orderRes.order.paymentStatus, 'Lunas');

const orderRes2 = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: orderRes.updatedMenuItems!,
  orders: [orderRes.order, ...state.orders],
  vouchers: state.vouchers,
  slotBaselineLoads: state.slotBaselineLoads,
  dailySequence: state.dailyOrderSequence + 2,
  customerName: 'Siti Aminah',
  pickupType: 'terjadwal',
  scheduledSlotTime: '21:52',
  paymentMethod: 'ewallet',
  ewalletProvider: 'GoPay',
  now: testNow,
});
assert.equal(orderRes2.error, undefined);

const ordersAfterTwo = [orderRes2.order!, orderRes.order, ...state.orders];
const slotsAfterTwo = generateUpcomingPickupSlots(
  ordersAfterTwo,
  testNow,
  6,
  state.slotBaselineLoads
);
assert.equal(slotsAfterTwo[0].used, 10);
assert.equal(slotsAfterTwo[0].isFull, true);
assert.equal(slotsAfterTwo[1].timeLabel, '22.00');
assert.equal(slotsAfterTwo[1].isFull, false);

// Third order trying any time inside full 21.45-21.59 (e.g. 21.55) is blocked
const fullBucketAttempt = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: orderRes2.updatedMenuItems!,
  orders: ordersAfterTwo,
  vouchers: state.vouchers,
  slotBaselineLoads: state.slotBaselineLoads,
  dailySequence: state.dailyOrderSequence + 3,
  customerName: 'Budi Ketiga',
  pickupType: 'terjadwal',
  scheduledSlotTime: '21:55',
  paymentMethod: 'qris',
  now: testNow,
});
assert.ok(fullBucketAttempt.error?.includes('penuh'));

// Third order choosing 22:02 in the next 15-minute window succeeds
const nextWindowOrder = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: orderRes2.updatedMenuItems!,
  orders: ordersAfterTwo,
  vouchers: state.vouchers,
  slotBaselineLoads: state.slotBaselineLoads,
  dailySequence: state.dailyOrderSequence + 3,
  customerName: 'Budi Ketiga',
  pickupType: 'terjadwal',
  scheduledSlotTime: '22:02',
  paymentMethod: 'qris',
  now: testNow,
});
assert.equal(nextWindowOrder.error, undefined);
assert.equal(nextWindowOrder.order?.pickupTime, '22.02');

// 6. Barista finishes early at 21.39 (7 mins before 21.46) -> early pickup notification triggers
const inProgress = transitionOrderStatus({
  order: orderRes.order,
  nextStatus: 'Diproses',
  actor: 'Barista',
  timeLabel: '21.35',
});
const readyEarly = transitionOrderStatus({
  order: inProgress,
  nextStatus: 'Siap diambil',
  actor: 'Barista',
  timeLabel: '21.39',
});
const earlyCheck = getEarlyPickupInfo(readyEarly, new Date('2026-12-30T21:39:00+07:00'));
assert.equal(earlyCheck.isEarly, true);
assert.equal(earlyCheck.minutesEarlier, 7);

// 7. Express wait estimator
const wait = estimateExpressWaitMinutes(state.orders, addRes.cart, state.menuItems);
assert.ok(wait >= 3 && wait <= 9);

console.log('All cafeLogic tests passed!');
