import { describe, expect, it } from 'vitest';
import { buildPreloadedItems, PRELOADED_ITEM_COUNT } from '../data/preloadedItems';
import { BUSINESS_IDENTITY, type Booking, type Expense, type Payment, type ReturnChallan } from '../types/erp';
import {
  calculateBookingFinancials,
  calculateLineTotal,
  computeBookingLedger,
  computeDashboardMetrics,
  computeLiveStockMap,
  summarizePayments,
} from '../utils/calculations';
import { buildCSV } from '../utils/csv';
import { formatDate, formatINR, formatNumber, isValidMobile } from '../utils/format';

describe('Business Identity & Preloaded Items', () => {
  it('uses exact supplied business identity', () => {
    expect(BUSINESS_IDENTITY.businessName).toBe('આઈ શ્રી ખોડિયાર મંડપ સર્વિસ');
    expect(BUSINESS_IDENTITY.religiousHeader).toBe('॥ જય મા ખોડિયાર ॥');
    expect(BUSINESS_IDENTITY.owners[0]).toEqual({ name: 'રાજુભાઈ પાડલીયા', phone: '9913438794' });
    expect(BUSINESS_IDENTITY.owners[1]).toEqual({ name: 'હરદીપ પાડલીયા', phone: '9664990587' });
  });

  it('preloads exactly 92 items across A-G with ALL rates and opening stock BLANK', () => {
    const items = buildPreloadedItems();
    expect(items.length).toBe(92);
    expect(PRELOADED_ITEM_COUNT).toBe(92);
    for (const item of items) {
      expect(item.totalStock).toBeNull();
      expect(item.dailyRate).toBeNull();
      expect(item.eventRate).toBeNull();
      expect(item.purchasePrice).toBeNull();
      expect(item.damageCharge).toBeNull();
      expect(item.damagedStock).toBe(0);
      expect(item.active).toBe(true);
    }
  });
});

describe('Formatting & CSV utilities', () => {
  it('formats Indian currency, numbering and DD/MM/YYYY dates', () => {
    expect(formatNumber(125000)).toBe('1,25,000');
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(formatINR(null)).toBe('—');
    expect(formatDate('2026-12-29')).toBe('29/12/2026');
    expect(isValidMobile('9913438794')).toBe(true);
    expect(isValidMobile('12345')).toBe(false);
  });

  it('generates UTF-8 BOM CSV with proper escaping for Excel Gujarati rendering', () => {
    const csv = buildCSV(['નામ', 'રકમ'], [['રમેશ, પટેલ', 5000]]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"રમેશ, પટેલ",5000');
  });
});

describe('Booking & Financial Calculations', () => {
  it('calculates daily rental, per-event rental, extra charges, discount, GST and excludes deposit', () => {
    expect(
      calculateLineTotal({ quantity: 100, rentalType: 'દૈનિક ભાડું', days: 3, rate: 10 })
    ).toBe(3000);
    expect(
      calculateLineTotal({ quantity: 1, rentalType: 'પ્રસંગ ભાડું', days: 3, rate: 15000 })
    ).toBe(15000);

    const fin = calculateBookingFinancials({
      items: [
        { lineId: '1', itemId: 'ITM-0001', itemName: 'મંડપ', unit: 'નંગ', quantity: 1, rentalType: 'પ્રસંગ ભાડું', days: 2, rate: 10000, lineTotal: 10000, note: '' },
        { lineId: '2', itemId: 'ITM-0019', itemName: 'ખુરશી', unit: 'નંગ', quantity: 100, rentalType: 'દૈનિક ભાડું', days: 2, rate: 10, lineTotal: 2000, note: '' },
      ],
      usePackagePrice: false,
      packagePrice: 0,
      setupLaborCharge: 1500,
      removalLaborCharge: 1000,
      decorationCharge: 500,
      vehicleCharge: 1000,
      deliveryCharge: 0,
      otherCharge: 0,
      discount: 1000,
      gstEnabled: true,
      gstPercent: 18,
      refundableDeposit: 5000,
    });

    expect(fin.itemsSubtotal).toBe(12000);
    expect(fin.extraChargesTotal).toBe(4000);
    expect(fin.taxableAmount).toBe(15000); // 12000 + 4000 - 1000
    expect(fin.gstAmount).toBe(2700); // 18% of 15000
    expect(fin.finalBill).toBe(17700); // deposit NOT included!
    expect(fin.refundableDeposit).toBe(5000);
  });

  it('tracks advance, partial payments, deposit refund, refunds, damage recovery, and profit accurately', () => {
    const booking: Booking = {
      id: 'BKG-0001',
      customerId: 'CUST-0001',
      eventType: 'લગ્ન પ્રસંગ',
      eventName: 'લગ્ન',
      eventDate: '2026-12-29',
      eventStartTime: '10:00',
      eventEndDate: '2026-12-30',
      setupDate: '2026-12-28',
      deliveryDate: '2026-12-28',
      returnDate: '2026-12-31',
      venue: 'વાડી',
      village: 'રાજકોટ',
      venueAddress: '',
      googleMapsLink: '',
      estimatedGuests: 200,
      responsiblePerson: '',
      responsibleMobile: '',
      specialInstructions: '',
      status: 'સામાન પરત આવેલ',
      items: [],
      usePackagePrice: true,
      packagePrice: 20000,
      setupLaborCharge: 0,
      removalLaborCharge: 0,
      decorationCharge: 0,
      vehicleCharge: 0,
      deliveryCharge: 0,
      otherCharge: 0,
      discount: 0,
      gstEnabled: false,
      gstPercent: 0,
      refundableDeposit: 5000,
      itemsSubtotal: 0,
      extraChargesTotal: 0,
      taxableAmount: 20000,
      gstAmount: 0,
      finalBill: 20000,
      createdAt: '',
      updatedAt: '',
    };

    const payments: Payment[] = [
      { id: 'P1', receiptNo: 'RCP-0001', bookingId: 'BKG-0001', customerId: 'CUST-0001', date: '2026-12-20', paymentType: 'એડવાન્સ', paymentMode: 'UPI', amount: 8000, referenceNo: '', remarks: '', createdAt: '', updatedAt: '' },
      { id: 'P2', receiptNo: 'RCP-0002', bookingId: 'BKG-0001', customerId: 'CUST-0001', date: '2026-12-25', paymentType: 'હપ્તો', paymentMode: 'રોકડ', amount: 5000, referenceNo: '', remarks: '', createdAt: '', updatedAt: '' },
      { id: 'P3', receiptNo: 'RCP-0003', bookingId: 'BKG-0001', customerId: 'CUST-0001', date: '2026-12-28', paymentType: 'ડિપોઝિટ', paymentMode: 'રોકડ', amount: 5000, referenceNo: '', remarks: '', createdAt: '', updatedAt: '' },
      { id: 'P4', receiptNo: 'RCP-0004', bookingId: 'BKG-0001', customerId: 'CUST-0001', date: '2026-12-31', paymentType: 'ડિપોઝિટ પરત', paymentMode: 'રોકડ', amount: 5000, referenceNo: '', remarks: '', createdAt: '', updatedAt: '' },
      { id: 'P5', receiptNo: 'RCP-0005', bookingId: 'BKG-0001', customerId: 'CUST-0001', date: '2026-12-31', paymentType: 'નુકસાન વસૂલાત', paymentMode: 'રોકડ', amount: 400, referenceNo: '', remarks: '', createdAt: '', updatedAt: '' },
    ];

    const returns: ReturnChallan[] = [
      {
        id: 'RET-0001',
        bookingId: 'BKG-0001',
        customerId: 'CUST-0001',
        returnDate: '2026-12-31',
        inspectorName: 'રાજુભાઈ',
        items: [{ itemId: 'ITM-0019', itemName: 'ખુરશી', unit: 'નંગ', dispatchedQty: 50, goodQty: 48, damagedQty: 2, missingQty: 0, damageChargeAmount: 400 }],
        totalDamageCharge: 400,
        photos: [],
        notes: '',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const expenses: Expense[] = [
      { id: 'E1', date: '2026-12-28', category: 'મજૂરી ખર્ચ', bookingId: 'BKG-0001', description: 'મંડપ મજૂરી', amount: 3500, paymentMode: 'રોકડ', billPhoto: '', notes: '', createdAt: '', updatedAt: '' },
    ];

    const ps = summarizePayments(payments);
    expect(ps.rentalReceived).toBe(13000);
    expect(ps.depositHeld).toBe(0);
    expect(ps.damageReceived).toBe(400);

    const ledger = computeBookingLedger(booking, payments, returns, expenses);
    expect(ledger.rentalOutstanding).toBe(7000); // 20000 - 13000
    expect(ledger.damageOutstanding).toBe(0); // 400 - 400
    expect(ledger.totalOutstanding).toBe(7000);
    expect(ledger.estimatedProfit).toBe(16500); // 20000 - 3500

    const metrics = computeDashboardMetrics({
      customers: [{ id: 'CUST-0001', fullName: 'Test', fatherName: '', mobile: '9999999999', altMobile: '', whatsapp: '9999999999', village: '', taluka: '', district: '', address: '', customerType: 'વ્યક્તિગત', reference: '', registrationDate: '2026-12-01', notes: '', createdAt: '', updatedAt: '' }],
      bookings: [booking],
      items: [],
      deliveries: [],
      returns,
      payments,
      expenses,
      today: '2026-12-29',
    });
    expect(metrics.totalRentalIncome).toBe(20000);
    expect(metrics.receivedAmount).toBe(13400); // 13000 rental + 400 damage (NO deposit)
    expect(metrics.pendingOutstanding).toBe(7000);
    expect(metrics.profit).toBe(16500);
    expect(metrics.todayEvents).toBe(1);
  });

  it('tracks partial dispatch and partial return without restoring damaged stock', () => {
    const items = buildPreloadedItems().slice(0, 1);
    items[0].totalStock = 100;
    items[0].damagedStock = 2; // 2 damaged on return

    const live = computeLiveStockMap(
      items,
      [{
        id: 'CHL-0001',
        bookingId: 'BKG-0001',
        customerId: 'CUST-0001',
        venue: '',
        vehicleNumber: '',
        driverName: '',
        driverMobile: '',
        dispatchDate: '2026-12-28',
        deliveryStatus: 'પહોંચી ગયેલ',
        items: [{ itemId: items[0].id, itemName: items[0].name, unit: items[0].unit, orderedQty: 80, dispatchedQty: 60 }],
        customerSignature: '',
        photos: [],
        notes: '',
        createdAt: '',
        updatedAt: '',
      }],
      [{
        id: 'RET-0001',
        bookingId: 'BKG-0001',
        customerId: 'CUST-0001',
        returnDate: '2026-12-30',
        inspectorName: '',
        items: [{ itemId: items[0].id, itemName: items[0].name, unit: items[0].unit, dispatchedQty: 60, goodQty: 38, damagedQty: 2, missingQty: 0, damageChargeAmount: 0 }],
        totalDamageCharge: 0,
        photos: [],
        notes: '',
        createdAt: '',
        updatedAt: '',
      }]
    );

    const s = live.get(items[0].id)!;
    expect(s.rentedOutQty).toBe(20); // 60 dispatched - (38 + 2) processed = 20 still out
    expect(s.damagedStock).toBe(2);
    expect(s.availableStock).toBe(78); // 100 - 2 damaged - 20 out = 78
  });
});
