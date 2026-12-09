import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateKey,
  addItemToCart,
  buildOrderFromCart,
  calculateCartItemCount,
  calculateCartTotal,
  canCancelOrder,
  canPickUpEarlyNow,
  formatMinutesAsTime,
  formatOrderNumber,
  formatRupiah,
  getBaristaQueues,
  getEarliestPickupSlotMinutes,
  getLiveServerSnapshot,
  getNextDailyOrderSequence,
  getSlotAvailability,
  getSlotRemaining,
  getSlotUsedCount,
  isSlotFull,
  isValidSlotInterval,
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

test('daily order numbers format as 001..N and reset to 001 on a new day', () => {
  assert.equal(formatOrderNumber(1), '001');
  assert.equal(formatOrderNumber(42), '042');
  assert.equal(formatOrderNumber(1000), '1000');

  const state = createInitialCafeState();
  const today = state.orderSequenceDate;
  const tomorrow = addDaysToDateKey(today, 1);

  // Same day continues sequentially (seeded 001..005 -> next 006)
  const nextSameDay = getNextDailyOrderSequence({
    orders: state.orders,
    orderSequenceDate: state.orderSequenceDate,
    dailyOrderSequence: state.dailyOrderSequence,
    serverDate: today,
  });
  assert.equal(formatOrderNumber(nextSameDay), '006');

  // Next day resets cleanly back to 001
  const nextNewDay = getNextDailyOrderSequence({
    orders: state.orders,
    orderSequenceDate: state.orderSequenceDate,
    dailyOrderSequence: state.dailyOrderSequence,
    serverDate: tomorrow,
  });
  assert.equal(formatOrderNumber(nextNewDay), '001');
});

test('15-minute pickup schedule and configurable lead-time calculations match exact rules', () => {
  assert.equal(isValidSlotInterval('12.00'), true);
  assert.equal(isValidSlotInterval('12.15'), true);
  assert.equal(isValidSlotInterval('12.30'), true);
  assert.equal(isValidSlotInterval('12.45'), true);
  assert.equal(isValidSlotInterval('12.25'), false);
  assert.equal(isValidSlotInterval('12.10'), false);

  // Order at 12.00 with 15 min lead -> earliest slot 12.15
  assert.equal(
    formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60, 15)),
    '12.15'
  );

  // Order at 12.10 with 15 min lead -> 12.25 has no slot -> earliest slot 12.30
  assert.equal(
    formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60 + 10, 15)),
    '12.30'
  );

  // Order at 12.01 with 15 min lead -> 12.16 -> earliest slot 12.30
  assert.equal(
    formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60 + 1, 15)),
    '12.30'
  );

  // Admin changes lead time to 30 minutes: at 12.00 -> earliest slot 12.30
  assert.equal(
    formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60, 30)),
    '12.30'
  );

  // Admin changes lead time to 20 minutes: at 12.00 -> 12.20 -> earliest slot 12.30
  assert.equal(
    formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60, 20)),
    '12.30'
  );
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

  // At server time 12.00 with 15 min lead: 12.00 is too soon, 12.15 is selectable
  assert.equal(
    getSlotAvailability(slot1200, state.orders, 12 * 60, 15).isTooSoon,
    true
  );
  assert.equal(
    getSlotAvailability(slot1215, state.orders, 12 * 60, 15).isSelectable,
    true
  );

  // Cancelling Order 004 (in 12.15) should automatically free 1 slot
  const updatedOrders = state.orders.map((o) =>
    o.id === 'order-004' ? transitionOrderStatus(o, 'Dibatalkan', 'Pelanggan', '12.05') : o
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

test('buildOrderFromCart re-checks server time and lead time, rejects full/too-soon slots, and assigns 006 / 001 on next day', () => {
  const state = createInitialCafeState();
  const fullSlot = state.slots.find((s) => s.startTime === '12.30')!;
  const slot1215 = state.slots.find((s) => s.startTime === '12.15')!;
  const slot1245 = state.slots.find((s) => s.startTime === '12.45')!;
  const today = state.orderSequenceDate;

  const cart = [{ menuItemId: 'menu-kopi-susu', quantity: 1 }];

  // Full slot rejected at 12.00
  const fullFailed = buildOrderFromCart({
    cart,
    menuItems: state.menuItems,
    slot: fullSlot,
    orders: state.orders,
    customerName: 'Raka',
    customerEmail: 'raka@itpln.ac.id',
    orderSequenceDate: state.orderSequenceDate,
    dailyOrderSequence: state.dailyOrderSequence,
    serverDate: today,
    serverMinutes: 12 * 60,
    minLeadMinutes: 15,
  });
  assert.ok(fullFailed.error);
  assert.equal(fullFailed.order, undefined);

  // Server time moved to 12.10 -> slot 12.15 must be rejected (earliest is 12.30)
  const tooSoonFailed = buildOrderFromCart({
    cart,
    menuItems: state.menuItems,
    slot: slot1215,
    orders: state.orders,
    customerName: 'Raka',
    customerEmail: 'raka@itpln.ac.id',
    orderSequenceDate: state.orderSequenceDate,
    dailyOrderSequence: state.dailyOrderSequence,
    serverDate: today,
    serverMinutes: 12 * 60 + 10,
    minLeadMinutes: 15,
  });
  assert.ok(tooSoonFailed.error);
  assert.match(tooSoonFailed.error!, /12\.10/);
  assert.match(tooSoonFailed.error!, /12\.30/);

  // Valid at server time 12.00 for slot 12.15 -> gets order number 006
  const created = buildOrderFromCart({
    cart,
    menuItems: state.menuItems,
    slot: slot1215,
    orders: state.orders,
    customerName: 'Raka',
    customerEmail: 'raka@itpln.ac.id',
    orderSequenceDate: state.orderSequenceDate,
    dailyOrderSequence: state.dailyOrderSequence,
    serverDate: today,
    serverMinutes: 12 * 60,
    minLeadMinutes: 15,
  });
  assert.equal(created.error, undefined);
  assert.equal(created.order?.code, '006');
  assert.equal(created.order?.dailySequence, 6);
  assert.equal(created.order?.orderDate, today);
  assert.equal(created.order?.status, 'Diterima');
  assert.equal(created.order?.total, 15000);

  // On the next server date, order number resets to 001
  const tomorrow = addDaysToDateKey(today, 1);
  const nextDayOrder = buildOrderFromCart({
    cart,
    menuItems: state.menuItems,
    slot: slot1245,
    orders: [created.order!, ...state.orders],
    customerName: 'Raka',
    customerEmail: 'raka@itpln.ac.id',
    orderSequenceDate: created.sequenceDate!,
    dailyOrderSequence: created.nextDailySequence!,
    serverDate: tomorrow,
    serverMinutes: 12 * 60,
    minLeadMinutes: 15,
  });
  assert.equal(nextDayOrder.error, undefined);
  assert.equal(nextDayOrder.order?.code, '001');
  assert.equal(nextDayOrder.order?.dailySequence, 1);
  assert.equal(nextDayOrder.order?.orderDate, tomorrow);
});

test('early pickup is allowed whenever Barista or Admin marks order Siap diambil before slot time', () => {
  const state = createInitialCafeState();
  const order004 = state.orders.find((o) => o.id === 'order-004')!; // slot 12.15, Diterima
  assert.equal(canPickUpEarlyNow(order004, 12 * 60), false);

  // Marked ready by Barista at 12.05 (before 12.15 slot)
  const readyOrder = transitionOrderStatus(order004, 'Siap diambil', 'Barista', '12.05');
  assert.equal(canPickUpEarlyNow(readyOrder, 12 * 60 + 5), true);

  // Seeded order 002 was marked ready at 11.54 for 12.00 slot
  const order002 = state.orders.find((o) => o.id === 'order-002')!;
  assert.equal(canPickUpEarlyNow(order002, 12 * 60), true);
});

test('live server clock advances smoothly and rolls over midnight accurately', () => {
  const anchor = 1_700_000_000_000;
  const snap1 = getLiveServerSnapshot(
    { date: '2026-12-09', baseMinutes: 12 * 60, anchorRealMs: anchor },
    anchor + 10 * 60_000
  );
  assert.equal(snap1.date, '2026-12-09');
  assert.equal(snap1.timeLabel, '12.10');

  const snapMidnight = getLiveServerSnapshot(
    { date: '2026-12-09', baseMinutes: 23 * 60 + 50, anchorRealMs: anchor },
    anchor + 20 * 60_000
  );
  assert.equal(snapMidnight.date, '2026-12-10');
  assert.equal(snapMidnight.timeLabel, '00.10');
});

test('order cancellation is allowed only while status is Diterima', () => {
  assert.equal(canCancelOrder('Diterima'), true);
  assert.equal(canCancelOrder('Diproses'), false);
  assert.equal(canCancelOrder('Siap diambil'), false);
  assert.equal(canCancelOrder('Selesai'), false);

  const state = createInitialCafeState();
  const order003 = state.orders.find((o) => o.id === 'order-003')!; // Diproses
  const attempted = transitionOrderStatus(order003, 'Dibatalkan', 'Pelanggan', '12.10');
  assert.equal(attempted.status, 'Diproses');
});

test('barista queues hide cancelled orders and sort Perlu dibuat by nearest pickup slot', () => {
  const state = createInitialCafeState();
  const { perluDibuat, siapDiambil } = getBaristaQueues(state.orders);

  assert.deepEqual(
    perluDibuat.map((o) => o.code),
    ['003', '004', '005']
  );
  assert.deepEqual(
    siapDiambil.map((o) => o.code),
    ['002']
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
