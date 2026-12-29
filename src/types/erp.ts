// ============================================================================
// Khodiyar Mandap ERP — Type Definitions & Gujarati Domain Constants
// Business: આઈ શ્રી ખોડિયાર મંડપ સર્વિસ
// ============================================================================

export const BUSINESS_IDENTITY = {
  religiousHeader: '॥ જય મા ખોડિયાર ॥',
  businessName: 'આઈ શ્રી ખોડિયાર મંડપ સર્વિસ',
  appName: 'Khodiyar Mandap ERP',
  owners: [
    { name: 'રાજુભાઈ પાડલીયા', phone: '9913438794' },
    { name: 'હરદીપ પાડલીયા', phone: '9664990587' },
  ],
} as const;

export const EVENT_TYPES = [
  'લગ્ન પ્રસંગ',
  'સગાઈ',
  'રિસેપ્શન',
  'જન્મદિવસ',
  'ધાર્મિક પ્રસંગ',
  'કથા / સત્સંગ',
  'નવરાત્રી / ગરબા',
  'સામાજિક કાર્યક્રમ',
  'ભંડારો',
  'શોકસભા',
  'વ્યાવસાયિક કાર્યક્રમ',
  'અન્ય પ્રસંગ',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const BOOKING_STATUSES = [
  'પૂછપરછ',
  'કોટેશન આપેલ',
  'બુકિંગ કન્ફર્મ',
  'તૈયારી ચાલુ',
  'સામાન મોકલેલ',
  'પ્રસંગ ચાલુ',
  'સામાન પરત આવેલ',
  'પૂર્ણ',
  'રદ થયેલ',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** Statuses that actively reserve inventory stock for their date range */
export const STOCK_RESERVING_STATUSES: ReadonlySet<BookingStatus> = new Set([
  'બુકિંગ કન્ફર્મ',
  'તૈયારી ચાલુ',
  'સામાન મોકલેલ',
  'પ્રસંગ ચાલુ',
]);

export const CUSTOMER_TYPES = [
  'વ્યક્તિગત',
  'પરિવાર / ગામના ગ્રાહક',
  'ધાર્મિક સંસ્થા / ટ્રસ્ટ',
  'સામાજિક સંસ્થા',
  'વ્યાવસાયિક / કોર્પોરેટ',
  'ઇવેન્ટ પ્લાનર',
  'અન્ય',
] as const;
export type CustomerType = (typeof CUSTOMER_TYPES)[number];

export const ITEM_CATEGORIES = [
  'મંડપ અને સ્ટેજ',
  'બેઠક વ્યવસ્થા અને ફર્નિચર',
  'જમણવાર અને રસોડાનો સામાન',
  'લાઈટ અને ઇલેક્ટ્રિકલ સામાન',
  'પંખા અને કુલર',
  'ડેકોરેશન અને લગ્ન વિધિ',
  'સાઉન્ડ અને અન્ય સામાન',
] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const ITEM_UNITS = [
  'નંગ',
  'સેટ',
  'લોટ',
  'ફૂટ',
  'ચોરસ ફૂટ',
  'મીટર',
  'કિલોગ્રામ',
  'દિવસ',
  'પ્રસંગ',
] as const;
export type ItemUnit = (typeof ITEM_UNITS)[number];

export const ITEM_CONDITIONS = [
  'સારી હાલતમાં',
  'નવો સામાન',
  'સામાન્ય વપરાયેલ',
  'રિપેરિંગ જરૂરી',
  'નુકસાન થયેલ',
] as const;
export type ItemCondition = (typeof ITEM_CONDITIONS)[number];

export const RENTAL_TYPES = ['દૈનિક ભાડું', 'પ્રસંગ ભાડું'] as const;
export type RentalType = (typeof RENTAL_TYPES)[number];

export const PAYMENT_TYPES = [
  'એડવાન્સ',
  'હપ્તો',
  'સંપૂર્ણ ચુકવણી',
  'ડિપોઝિટ',
  'ડિપોઝિટ પરત',
  'રિફંડ',
  'નુકસાન વસૂલાત',
] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];

export const PAYMENT_MODES = [
  'રોકડ',
  'UPI',
  'બેંક ટ્રાન્સફર',
  'ચેક',
  'અન્ય',
] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const EXPENSE_CATEGORIES = [
  'મજૂરી ખર્ચ',
  'ડીઝલ / પેટ્રોલ',
  'વાહન ભાડું',
  'સામાન ખરીદી',
  'સામાન રિપેરિંગ',
  'ડેકોરેશન ખર્ચ',
  'વીજળી ખર્ચ',
  'ગોડાઉન ભાડું',
  'ખાવા-પીવાનો ખર્ચ',
  'અન્ય ખર્ચ',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const DELIVERY_STATUSES = [
  'રવાના થવાની બાકી',
  'રસ્તામાં',
  'પહોંચી ગયેલ',
  'આંશિક પહોંચેલ',
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const ATTENDANCE_STATUSES = ['હાજર', 'અડધો દિવસ', 'ગેરહાજર'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

// ---- Entity Interfaces ----

export interface BusinessSettings {
  id: 'default';
  businessName: string;
  religiousHeader: string;
  owner1Name: string;
  owner1Phone: string;
  owner2Name: string;
  owner2Phone: string;
  /** Intentionally blank by default — owner fills manually if applicable */
  address: string;
  village: string;
  taluka: string;
  district: string;
  gstin: string;
  registrationNo: string;
  bankDetails: string;
  upiId: string;
  defaultGstEnabled: boolean;
  defaultGstPercent: number;
  quotationTerms: string;
  invoiceTerms: string;
  theme: 'light' | 'dark';
  updatedAt: string;
}

export interface Customer {
  id: string; // CUST-0001
  fullName: string;
  fatherName: string;
  mobile: string;
  altMobile: string;
  whatsapp: string;
  village: string;
  taluka: string;
  district: string;
  address: string;
  customerType: CustomerType;
  reference: string;
  registrationDate: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  id: string; // ITM-0001
  name: string;
  category: string;
  photo: string; // compressed DataURL or ''
  /** Null means blank / not yet entered by owner */
  totalStock: number | null;
  damagedStock: number;
  unit: ItemUnit;
  /** Null means blank / not yet entered by owner */
  dailyRate: number | null;
  eventRate: number | null;
  purchasePrice: number | null;
  damageCharge: number | null;
  stockLocation: string;
  condition: ItemCondition;
  notes: string;
  active: boolean;
  isPreloaded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingLineItem {
  lineId: string;
  itemId: string;
  itemName: string;
  unit: ItemUnit;
  quantity: number;
  rentalType: RentalType;
  days: number;
  /** Negotiated or standard rate for this booking only */
  rate: number;
  lineTotal: number;
  note: string;
}

export interface Booking {
  id: string; // BKG-0001
  customerId: string;
  eventType: EventType;
  eventName: string;
  eventDate: string; // YYYY-MM-DD
  eventStartTime: string; // HH:mm
  eventEndDate: string; // YYYY-MM-DD
  setupDate: string; // YYYY-MM-DD
  deliveryDate: string; // YYYY-MM-DD
  returnDate: string; // YYYY-MM-DD
  venue: string;
  village: string;
  venueAddress: string;
  googleMapsLink: string;
  estimatedGuests: number | null;
  responsiblePerson: string;
  responsibleMobile: string;
  specialInstructions: string;
  status: BookingStatus;
  items: BookingLineItem[];
  /** Optional negotiated flat package price replacing item sum */
  usePackagePrice: boolean;
  packagePrice: number;
  // Optional extra charges
  setupLaborCharge: number;
  removalLaborCharge: number;
  decorationCharge: number;
  vehicleCharge: number;
  deliveryCharge: number;
  otherCharge: number;
  discount: number;
  gstEnabled: boolean;
  gstPercent: number;
  /** Refundable deposit — NEVER counted as rental income */
  refundableDeposit: number;
  // Calculated snapshot stored for quick display (always recomputed dynamically too)
  itemsSubtotal: number;
  extraChargesTotal: number;
  taxableAmount: number;
  gstAmount: number;
  finalBill: number;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryLineItem {
  itemId: string;
  itemName: string;
  unit: ItemUnit;
  orderedQty: number;
  dispatchedQty: number;
}

export interface DeliveryChallan {
  id: string; // CHL-0001
  bookingId: string;
  customerId: string;
  venue: string;
  vehicleNumber: string;
  driverName: string;
  driverMobile: string;
  dispatchDate: string; // YYYY-MM-DD
  deliveryStatus: DeliveryStatus;
  items: DeliveryLineItem[];
  customerSignature: string; // PNG DataURL
  photos: string[]; // compressed DataURLs
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnLineItem {
  itemId: string;
  itemName: string;
  unit: ItemUnit;
  dispatchedQty: number;
  goodQty: number;
  damagedQty: number;
  missingQty: number;
  damageChargeAmount: number;
}

export interface ReturnChallan {
  id: string; // RET-0001
  bookingId: string;
  customerId: string;
  returnDate: string; // YYYY-MM-DD
  inspectorName: string;
  items: ReturnLineItem[];
  totalDamageCharge: number;
  photos: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string; // PAY-0001
  receiptNo: string; // RCP-0001
  bookingId: string; // linked booking (empty string if general customer payment)
  customerId: string;
  date: string; // YYYY-MM-DD
  paymentType: PaymentType;
  paymentMode: PaymentMode;
  amount: number;
  referenceNo: string;
  remarks: string;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string; // EXP-0001
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  bookingId: string; // optional
  description: string;
  amount: number;
  paymentMode: PaymentMode;
  billPhoto: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Worker {
  id: string; // WRK-0001
  name: string;
  mobile: string;
  workType: string;
  /** Blank/null initially */
  dailyWage: number | null;
  notes: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerAttendance {
  id: string; // ATT-0001
  workerId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  bookingId: string;
  wageAmount: number;
  notes: string;
  createdAt: string;
}

export interface WorkerPayment {
  id: string; // WP-0001
  workerId: string;
  date: string; // YYYY-MM-DD
  amount: number;
  paymentMode: PaymentMode;
  notes: string;
  createdAt: string;
}

export interface Vehicle {
  id: string; // VEH-0001
  vehicleNumber: string;
  vehicleType: string;
  driverName: string;
  driverMobile: string;
  /** Blank/null initially */
  standardCharge: number | null;
  notes: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TransportTrip {
  id: string; // TRP-0001
  vehicleId: string;
  bookingId: string;
  tripDate: string; // YYYY-MM-DD
  tripType: 'સામાન મોકલવા' | 'સામાન પરત લાવવા' | 'અન્ય ફેરો';
  fromLocation: string;
  toLocation: string;
  charge: number;
  driverName: string;
  driverMobile: string;
  status: 'શેડ્યૂલ કરેલ' | 'ચાલુ' | 'પૂર્ણ' | 'રદ';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type StockMovementType =
  | 'ખૂલતો સ્ટોક'
  | 'સ્ટોક ઉમેરો'
  | 'સ્ટોક ઘટાડો'
  | 'સામાન મોકલેલ'
  | 'સારી હાલતમાં પરત'
  | 'નુકસાન થયેલ'
  | 'ખોવાયેલ'
  | 'રિપેર થયેલ';

export interface StockMovement {
  id: string; // MOV-0001
  itemId: string;
  itemName: string;
  date: string; // YYYY-MM-DD
  type: StockMovementType;
  quantity: number;
  bookingId: string;
  referenceId: string; // CHL / RET / manual
  note: string;
  createdAt: string;
}

export interface SequenceState {
  id: string; // prefix key
  lastNumber: number;
}

// Navigation pages
export type PageId =
  | 'dashboard'
  | 'customers'
  | 'bookings'
  | 'inventory'
  | 'delivery'
  | 'payments'
  | 'expenses'
  | 'workers'
  | 'calendar'
  | 'reports'
  | 'settings';

export type PrintDocumentType =
  | 'quotation'
  | 'confirmation'
  | 'invoice'
  | 'receipt'
  | 'delivery_challan'
  | 'return_challan'
  | 'customer_ledger'
  | 'outstanding_report';

export interface PrintTarget {
  type: PrintDocumentType;
  bookingId?: string;
  paymentId?: string;
  deliveryId?: string;
  returnId?: string;
  customerId?: string;
  dateFrom?: string;
  dateTo?: string;
}
