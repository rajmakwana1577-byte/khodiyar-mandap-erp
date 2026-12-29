import type {
  Booking,
  BookingLineItem,
  Customer,
  DeliveryChallan,
  Expense,
  InventoryItem,
  Payment,
  ReturnChallan,
} from '../types/erp';
import { getTodayIST, roundMoney } from './format';

/** Calculate single booking line item total */
export function calculateLineTotal(line: Pick<BookingLineItem, 'quantity' | 'rentalType' | 'days' | 'rate'>): number {
  const qty = Math.max(0, Number(line.quantity) || 0);
  const rate = Math.max(0, Number(line.rate) || 0);
  const days = Math.max(1, Number(line.days) || 1);
  if (line.rentalType === 'દૈનિક ભાડું') {
    return roundMoney(qty * rate * days);
  }
  return roundMoney(qty * rate);
}

export interface BookingFinancials {
  itemsSubtotal: number;
  rentalSubtotal: number;
  extraChargesTotal: number;
  grossBeforeDiscount: number;
  discount: number;
  taxableAmount: number;
  gstAmount: number;
  finalBill: number;
  refundableDeposit: number;
}

/**
 * Calculate booking bill accurately.
 * Refundable deposit is returned separately and NEVER included in finalBill / rental income.
 */
export function calculateBookingFinancials(booking: {
  items: BookingLineItem[];
  usePackagePrice: boolean;
  packagePrice: number;
  setupLaborCharge: number;
  removalLaborCharge: number;
  decorationCharge: number;
  vehicleCharge: number;
  deliveryCharge: number;
  otherCharge: number;
  discount: number;
  gstEnabled: boolean;
  gstPercent: number;
  refundableDeposit: number;
}): BookingFinancials {
  const itemsSubtotal = roundMoney(
    booking.items.reduce((sum, item) => sum + calculateLineTotal(item), 0)
  );
  const rentalSubtotal = booking.usePackagePrice
    ? roundMoney(Math.max(0, Number(booking.packagePrice) || 0))
    : itemsSubtotal;

  const extraChargesTotal = roundMoney(
    Math.max(0, Number(booking.setupLaborCharge) || 0) +
      Math.max(0, Number(booking.removalLaborCharge) || 0) +
      Math.max(0, Number(booking.decorationCharge) || 0) +
      Math.max(0, Number(booking.vehicleCharge) || 0) +
      Math.max(0, Number(booking.deliveryCharge) || 0) +
      Math.max(0, Number(booking.otherCharge) || 0)
  );

  const grossBeforeDiscount = roundMoney(rentalSubtotal + extraChargesTotal);
  const discount = roundMoney(Math.min(grossBeforeDiscount, Math.max(0, Number(booking.discount) || 0)));
  const taxableAmount = roundMoney(Math.max(0, grossBeforeDiscount - discount));
  const gstPercent = booking.gstEnabled ? Math.max(0, Number(booking.gstPercent) || 0) : 0;
  const gstAmount = booking.gstEnabled ? roundMoney((taxableAmount * gstPercent) / 100) : 0;
  const finalBill = roundMoney(taxableAmount + gstAmount);
  const refundableDeposit = roundMoney(Math.max(0, Number(booking.refundableDeposit) || 0));

  return {
    itemsSubtotal,
    rentalSubtotal,
    extraChargesTotal,
    grossBeforeDiscount,
    discount,
    taxableAmount,
    gstAmount,
    finalBill,
    refundableDeposit,
  };
}

export interface PaymentSummary {
  /** Sum of એડવાન્સ + હપ્તો + સંપૂર્ણ ચુકવણી - રિફંડ (excludes refundable deposits & damage recovery) */
  rentalReceived: number;
  /** Refundable deposit collected */
  depositReceived: number;
  /** Refundable deposit refunded back */
  depositRefunded: number;
  /** Net deposit still held (liability, NOT income) */
  depositHeld: number;
  /** Damage recovery payments collected */
  damageReceived: number;
  /** Refunds paid back to customer */
  refundsPaid: number;
  /** Net cash retained (rentalReceived + damageReceived + depositHeld) */
  netCashRetained: number;
}

export function summarizePayments(payments: Payment[]): PaymentSummary {
  let advanceAndBills = 0;
  let refundsPaid = 0;
  let depositReceived = 0;
  let depositRefunded = 0;
  let damageReceived = 0;

  for (const p of payments) {
    const amt = Math.max(0, Number(p.amount) || 0);
    switch (p.paymentType) {
      case 'એડવાન્સ':
      case 'હપ્તો':
      case 'સંપૂર્ણ ચુકવણી':
        advanceAndBills += amt;
        break;
      case 'રિફંડ':
        refundsPaid += amt;
        break;
      case 'ડિપોઝિટ':
        depositReceived += amt;
        break;
      case 'ડિપોઝિટ પરત':
        depositRefunded += amt;
        break;
      case 'નુકસાન વસૂલાત':
        damageReceived += amt;
        break;
    }
  }

  const rentalReceived = roundMoney(advanceAndBills - refundsPaid);
  const depositHeld = roundMoney(depositReceived - depositRefunded);

  return {
    rentalReceived,
    depositReceived: roundMoney(depositReceived),
    depositRefunded: roundMoney(depositRefunded),
    depositHeld,
    damageReceived: roundMoney(damageReceived),
    refundsPaid: roundMoney(refundsPaid),
    netCashRetained: roundMoney(rentalReceived + damageReceived + depositHeld),
  };
}

export interface BookingLedger {
  bookingId: string;
  finalBill: number;
  damageChargeTotal: number;
  totalReceivable: number;
  rentalReceived: number;
  damageReceived: number;
  depositReceived: number;
  depositRefunded: number;
  depositHeld: number;
  rentalOutstanding: number;
  damageOutstanding: number;
  totalOutstanding: number;
  bookingExpenses: number;
  estimatedProfit: number;
}

export function computeBookingLedger(
  booking: Booking,
  payments: Payment[],
  returns: ReturnChallan[],
  expenses: Expense[]
): BookingLedger {
  const isCancelled = booking.status === 'રદ થયેલ';
  const fin = calculateBookingFinancials(booking);
  const effectiveFinalBill = isCancelled ? 0 : fin.finalBill;

  const bookingPayments = payments.filter((p) => p.bookingId === booking.id);
  const ps = summarizePayments(bookingPayments);

  const damageChargeTotal = roundMoney(
    returns
      .filter((r) => r.bookingId === booking.id)
      .reduce((sum, r) => sum + (Number(r.totalDamageCharge) || 0), 0)
  );

  const bookingExpenses = roundMoney(
    expenses
      .filter((e) => e.bookingId === booking.id)
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
  );

  const rentalOutstanding = roundMoney(Math.max(0, effectiveFinalBill - ps.rentalReceived));
  const damageOutstanding = roundMoney(Math.max(0, damageChargeTotal - ps.damageReceived));
  const totalReceivable = roundMoney(effectiveFinalBill + damageChargeTotal);
  const totalOutstanding = roundMoney(rentalOutstanding + damageOutstanding);
  const estimatedProfit = roundMoney(effectiveFinalBill - bookingExpenses);

  return {
    bookingId: booking.id,
    finalBill: effectiveFinalBill,
    damageChargeTotal,
    totalReceivable,
    rentalReceived: ps.rentalReceived,
    damageReceived: ps.damageReceived,
    depositReceived: ps.depositReceived,
    depositRefunded: ps.depositRefunded,
    depositHeld: ps.depositHeld,
    rentalOutstanding,
    damageOutstanding,
    totalOutstanding,
    bookingExpenses,
    estimatedProfit,
  };
}

export interface CustomerLedger {
  customerId: string;
  bookingCount: number;
  activeRentalTotal: number;
  damageChargeTotal: number;
  totalReceivable: number;
  rentalReceived: number;
  damageReceived: number;
  depositHeld: number;
  totalOutstanding: number;
  bookings: Booking[];
  payments: Payment[];
}

export function computeCustomerLedger(
  customerId: string,
  bookings: Booking[],
  payments: Payment[],
  returns: ReturnChallan[]
): CustomerLedger {
  const custBookings = bookings.filter((b) => b.customerId === customerId);
  const custPayments = payments.filter((p) => p.customerId === customerId);
  const custBookingIds = new Set(custBookings.map((b) => b.id));
  const custReturns = returns.filter(
    (r) => r.customerId === customerId || custBookingIds.has(r.bookingId)
  );

  // Only count confirmed/realized bookings (exclude cancelled, inquiry, quotation) as billed receivable
  // so quotes don't inflate pending dues!
  const billableBookings = custBookings.filter(
    (b) => b.status !== 'રદ થયેલ' && b.status !== 'પૂછપરછ' && b.status !== 'કોટેશન આપેલ'
  );

  const activeRentalTotal = roundMoney(
    billableBookings.reduce((sum, b) => sum + calculateBookingFinancials(b).finalBill, 0)
  );
  const damageChargeTotal = roundMoney(
    custReturns.reduce((sum, r) => sum + (Number(r.totalDamageCharge) || 0), 0)
  );

  const ps = summarizePayments(custPayments);
  const totalReceivable = roundMoney(activeRentalTotal + damageChargeTotal);
  const rentalOutstanding = roundMoney(Math.max(0, activeRentalTotal - ps.rentalReceived));
  const damageOutstanding = roundMoney(Math.max(0, damageChargeTotal - ps.damageReceived));
  const totalOutstanding = roundMoney(rentalOutstanding + damageOutstanding);

  return {
    customerId,
    bookingCount: custBookings.length,
    activeRentalTotal,
    damageChargeTotal,
    totalReceivable,
    rentalReceived: ps.rentalReceived,
    damageReceived: ps.damageReceived,
    depositHeld: ps.depositHeld,
    totalOutstanding,
    bookings: custBookings,
    payments: custPayments,
  };
}

export interface LiveItemStock {
  itemId: string;
  totalStock: number | null;
  damagedStock: number;
  rentedOutQty: number;
  pendingReturnQty: number;
  availableStock: number | null;
}

/** Calculate physically dispatched & not-yet-returned quantity for each item */
export function computeLiveStockMap(
  items: InventoryItem[],
  deliveries: DeliveryChallan[],
  returns: ReturnChallan[]
): Map<string, LiveItemStock> {
  const dispatchedByItem = new Map<string, number>();
  const returnedTotalByItem = new Map<string, number>();

  for (const ch of deliveries) {
    for (const line of ch.items) {
      dispatchedByItem.set(
        line.itemId,
        (dispatchedByItem.get(line.itemId) || 0) + (Number(line.dispatchedQty) || 0)
      );
    }
  }

  for (const ret of returns) {
    for (const line of ret.items) {
      const processed =
        (Number(line.goodQty) || 0) +
        (Number(line.damagedQty) || 0) +
        (Number(line.missingQty) || 0);
      returnedTotalByItem.set(
        line.itemId,
        (returnedTotalByItem.get(line.itemId) || 0) + processed
      );
    }
  }

  const map = new Map<string, LiveItemStock>();
  for (const item of items) {
    const dispatched = dispatchedByItem.get(item.id) || 0;
    const processed = returnedTotalByItem.get(item.id) || 0;
    const pendingOut = Math.max(0, dispatched - processed);
    const damaged = Math.max(0, Number(item.damagedStock) || 0);
    const available =
      item.totalStock === null ? null : Math.max(0, item.totalStock - damaged - pendingOut);

    map.set(item.id, {
      itemId: item.id,
      totalStock: item.totalStock,
      damagedStock: damaged,
      rentedOutQty: pendingOut,
      pendingReturnQty: pendingOut,
      availableStock: available,
    });
  }
  return map;
}

export interface DashboardMetrics {
  totalCustomers: number;
  totalBookings: number;
  todayEvents: number;
  upcomingEvents: number;
  ongoingBookings: number;
  completedBookings: number;
  totalRentalIncome: number;
  receivedAmount: number;
  pendingOutstanding: number;
  totalExpenses: number;
  profit: number;
  depositHeld: number;
  totalStockUnits: number;
  availableStockUnits: number;
  rentedOutUnits: number;
  pendingReturnUnits: number;
  damagedUnits: number;
  stockEnteredItemCount: number;
}

export function computeDashboardMetrics(params: {
  customers: Customer[];
  bookings: Booking[];
  items: InventoryItem[];
  deliveries: DeliveryChallan[];
  returns: ReturnChallan[];
  payments: Payment[];
  expenses: Expense[];
  today?: string;
}): DashboardMetrics {
  const today = params.today || getTodayIST();
  const nonCancelled = params.bookings.filter((b) => b.status !== 'રદ થયેલ');
  const billable = nonCancelled.filter(
    (b) => b.status !== 'પૂછપરછ' && b.status !== 'કોટેશન આપેલ'
  );

  const todayEvents = nonCancelled.filter(
    (b) => b.eventDate === today || (b.eventDate <= today && (b.eventEndDate || b.eventDate) >= today)
  ).length;

  const upcomingEvents = nonCancelled.filter((b) => b.eventDate > today).length;

  const ongoingBookings = nonCancelled.filter((b) =>
    ['બુકિંગ કન્ફર્મ', 'તૈયારી ચાલુ', 'સામાન મોકલેલ', 'પ્રસંગ ચાલુ'].includes(b.status)
  ).length;

  const completedBookings = params.bookings.filter((b) => b.status === 'પૂર્ણ').length;

  const totalRentalIncome = roundMoney(
    billable.reduce((sum, b) => sum + calculateBookingFinancials(b).finalBill, 0)
  );
  const totalDamageCharges = roundMoney(
    params.returns.reduce((sum, r) => sum + (Number(r.totalDamageCharge) || 0), 0)
  );

  const ps = summarizePayments(params.payments);
  // Refundable deposit is explicitly EXCLUDED from receivedAmount / income / profit
  const receivedAmount = roundMoney(ps.rentalReceived + ps.damageReceived);
  const pendingOutstanding = roundMoney(
    Math.max(0, totalRentalIncome - ps.rentalReceived) +
      Math.max(0, totalDamageCharges - ps.damageReceived)
  );

  const totalExpenses = roundMoney(
    params.expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
  );
  const profit = roundMoney(totalRentalIncome - totalExpenses);

  const stockMap = computeLiveStockMap(params.items, params.deliveries, params.returns);
  let totalStockUnits = 0;
  let availableStockUnits = 0;
  let rentedOutUnits = 0;
  let pendingReturnUnits = 0;
  let damagedUnits = 0;
  let stockEnteredItemCount = 0;

  for (const item of params.items) {
    if (!item.active) continue;
    const s = stockMap.get(item.id);
    if (!s) continue;
    if (s.totalStock !== null) {
      totalStockUnits += s.totalStock;
      stockEnteredItemCount += 1;
    }
    if (s.availableStock !== null) availableStockUnits += s.availableStock;
    rentedOutUnits += s.rentedOutQty;
    pendingReturnUnits += s.pendingReturnQty;
    damagedUnits += s.damagedStock;
  }

  return {
    totalCustomers: params.customers.length,
    totalBookings: params.bookings.length,
    todayEvents,
    upcomingEvents,
    ongoingBookings,
    completedBookings,
    totalRentalIncome,
    receivedAmount,
    pendingOutstanding,
    totalExpenses,
    profit,
    depositHeld: ps.depositHeld,
    totalStockUnits,
    availableStockUnits,
    rentedOutUnits,
    pendingReturnUnits,
    damagedUnits,
    stockEnteredItemCount,
  };
}
