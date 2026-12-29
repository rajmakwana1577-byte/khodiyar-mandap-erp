import {
  CalendarPlus,
  Edit3,
  Eye,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { CUSTOMER_TYPES, type Customer, type CustomerType } from '../types/erp';
import { computeCustomerLedger } from '../utils/calculations';
import {
  buildPaymentReminderMessage,
  buildTelLink,
  buildWhatsAppLink,
  formatDate,
  formatINR,
  getTodayIST,
  isValidMobile,
} from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { BookingStatusBadge } from '../components/ui/StatusBadge';

export interface CustomerFormData {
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
  registrationDate: string;
  notes: string;
}

export function emptyCustomerForm(): CustomerFormData {
  return {
    fullName: '',
    fatherName: '',
    mobile: '',
    altMobile: '',
    whatsapp: '',
    village: '',
    taluka: '',
    district: '',
    address: '',
    customerType: 'વ્યક્તિગત',
    reference: '',
    registrationDate: getTodayIST(),
    notes: '',
  };
}

export function CustomerFormFields({
  form,
  setForm,
  errors,
}: {
  form: CustomerFormData;
  setForm: (f: CustomerFormData) => void;
  errors: Record<string, string>;
}) {
  return (
    <div className="form-grid">
      <div className="form-group">
        <label className="form-label">
          ગ્રાહકનું પૂરું નામ <span className="req">*</span>
        </label>
        <input
          type="text"
          className={`form-control ${errors.fullName ? 'error' : ''}`}
          placeholder="દા.ત. રમેશભાઈ પટેલ"
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
        />
        {errors.fullName && <span className="form-error">{errors.fullName}</span>}
      </div>

      <div className="form-group">
        <label className="form-label">પિતાનું નામ (મરજિયાત)</label>
        <input
          type="text"
          className="form-control"
          value={form.fatherName}
          onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">
          મોબાઇલ નંબર <span className="req">*</span>
        </label>
        <input
          type="tel"
          maxLength={10}
          className={`form-control ${errors.mobile ? 'error' : ''}`}
          placeholder="૧૦ અંકનો મોબાઇલ નંબર"
          value={form.mobile}
          onChange={(e) => {
            const val = e.target.value.replace(/\D/g, '').slice(0, 10);
            setForm({
              ...form,
              mobile: val,
              whatsapp: form.whatsapp === form.mobile || !form.whatsapp ? val : form.whatsapp,
            });
          }}
        />
        {errors.mobile && <span className="form-error">{errors.mobile}</span>}
      </div>

      <div className="form-group">
        <label className="form-label">વૈકલ્પિક મોબાઇલ નંબર</label>
        <input
          type="tel"
          maxLength={10}
          className={`form-control ${errors.altMobile ? 'error' : ''}`}
          value={form.altMobile}
          onChange={(e) =>
            setForm({ ...form, altMobile: e.target.value.replace(/\D/g, '').slice(0, 10) })
          }
        />
        {errors.altMobile && <span className="form-error">{errors.altMobile}</span>}
      </div>

      <div className="form-group">
        <label className="form-label">WhatsApp નંબર</label>
        <input
          type="tel"
          maxLength={10}
          className="form-control"
          value={form.whatsapp}
          onChange={(e) =>
            setForm({ ...form, whatsapp: e.target.value.replace(/\D/g, '').slice(0, 10) })
          }
        />
      </div>

      <div className="form-group">
        <label className="form-label">ગ્રાહકનો પ્રકાર</label>
        <select
          className="form-control"
          value={form.customerType}
          onChange={(e) =>
            setForm({ ...form, customerType: e.target.value as CustomerType })
          }
        >
          {CUSTOMER_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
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
        <label className="form-label">તાલુકો</label>
        <input
          type="text"
          className="form-control"
          value={form.taluka}
          onChange={(e) => setForm({ ...form, taluka: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">જિલ્લો</label>
        <input
          type="text"
          className="form-control"
          value={form.district}
          onChange={(e) => setForm({ ...form, district: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">નોંધણી તારીખ</label>
        <input
          type="date"
          className="form-control"
          value={form.registrationDate}
          onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
        />
      </div>

      <div className="form-group full">
        <label className="form-label">પૂરું સરનામું</label>
        <textarea
          className="form-control"
          rows={2}
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">ઓળખાણ / રેફરન્સ</label>
        <input
          type="text"
          className="form-control"
          value={form.reference}
          onChange={(e) => setForm({ ...form, reference: e.target.value })}
        />
      </div>

      <div className="form-group">
        <label className="form-label">વિશેષ નોંધ</label>
        <input
          type="text"
          className="form-control"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>
    </div>
  );
}

export function validateCustomerForm(
  form: CustomerFormData,
  existingCustomers: Customer[],
  editingId?: string
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.fullName.trim()) {
    errors.fullName = 'ગ્રાહકનું પૂરું નામ ફરજિયાત છે.';
  }
  if (!isValidMobile(form.mobile)) {
    errors.mobile = 'કૃપા કરીને માન્ય ૧૦ અંકનો મોબાઇલ નંબર દાખલ કરો.';
  } else {
    const duplicate = existingCustomers.find(
      (c) => c.mobile === form.mobile && c.id !== editingId
    );
    if (duplicate) {
      errors.mobile = `આ મોબાઇલ નંબર પહેલેથી "${duplicate.fullName}" (${duplicate.id}) માટે નોંધાયેલ છે.`;
    }
  }
  if (form.altMobile && !isValidMobile(form.altMobile)) {
    errors.altMobile = 'વૈકલ્પિક મોબાઇલ નંબર ૧૦ અંકનો હોવો જોઈએ.';
  }
  return errors;
}

export function Customers() {
  const {
    settings,
    customers,
    bookings,
    payments,
    returns,
    saveCustomer,
    removeCustomer,
    showToast,
    openPrint,
    openNewBookingForCustomer,
  } = useERP();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerFormData>(emptyCustomerForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [profileCustomer, setProfileCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (typeFilter && c.customerType !== typeFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        c.village.toLowerCase().includes(q) ||
        c.taluka.toLowerCase().includes(q)
      );
    });
  }, [customers, search, typeFilter]);

  const ledgerByCustomer = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeCustomerLedger>>();
    for (const c of customers) {
      map.set(c.id, computeCustomerLedger(c.id, bookings, payments, returns));
    }
    return map;
  }, [customers, bookings, payments, returns]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyCustomerForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      fullName: c.fullName,
      fatherName: c.fatherName,
      mobile: c.mobile,
      altMobile: c.altMobile,
      whatsapp: c.whatsapp,
      village: c.village,
      taluka: c.taluka,
      district: c.district,
      address: c.address,
      customerType: c.customerType,
      reference: c.reference,
      registrationDate: c.registrationDate,
      notes: c.notes,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async () => {
    const nextErrors = validateCustomerForm(form, customers, editing?.id);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await saveCustomer(
      {
        ...form,
        fullName: form.fullName.trim(),
        fatherName: form.fatherName.trim(),
        whatsapp: form.whatsapp || form.mobile,
      },
      editing?.id
    );
    showToast(editing ? 'ગ્રાહકની વિગત અપડેટ થઈ.' : 'નવો ગ્રાહક સફળતાપૂર્વક નોંધાયો.');
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await removeCustomer(deleteTarget.id);
    if (res.ok) {
      showToast('ગ્રાહક ડિલીટ થયો.');
    } else {
      showToast(res.error || 'ડિલીટ કરવામાં ભૂલ થઈ.', 'error');
    }
    setDeleteTarget(null);
  };

  const profileLedger = profileCustomer ? ledgerByCustomer.get(profileCustomer.id) : null;

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={17} />
            <input
              type="text"
              className="form-control"
              placeholder="નામ, ID, મોબાઇલ કે ગામ શોધો..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 165 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">બધા પ્રકાર</option>
            {CUSTOMER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={18} /> નવો ગ્રાહક ઉમેરો
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Users size={28} />}
            title="કોઈ ગ્રાહક મળ્યો નથી"
            description="તમારા પ્રથમ ગ્રાહકની નોંધણી કરો અને બુકિંગ, ખાતું તથા WhatsApp સંદેશ સરળતાથી મેનેજ કરો."
            action={
              <button type="button" className="btn btn-primary" onClick={openAdd}>
                <Plus size={17} /> ગ્રાહક ઉમેરો
              </button>
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="card desktop-table">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>ગ્રાહકનું નામ</th>
                    <th>મોબાઇલ</th>
                    <th>ગામ / શહેર</th>
                    <th>પ્રકાર</th>
                    <th className="text-right">કુલ બુકિંગ</th>
                    <th className="text-right">બાકી ઉઘરાણી</th>
                    <th className="text-center">ક્રિયાઓ</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => {
                    const ledger = ledgerByCustomer.get(c.id);
                    const waLink = buildWhatsAppLink(
                      c.whatsapp || c.mobile,
                      ledger && ledger.totalOutstanding > 0
                        ? buildPaymentReminderMessage({
                            customerName: c.fullName,
                            outstandingAmount: ledger.totalOutstanding,
                            businessName: settings.businessName,
                          })
                        : undefined
                    );
                    return (
                      <tr key={c.id}>
                        <td className="nowrap font-semibold text-maroon">{c.id}</td>
                        <td>
                          <div className="font-bold">{c.fullName}</div>
                          {c.fatherName && <div className="text-xs text-muted">પિતા: {c.fatherName}</div>}
                        </td>
                        <td className="nowrap tabular">{c.mobile}</td>
                        <td>{c.village || '—'}</td>
                        <td><span className="badge badge-neutral">{c.customerType}</span></td>
                        <td className="text-right tabular">{ledger?.bookingCount || 0}</td>
                        <td className={`text-right tabular font-bold ${(ledger?.totalOutstanding || 0) > 0 ? 'text-amber' : 'text-green'}`}>
                          {formatINR(ledger?.totalOutstanding || 0)}
                        </td>
                        <td>
                          <div className="row-actions" style={{ justifyContent: 'center' }}>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="પ્રોફાઇલ અને ખાતું" onClick={() => setProfileCustomer(c)}>
                              <Eye size={15} />
                            </button>
                            <a href={buildTelLink(c.mobile)} className="icon-btn" style={{ width: 32, height: 32, color: 'var(--info)' }} title="કોલ કરો">
                              <Phone size={15} />
                            </a>
                            <a href={waLink} target="_blank" rel="noreferrer" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--green)' }} title="WhatsApp">
                              <MessageCircle size={15} />
                            </a>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="ફેરફાર કરો" onClick={() => openEdit(c)}>
                              <Edit3 size={15} />
                            </button>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} title="ડિલીટ કરો" onClick={() => setDeleteTarget(c)}>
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

          {/* Mobile Cards */}
          <div className="mobile-cards">
            {filtered.map((c) => {
              const ledger = ledgerByCustomer.get(c.id);
              return (
                <div key={c.id} className="mobile-record-card">
                  <div className="mobile-record-head">
                    <div>
                      <div className="font-bold">{c.fullName}</div>
                      <div className="text-xs text-muted">{c.id} • {c.customerType}</div>
                    </div>
                    <span className={`font-bold tabular ${(ledger?.totalOutstanding || 0) > 0 ? 'text-amber' : 'text-green'}`}>
                      {formatINR(ledger?.totalOutstanding || 0)}
                    </span>
                  </div>
                  <div className="mobile-record-grid">
                    <div>
                      <div className="mobile-record-label">મોબાઇલ</div>
                      <div className="tabular">{c.mobile}</div>
                    </div>
                    <div>
                      <div className="mobile-record-label">ગામ / શહેર</div>
                      <div>{c.village || '—'}</div>
                    </div>
                  </div>
                  <div className="mobile-record-actions">
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => setProfileCustomer(c)}>
                      <Eye size={14} /> ખાતું
                    </button>
                    <a href={buildTelLink(c.mobile)} className="btn btn-sm btn-secondary">
                      <Phone size={14} /> કોલ
                    </a>
                    <a
                      href={buildWhatsAppLink(c.whatsapp || c.mobile)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm btn-whatsapp"
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(c)}>
                      <Edit3 size={14} />
                    </button>
                    <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => setDeleteTarget(c)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Add/Edit Customer Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `ગ્રાહક સુધારો — ${editing.id}` : 'નવો ગ્રાહક ઉમેરો'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              રદ કરો
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              {editing ? 'અપડેટ કરો' : 'સાચવો'}
            </button>
          </>
        }
      >
        <CustomerFormFields form={form} setForm={setForm} errors={errors} />
      </Modal>

      {/* Customer Profile & Ledger Modal */}
      <Modal
        open={Boolean(profileCustomer)}
        onClose={() => setProfileCustomer(null)}
        title={profileCustomer ? `${profileCustomer.fullName} (${profileCustomer.id})` : ''}
        size="lg"
        footer={
          profileCustomer && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => openPrint({ type: 'customer_ledger', customerId: profileCustomer.id })}
              >
                <Printer size={16} /> ખાતું પ્રિન્ટ કરો
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const id = profileCustomer.id;
                  setProfileCustomer(null);
                  openNewBookingForCustomer(id);
                }}
              >
                <CalendarPlus size={16} /> નવું બુકિંગ
              </button>
            </>
          )
        }
      >
        {profileCustomer && profileLedger && (
          <div>
            <div className="flex flex-wrap justify-between gap-3 mb-4">
              <div className="text-sm">
                <div><strong>મોબાઇલ:</strong> {profileCustomer.mobile} {profileCustomer.altMobile ? `/ ${profileCustomer.altMobile}` : ''}</div>
                <div><strong>સરનામું:</strong> {[profileCustomer.address, profileCustomer.village, profileCustomer.taluka, profileCustomer.district].filter(Boolean).join(', ') || '—'}</div>
                <div><strong>ઓળખાણ / રેફરન્સ:</strong> {profileCustomer.reference || '—'}</div>
                <div><strong>નોંધણી તારીખ:</strong> {formatDate(profileCustomer.registrationDate)}</div>
              </div>
              <div className="flex gap-2 items-center">
                <a href={buildTelLink(profileCustomer.mobile)} className="btn btn-sm btn-secondary">
                  <Phone size={15} /> કોલ કરો
                </a>
                <a
                  href={buildWhatsAppLink(
                    profileCustomer.whatsapp || profileCustomer.mobile,
                    profileLedger.totalOutstanding > 0
                      ? buildPaymentReminderMessage({
                          customerName: profileCustomer.fullName,
                          outstandingAmount: profileLedger.totalOutstanding,
                          businessName: settings.businessName,
                        })
                      : undefined
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-sm btn-whatsapp"
                >
                  <MessageCircle size={15} /> WhatsApp
                </a>
              </div>
            </div>

            <div className="grid-4 mb-4">
              <div className="summary-box">
                <div className="text-xs text-muted">કુલ ભાડા રકમ</div>
                <div className="font-bold text-maroon tabular" style={{ fontSize: '1.15rem' }}>
                  {formatINR(profileLedger.totalReceivable)}
                </div>
              </div>
              <div className="summary-box">
                <div className="text-xs text-muted">મળેલ રકમ</div>
                <div className="font-bold text-green tabular" style={{ fontSize: '1.15rem' }}>
                  {formatINR(profileLedger.rentalReceived + profileLedger.damageReceived)}
                </div>
              </div>
              <div className="summary-box">
                <div className="text-xs text-muted">બાકી ઉઘરાણી</div>
                <div className={`font-bold tabular ${profileLedger.totalOutstanding > 0 ? 'text-amber' : 'text-green'}`} style={{ fontSize: '1.15rem' }}>
                  {formatINR(profileLedger.totalOutstanding)}
                </div>
              </div>
              <div className="summary-box">
                <div className="text-xs text-muted">જમા ડિપોઝિટ (અલગ)</div>
                <div className="font-bold tabular" style={{ fontSize: '1.15rem' }}>
                  {formatINR(profileLedger.depositHeld)}
                </div>
              </div>
            </div>

            <h4 className="section-heading">બુકિંગ ઇતિહાસ ({profileLedger.bookings.length})</h4>
            {profileLedger.bookings.length === 0 ? (
              <div className="text-muted text-sm mb-4">હજી સુધી કોઈ બુકિંગ નથી.</div>
            ) : (
              <div className="table-wrap mb-4">
                <table className="table">
                  <thead>
                    <tr>
                      <th>બુકિંગ ID</th>
                      <th>પ્રસંગ</th>
                      <th>તારીખ</th>
                      <th>સ્થિતિ</th>
                      <th className="text-right">બિલ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profileLedger.bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="font-semibold">{b.id}</td>
                        <td>{b.eventName || b.eventType}</td>
                        <td className="nowrap">{formatDate(b.eventDate)}</td>
                        <td><BookingStatusBadge status={b.status} /></td>
                        <td className="text-right tabular font-semibold">{formatINR(b.finalBill)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h4 className="section-heading">ચુકવણી ઇતિહાસ ({profileLedger.payments.length})</h4>
            {profileLedger.payments.length === 0 ? (
              <div className="text-muted text-sm">હજી સુધી કોઈ ચુકવણી નોંધાઈ નથી.</div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>રસીદ નં.</th>
                      <th>તારીખ</th>
                      <th>પ્રકાર</th>
                      <th>પદ્ધતિ</th>
                      <th className="text-right">રકમ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profileLedger.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="font-semibold">{p.receiptNo}</td>
                        <td className="nowrap">{formatDate(p.date)}</td>
                        <td><span className="badge badge-gold">{p.paymentType}</span></td>
                        <td>{p.paymentMode}</td>
                        <td className="text-right tabular font-bold">{formatINR(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ગ્રાહક ડિલીટ કરો"
        message={`શું તમે ખરેખર "${deleteTarget?.fullName}" (${deleteTarget?.id}) ને ડિલીટ કરવા માંગો છો?`}
        confirmLabel="હા, ડિલીટ કરો"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
