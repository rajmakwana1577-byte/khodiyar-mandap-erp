import {
  AlertTriangle,
  CalendarHeart,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  BOOKING_STATUSES,
  EVENT_TYPES,
  RENTAL_TYPES,
  STOCK_RESERVING_STATUSES,
  type Booking,
  type BookingLineItem,
  type BookingStatus,
  type EventType,
  type RentalType,
} from '../types/erp';
import { checkBookingAvailability, getBookingDateRange } from '../utils/availability';
import {
  calculateBookingFinancials,
  calculateLineTotal,
  computeBookingLedger,
} from '../utils/calculations';
import {
  diffDaysInclusive,
  formatDate,
  formatINR,
  getTodayIST,
  parseNumberOrZero,
} from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { SearchableSelect } from '../components/ui/SearchableSelect';
import { BookingStatusBadge } from '../components/ui/StatusBadge';
import {
  CustomerFormFields,
  emptyCustomerForm,
  validateCustomerForm,
  type CustomerFormData,
} from './Customers';

interface BookingFormState {
  customerId: string;
  eventType: EventType;
  eventName: string;
  eventDate: string;
  eventStartTime: string;
  eventEndDate: string;
  setupDate: string;
  deliveryDate: string;
  returnDate: string;
  venue: string;
  village: string;
  venueAddress: string;
  googleMapsLink: string;
  estimatedGuests: string;
  responsiblePerson: string;
  responsibleMobile: string;
  specialInstructions: string;
  status: BookingStatus;
  items: BookingLineItem[];
  usePackagePrice: boolean;
  packagePrice: string;
  setupLaborCharge: string;
  removalLaborCharge: string;
  decorationCharge: string;
  vehicleCharge: string;
  deliveryCharge: string;
  otherCharge: string;
  discount: string;
  gstEnabled: boolean;
  gstPercent: string;
  refundableDeposit: string;
}

function emptyBookingForm(defaultGstEnabled: boolean, defaultGstPercent: number, customerId = ''): BookingFormState {
  const today = getTodayIST();
  return {
    customerId,
    eventType: 'લગ્ન પ્રસંગ',
    eventName: '',
    eventDate: today,
    eventStartTime: '',
    eventEndDate: today,
    setupDate: today,
    deliveryDate: today,
    returnDate: today,
    venue: '',
    village: '',
    venueAddress: '',
    googleMapsLink: '',
    estimatedGuests: '',
    responsiblePerson: '',
    responsibleMobile: '',
    specialInstructions: '',
    status: 'બુકિંગ કન્ફર્મ',
    items: [],
    usePackagePrice: false,
    packagePrice: '',
    setupLaborCharge: '',
    removalLaborCharge: '',
    decorationCharge: '',
    vehicleCharge: '',
    deliveryCharge: '',
    otherCharge: '',
    discount: '',
    gstEnabled: defaultGstEnabled,
    gstPercent: String(defaultGstPercent || 18),
    refundableDeposit: '',
  };
}

export function Bookings() {
  const {
    settings,
    customers,
    items,
    bookings,
    payments,
    returns,
    expenses,
    saveBooking,
    removeBooking,
    saveCustomer,
    showToast,
    openPrint,
    navBookingCustomerId,
    clearNavBookingCustomer,
  } = useERP();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Booking | null>(null);
  const [form, setForm] = useState<BookingFormState>(
    emptyBookingForm(settings.defaultGstEnabled, settings.defaultGstPercent)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null);
  const [quickCustOpen, setQuickCustOpen] = useState(false);
  const [quickCustForm, setQuickCustForm] = useState<CustomerFormData>(emptyCustomerForm());
  const [quickCustErrors, setQuickCustErrors] = useState<Record<string, string>>({});
  const [printMenuBooking, setPrintMenuBooking] = useState<Booking | null>(null);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // Handle navigation shortcut from Customer profile -> "નવું બુકિંગ"
  useEffect(() => {
    if (navBookingCustomerId) {
      setEditing(null);
      setForm(emptyBookingForm(settings.defaultGstEnabled, settings.defaultGstPercent, navBookingCustomerId));
      setErrors({});
      setModalOpen(true);
      clearNavBookingCustomer();
    }
  }, [navBookingCustomerId, clearNavBookingCustomer, settings.defaultGstEnabled, settings.defaultGstPercent]);

  const customerOptions = useMemo(
    () =>
      customers.map((c) => ({
        value: c.id,
        label: `${c.fullName} (${c.id})`,
        subLabel: [c.mobile, c.village].filter(Boolean).join(' • '),
      })),
    [customers]
  );

  const itemOptions = useMemo(
    () =>
      items
        .filter((i) => i.active)
        .map((i) => ({
          value: i.id,
          label: i.name,
          subLabel: `${i.category} • ${i.unit}${i.totalStock !== null ? ` • સ્ટોક: ${i.totalStock}` : ' • સ્ટોક બાકી'}`,
        })),
    [items]
  );

  // Live financial calculations
  const financials = useMemo(
    () =>
      calculateBookingFinancials({
        items: form.items,
        usePackagePrice: form.usePackagePrice,
        packagePrice: parseNumberOrZero(form.packagePrice),
        setupLaborCharge: parseNumberOrZero(form.setupLaborCharge),
        removalLaborCharge: parseNumberOrZero(form.removalLaborCharge),
        decorationCharge: parseNumberOrZero(form.decorationCharge),
        vehicleCharge: parseNumberOrZero(form.vehicleCharge),
        deliveryCharge: parseNumberOrZero(form.deliveryCharge),
        otherCharge: parseNumberOrZero(form.otherCharge),
        discount: parseNumberOrZero(form.discount),
        gstEnabled: form.gstEnabled,
        gstPercent: parseNumberOrZero(form.gstPercent),
        refundableDeposit: parseNumberOrZero(form.refundableDeposit),
      }),
    [form]
  );

  // Existing payment summary if editing
  const editingLedger = useMemo(() => {
    if (!editing) return null;
    return computeBookingLedger(editing, payments, returns, expenses);
  }, [editing, payments, returns, expenses]);

  // Live date-based stock availability check
  const dateRange = useMemo(() => getBookingDateRange(form), [form]);
  const availabilityIssues = useMemo(
    () =>
      checkBookingAvailability({
        bookingId: editing?.id,
        dateRange,
        requestedLines: form.items,
        allBookings: bookings,
        allItems: items,
        allReturns: returns,
      }),
    [editing?.id, dateRange, form.items, bookings, items, returns]
  );

  const blockingStockErrors = availabilityIssues.filter((i) => i.severity === 'error');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      if (!q) return true;
      const cust = customerMap.get(b.customerId);
      return (
        b.id.toLowerCase().includes(q) ||
        (b.eventName || '').toLowerCase().includes(q) ||
        b.eventType.toLowerCase().includes(q) ||
        (b.venue || '').toLowerCase().includes(q) ||
        (b.village || '').toLowerCase().includes(q) ||
        (cust?.fullName || '').toLowerCase().includes(q) ||
        (cust?.mobile || '').includes(q)
      );
    });
  }, [bookings, search, statusFilter, customerMap]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyBookingForm(settings.defaultGstEnabled, settings.defaultGstPercent));
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (b: Booking) => {
    setEditing(b);
    setForm({
      customerId: b.customerId,
      eventType: b.eventType,
      eventName: b.eventName,
      eventDate: b.eventDate,
      eventStartTime: b.eventStartTime,
      eventEndDate: b.eventEndDate,
      setupDate: b.setupDate,
      deliveryDate: b.deliveryDate,
      returnDate: b.returnDate,
      venue: b.venue,
      village: b.village,
      venueAddress: b.venueAddress,
      googleMapsLink: b.googleMapsLink,
      estimatedGuests: b.estimatedGuests === null ? '' : String(b.estimatedGuests),
      responsiblePerson: b.responsiblePerson,
      responsibleMobile: b.responsibleMobile,
      specialInstructions: b.specialInstructions,
      status: b.status,
      items: b.items.map((l) => ({ ...l })),
      usePackagePrice: b.usePackagePrice,
      packagePrice: b.packagePrice ? String(b.packagePrice) : '',
      setupLaborCharge: b.setupLaborCharge ? String(b.setupLaborCharge) : '',
      removalLaborCharge: b.removalLaborCharge ? String(b.removalLaborCharge) : '',
      decorationCharge: b.decorationCharge ? String(b.decorationCharge) : '',
      vehicleCharge: b.vehicleCharge ? String(b.vehicleCharge) : '',
      deliveryCharge: b.deliveryCharge ? String(b.deliveryCharge) : '',
      otherCharge: b.otherCharge ? String(b.otherCharge) : '',
      discount: b.discount ? String(b.discount) : '',
      gstEnabled: b.gstEnabled,
      gstPercent: String(b.gstPercent || 18),
      refundableDeposit: b.refundableDeposit ? String(b.refundableDeposit) : '',
    });
    setErrors({});
    setModalOpen(true);
  };

  // Add new line item to cart
  const addLineItem = () => {
    const defaultDays = diffDaysInclusive(form.eventDate, form.eventEndDate || form.eventDate);
    const newLine: BookingLineItem = {
      lineId: `LN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemId: '',
      itemName: '',
      unit: 'નંગ',
      quantity: 1,
      rentalType: 'પ્રસંગ ભાડું',
      days: defaultDays,
      rate: 0,
      lineTotal: 0,
      note: '',
    };
    setForm((prev) => ({ ...prev, items: [...prev.items, newLine] }));
  };

  const updateLine = (lineId: string, patch: Partial<BookingLineItem>) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((line) => {
        if (line.lineId !== lineId) return line;
        const next: BookingLineItem = { ...line, ...patch };
        next.lineTotal = calculateLineTotal(next);
        return next;
      }),
    }));
  };

  const handleSelectItemForLine = (lineId: string, itemId: string) => {
    const item = itemMap.get(itemId);
    if (!item) return;
    const line = form.items.find((l) => l.lineId === lineId);
    const rentalType: RentalType = line?.rentalType || 'પ્રસંગ ભાડું';
    const suggestedRate =
      rentalType === 'દૈનિક ભાડું' ? item.dailyRate ?? 0 : item.eventRate ?? item.dailyRate ?? 0;
    updateLine(lineId, {
      itemId: item.id,
      itemName: item.name,
      unit: item.unit,
      rate: suggestedRate,
    });
  };

  const handleChangeRentalType = (lineId: string, rentalType: RentalType) => {
    const line = form.items.find((l) => l.lineId === lineId);
    const item = line?.itemId ? itemMap.get(line.itemId) : undefined;
    const patch: Partial<BookingLineItem> = { rentalType };
    if (item && line) {
      if (rentalType === 'દૈનિક ભાડું' && item.dailyRate !== null && line.rate === (item.eventRate ?? 0)) {
        patch.rate = item.dailyRate;
      } else if (rentalType === 'પ્રસંગ ભાડું' && item.eventRate !== null && line.rate === (item.dailyRate ?? 0)) {
        patch.rate = item.eventRate;
      }
    }
    updateLine(lineId, patch);
  };

  const removeLine = (lineId: string) => {
    setForm((prev) => ({ ...prev, items: prev.items.filter((l) => l.lineId !== lineId) }));
  };

  const handleQuickAddCustomer = async () => {
    const errs = validateCustomerForm(quickCustForm, customers);
    setQuickCustErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const created = await saveCustomer({
      ...quickCustForm,
      fullName: quickCustForm.fullName.trim(),
      whatsapp: quickCustForm.whatsapp || quickCustForm.mobile,
    });
    setForm((prev) => ({ ...prev, customerId: created.id }));
    setQuickCustOpen(false);
    setQuickCustForm(emptyCustomerForm());
    showToast(`નવો ગ્રાહક "${created.fullName}" ઉમેરાયો.`);
  };

  const handleSave = async () => {
    const errs: Record<string, string> = {};
    if (!form.customerId) errs.customerId = 'કૃપા કરીને ગ્રાહક પસંદ કરો.';
    if (!form.eventDate) errs.eventDate = 'પ્રસંગની તારીખ ફરજિયાત છે.';
    if (form.eventEndDate && form.eventEndDate < form.eventDate) {
      errs.eventEndDate = 'પૂર્ણ થવાની તારીખ પ્રસંગની તારીખથી પહેલાની ન હોઈ શકે.';
    }
    if (form.items.some((l) => !l.itemId)) {
      errs.items = 'કાર્ટની બધી લાઈનમાં સામાન પસંદ કરો અથવા ખાલી લાઈન દૂર કરો.';
    }

    // Prevent double-booking / overbooking for active stock-reserving statuses!
    if (STOCK_RESERVING_STATUSES.has(form.status) && blockingStockErrors.length > 0) {
      errs.stock = blockingStockErrors.map((e) => e.message).join(' ');
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      if (errs.stock) showToast('સ્ટોક ઉપલબ્ધ નથી! કૃપા કરીને જથ્થો કે તારીખ સુધારો.', 'error');
      return;
    }

    const cleanItems = form.items.map((l) => ({
      ...l,
      lineTotal: calculateLineTotal(l),
    }));

    await saveBooking(
      {
        customerId: form.customerId,
        eventType: form.eventType,
        eventName: form.eventName.trim(),
        eventDate: form.eventDate,
        eventStartTime: form.eventStartTime,
        eventEndDate: form.eventEndDate || form.eventDate,
        setupDate: form.setupDate || form.eventDate,
        deliveryDate: form.deliveryDate || form.eventDate,
        returnDate: form.returnDate || form.eventEndDate || form.eventDate,
        venue: form.venue.trim(),
        village: form.village.trim(),
        venueAddress: form.venueAddress.trim(),
        googleMapsLink: form.googleMapsLink.trim(),
        estimatedGuests: form.estimatedGuests.trim() ? parseNumberOrZero(form.estimatedGuests) : null,
        responsiblePerson: form.responsiblePerson.trim(),
        responsibleMobile: form.responsibleMobile.trim(),
        specialInstructions: form.specialInstructions.trim(),
        status: form.status,
        items: cleanItems,
        usePackagePrice: form.usePackagePrice,
        packagePrice: parseNumberOrZero(form.packagePrice),
        setupLaborCharge: parseNumberOrZero(form.setupLaborCharge),
        removalLaborCharge: parseNumberOrZero(form.removalLaborCharge),
        decorationCharge: parseNumberOrZero(form.decorationCharge),
        vehicleCharge: parseNumberOrZero(form.vehicleCharge),
        deliveryCharge: parseNumberOrZero(form.deliveryCharge),
        otherCharge: parseNumberOrZero(form.otherCharge),
        discount: parseNumberOrZero(form.discount),
        gstEnabled: form.gstEnabled,
        gstPercent: parseNumberOrZero(form.gstPercent),
        refundableDeposit: parseNumberOrZero(form.refundableDeposit),
        itemsSubtotal: financials.itemsSubtotal,
        extraChargesTotal: financials.extraChargesTotal,
        taxableAmount: financials.taxableAmount,
        gstAmount: financials.gstAmount,
        finalBill: financials.finalBill,
      },
      editing?.id
    );

    showToast(editing ? 'બુકિંગ અપડેટ થયું.' : 'નવું બુકિંગ સફળતાપૂર્વક નોંધાયું.');
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await removeBooking(deleteTarget.id);
    if (res.ok) showToast('બુકિંગ ડિલીટ થયું.');
    else showToast(res.error || 'ડિલીટ થઈ શક્યું નથી.', 'error');
    setDeleteTarget(null);
  };

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={17} />
            <input
              type="text"
              className="form-control"
              placeholder="BKG ID, ગ્રાહક, પ્રસંગ કે સ્થળ શોધો..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 170 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">બધી સ્થિતિઓ</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Plus size={18} /> નવું બુકિંગ
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<CalendarHeart size={28} />}
            title="કોઈ બુકિંગ મળ્યું નથી"
            description="નવું બુકિંગ બનાવો, ભાડાના સામાનનું કાર્ટ તૈયાર કરો અને તારીખ પ્રમાણે સ્ટોક ઓવરબુકિંગ અટકાવો."
            action={
              <button type="button" className="btn btn-primary" onClick={openNew}>
                <Plus size={17} /> નવું બુકિંગ બનાવો
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="card desktop-table">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>બુકિંગ ID</th>
                    <th>ગ્રાહક</th>
                    <th>પ્રસંગ અને સ્થળ</th>
                    <th>તારીખ</th>
                    <th>સ્થિતિ</th>
                    <th className="text-right">બિલ રકમ</th>
                    <th className="text-right">બાકી</th>
                    <th className="text-center">ક્રિયાઓ</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((b) => {
                    const cust = customerMap.get(b.customerId);
                    const ledger = computeBookingLedger(b, payments, returns, expenses);
                    return (
                      <tr key={b.id}>
                        <td className="nowrap font-bold text-maroon">{b.id}</td>
                        <td>
                          <div className="font-semibold">{cust?.fullName || '—'}</div>
                          <div className="text-xs text-muted">{cust?.mobile || ''}</div>
                        </td>
                        <td>
                          <div className="font-semibold">{b.eventName || b.eventType}</div>
                          <div className="text-xs text-muted">
                            {b.eventType}{b.venue ? ` • ${b.venue}` : ''}{b.village ? `, ${b.village}` : ''}
                          </div>
                        </td>
                        <td className="nowrap">
                          <div>{formatDate(b.eventDate)}</div>
                          {b.eventEndDate && b.eventEndDate !== b.eventDate && (
                            <div className="text-xs text-muted">થી {formatDate(b.eventEndDate)}</div>
                          )}
                        </td>
                        <td><BookingStatusBadge status={b.status} /></td>
                        <td className="text-right tabular font-semibold">{formatINR(ledger.finalBill)}</td>
                        <td className={`text-right tabular font-bold ${ledger.totalOutstanding > 0 ? 'text-amber' : 'text-green'}`}>
                          {formatINR(ledger.totalOutstanding)}
                        </td>
                        <td>
                          <div className="row-actions" style={{ justifyContent: 'center' }}>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="પ્રિન્ટ / PDF" onClick={() => setPrintMenuBooking(b)}>
                              <Printer size={15} />
                            </button>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="ફેરફાર કરો" onClick={() => openEdit(b)}>
                              <Edit3 size={15} />
                            </button>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} title="ડિલીટ કરો" onClick={() => setDeleteTarget(b)}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mobile-cards">
            {filtered.map((b) => {
              const cust = customerMap.get(b.customerId);
              const ledger = computeBookingLedger(b, payments, returns, expenses);
              return (
                <div key={b.id} className="mobile-record-card">
                  <div className="mobile-record-head">
                    <div>
                      <div className="font-bold">{b.eventName || b.eventType}</div>
                      <div className="text-xs text-muted">{b.id} • {cust?.fullName || '—'}</div>
                    </div>
                    <BookingStatusBadge status={b.status} />
                  </div>
                  <div className="mobile-record-grid">
                    <div>
                      <div className="mobile-record-label">તારીખ</div>
                      <div>{formatDate(b.eventDate)}</div>
                    </div>
                    <div>
                      <div className="mobile-record-label">બિલ / બાકી</div>
                      <div className="tabular font-semibold">
                        {formatINR(ledger.finalBill)} / <span className={ledger.totalOutstanding > 0 ? 'text-amber' : 'text-green'}>{formatINR(ledger.totalOutstanding)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mobile-record-actions">
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => setPrintMenuBooking(b)}>
                      <Printer size={14} /> બિલ/કોટેશન
                    </button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => openEdit(b)}>
                      <Edit3 size={14} /> સુધારો
                    </button>
                    <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => setDeleteTarget(b)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Booking Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `બુકિંગ સુધારો — ${editing.id}` : 'નવું બુકિંગ'}
        size="xl"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              રદ કરો
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              <CheckCircle2 size={17} /> {editing ? 'બુકિંગ અપડેટ કરો' : 'બુકિંગ સાચવો'}
            </button>
          </>
        }
      >
        <div className="form-grid-3">
          {/* Customer Selection */}
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label className="form-label">
              ગ્રાહક પસંદ કરો <span className="req">*</span>
            </label>
            <div className="flex gap-2">
              <div style={{ flex: 1 }}>
                <SearchableSelect
                  options={customerOptions}
                  value={form.customerId}
                  onChange={(val) => setForm({ ...form, customerId: val })}
                  placeholder="ગ્રાહક શોધો અને પસંદ કરો..."
                  searchPlaceholder="નામ કે મોબાઇલ નંબર લખો..."
                  emptyText="કોઈ ગ્રાહક મળ્યો નથી"
                  error={Boolean(errors.customerId)}
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setQuickCustForm(emptyCustomerForm());
                  setQuickCustErrors({});
                  setQuickCustOpen(true);
                }}
              >
                <UserPlus size={16} /> નવો ગ્રાહક
              </button>
            </div>
            {errors.customerId && <span className="form-error">{errors.customerId}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">બુકિંગ સ્થિતિ</label>
            <select
              className="form-control"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as BookingStatus })}
            >
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">પ્રસંગનો પ્રકાર</label>
            <select
              className="form-control"
              value={form.eventType}
              onChange={(e) => setForm({ ...form, eventType: e.target.value as EventType })}
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">પ્રસંગનું નામ</label>
            <input
              type="text"
              className="form-control"
              placeholder="દા.ત. ચિ. અજય અને ચિ. પ્રિયાના લગ્ન"
              value={form.eventName}
              onChange={(e) => setForm({ ...form, eventName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">અંદાજિત મહેમાનોની સંખ્યા</label>
            <input
              type="number"
              min="0"
              className="form-control"
              value={form.estimatedGuests}
              onChange={(e) => setForm({ ...form, estimatedGuests: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              પ્રસંગની તારીખ <span className="req">*</span>
            </label>
            <input
              type="date"
              className={`form-control ${errors.eventDate ? 'error' : ''}`}
              value={form.eventDate}
              onChange={(e) => {
                const d = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  eventDate: d,
                  eventEndDate: prev.eventEndDate < d ? d : prev.eventEndDate,
                  setupDate: prev.setupDate || d,
                  deliveryDate: prev.deliveryDate || d,
                  returnDate: prev.returnDate < d ? d : prev.returnDate,
                }));
              }}
            />
            {errors.eventDate && <span className="form-error">{errors.eventDate}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">પ્રસંગ શરૂ થવાનો સમય</label>
            <input
              type="time"
              className="form-control"
              value={form.eventStartTime}
              onChange={(e) => setForm({ ...form, eventStartTime: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">પ્રસંગ પૂર્ણ થવાની તારીખ</label>
            <input
              type="date"
              className={`form-control ${errors.eventEndDate ? 'error' : ''}`}
              value={form.eventEndDate}
              onChange={(e) => setForm({ ...form, eventEndDate: e.target.value })}
            />
            {errors.eventEndDate && <span className="form-error">{errors.eventEndDate}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">મંડપ લગાવવાની તારીખ</label>
            <input
              type="date"
              className="form-control"
              value={form.setupDate}
              onChange={(e) => setForm({ ...form, setupDate: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">સામાન પહોંચાડવાની તારીખ</label>
            <input
              type="date"
              className="form-control"
              value={form.deliveryDate}
              onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">સામાન પરત લેવાની તારીખ</label>
            <input
              type="date"
              className="form-control"
              value={form.returnDate}
              onChange={(e) => setForm({ ...form, returnDate: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">પ્રસંગનું સ્થળ</label>
            <input
              type="text"
              className="form-control"
              placeholder="દા.ત. પટેલ સમાજ વાડી"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">ગામ / શહેર</label>
            <input
              type="text"
              className="form-control"
              value={form.village}
              onChange={(e) => setForm({ ...form, village: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Google Maps લોકેશન લિંક</label>
            <div className="flex gap-2">
              <input
                type="url"
                className="form-control"
                placeholder="https://maps.google.com/..."
                value={form.googleMapsLink}
                onChange={(e) => setForm({ ...form, googleMapsLink: e.target.value })}
              />
              {form.googleMapsLink && (
                <a href={form.googleMapsLink} target="_blank" rel="noreferrer" className="icon-btn" title="નકશામાં જુઓ">
                  <ExternalLink size={16} />
                </a>
              )}
            </div>
          </div>

          <div className="form-group full">
            <label className="form-label">સ્થળનું પૂરું સરનામું</label>
            <input
              type="text"
              className="form-control"
              value={form.venueAddress}
              onChange={(e) => setForm({ ...form, venueAddress: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">જવાબદાર વ્યક્તિ</label>
            <input
              type="text"
              className="form-control"
              value={form.responsiblePerson}
              onChange={(e) => setForm({ ...form, responsiblePerson: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">મોબાઇલ નંબર</label>
            <input
              type="tel"
              maxLength={10}
              className="form-control"
              value={form.responsibleMobile}
              onChange={(e) =>
                setForm({ ...form, responsibleMobile: e.target.value.replace(/\D/g, '').slice(0, 10) })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">વિશેષ સૂચનાઓ</label>
            <input
              type="text"
              className="form-control"
              value={form.specialInstructions}
              onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })}
            />
          </div>
        </div>

        {/* Rental Booking Cart */}
        <div className="mt-4 pt-2" style={{ borderTop: '2px solid var(--border)' }}>
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div>
              <h3 className="section-heading" style={{ margin: 0 }}>
                ભાડાના સામાનનું કાર્ટ ({form.items.length})
              </h3>
              {dateRange.start && (
                <div className="text-xs text-muted">
                  સ્ટોક આરક્ષણ અવધિ: {formatDate(dateRange.start)} થી {formatDate(dateRange.end)}
                </div>
              )}
            </div>
            <button type="button" className="btn btn-gold btn-sm" onClick={addLineItem}>
              <Plus size={16} /> વસ્તુ ઉમેરો
            </button>
          </div>

          {errors.items && <div className="alert alert-danger mb-2">{errors.items}</div>}

          {/* Availability Warnings / Errors */}
          {availabilityIssues.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              {availabilityIssues.map((issue) => (
                <div
                  key={issue.itemId}
                  className={`alert ${issue.severity === 'error' ? 'alert-danger' : 'alert-warning'}`}
                  style={{ padding: '9px 12px', fontSize: '0.84rem' }}
                >
                  <AlertTriangle size={16} />
                  <span>{issue.message}</span>
                </div>
              ))}
            </div>
          )}

          {form.items.length === 0 ? (
            <div className="text-muted text-sm text-center" style={{ padding: 20, border: '1.5px dashed var(--border-strong)', borderRadius: 10 }}>
              "વસ્તુ ઉમેરો" બટન પર ક્લિક કરીને મંડપ, ખુરશી, લાઈટ કે અન્ય સામાન કાર્ટમાં ઉમેરો.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {form.items.map((line, idx) => (
                <div
                  key={line.lineId}
                  style={{
                    border: '1px solid var(--border-strong)',
                    borderRadius: 10,
                    padding: 11,
                    background: 'var(--surface-alt)',
                  }}
                >
                  <div className="form-grid-3" style={{ gap: 9 }}>
                    <div className="form-group" style={{ gridColumn: 'span 2' }}>
                      <label className="form-label text-xs">#{idx + 1} વસ્તુ પસંદ કરો</label>
                      <SearchableSelect
                        options={itemOptions}
                        value={line.itemId}
                        onChange={(val) => handleSelectItemForLine(line.lineId, val)}
                        placeholder="સામાન શોધો..."
                        searchPlaceholder="નામ કે કેટેગરી લખો..."
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label text-xs">ભાડાનો પ્રકાર</label>
                      <select
                        className="form-control"
                        value={line.rentalType}
                        onChange={(e) => handleChangeRentalType(line.lineId, e.target.value as RentalType)}
                      >
                        {RENTAL_TYPES.map((rt) => (
                          <option key={rt} value={rt}>{rt}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid-4 mt-2" style={{ gap: 9, alignItems: 'end' }}>
                    <div className="form-group">
                      <label className="form-label text-xs">જથ્થો ({line.unit})</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={line.quantity}
                        onChange={(e) => updateLine(line.lineId, { quantity: parseNumberOrZero(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label text-xs">દિવસો</label>
                      <input
                        type="number"
                        min="1"
                        disabled={line.rentalType === 'પ્રસંગ ભાડું'}
                        className="form-control"
                        value={line.days}
                        onChange={(e) => updateLine(line.lineId, { days: Math.max(1, parseNumberOrZero(e.target.value)) })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label text-xs">દર (₹) — નક્કી કરેલ</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="form-control"
                        value={line.rate || ''}
                        placeholder="0"
                        onChange={(e) => updateLine(line.lineId, { rate: parseNumberOrZero(e.target.value) })}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-muted">કુલ રકમ</div>
                        <div className="font-bold text-maroon tabular">{formatINR(calculateLineTotal(line))}</div>
                      </div>
                      <button type="button" className="icon-btn" style={{ color: 'var(--danger)', width: 34, height: 34 }} onClick={() => removeLine(line.lineId)} title="લાઈન દૂર કરો">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2">
                    <input
                      type="text"
                      className="form-control"
                      style={{ minHeight: 34, fontSize: '0.84rem' }}
                      placeholder="આ વસ્તુ માટે વિશેષ નોંધ (મરજિયાત)"
                      value={line.note}
                      onChange={(e) => updateLine(line.lineId, { note: e.target.value })}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Extra Charges, Package Pricing, GST, Deposit & Summary */}
        <div className="grid-2 mt-4" style={{ alignItems: 'start' }}>
          <div className="card card-padded">
            <h4 className="font-bold mb-3 text-maroon">વધારાના ચાર્જ અને ડિસ્કાઉન્ટ</h4>
            <div className="mb-3">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.usePackagePrice}
                  onChange={(e) => setForm({ ...form, usePackagePrice: e.target.checked })}
                />
                નક્કી કરેલ પેકેજ ભાડું વાપરો (વસ્તુ મુજબના ટોટલના બદલે)
              </label>
              {form.usePackagePrice && (
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="form-control mt-2"
                  placeholder="પેકેજ ભાડાની રકમ (₹)"
                  value={form.packagePrice}
                  onChange={(e) => setForm({ ...form, packagePrice: e.target.value })}
                />
              )}
            </div>

            <div className="form-grid" style={{ gap: 10 }}>
              <div className="form-group">
                <label className="form-label text-xs">મંડપ લગાવવાની મજૂરી (₹)</label>
                <input type="number" min="0" className="form-control" value={form.setupLaborCharge} onChange={(e) => setForm({ ...form, setupLaborCharge: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label text-xs">મંડપ કાઢવાની મજૂરી (₹)</label>
                <input type="number" min="0" className="form-control" value={form.removalLaborCharge} onChange={(e) => setForm({ ...form, removalLaborCharge: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label text-xs">ડેકોરેશન ચાર્જ (₹)</label>
                <input type="number" min="0" className="form-control" value={form.decorationCharge} onChange={(e) => setForm({ ...form, decorationCharge: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label text-xs">વાહન ભાડું (₹)</label>
                <input type="number" min="0" className="form-control" value={form.vehicleCharge} onChange={(e) => setForm({ ...form, vehicleCharge: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label text-xs">ડિલિવરી ચાર્જ (₹)</label>
                <input type="number" min="0" className="form-control" value={form.deliveryCharge} onChange={(e) => setForm({ ...form, deliveryCharge: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label text-xs">અન્ય ચાર્જ (₹)</label>
                <input type="number" min="0" className="form-control" value={form.otherCharge} onChange={(e) => setForm({ ...form, otherCharge: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label text-xs">ડિસ્કાઉન્ટ (₹)</label>
                <input type="number" min="0" className="form-control" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label text-xs">પરતપાત્ર ડિપોઝિટ (₹)</label>
                <input type="number" min="0" className="form-control" value={form.refundableDeposit} onChange={(e) => setForm({ ...form, refundableDeposit: e.target.value })} />
                <span className="form-hint">ડિપોઝિટ ભાડાની આવકમાં ગણાશે નહીં</span>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-3 flex-wrap">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.gstEnabled}
                  onChange={(e) => setForm({ ...form, gstEnabled: e.target.checked })}
                />
                GST લાગુ કરો
              </label>
              {form.gstEnabled && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    className="form-control"
                    style={{ width: 90, minHeight: 36 }}
                    value={form.gstPercent}
                    onChange={(e) => setForm({ ...form, gstPercent: e.target.value })}
                  />
                  <span className="font-semibold">%</span>
                </div>
              )}
            </div>
          </div>

          <div className="summary-box">
            <h4 className="font-bold mb-2 text-maroon">બિલ સારાંશ</h4>
            <div className="summary-row">
              <span>વસ્તુઓનું પેટા-ટોટલ</span>
              <span className="tabular">{formatINR(financials.itemsSubtotal)}</span>
            </div>
            {form.usePackagePrice && (
              <div className="summary-row">
                <span>નક્કી કરેલ પેકેજ ભાડું</span>
                <span className="tabular font-semibold">{formatINR(financials.rentalSubtotal)}</span>
              </div>
            )}
            <div className="summary-row">
              <span>વધારાના ચાર્જ</span>
              <span className="tabular">{formatINR(financials.extraChargesTotal)}</span>
            </div>
            {financials.discount > 0 && (
              <div className="summary-row text-green">
                <span>ડિસ્કાઉન્ટ</span>
                <span className="tabular">-{formatINR(financials.discount)}</span>
              </div>
            )}
            {form.gstEnabled && (
              <div className="summary-row">
                <span>GST ({form.gstPercent}%)</span>
                <span className="tabular">{formatINR(financials.gstAmount)}</span>
              </div>
            )}
            <div className="summary-row total">
              <span>અંતિમ ભાડાનું બિલ</span>
              <span className="tabular">{formatINR(financials.finalBill)}</span>
            </div>
            <div className="summary-row mt-2" style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
              <span>પરતપાત્ર ડિપોઝિટ (અલગ)</span>
              <span className="tabular font-semibold">{formatINR(financials.refundableDeposit)}</span>
            </div>
            {editingLedger && (
              <>
                <div className="summary-row text-green">
                  <span>મળેલ રકમ</span>
                  <span className="tabular font-semibold">{formatINR(editingLedger.rentalReceived)}</span>
                </div>
                <div className="summary-row font-bold text-amber">
                  <span>બાકી ભાડાની રકમ</span>
                  <span className="tabular">{formatINR(Math.max(0, financials.finalBill - editingLedger.rentalReceived))}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </Modal>

      {/* Quick Add Customer Modal inside Booking */}
      <Modal
        open={quickCustOpen}
        onClose={() => setQuickCustOpen(false)}
        title="નવો ગ્રાહક ઉમેરો"
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setQuickCustOpen(false)}>
              રદ કરો
            </button>
            <button type="button" className="btn btn-primary" onClick={handleQuickAddCustomer}>
              ગ્રાહક સાચવો અને પસંદ કરો
            </button>
          </>
        }
      >
        <CustomerFormFields form={quickCustForm} setForm={setQuickCustForm} errors={quickCustErrors} />
      </Modal>

      {/* Print Document Selector Modal */}
      <Modal
        open={Boolean(printMenuBooking)}
        onClose={() => setPrintMenuBooking(null)}
        title={printMenuBooking ? `પ્રિન્ટ / PDF — ${printMenuBooking.id}` : ''}
        size="sm"
      >
        {printMenuBooking && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => {
                openPrint({ type: 'quotation', bookingId: printMenuBooking.id });
                setPrintMenuBooking(null);
              }}
            >
              <FileText size={18} /> ભાડાનું કોટેશન (Quotation)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => {
                openPrint({ type: 'confirmation', bookingId: printMenuBooking.id });
                setPrintMenuBooking(null);
              }}
            >
              <CheckCircle2 size={18} /> બુકિંગ કન્ફર્મેશન
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => {
                openPrint({ type: 'invoice', bookingId: printMenuBooking.id });
                setPrintMenuBooking(null);
              }}
            >
              <Printer size={18} /> ભાડાનું બિલ (A4 Invoice)
            </button>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="બુકિંગ ડિલીટ કરો"
        message={`શું તમે બુકિંગ ${deleteTarget?.id} ને ડિલીટ કરવા માંગો છો?`}
        confirmLabel="હા, ડિલીટ કરો"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
