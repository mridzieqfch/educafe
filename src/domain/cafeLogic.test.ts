import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToCart,
  buildOrderFromCart,
  calculateCartItemCount,
  calculateCartTotal,
  canCancelOrder,
  formatRupiah,
  getBaristaQueues,
  getSlotRemaining,
  getSlotUsedCount,
  isSlotFull,
  resolveRoleFromEmail,
  transitionOrderStatus,
  updateCartItemQuantity,
  validateAuthInput,
} from './cafeLogic';
import { createInitialCafeState } from './seedData';

test('formatRupiah formats Indonesian currency cleanly', () => {
  assert.equal(formatRupiah(15000), 'Rp 15.000');
  assert.equal(formatRupiah(31000), 'Rp 31.000');
  assert.equal(formatRupiah(0), 'Rp 0');
});

test('seeded pickup slots match expected initial occupancy and free capacity on cancel', () => {
  const state = createInitialCafeState();
  const slot1200 = state.slots.find((s) => s.startTime === '12.00')!;
  const slot1215 = state.slots.find((s) => s.startTime === '12.15')!;
  const slot1230 = state.slots.find((s) => s.startTime === '12.30')!;
  const slot1245 = state.slots.find((s) => s.startTime === '12.45')!;

  assert.equal(getSlotUsedCount(slot1200, state.orders), 4);
  assert.equal(getSlotRemaining(slot1200, state.orders), 4);

  assert.equal(getSlotUsedCount(slot1215, state.orders), 6);
  assert.equal(getSlotRemaining(slot1215, state.orders), 2);

  assert.equal(getSlotUsedCount(slot1230, state.orders), 8);
  assert.equal(isSlotFull(slot1230, state.orders), true);

  assert.equal(getSlotUsedCount(slot1245, state.orders), 2);
  assert.equal(getSlotRemaining(slot1245, state.orders), 6);

  // Cancelling Pesanan [A] (in 12.15) should automatically free 1 slot
  const updatedOrders = state.orders.map((o) =>
    o.id === 'order-a' ? transitionOrderStatus(o, 'Dibatalkan', 'Pelanggan', '12.05') : o
  );
  assert.equal(getSlotUsedCount(slot1215, updatedOrders), 5);
  assert.equal(getSlotRemaining(slot1215, updatedOrders), 3);
});

test('cart respects stock limits and computes totals accurately', () => {
  const state = createInitialCafeState();
  const kopiSusu = state.menuItems.find((m) => m.id === 'menu-kopi-susu')!;
  const tehTarik = state.menuItems.find((m) => m.id === 'menu-teh-tarik')!;
  const cokelatPanas = state.menuItems.find((m) => m.id === 'menu-cokelat-panas')!;

  let cart = addItemToCart([], cokelatPanas);
  assert.equal(cart.length, 0, 'out-of-stock item cannot be added');

  cart = addItemToCart(cart, kopiSusu);
  cart = addItemToCart(cart, tehTarik);
  assert.equal(calculateCartItemCount(cart), 2);
  assert.equal(calculateCartTotal(cart, state.menuItems), 31000);

  cart = updateCartItemQuantity(cart, kopiSusu.id, -1, kopiSusu.stock);
  assert.equal(calculateCartItemCount(cart), 1);
  assert.equal(calculateCartTotal(cart, state.menuItems), 16000);
});

test('buildOrderFromCart rejects full slots and builds valid orders otherwise', () => {
  const state = createInitialCafeState();
  const fullSlot = state.slots.find((s) => s.startTime === '12.30')!;
  const openSlot = state.slots.find((s) => s.startTime === '12.15')!;

  const cart = [{ menuItemId: 'menu-kopi-susu', quantity: 1 }];

  const failed = buildOrderFromCart({
    cart,
    menuItems: state.menuItems,
    slot: fullSlot,
    orders: state.orders,
    customerName: 'Raka',
    customerEmail: 'raka@itpln.ac.id',
    nextOrderIndex: state.nextOrderIndex,
    timeStamp: '12.06',
  });
  assert.ok(failed.error);
  assert.equal(failed.order, undefined);

  const created = buildOrderFromCart({
    cart,
    menuItems: state.menuItems,
    slot: openSlot,
    orders: state.orders,
    customerName: 'Raka',
    customerEmail: 'raka@itpln.ac.id',
    nextOrderIndex: state.nextOrderIndex,
    timeStamp: '12.06',
  });
  assert.equal(created.error, undefined);
  assert.equal(created.order?.code, '[F]');
  assert.equal(created.order?.status, 'Diterima');
  assert.equal(created.order?.total, 15000);
});

test('order cancellation is allowed only while status is Diterima', () => {
  assert.equal(canCancelOrder('Diterima'), true);
  assert.equal(canCancelOrder('Diproses'), false);
  assert.equal(canCancelOrder('Siap diambil'), false);
  assert.equal(canCancelOrder('Selesai'), false);

  const state = createInitialCafeState();
  const orderB = state.orders.find((o) => o.id === 'order-b')!; // Diproses
  const attempted = transitionOrderStatus(orderB, 'Dibatalkan', 'Pelanggan', '12.10');
  assert.equal(attempted.status, 'Diproses');
});

test('barista queues hide cancelled orders and sort Perlu dibuat by nearest pickup slot', () => {
  const state = createInitialCafeState();
  const { perluDibuat, siapDiambil } = getBaristaQueues(state.orders);

  assert.deepEqual(
    perluDibuat.map((o) => o.code),
    ['[B]', '[A]', '[D]']
  );
  assert.deepEqual(
    siapDiambil.map((o) => o.code),
    ['[C]']
  );
  assert.equal(
    perluDibuat.some((o) => o.status === 'Dibatalkan'),
    false
  );
});

test('auth validation and email-based role routing work accurately', () => {
  assert.equal(resolveRoleFromEmail('admin@itpln.ac.id'), 'admin');
  assert.equal(resolveRoleFromEmail('barista.shift1@itpln.ac.id'), 'barista');
  assert.equal(resolveRoleFromEmail('mahasiswa@itpln.ac.id'), 'pelanggan');

  assert.ok(validateAuthInput({ mode: 'masuk', email: 'bad-email', password: 'password123' }));
  assert.ok(validateAuthInput({ mode: 'masuk', email: 'nama@itpln.ac.id', password: 'short' }));
  assert.equal(
    validateAuthInput({ mode: 'masuk', email: 'nama@itpln.ac.id', password: 'password123' }),
    null
  );
  assert.ok(validateAuthInput({ mode: 'daftar', name: '', email: 'a@itpln.ac.id', password: 'password123' }));
});
