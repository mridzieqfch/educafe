import assert from 'node:assert/strict';
import {
  addItemToCart,
  buildOrderFromCart,
  calculateCartTotal,
  estimateExpressWaitMinutes,
  evaluateVoucher,
  generateUpcomingPickupSlots,
  normalizePickupTime,
  SLOT_CAPACITY,
  transitionOrderStatus,
  updateCartItemQuantity,
} from './cafeLogic';
import { createInitialCafeState } from './seedData';

const state = createInitialCafeState(new Date('2026-12-23T10:07:00+07:00'));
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

// 4. 15-minute lead time + max 10 quota per slot (first slot starts at 8/10)
assert.equal(normalizePickupTime('12:15'), '12.15');
assert.equal(normalizePickupTime('09.30'), '09.30');
assert.equal(normalizePickupTime(''), null);

const testNow = new Date('2026-12-23T10:07:00+07:00');
const slots = generateUpcomingPickupSlots(state.orders, testNow, 6, state.slotBaselineLoads);
assert.equal(slots.length, 6);
assert.equal(slots[0].timeLabel, '10.30'); // 10:07 + 15 = 10:22 -> ceil 15m = 10.30
assert.equal(slots[0].capacity, SLOT_CAPACITY);
assert.equal(slots[0].used, 8);
assert.equal(slots[0].remaining, 2);
assert.equal(slots[0].isFull, false);

const missingTimeRes = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: state.menuItems,
  orders: state.orders,
  vouchers: state.vouchers,
  slotBaselineLoads: state.slotBaselineLoads,
  dailySequence: state.dailyOrderSequence + 1,
  customerName: 'Rizky Pratama',
  pickupType: 'terjadwal',
  paymentMethod: 'qris',
  now: testNow,
});
assert.ok(missingTimeRes.error);

// 5. Two orders fill the first slot (8/10 -> 9/10 -> 10/10), third order is rejected on full slot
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
  scheduledSlotTime: '10.30',
  paymentMethod: 'qris',
  voucherCode: 'ITPLN10',
  now: testNow,
});
assert.equal(orderRes.error, undefined);
assert.ok(orderRes.order);
assert.equal(orderRes.order.code, 'A-004');
assert.equal(orderRes.order.pickupTime, '10.30');
assert.equal(orderRes.order.pickupLabel, 'Ambil pukul 10.30 WIB');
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
  scheduledSlotTime: '10.30',
  paymentMethod: 'qris',
  now: testNow,
});
assert.equal(orderRes2.error, undefined);
assert.ok(orderRes2.order);

const ordersAfterTwo = [orderRes2.order, orderRes.order, ...state.orders];
const slotsAfterTwo = generateUpcomingPickupSlots(
  ordersAfterTwo,
  testNow,
  6,
  state.slotBaselineLoads
);
assert.equal(slotsAfterTwo[0].used, 10);
assert.equal(slotsAfterTwo[0].isFull, true);
assert.equal(slotsAfterTwo[1].timeLabel, '10.45');
assert.equal(slotsAfterTwo[1].isFull, false);

// Third order trying the full 10.30 slot must be blocked
const fullSlotAttempt = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: orderRes2.updatedMenuItems!,
  orders: ordersAfterTwo,
  vouchers: state.vouchers,
  slotBaselineLoads: state.slotBaselineLoads,
  dailySequence: state.dailyOrderSequence + 3,
  customerName: 'Budi Ketiga',
  pickupType: 'terjadwal',
  scheduledSlotTime: '10.30',
  paymentMethod: 'qris',
  now: testNow,
});
assert.ok(fullSlotAttempt.error?.includes('penuh'));

// Third order choosing next 15-minute slot (10.45) succeeds
const nextSlotOrder = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: orderRes2.updatedMenuItems!,
  orders: ordersAfterTwo,
  vouchers: state.vouchers,
  slotBaselineLoads: state.slotBaselineLoads,
  dailySequence: state.dailyOrderSequence + 3,
  customerName: 'Budi Ketiga',
  pickupType: 'terjadwal',
  scheduledSlotTime: '10.45',
  paymentMethod: 'qris',
  now: testNow,
});
assert.equal(nextSlotOrder.error, undefined);
assert.equal(nextSlotOrder.order?.pickupTime, '10.45');
const updatedCoffee = orderRes.updatedMenuItems!.find((m) => m.id === 'menu-edu-coffee')!;
assert.equal(updatedCoffee.stock, eduCoffee.stock - 2);

// 6. Status transitions
const inProgress = transitionOrderStatus({
  order: orderRes.order,
  nextStatus: 'Diproses',
  actor: 'Barista',
  timeLabel: '10.09',
});
assert.equal(inProgress.status, 'Diproses');

const ready = transitionOrderStatus({
  order: inProgress,
  nextStatus: 'Siap diambil',
  actor: 'Barista',
  timeLabel: '10.12',
});
assert.equal(ready.status, 'Siap diambil');
assert.equal(ready.history.length, 3);

// 7. Express wait estimator stays realistic
const wait = estimateExpressWaitMinutes(state.orders, addRes.cart, state.menuItems);
assert.ok(wait >= 3 && wait <= 9);

console.log('All cafeLogic tests passed!');
