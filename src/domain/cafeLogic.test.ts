import assert from 'node:assert/strict';
import {
  addItemToCart,
  buildOrderFromCart,
  calculateCartTotal,
  estimateExpressWaitMinutes,
  evaluateVoucher,
  generateUpcomingPickupSlots,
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

// 4. Dynamic upcoming slots always start >= 15 minutes ahead
const slots = generateUpcomingPickupSlots(state.orders, new Date('2026-12-23T10:07:00+07:00'), 4);
assert.equal(slots.length, 4);
assert.equal(slots[0].timeLabel, '10.30');

// 5. Order creation deducts stock and computes express wait < 15m baseline
const orderRes = buildOrderFromCart({
  cart: addRes.cart,
  menuItems: state.menuItems,
  orders: state.orders,
  vouchers: state.vouchers,
  dailySequence: state.dailyOrderSequence + 1,
  customerName: 'Rizky Pratama',
  customerUnit: 'TI 2023',
  pickupType: 'sekarang',
  paymentMethod: 'qris',
  voucherCode: 'ITPLN10',
  now: new Date('2026-12-23T10:07:00+07:00'),
});
assert.equal(orderRes.error, undefined);
assert.ok(orderRes.order);
assert.equal(orderRes.order.code, 'A-004');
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
