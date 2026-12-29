import {
  STOCK_RESERVING_STATUSES,
  type Booking,
  type BookingLineItem,
  type InventoryItem,
  type ReturnChallan,
} from '../types/erp';
import { enumerateDates, formatDate } from './format';

/** Get the full reservation date range for a booking including setup & return dates */
export function getBookingDateRange(booking: {
  setupDate?: string;
  deliveryDate?: string;
  eventDate?: string;
  eventEndDate?: string;
  returnDate?: string;
}): { start: string; end: string } {
  const candidates = [
    booking.setupDate,
    booking.deliveryDate,
    booking.eventDate,
    booking.eventEndDate,
    booking.returnDate,
  ].filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}$/.test(d)));

  if (candidates.length === 0) return { start: '', end: '' };
  candidates.sort();
  return { start: candidates[0], end: candidates[candidates.length - 1] };
}

export interface AvailabilityIssue {
  itemId: string;
  itemName: string;
  requestedQty: number;
  totalGoodStock: number | null;
  peakReservedByOthers: number;
  availableForDates: number | null;
  conflictBookingIds: string[];
  conflictDate: string;
  severity: 'error' | 'warning';
  message: string;
}

/**
 * Date-based stock reservation engine & double-booking prevention.
 * Checks day-by-day peak concurrent reserved quantities across overlapping
 * confirmed / preparing / dispatched / ongoing bookings.
 */
export function checkBookingAvailability(params: {
  bookingId?: string;
  dateRange: { start: string; end: string };
  requestedLines: Pick<BookingLineItem, 'itemId' | 'itemName' | 'quantity'>[];
  allBookings: Booking[];
  allItems: InventoryItem[];
  allReturns: ReturnChallan[];
}): AvailabilityIssue[] {
  const { bookingId, dateRange, requestedLines, allBookings, allItems, allReturns } = params;
  if (!dateRange.start || requestedLines.length === 0) return [];

  const targetDates = enumerateDates(dateRange.start, dateRange.end || dateRange.start);
  if (targetDates.length === 0) return [];

  const itemMap = new Map(allItems.map((i) => [i.id, i]));

  // Aggregate requested quantity per item (in case same item added in multiple rows)
  const requestedByItem = new Map<string, { qty: number; name: string }>();
  for (const line of requestedLines) {
    if (!line.itemId || line.quantity <= 0) continue;
    const prev = requestedByItem.get(line.itemId);
    requestedByItem.set(line.itemId, {
      qty: (prev?.qty || 0) + Number(line.quantity),
      name: line.itemName || itemMap.get(line.itemId)?.name || line.itemId,
    });
  }

  // Precompute returned quantities per (bookingId, itemId)
  const returnedByBookingItem = new Map<string, number>();
  for (const ret of allReturns) {
    for (const rLine of ret.items) {
      const key = `${ret.bookingId}::${rLine.itemId}`;
      const processed =
        (Number(rLine.goodQty) || 0) +
        (Number(rLine.damagedQty) || 0) +
        (Number(rLine.missingQty) || 0);
      returnedByBookingItem.set(key, (returnedByBookingItem.get(key) || 0) + processed);
    }
  }

  // Filter other active stock-reserving bookings that overlap dateRange
  const otherActive = allBookings
    .filter((b) => b.id !== bookingId && STOCK_RESERVING_STATUSES.has(b.status))
    .map((b) => ({ booking: b, range: getBookingDateRange(b) }))
    .filter(
      ({ range }) =>
        range.start &&
        range.end &&
        range.start <= (dateRange.end || dateRange.start) &&
        range.end >= dateRange.start
    );

  const issues: AvailabilityIssue[] = [];

  for (const [itemId, req] of requestedByItem.entries()) {
    const item = itemMap.get(itemId);
    if (!item) continue;

    // If stock hasn't been entered yet, warn the owner instead of silently assuming 0 or infinity
    if (item.totalStock === null) {
      issues.push({
        itemId,
        itemName: req.name,
        requestedQty: req.qty,
        totalGoodStock: null,
        peakReservedByOthers: 0,
        availableForDates: null,
        conflictBookingIds: [],
        conflictDate: '',
        severity: 'warning',
        message: `"${req.name}" નો ખૂલતો સ્ટોક હજી દાખલ કર્યો નથી. ચોક્કસ ઉપલબ્ધતા તપાસવા માટે ઇન્વેન્ટરીમાં સ્ટોક ઉમેરો.`,
      });
      continue;
    }

    const totalGoodStock = Math.max(0, item.totalStock - (Number(item.damagedStock) || 0));

    let peakReserved = 0;
    let peakDate = '';
    let peakBookings: string[] = [];

    for (const day of targetDates) {
      let daySum = 0;
      const dayBookingIds: string[] = [];

      for (const { booking, range } of otherActive) {
        if (day < range.start || day > range.end) continue;
        let bookingQty = 0;
        for (const line of booking.items) {
          if (line.itemId === itemId) bookingQty += Number(line.quantity) || 0;
        }
        if (bookingQty <= 0) continue;

        const returned = returnedByBookingItem.get(`${booking.id}::${itemId}`) || 0;
        const stillReserved = Math.max(0, bookingQty - returned);
        if (stillReserved > 0) {
          daySum += stillReserved;
          dayBookingIds.push(booking.id);
        }
      }

      if (daySum > peakReserved) {
        peakReserved = daySum;
        peakDate = day;
        peakBookings = dayBookingIds;
      }
    }

    const availableForDates = Math.max(0, totalGoodStock - peakReserved);
    if (req.qty > availableForDates) {
      const conflictText =
        peakBookings.length > 0
          ? ` (અન્ય બુકિંગ: ${peakBookings.join(', ')} - તારીખ ${formatDate(peakDate)})`
          : '';
      issues.push({
        itemId,
        itemName: req.name,
        requestedQty: req.qty,
        totalGoodStock,
        peakReservedByOthers: peakReserved,
        availableForDates,
        conflictBookingIds: peakBookings,
        conflictDate: peakDate,
        severity: 'error',
        message: `"${req.name}" પૂરતા પ્રમાણમાં ઉપલબ્ધ નથી! માંગેલ: ${req.qty}, બાકી ઉપલબ્ધ: ${availableForDates} (કુલ સારો સ્ટોક: ${totalGoodStock}, અન્ય બુકિંગમાં આરક્ષિત: ${peakReserved})${conflictText}.`,
      });
    }
  }

  return issues;
}
