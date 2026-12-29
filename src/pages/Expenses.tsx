import {
  CheckCircle2,
  Edit3,
  Plus,
  ReceiptIndianRupee,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_MODES,
  type Expense,
  type ExpenseCategory,
  type PaymentMode,
} from '../types/erp';
import { calculateBookingFinancials } from '../utils/calculations';
import { formatDate, formatINR, getTodayIST, parseNumberOrZero } from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { ImageUploader } from '../components/ui/ImageUploader';
import { Modal } from '../components/ui/Modal';
import { SearchableSelect } from '../components/ui/SearchableSelect';

export function Expenses() {
  const { expenses, bookings, customers, saveExpense, removeExpense, showToast } = useERP();

  const [tab, setTab] = useState<'list' | 'profit'>('list');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const [date, setDate] = useState(getTodayIST());
  const [category, setCategory] = useState<ExpenseCategory>('મજૂરી ખર્ચ');
  const [bookingId, setBookingId] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('રોકડ');
  const [billPhoto, setBillPhoto] = useState('');
  const [notes, setNotes] = useState('');

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const bookingOptions = useMemo(
    () => [
      { value: '', label: 'સામાન્ય વ્યવસાય ખર્ચ (કોઈ બુકિંગ નહીં)' },
      ...bookings.map((b) => ({
        value: b.id,
        label: `${b.id} — ${customerMap.get(b.customerId)?.fullName || '—'}`,
        subLabel: `${b.eventName || b.eventType} • ${formatDate(b.eventDate)}`,
      })),
    ],
    [bookings, customerMap]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (catFilter && e.category !== catFilter) return false;
      if (!q) return true;
      return (
        e.id.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.bookingId.toLowerCase().includes(q)
      );
    });
  }, [expenses, search, catFilter]);

  const totalExpenseSum = useMemo(
    () => filtered.reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [filtered]
  );

  // Booking-wise profit estimation
  const bookingProfitRows = useMemo(() => {
    return bookings
      .filter((b) => b.status !== 'રદ થયેલ' && b.status !== 'પૂછપરછ' && b.status !== 'કોટેશન આપેલ')
      .map((b) => {
        const income = calculateBookingFinancials(b).finalBill;
        const exp = expenses
          .filter((e) => e.bookingId === b.id)
          .reduce((s, e) => s + (Number(e.amount) || 0), 0);
        return {
          booking: b,
          customerName: customerMap.get(b.customerId)?.fullName || '—',
          income,
          expense: exp,
          profit: income - exp,
        };
      })
      .sort((a, b) => b.booking.eventDate.localeCompare(a.booking.eventDate));
  }, [bookings, expenses, customerMap]);

  const overallIncome = bookingProfitRows.reduce((s, r) => s + r.income, 0);
  const overallExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const openAdd = () => {
    setEditing(null);
    setDate(getTodayIST());
    setCategory('મજૂરી ખર્ચ');
    setBookingId('');
    setDescription('');
    setAmount('');
    setPaymentMode('રોકડ');
    setBillPhoto('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    setDate(e.date);
    setCategory(e.category);
    setBookingId(e.bookingId);
    setDescription(e.description);
    setAmount(String(e.amount));
    setPaymentMode(e.paymentMode);
    setBillPhoto(e.billPhoto);
    setNotes(e.notes);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const amt = parseNumberOrZero(amount);
    if (!description.trim()) {
      showToast('ખર્ચની વિગત લખો.', 'error');
      return;
    }
    if (amt <= 0) {
      showToast('ખર્ચની રકમ ૦ થી વધુ હોવી જોઈએ.', 'error');
      return;
    }
    await saveExpense(
      {
        date,
        category,
        bookingId,
        description: description.trim(),
        amount: amt,
        paymentMode,
        billPhoto,
        notes: notes.trim(),
      },
      editing?.id
    );
    showToast(editing ? 'ખર્ચ અપડેટ થયો.' : 'નવો ખર્ચ નોંધાયો.');
    setModalOpen(false);
  };

  return (
    <div>
      <div className="grid-3 mb-4">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">કુલ ભાડાની આવક (અંદાજિત)</div>
            <div className="kpi-value maroon">{formatINR(overallIncome)}</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">કુલ વ્યવસાય ખર્ચ</div>
            <div className="kpi-value danger">{formatINR(overallExpense)}</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">અંદાજિત ચોખ્ખો નફો</div>
            <div className={`kpi-value ${overallIncome - overallExpense >= 0 ? 'green' : 'danger'}`}>
              {formatINR(overallIncome - overallExpense)}
            </div>
          </div>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>
          <ReceiptIndianRupee size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          ખર્ચ નોંધો ({expenses.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'profit' ? 'active' : ''}`} onClick={() => setTab('profit')}>
          <TrendingUp size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          બુકિંગ પ્રમાણે નફો ({bookingProfitRows.length})
        </button>
      </div>

      {tab === 'list' ? (
        <>
          <div className="toolbar">
            <div className="toolbar-group">
              <div className="search-box">
                <Search size={17} />
                <input
                  type="text"
                  className="form-control"
                  placeholder="ખર્ચની વિગત, ID કે બુકિંગ શોધો..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select className="form-control" style={{ width: 'auto', minWidth: 170 }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                <option value="">બધી કેટેગરી</option>
                {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <span className="badge badge-danger tabular" style={{ padding: '7px 12px', fontSize: '0.84rem' }}>
                કુલ: {formatINR(totalExpenseSum)}
              </span>
            </div>
            <button type="button" className="btn btn-primary" onClick={openAdd}>
              <Plus size={18} /> નવો ખર્ચ ઉમેરો
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<ReceiptIndianRupee size={28} />}
                title="કોઈ ખર્ચ નોંધાયો નથી"
                description="મજૂરી, ડીઝલ, વાહન ભાડું, રિપેરિંગ કે સામાન ખરીદીના બિલ અહીં નોંધો."
                action={<button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={17} /> ખર્ચ ઉમેરો</button>}
              />
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>તારીખ</th>
                      <th>કેટેગરી</th>
                      <th>વિગત</th>
                      <th>બુકિંગ</th>
                      <th>પદ્ધતિ</th>
                      <th className="text-right">રકમ</th>
                      <th className="text-center">ક્રિયાઓ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((e) => (
                      <tr key={e.id}>
                        <td className="font-semibold nowrap text-maroon">{e.id}</td>
                        <td className="nowrap">{formatDate(e.date)}</td>
                        <td><span className="badge badge-neutral">{e.category}</span></td>
                        <td>
                          <div className="font-semibold">{e.description}</div>
                          {e.billPhoto && <div className="text-xs text-green">બિલ ફોટો જોડેલ</div>}
                        </td>
                        <td className="nowrap">{e.bookingId || '—'}</td>
                        <td>{e.paymentMode}</td>
                        <td className="text-right tabular font-bold text-danger">{formatINR(e.amount)}</td>
                        <td>
                          <div className="row-actions" style={{ justifyContent: 'center' }}>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => openEdit(e)} title="સુધારો">
                              <Edit3 size={15} />
                            </button>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} onClick={() => setDeleteTarget(e)} title="ડિલીટ">
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="card">
          {bookingProfitRows.length === 0 ? (
            <EmptyState icon={<TrendingUp size={28} />} title="કોઈ કન્ફર્મ બુકિંગ નથી" description="કન્ફર્મ બુકિંગ સાથે ખર્ચ જોડવાથી દરેક પ્રસંગનો ચોખ્ખો નફો અહીં દેખાશે." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>બુકિંગ</th>
                    <th>ગ્રાહક</th>
                    <th>પ્રસંગ</th>
                    <th>તારીખ</th>
                    <th className="text-right">ભાડાની આવક</th>
                    <th className="text-right">ખર્ચ</th>
                    <th className="text-right">અંદાજિત નફો</th>
                  </tr>
                </thead>
                <tbody>
                  {bookingProfitRows.map((r) => (
                    <tr key={r.booking.id}>
                      <td className="font-bold text-maroon nowrap">{r.booking.id}</td>
                      <td>{r.customerName}</td>
                      <td>{r.booking.eventName || r.booking.eventType}</td>
                      <td className="nowrap">{formatDate(r.booking.eventDate)}</td>
                      <td className="text-right tabular">{formatINR(r.income)}</td>
                      <td className="text-right tabular text-danger">{formatINR(r.expense)}</td>
                      <td className={`text-right tabular font-bold ${r.profit >= 0 ? 'text-green' : 'text-danger'}`}>
                        {formatINR(r.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `ખર્ચ સુધારો — ${editing.id}` : 'નવો ખર્ચ ઉમેરો'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>રદ કરો</button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              <CheckCircle2 size={17} /> સાચવો
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">તારીખ</label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">ખર્ચ કેટેગરી</label>
            <select className="form-control" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group full">
            <label className="form-label">સંબંધિત બુકિંગ (મરજિયાત)</label>
            <SearchableSelect options={bookingOptions} value={bookingId} onChange={setBookingId} placeholder="સામાન્ય ખર્ચ" />
          </div>
          <div className="form-group full">
            <label className="form-label">ખર્ચની વિગત <span className="req">*</span></label>
            <input type="text" className="form-control" placeholder="દા.ત. ટેમ્પો ડીઝલ / ૪ મજૂરોની રોજી" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">રકમ (₹) <span className="req">*</span></label>
            <input type="number" min="0" step="any" className="form-control" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">ચુકવણી પદ્ધતિ</label>
            <select className="form-control" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}>
              {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="form-group full">
            <label className="form-label">નોંધ</label>
            <textarea className="form-control" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="form-group full">
            <ImageUploader
              label="બિલનો ફોટો"
              images={billPhoto ? [billPhoto] : []}
              multiple={false}
              onChange={(imgs) => setBillPhoto(imgs[0] || '')}
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ખર્ચ ડિલીટ કરો"
        message={`ખર્ચ "${deleteTarget?.description}" (${formatINR(deleteTarget?.amount)}) ને ડિલીટ કરવાની ખાતરી કરો.`}
        onConfirm={async () => {
          if (deleteTarget) await removeExpense(deleteTarget.id);
          setDeleteTarget(null);
          showToast('ખર્ચ ડિલીટ થયો.');
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
