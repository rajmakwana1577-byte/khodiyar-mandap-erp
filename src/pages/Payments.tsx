import {
  CheckCircle2,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  PAYMENT_MODES,
  PAYMENT_TYPES,
  type Payment,
  type PaymentMode,
  type PaymentType,
} from '../types/erp';
import { computeCustomerLedger, summarizePayments } from '../utils/calculations';
import {
  buildPaymentReminderMessage,
  buildWhatsAppLink,
  formatDate,
  formatINR,
  getTodayIST,
  parseNumberOrZero,
} from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { SearchableSelect } from '../components/ui/SearchableSelect';

export function Payments() {
  const {
    settings,
    customers,
    bookings,
    payments,
    returns,
    savePayment,
    removePayment,
    openPrint,
    showToast,
  } = useERP();

  const [tab, setTab] = useState<'payments' | 'outstanding'>('payments');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [date, setDate] = useState(getTodayIST());
  const [paymentType, setPaymentType] = useState<PaymentType>('એડવાન્સ');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('રોકડ');
  const [amount, setAmount] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [remarks, setRemarks] = useState('');

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const summary = useMemo(() => summarizePayments(payments), [payments]);

  const customerOptions = useMemo(
    () =>
      customers.map((c) => ({
        value: c.id,
        label: `${c.fullName} (${c.id})`,
        subLabel: c.mobile,
      })),
    [customers]
  );

  const customerBookingOptions = useMemo(
    () =>
      bookings
        .filter((b) => !customerId || b.customerId === customerId)
        .map((b) => ({
          value: b.id,
          label: `${b.id} — ${b.eventName || b.eventType}`,
          subLabel: `${formatDate(b.eventDate)} • બિલ: ${formatINR(b.finalBill)}`,
        })),
    [bookings, customerId]
  );

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (typeFilter && p.paymentType !== typeFilter) return false;
      if (!q) return true;
      const c = customerMap.get(p.customerId);
      return (
        p.receiptNo.toLowerCase().includes(q) ||
        p.bookingId.toLowerCase().includes(q) ||
        (c?.fullName || '').toLowerCase().includes(q) ||
        (c?.mobile || '').includes(q) ||
        p.referenceNo.toLowerCase().includes(q)
      );
    });
  }, [payments, search, typeFilter, customerMap]);

  const outstandingRows = useMemo(() => {
    return customers
      .map((c) => ({
        customer: c,
        ledger: computeCustomerLedger(c.id, bookings, payments, returns),
      }))
      .filter((r) => r.ledger.totalOutstanding > 0 || r.ledger.depositHeld > 0)
      .sort((a, b) => b.ledger.totalOutstanding - a.ledger.totalOutstanding);
  }, [customers, bookings, payments, returns]);

  const openAdd = (presetCustomerId = '', presetType: PaymentType = 'એડવાન્સ') => {
    setCustomerId(presetCustomerId);
    setBookingId('');
    setDate(getTodayIST());
    setPaymentType(presetType);
    setPaymentMode('રોકડ');
    setAmount('');
    setReferenceNo('');
    setRemarks('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    const numAmt = parseNumberOrZero(amount);
    if (!customerId) {
      showToast('કૃપા કરીને ગ્રાહક પસંદ કરો.', 'error');
      return;
    }
    if (numAmt <= 0) {
      showToast('રકમ ૦ થી વધુ હોવી જોઈએ.', 'error');
      return;
    }
    const created = await savePayment({
      customerId,
      bookingId,
      date,
      paymentType,
      paymentMode,
      amount: numAmt,
      referenceNo: referenceNo.trim(),
      remarks: remarks.trim(),
    });
    showToast(`રસીદ ${created.receiptNo} સફળતાપૂર્વક નોંધાઈ.`);
    setModalOpen(false);
  };

  return (
    <div>
      {/* KPI Summary Strip */}
      <div className="grid-4 mb-4">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">ચોખ્ખી ભાડા આવક (મળેલ)</div>
            <div className="kpi-value green">{formatINR(summary.rentalReceived)}</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">નુકસાન વસૂલાત મળેલ</div>
            <div className="kpi-value">{formatINR(summary.damageReceived)}</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">જમા ડિપોઝિટ (અલગ)</div>
            <div className="kpi-value maroon">{formatINR(summary.depositHeld)}</div>
            <div className="kpi-sub">આવકમાં ગણાતી નથી</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">રિફંડ આપેલ</div>
            <div className="kpi-value danger">{formatINR(summary.refundsPaid)}</div>
          </div>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>
          ચુકવણી અને રસીદ ({payments.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'outstanding' ? 'active' : ''}`} onClick={() => setTab('outstanding')}>
          બાકી ઉઘરાણી ખાતું ({outstandingRows.length})
        </button>
      </div>

      {tab === 'payments' ? (
        <>
          <div className="toolbar">
            <div className="toolbar-group">
              <div className="search-box">
                <Search size={17} />
                <input
                  type="text"
                  className="form-control"
                  placeholder="રસીદ નં., ગ્રાહક, બુકિંગ ID કે રેફરન્સ..."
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
                {PAYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => openAdd()}>
              <Plus size={18} /> નવી ચુકવણી નોંધો
            </button>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<Wallet size={28} />}
                title="કોઈ ચુકવણી નોંધાઈ નથી"
                description="એડવાન્સ, હપ્તો, સંપૂર્ણ ચુકવણી, ડિપોઝિટ કે નુકસાન વસૂલાતની રસીદ બનાવો."
                action={<button type="button" className="btn btn-primary" onClick={() => openAdd()}><Plus size={17} /> ચુકવણી નોંધો</button>}
              />
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>રસીદ નં.</th>
                      <th>તારીખ</th>
                      <th>ગ્રાહક</th>
                      <th>બુકિંગ</th>
                      <th>પ્રકાર</th>
                      <th>પદ્ધતિ</th>
                      <th className="text-right">રકમ</th>
                      <th className="text-center">ક્રિયાઓ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((p) => {
                      const isOutflow = p.paymentType === 'રિફંડ' || p.paymentType === 'ડિપોઝિટ પરત';
                      return (
                        <tr key={p.id}>
                          <td className="font-bold text-maroon nowrap">{p.receiptNo}</td>
                          <td className="nowrap">{formatDate(p.date)}</td>
                          <td>{customerMap.get(p.customerId)?.fullName || '—'}</td>
                          <td className="nowrap">{p.bookingId || '—'}</td>
                          <td>
                            <span className={`badge ${isOutflow ? 'badge-danger' : p.paymentType === 'ડિપોઝિટ' ? 'badge-gold' : 'badge-green'}`}>
                              {p.paymentType}
                            </span>
                          </td>
                          <td>
                            <div>{p.paymentMode}</div>
                            {p.referenceNo && <div className="text-xs text-muted">{p.referenceNo}</div>}
                          </td>
                          <td className={`text-right tabular font-bold ${isOutflow ? 'text-danger' : 'text-green'}`}>
                            {isOutflow ? '-' : ''}{formatINR(p.amount)}
                          </td>
                          <td>
                            <div className="row-actions" style={{ justifyContent: 'center' }}>
                              <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="રસીદ પ્રિન્ટ" onClick={() => openPrint({ type: 'receipt', paymentId: p.id })}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} title="ડિલીટ" onClick={() => setDeleteTarget(p)}>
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
          )}
        </>
      ) : (
        <>
          <div className="toolbar">
            <div className="text-sm text-muted">
              WhatsApp બટન પર ક્લિક કરવાથી તૈયાર ગુજરાતી સંદેશ સાથે WhatsApp ખુલશે (મેસેજ આપે જાતે Send કરવાનો રહેશે).
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => openPrint({ type: 'outstanding_report' })}>
              <Printer size={16} /> બાકી ઉઘરાણી રિપોર્ટ પ્રિન્ટ
            </button>
          </div>

          {outstandingRows.length === 0 ? (
            <div className="card">
              <EmptyState icon={<CheckCircle2 size={28} />} title="બધા ખાતા ચોખ્ખા છે!" description="હાલમાં કોઈ ગ્રાહકની બાકી ઉઘરાણી કે જમા ડિપોઝિટ નથી." />
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ગ્રાહક</th>
                      <th>મોબાઇલ</th>
                      <th className="text-right">કુલ બિલ</th>
                      <th className="text-right">મળેલ</th>
                      <th className="text-right">ડિપોઝિટ જમા</th>
                      <th className="text-right">બાકી ઉઘરાણી</th>
                      <th className="text-center">ક્રિયાઓ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outstandingRows.map(({ customer, ledger }) => {
                      const msg = buildPaymentReminderMessage({
                        customerName: customer.fullName,
                        outstandingAmount: ledger.totalOutstanding,
                        businessName: settings.businessName,
                      });
                      const waUrl = buildWhatsAppLink(customer.whatsapp || customer.mobile, msg);
                      return (
                        <tr key={customer.id}>
                          <td>
                            <div className="font-bold">{customer.fullName}</div>
                            <div className="text-xs text-muted">{customer.id}</div>
                          </td>
                          <td className="nowrap tabular">{customer.mobile}</td>
                          <td className="text-right tabular">{formatINR(ledger.totalReceivable)}</td>
                          <td className="text-right tabular text-green">{formatINR(ledger.rentalReceived + ledger.damageReceived)}</td>
                          <td className="text-right tabular">{formatINR(ledger.depositHeld)}</td>
                          <td className="text-right tabular font-bold text-amber">{formatINR(ledger.totalOutstanding)}</td>
                          <td>
                            <div className="row-actions" style={{ justifyContent: 'center' }}>
                              <button type="button" className="btn btn-sm btn-primary" onClick={() => openAdd(customer.id, 'હપ્તો')}>
                                + વસૂલાત
                              </button>
                              <a href={waUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-whatsapp" title="WhatsApp યાદ અપાવો">
                                <MessageCircle size={14} /> WhatsApp
                              </a>
                              <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="ખાતું પ્રિન્ટ" onClick={() => openPrint({ type: 'customer_ledger', customerId: customer.id })}>
                                <Printer size={15} />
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
          )}
        </>
      )}

      {/* Add Payment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="નવી ચુકવણી / રસીદ નોંધો"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>રદ કરો</button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              <CheckCircle2 size={17} /> રસીદ સાચવો
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group full">
            <label className="form-label">ગ્રાહક પસંદ કરો <span className="req">*</span></label>
            <SearchableSelect
              options={customerOptions}
              value={customerId}
              onChange={(val) => {
                setCustomerId(val);
                setBookingId('');
              }}
              placeholder="ગ્રાહક શોધો..."
            />
          </div>

          <div className="form-group full">
            <label className="form-label">સંબંધિત બુકિંગ (મરજિયાત)</label>
            <SearchableSelect
              options={customerBookingOptions}
              value={bookingId}
              onChange={setBookingId}
              placeholder="બુકિંગ પસંદ કરો..."
              emptyText="આ ગ્રાહક માટે કોઈ બુકિંગ નથી"
            />
          </div>

          <div className="form-group">
            <label className="form-label">ચુકવણીનો પ્રકાર</label>
            <select className="form-control" value={paymentType} onChange={(e) => setPaymentType(e.target.value as PaymentType)}>
              {PAYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">ચુકવણી પદ્ધતિ</label>
            <select className="form-control" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}>
              {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">તારીખ</label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label">રકમ (₹) <span className="req">*</span></label>
            <input type="number" min="0" step="any" className="form-control" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label">રેફરન્સ નંબર (UPI/ચેક)</label>
            <input type="text" className="form-control" value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label">નોંધ / વિગત</label>
            <input type="text" className="form-control" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ચુકવણી રસીદ ડિલીટ કરો"
        message={`રસીદ ${deleteTarget?.receiptNo} (${formatINR(deleteTarget?.amount)}) ને ડિલીટ કરવાની ખાતરી કરો.`}
        onConfirm={async () => {
          if (deleteTarget) await removePayment(deleteTarget.id);
          setDeleteTarget(null);
          showToast('રસીદ ડિલીટ થઈ.');
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
