import assert from 'node:assert/strict';
import {
  addItemToCart,
  buildOrderFromCart,
  calculateCartTotal,
  estimateExpressWaitMinutes,
  evaluateVoucher,
  normalizePickupTime,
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

// 4. Manual pickup time normalization & required validation
assert.equal(normalizePickupTime('12:15'), '12.15');
assert.equal(normalizePickupTime('09.30'), '09.30');
assert.equal(normalizePickupTime(''), null);

const missingTimeRes = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: state.menuItems,
  orders: state.orders,
  vouchers: state.vouchers,
  dailySequence: state.dailyOrderSequence + 1,
  customerName: 'Rizky Pratama',
  pickupType: 'terjadwal',
  paymentMethod: 'qris',
  now: new Date('2026-12-23T10:07:00+07:00'),
});
assert.ok(missingTimeRes.error);

// 5. Order creation uses customer's exact chosen pickup time and deducts stock
const orderRes = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: state.menuItems,
  orders: state.orders,
  vouchers: state.vouchers,
  dailySequence: state.dailyOrderSequence + 1,
  customerName: 'Rizky Pratama',
  customerUnit: 'TI 2023',
  pickupType: 'terjadwal',
  scheduledSlotTime: '12:30',
  paymentMethod: 'qris',
  voucherCode: 'ITPLN10',
  now: new Date('2026-12-23T10:07:00+07:00'),
});
assert.equal(orderRes.error, undefined);
assert.ok(orderRes.order);
assert.equal(orderRes.order.code, 'A-004');
assert.equal(orderRes.order.pickupTime, '12.30');
assert.equal(orderRes.order.pickupLabel, 'Ambil pukul 12.30 WIB');
assert.equal(orderRes.order.paymentStatus, 'Lunas');
assert.ok(orderRes.order.estimatedWaitMinutes < 15);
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
