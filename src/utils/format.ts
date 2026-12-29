// ============================================================================
// Formatting Helpers — Indian Rupee, Indian Numbering, DD/MM/YYYY, Asia/Kolkata
// ============================================================================

export const APP_TIMEZONE = 'Asia/Kolkata';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const intFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Format number in Indian numbering system (e.g., 1,25,000) */
export function formatNumber(value: number | null | undefined, blankLabel = '—'): string {
  if (value === null || value === undefined || Number.isNaN(value)) return blankLabel;
  return inrFormatter.format(value);
}

/** Format integer in Indian numbering system */
export function formatInt(value: number | null | undefined, blankLabel = '—'): string {
  if (value === null || value === undefined || Number.isNaN(value)) return blankLabel;
  return intFormatter.format(Math.round(value));
}

/** Format Indian Rupee amount with ₹ symbol (e.g., ₹1,25,000) */
export function formatINR(value: number | null | undefined, blankLabel = '—'): string {
  if (value === null || value === undefined || Number.isNaN(value)) return blankLabel;
  const abs = Math.abs(value);
  const formatted = inrFormatter.format(abs);
  return value < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

/** Get current YYYY-MM-DD date string in Asia/Kolkata timezone */
export function getTodayIST(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

/** Add days to a YYYY-MM-DD string safely in UTC arithmetic */
export function addDaysISO(isoDate: string, days: number): string {
  if (!isoDate) return getTodayIST();
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** Convert YYYY-MM-DD to DD/MM/YYYY */
export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const datePart = isoDate.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/** Calculate inclusive day count between two YYYY-MM-DD strings */
export function diffDaysInclusive(startISO: string, endISO: string): number {
  if (!startISO || !endISO) return 1;
  const [y1, m1, d1] = startISO.split('-').map(Number);
  const [y2, m2, d2] = endISO.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  const diff = Math.round((t2 - t1) / 86_400_000) + 1;
  return Math.max(1, diff);
}

/** Enumerate every YYYY-MM-DD string between start and end (inclusive), capped at 120 days */
export function enumerateDates(startISO: string, endISO: string, maxDays = 120): string[] {
  if (!startISO && !endISO) return [];
  const start = startISO || endISO;
  const end = endISO && endISO >= start ? endISO : start;
  const result: string[] = [];
  let cursor = start;
  while (cursor <= end && result.length < maxDays) {
    result.push(cursor);
    cursor = addDaysISO(cursor, 1);
  }
  return result;
}

/** Gujarati month names */
export const GUJARATI_MONTHS = [
  'જાન્યુઆરી',
  'ફેબ્રુઆરી',
  'માર્ચ',
  'એપ્રિલ',
  'મે',
  'જૂન',
  'જુલાઈ',
  'ઓગસ્ટ',
  'સપ્ટેમ્બર',
  'ઓક્ટોબર',
  'નવેમ્બર',
  'ડિસેમ્બર',
] as const;

export const GUJARATI_WEEKDAYS_SHORT = [
  'રવિ',
  'સોમ',
  'મંગળ',
  'બુધ',
  'ગુરુ',
  'શુક્ર',
  'શનિ',
] as const;

export function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return yearMonth;
  return `${GUJARATI_MONTHS[m - 1]} ${y}`;
}

/** Normalize Indian phone digits for tel: and WhatsApp links */
export function cleanPhoneDigits(phone: string): string {
  return (phone || '').replace(/\D/g, '');
}

export function buildTelLink(phone: string): string {
  const digits = cleanPhoneDigits(phone);
  return digits ? `tel:+91${digits.slice(-10)}` : '#';
}

export function buildWhatsAppLink(phone: string, message?: string): string {
  const digits = cleanPhoneDigits(phone);
  if (!digits) return '';
  const intl = digits.length === 10 ? `91${digits}` : digits;
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${intl}${encoded}`;
}

/** Validate 10-digit Indian mobile number */
export function isValidMobile(phone: string): boolean {
  const digits = cleanPhoneDigits(phone);
  return digits.length === 10 && /^[6-9]\d{9}$/.test(digits);
}

/** Build Gujarati WhatsApp payment reminder message */
export function buildPaymentReminderMessage(params: {
  customerName: string;
  bookingId?: string;
  outstandingAmount: number;
  businessName: string;
}): string {
  const refText = params.bookingId ? ` (બુકિંગ નં.: ${params.bookingId})` : '';
  return [
    `॥ જય મા ખોડિયાર ॥`,
    `નમસ્તે ${params.customerName} ભાઈ/બહેન,`,
    `${params.businessName} તરફથી યાદ અપાવવામાં આવે છે કે આપના${refText} હિસાબમાં ${formatINR(params.outstandingAmount)} બાકી છે.`,
    `કૃપા કરીને અનુકૂળતાએ ચુકવણી કરવા વિનંતી.`,
    `આભાર!`,
  ].join('\n');
}

/** Safely parse optional numeric input (empty string -> null) */
export function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

/** Safely parse numeric input (empty string -> 0) */
export function parseNumberOrZero(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === '') return 0;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

/** Round currency to 2 decimal places accurately */
export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
