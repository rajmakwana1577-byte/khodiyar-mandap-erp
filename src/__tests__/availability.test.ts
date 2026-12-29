import { describe, expect, it } from 'vitest';
import type { Booking, InventoryItem } from '../types/erp';
import { checkBookingAvailability } from '../utils/availability';

const chair: InventoryItem = {
  id: 'ITM-0019',
  name: 'સાદી પ્લાસ્ટિક ખુરશી',
  category: 'બેઠક વ્યવસ્થા અને ફર્નિચર',
  photo: '',
  totalStock: 100,
  damagedStock: 10, // 90 good stock available
  unit: 'નંગ',
  dailyRate: 10,
  eventRate: 15,
  purchasePrice: 300,
  damageCharge: 350,
  stockLocation: 'ગોડાઉન ૧',
  condition: 'સારી હાલતમાં',
  notes: '',
  active: true,
  isPreloaded: true,
  createdAt: '',
  updatedAt: '',
};

function makeBooking(overrides: Partial<Booking>): Booking {
  return {
    id: 'BKG-0001',
    customerId: 'CUST-0001',
    eventType: 'લગ્ન પ્રસંગ',
    eventName: '',
    eventDate: '2026-12-20',
    eventStartTime: '',
    eventEndDate: '2026-12-20',
    setupDate: '2026-12-19',
    deliveryDate: '2026-12-19',
    returnDate: '2026-12-21',
    venue: '',
    village: '',
    venueAddress: '',
    googleMapsLink: '',
    estimatedGuests: null,
    responsiblePerson: '',
    responsibleMobile: '',
    specialInstructions: '',
    status: 'બુકિંગ કન્ફર્મ',
    items: [{ lineId: 'l1', itemId: 'ITM-0019', itemName: chair.name, unit: 'નંગ', quantity: 60, rentalType: 'દૈનિક ભાડું', days: 2, rate: 10, lineTotal: 1200, note: '' }],
    usePackagePrice: false,
    packagePrice: 0,
    setupLaborCharge: 0,
    removalLaborCharge: 0,
    decorationCharge: 0,
    vehicleCharge: 0,
    deliveryCharge: 0,
    otherCharge: 0,
    discount: 0,
    gstEnabled: false,
    gstPercent: 0,
    refundableDeposit: 0,
    itemsSubtotal: 1200,
    extraChargesTotal: 0,
    taxableAmount: 1200,
    gstAmount: 0,
    finalBill: 1200,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

describe('Date-based Stock Availability & Double-Booking Prevention', () => {
  it('blocks overlapping confirmed booking when exceeding good stock', () => {
    const existing = makeBooking({}); // reserves 60 chairs from 19-21 Dec
    const issues = checkBookingAvailability({
      dateRange: { start: '2026-12-21', end: '2026-12-22' }, // overlaps on 21st!
      requestedLines: [{ itemId: 'ITM-0019', itemName: chair.name, quantity: 35 }], // 60 + 35 = 95 > 90
      allBookings: [existing],
      allItems: [chair],
      allReturns: [],
    });
    expect(issues.length).toBe(1);
    expect(issues[0].severity).toBe('error');
    expect(issues[0].availableForDates).toBe(30); // 90 good - 60 reserved
  });

  it('allows non-overlapping booking after return date', () => {
    const existing = makeBooking({}); // 19-21 Dec
    const issues = checkBookingAvailability({
      dateRange: { start: '2026-12-22', end: '2026-12-23' },
      requestedLines: [{ itemId: 'ITM-0019', itemName: chair.name, quantity: 90 }],
      allBookings: [existing],
      allItems: [chair],
      allReturns: [],
    });
    expect(issues.length).toBe(0);
  });

  it('ignores cancelled bookings and quotations when reserving stock', () => {
    const cancelled = makeBooking({ id: 'BKG-0002', status: 'રદ થયેલ' });
    const quote = makeBooking({ id: 'BKG-0003', status: 'કોટેશન આપેલ' });
    const issues = checkBookingAvailability({
      dateRange: { start: '2026-12-19', end: '2026-12-21' },
      requestedLines: [{ itemId: 'ITM-0019', itemName: chair.name, quantity: 80 }],
      allBookings: [cancelled, quote],
      allItems: [chair],
      allReturns: [],
    });
    expect(issues.length).toBe(0);
  });

  it('warns when opening stock is blank (null)', () => {
    const blankChair: InventoryItem = { ...chair, totalStock: null };
    const issues = checkBookingAvailability({
      dateRange: { start: '2026-12-20', end: '2026-12-20' },
      requestedLines: [{ itemId: 'ITM-0019', itemName: chair.name, quantity: 20 }],
      allBookings: [],
      allItems: [blankChair],
      allReturns: [],
    });
    expect(issues.length).toBe(1);
    expect(issues[0].severity).toBe('warning');
  });
});
