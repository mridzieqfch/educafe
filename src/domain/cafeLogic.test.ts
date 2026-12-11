import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateKey,
  addItemToCart,
  authenticateAccount,
  buildOrderFromCart,
  calculateCartItemCount,
  calculateCartTotal,
  canAdminCancelOrder,
  canCancelOrder,
  canPickUpEarlyNow,
  computeDailyAnalytics,
  evaluateVoucher,
  exportOrdersToCsv,
  formatMinutesAsTime,
  formatOrderNumber,
  formatRupiah,
  getBaristaItemSummary,
  getBaristaQueues,
  getEarliestPickupSlotMinutes,
  getLiveServerSnapshot,
  getNextDailyOrderSequence,
  getOrderUrgency,
  getSlotAvailability,
  getSlotRemaining,
  getSlotUsedCount,
  getVariantBasePrice,
  isSlotFull,
  isValidSlotInterval,
  reconcileCartWithMenu,
  registerAccount,
  resolveRoleFromEmail,
  transitionOrderStatus,
  updateCartItemQuantity,
  validateAuthInput,
} from './cafeLogic';
import { createInitialCafeState, DEMO_PASSWORD } from './seedData';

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

  const nextSameDay = getNextDailyOrderSequence({
    orders: state.orders,
    orderSequenceDate: state.orderSequenceDate,
    dailyOrderSequence: state.dailyOrderSequence,
    serverDate: today,
  });
  assert.equal(formatOrderNumber(nextSameDay), '006');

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

  assert.equal(formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60, 15)), '12.15');
  assert.equal(formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60 + 10, 15)), '12.30');
  assert.equal(formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60 + 1, 15)), '12.30');
  assert.equal(formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60, 30)), '12.30');
  assert.equal(formatMinutesAsTime(getEarliestPickupSlotMinutes(12 * 60, 20)), '12.30');
});

test('seeded pickup slots match expected initial occupancy, closed/store state, and free capacity on cancel', () => {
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

  assert.equal(getSlotAvailability(slot1200, state.orders, 12 * 60, 15).isTooSoon, true);
  assert.equal(getSlotAvailability(slot1215, state.orders, 12 * 60, 15).isSelectable, true);

  // Store closed blocks all slots
  const closedStoreAvail = getSlotAvailability(slot1215, state.orders, 12 * 60, 15, false);
  assert.equal(closedStoreAvail.isSelectable, false);
  assert.equal(closedStoreAvail.reason, 'store_closed');

  // Manually closed slot blocks selection
  const closedSlotAvail = getSlotAvailability(
    { ...slot1215, isClosed: true },
    state.orders,
    12 * 60,
    15
  );
  assert.equal(closedSlotAvail.isSelectable, false);
  assert.equal(closedSlotAvail.reason, 'closed');

  // Cancelling Order 004 frees 1 slot and refunds paid order
  const updatedOrders = state.orders.map((o) =>
    o.id === 'order-004' ? transitionOrderStatus(o, 'Dibatalkan', 'Pelanggan', '12.05') : o
  );
  assert.equal(getSlotUsedCount(slot1215, updatedOrders), 5);
  assert.equal(getSlotRemaining(slot1215, updatedOrders), 3);
  assert.equal(updatedOrders.find((o) => o.id === 'order-004')?.paymentStatus, 'Refund');
});

test('cart enforces shared stock across Iced/Hot/1 Liter variants and computes variant + addon pricing', () => {
  const state = createInitialCafeState();
  const matcha = state.menuItems.find((m) => m.id === 'menu-matcha-latte')!; // stock 3, Iced 17k, Hot 15k, 1L 80k
  const danish = state.menuItems.find((m) => m.id === 'menu-danish-chocolate')!; // stock 0

  assert.equal(state.menuItems.length, 43);
  assert.equal(getVariantBasePrice(matcha, 'Iced'), 17000);
  assert.equal(getVariantBasePrice(matcha, 'Hot'), 15000);
  assert.equal(getVariantBasePrice(matcha, '1 Liter'), 80000);

  let cart = addItemToCart([], danish);
  assert.equal(cart.length, 0, 'out-of-stock item cannot be added');

  // Add 2x Matcha Iced (17000) + Whip Cream (+5000) = 22000 each
  cart = addItemToCart(
    cart,
    matcha,
    {
      temperature: 'Iced',
      sugarLevel: 'Less Sugar',
      addons: [{ id: 'addon-whip-cream', name: 'Whip Cream', price: 5000 }],
    },
    2
  );
  // Add 2x Matcha 1 Liter (80000) -> clamped to 1 because shared stock is 3!
  cart = addItemToCart(
    cart,
    matcha,
    {
      temperature: '1 Liter',
      sugarLevel: 'Normal',
      addons: [],
    },
    2
  );

  assert.equal(cart.length, 2);
  assert.equal(calculateCartItemCount(cart), 3);
  assert.equal(calculateCartTotal(cart, state.menuItems), 2 * 22000 + 1 * 80000);

  // Reconcile when Admin drops stock to 2
  const updatedMenu = state.menuItems.map((m) =>
    m.id === matcha.id ? { ...m, stock: 2 } : m
  );
  const reconciled = reconcileCartWithMenu(cart, updatedMenu);
  assert.equal(reconciled.changed, true);
  assert.equal(calculateCartItemCount(reconciled.cart), 2);

  // Decrement line via key
  const reduced = updateCartItemQuantity(reconciled.cart, reconciled.cart[0].key, -1, 2);
  assert.equal(calculateCartItemCount(reduced), 1);
});

test('voucher evaluation validates active status, min subtotal, and max discount cap', () => {
  const state = createInitialCafeState();

  const underMin = evaluateVoucher('ITPLN10', 15000, state.vouchers);
  assert.equal(underMin.valid, false);
  assert.ok(underMin.error);

  const validPercent = evaluateVoucher('itpln10', 30000, state.vouchers);
  assert.equal(validPercent.valid, true);
  assert.equal(validPercent.discount, 3000);

  const cappedPercent = evaluateVoucher('ITPLN10', 120000, state.vouchers);
  assert.equal(cappedPercent.valid, true);
  assert.equal(cappedPercent.discount, 8000);

  const validFixed = evaluateVoucher('NGOPI3K', 15000, state.vouchers);
  assert.equal(validFixed.valid, true);
  assert.equal(validFixed.discount, 3000);
});

test('buildOrderFromCart validates server time, store status, vouchers, payment status, and assigns 006 / 001', () => {
  const state = createInitialCafeState();
  const fullSlot = state.slots.find((s) => s.startTime === '12.30')!;
  const slot1215 = state.slots.find((s) => s.startTime === '12.15')!;
  const slot1245 = state.slots.find((s) => s.startTime === '12.45')!;
  const today = state.orderSequenceDate;

  const eduCoffee = state.menuItems.find((m) => m.id === 'menu-edu-coffee')!;
  const cart = addItemToCart([], eduCoffee, { temperature: 'Hot' }, 2); // 2x Edu Coffee Hot = 30.000

  // Store closed rejects online order
  const closedFailed = buildOrderFromCart({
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
    storeStatus: { ...state.storeStatus, isOpen: false },
  });
  assert.ok(closedFailed.error);

  // Full slot rejected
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

  // Too soon rejected at 12.10 for slot 12.15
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

  // Valid with voucher ITPLN10 and Bayar di Kasir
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
    paymentMethod: 'kasir',
    voucherCode: 'ITPLN10',
    vouchers: state.vouchers,
  });
  assert.equal(created.error, undefined);
  assert.equal(created.order?.code, '006');
  assert.equal(created.order?.subtotal, 30000);
  assert.equal(created.order?.discount, 3000);
  assert.equal(created.order?.total, 27000);
  assert.equal(created.order?.paymentStatus, 'Bayar di Kasir');
  assert.match(created.order?.pickupPin ?? '', /^\d{4}$/);

  // Completing a Bayar di Kasir order marks it Lunas
  const ready = transitionOrderStatus(created.order!, 'Siap diambil', 'Barista', '12.08');
  const completed = transitionOrderStatus(ready, 'Selesai', 'Admin', '12.15');
  assert.equal(completed.paymentStatus, 'Lunas');

  // Next day resets order number to 001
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
  assert.equal(nextDayOrder.order?.code, '001');
  assert.equal(nextDayOrder.order?.dailySequence, 1);
});

test('early pickup and live server clock work accurately', () => {
  const state = createInitialCafeState();
  const order004 = state.orders.find((o) => o.id === 'order-004')!;
  assert.equal(canPickUpEarlyNow(order004, 12 * 60), false);

  const readyOrder = transitionOrderStatus(order004, 'Siap diambil', 'Barista', '12.05');
  assert.equal(canPickUpEarlyNow(readyOrder, 12 * 60 + 5), true);

  const anchor = 1_700_000_000_000;
  const snapMidnight = getLiveServerSnapshot(
    { date: '2026-12-09', baseMinutes: 23 * 60 + 50, anchorRealMs: anchor },
    anchor + 20 * 60_000
  );
  assert.equal(snapMidnight.date, '2026-12-10');
  assert.equal(snapMidnight.timeLabel, '00.10');
});

test('order cancellation rules differentiate Pelanggan vs Admin permissions', () => {
  assert.equal(canCancelOrder('Diterima'), true);
  assert.equal(canCancelOrder('Diproses'), false);
  assert.equal(canAdminCancelOrder('Diproses'), true);
  assert.equal(canAdminCancelOrder('Selesai'), false);

  const state = createInitialCafeState();
  const order003 = state.orders.find((o) => o.id === 'order-003')!; // Diproses, Lunas

  const customerAttempt = transitionOrderStatus(order003, 'Dibatalkan', 'Pelanggan', '12.10');
  assert.equal(customerAttempt.status, 'Diproses');

  const adminCancel = transitionOrderStatus(
    order003,
    'Dibatalkan',
    'Admin',
    '12.10',
    'Bahan baku habis mendadak'
  );
  assert.equal(adminCancel.status, 'Dibatalkan');
  assert.equal(adminCancel.paymentStatus, 'Refund');
  assert.equal(adminCancel.cancelReason, 'Bahan baku habis mendadak');
});

test('barista queues, urgency, and batch item aggregator work cleanly', () => {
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

  // Batch summary aggregates 2x Thai Tea (Iced), 1x Edu Coffee (Iced), 1x Americano (Iced)
  const batch = getBaristaItemSummary(perluDibuat);
  assert.equal(batch[0].label, 'Thai Tea (Iced)');
  assert.equal(batch[0].quantity, 2);

  // Urgency at 12.05: slot 12.15 is urgent (10 min left), 12.45 is normal
  const order003 = perluDibuat.find((o) => o.code === '003')!;
  const order005 = perluDibuat.find((o) => o.code === '005')!;
  assert.equal(getOrderUrgency(order003, 12 * 60 + 5), 'urgent');
  assert.equal(getOrderUrgency(order005, 12 * 60 + 5), 'normal');
  assert.equal(getOrderUrgency(order003, 12 * 60 + 16), 'overdue');
});

test('analytics engine and CSV export compute accurate totals', () => {
  const state = createInitialCafeState();
  const analytics = computeDailyAnalytics(state.orders, state.slots);

  // Non-cancelled orders: 005 (17000 kasir) + 004 (34000 qris) + 003 (18000 ewallet) + 002 (23400 qris) = 92400
  assert.equal(analytics.grossRevenue, 92400);
  assert.equal(analytics.paidRevenue, 75400);
  assert.equal(analytics.pendingKasirRevenue, 17000);
  assert.equal(analytics.cancelledOrders, 1);
  assert.equal(analytics.activeOrders, 4);

  const csv = exportOrdersToCsv(state.orders);
  assert.match(csv, /^No Order,Tanggal,Sumber/);
  assert.match(csv, /004/);
});

test('account registration and login verify credentials and reject duplicates', () => {
  const state = createInitialCafeState();
  assert.equal(resolveRoleFromEmail('admin@itpln.ac.id'), 'admin');
  assert.equal(resolveRoleFromEmail('barista.shift1@itpln.ac.id'), 'barista');
  assert.equal(resolveRoleFromEmail('mahasiswa@itpln.ac.id'), 'pelanggan');

  assert.ok(validateAuthInput({ mode: 'masuk', email: 'bad-email', password: 'password123' }));
  assert.ok(validateAuthInput({ mode: 'masuk', email: 'nama@itpln.ac.id', password: 'short' }));

  const validLogin = authenticateAccount({
    email: 'raka.pratama@itpln.ac.id',
    password: DEMO_PASSWORD,
    accounts: state.accounts,
  });
  assert.equal(validLogin.error, undefined);
  assert.equal(validLogin.user?.role, 'pelanggan');

  const wrongPassword = authenticateAccount({
    email: 'raka.pratama@itpln.ac.id',
    password: 'wrongpassword',
    accounts: state.accounts,
  });
  assert.ok(wrongPassword.error);

  const dupReg = registerAccount({
    name: 'Raka Lagi',
    email: 'raka.pratama@itpln.ac.id',
    password: 'password123',
    accounts: state.accounts,
  });
  assert.ok(dupReg.error);

  const newReg = registerAccount({
    name: 'Dewi Anggraini',
    email: 'dewi.anggraini@itpln.ac.id',
    password: 'password123',
    unitOrNim: '202411005 · Teknik Sipil',
    accounts: state.accounts,
  });
  assert.equal(newReg.error, undefined);
  assert.equal(newReg.user?.role, 'pelanggan');
  assert.equal(newReg.account?.unitOrNim, '202411005 · Teknik Sipil');
});
