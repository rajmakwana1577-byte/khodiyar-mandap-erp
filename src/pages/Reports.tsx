import { Download, Printer, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import { calculateBookingFinancials, computeCustomerLedger } from '../utils/calculations';
import { downloadCSV } from '../utils/csv';
import { formatDate, formatINR, formatInt, formatMonthLabel, getTodayIST } from '../utils/format';

type ReportTab =
  | 'outstanding'
  | 'date_income'
  | 'month_income'
  | 'customer_income'
  | 'item_income'
  | 'damage'
  | 'profit';

const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: 'outstanding', label: 'બાકી ઉઘરાણી' },
  { id: 'date_income', label: 'તારીખ પ્રમાણે આવક' },
  { id: 'month_income', label: 'મહિના પ્રમાણે આવક' },
  { id: 'customer_income', label: 'ગ્રાહક પ્રમાણે આવક' },
  { id: 'item_income', label: 'વસ્તુ પ્રમાણે / વધુ ભાડે' },
  { id: 'damage', label: 'નુકસાન રિપોર્ટ' },
  { id: 'profit', label: 'ખર્ચ અને નફો' },
];

export function Reports() {
  const { customers, bookings, payments, returns, expenses, openPrint, showToast } = useERP();

  const [tab, setTab] = useState<ReportTab>('outstanding');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const inRange = (d: string) => {
    if (dateFrom && d < dateFrom) return false;
    if (dateTo && d > dateTo) return false;
    return true;
  };

  const q = search.trim().toLowerCase();

  // Data computations
  const outstandingRows = useMemo(
    () =>
      customers
        .map((c) => ({ c, l: computeCustomerLedger(c.id, bookings, payments, returns) }))
        .filter((r) => r.l.totalOutstanding > 0)
        .filter((r) => !q || r.c.fullName.toLowerCase().includes(q) || r.c.mobile.includes(q))
        .sort((a, b) => b.l.totalOutstanding - a.l.totalOutstanding),
    [customers, bookings, payments, returns, q]
  );

  const dateIncomeRows = useMemo(() => {
    const map = new Map<string, { date: string; count: number; billed: number; received: number }>();
    for (const b of bookings) {
      if (b.status === 'રદ થયેલ' || b.status === 'પૂછપરછ' || b.status === 'કોટેશન આપેલ') continue;
      if (!inRange(b.eventDate)) continue;
      const cur = map.get(b.eventDate) || { date: b.eventDate, count: 0, billed: 0, received: 0 };
      cur.count += 1;
      cur.billed += calculateBookingFinancials(b).finalBill;
      map.set(b.eventDate, cur);
    }
    for (const p of payments) {
      if (!['એડવાન્સ', 'હપ્તો', 'સંપૂર્ણ ચુકવણી', 'નુકસાન વસૂલાત'].includes(p.paymentType)) continue;
      if (!inRange(p.date)) continue;
      const cur = map.get(p.date) || { date: p.date, count: 0, billed: 0, received: 0 };
      cur.received += p.amount;
      map.set(p.date, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [bookings, payments, dateFrom, dateTo]);

  const monthIncomeRows = useMemo(() => {
    const map = new Map<string, { month: string; bookings: number; billed: number; expenses: number }>();
    for (const b of bookings) {
      if (b.status === 'રદ થયેલ' || b.status === 'પૂછપરછ' || b.status === 'કોટેશન આપેલ') continue;
      if (!inRange(b.eventDate)) continue;
      const m = b.eventDate.slice(0, 7);
      const cur = map.get(m) || { month: m, bookings: 0, billed: 0, expenses: 0 };
      cur.bookings += 1;
      cur.billed += calculateBookingFinancials(b).finalBill;
      map.set(m, cur);
    }
    for (const e of expenses) {
      if (!inRange(e.date)) continue;
      const m = e.date.slice(0, 7);
      const cur = map.get(m) || { month: m, bookings: 0, billed: 0, expenses: 0 };
      cur.expenses += e.amount;
      map.set(m, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.month.localeCompare(a.month));
  }, [bookings, expenses, dateFrom, dateTo]);

  const customerIncomeRows = useMemo(
    () =>
      customers
        .map((c) => {
          const l = computeCustomerLedger(c.id, bookings, payments, returns);
          return { c, ...l };
        })
        .filter((r) => r.bookingCount > 0 || r.totalReceivable > 0)
        .filter((r) => !q || r.c.fullName.toLowerCase().includes(q) || r.c.mobile.includes(q))
        .sort((a, b) => b.totalReceivable - a.totalReceivable),
    [customers, bookings, payments, returns, q]
  );

  const itemIncomeRows = useMemo(() => {
    const map = new Map<string, { itemId: string; name: string; unit: string; bookings: number; qty: number; revenue: number }>();
    for (const b of bookings) {
      if (b.status === 'રદ થયેલ' || b.status === 'પૂછપરછ' || b.status === 'કોટેશન આપેલ') continue;
      if (!inRange(b.eventDate)) continue;
      for (const l of b.items) {
        const cur = map.get(l.itemId) || { itemId: l.itemId, name: l.itemName, unit: l.unit, bookings: 0, qty: 0, revenue: 0 };
        cur.bookings += 1;
        cur.qty += l.quantity;
        cur.revenue += l.lineTotal;
        map.set(l.itemId, cur);
      }
    }
    return Array.from(map.values())
      .filter((r) => !q || r.name.toLowerCase().includes(q) || r.itemId.toLowerCase().includes(q))
      .sort((a, b) => b.qty - a.qty);
  }, [bookings, dateFrom, dateTo, q]);

  const damageRows = useMemo(() => {
    const rows: { returnId: string; date: string; bookingId: string; customer: string; itemName: string; damagedQty: number; missingQty: number; charge: number }[] = [];
    for (const ret of returns) {
      if (!inRange(ret.returnDate)) continue;
      for (const l of ret.items) {
        if (l.damagedQty > 0 || l.missingQty > 0 || l.damageChargeAmount > 0) {
          rows.push({
            returnId: ret.id,
            date: ret.returnDate,
            bookingId: ret.bookingId,
            customer: customerMap.get(ret.customerId)?.fullName || '—',
            itemName: l.itemName,
            damagedQty: l.damagedQty,
            missingQty: l.missingQty,
            charge: l.damageChargeAmount,
          });
        }
      }
    }
    return rows.filter((r) => !q || r.itemName.toLowerCase().includes(q) || r.customer.toLowerCase().includes(q));
  }, [returns, customerMap, dateFrom, dateTo, q]);

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of expenses) {
      if (!inRange(e.date)) continue;
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    }
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, dateFrom, dateTo]);

  const profitSummary = useMemo(() => {
    const income = bookings
      .filter((b) => b.status !== 'રદ થયેલ' && b.status !== 'પૂછપરછ' && b.status !== 'કોટેશન આપેલ' && inRange(b.eventDate))
      .reduce((s, b) => s + calculateBookingFinancials(b).finalBill, 0);
    const exp = expenseByCategory.reduce((s, r) => s + r.amount, 0);
    return { income, exp, profit: income - exp };
  }, [bookings, expenseByCategory, dateFrom, dateTo]);

  const handleExportCSV = () => {
    const stamp = getTodayIST();
    if (tab === 'outstanding') {
      downloadCSV(
        `baki-ughrani-${stamp}.csv`,
        ['ગ્રાહક ID', 'નામ', 'મોબાઇલ', 'ગામ', 'કુલ બિલ', 'મળેલ', 'ડિપોઝિટ', 'બાકી ઉઘરાણી'],
        outstandingRows.map(({ c, l }) => [c.id, c.fullName, c.mobile, c.village, l.totalReceivable, l.rentalReceived + l.damageReceived, l.depositHeld, l.totalOutstanding])
      );
    } else if (tab === 'date_income') {
      downloadCSV(
        `date-income-${stamp}.csv`,
        ['તારીખ', 'બુકિંગ સંખ્યા', 'બિલ રકમ', 'મળેલ રકમ'],
        dateIncomeRows.map((r) => [formatDate(r.date), r.count, r.billed, r.received])
      );
    } else if (tab === 'month_income') {
      downloadCSV(
        `month-income-${stamp}.csv`,
        ['મહિનો', 'બુકિંગ', 'ભાડાની આવક', 'ખર્ચ', 'નફો'],
        monthIncomeRows.map((r) => [formatMonthLabel(r.month), r.bookings, r.billed, r.expenses, r.billed - r.expenses])
      );
    } else if (tab === 'customer_income') {
      downloadCSV(
        `customer-income-${stamp}.csv`,
        ['ગ્રાહક ID', 'નામ', 'મોબાઇલ', 'બુકિંગ', 'કુલ બિલ', 'મળેલ', 'બાકી'],
        customerIncomeRows.map((r) => [r.c.id, r.c.fullName, r.c.mobile, r.bookingCount, r.totalReceivable, r.rentalReceived + r.damageReceived, r.totalOutstanding])
      );
    } else if (tab === 'item_income') {
      downloadCSV(
        `item-rental-report-${stamp}.csv`,
        ['વસ્તુ ID', 'વસ્તુનું નામ', 'એકમ', 'બુકિંગ સંખ્યા', 'કુલ જથ્થો', 'ભાડાની આવક'],
        itemIncomeRows.map((r) => [r.itemId, r.name, r.unit, r.bookings, r.qty, r.revenue])
      );
    } else if (tab === 'damage') {
      downloadCSV(
        `damage-report-${stamp}.csv`,
        ['પરત ID', 'તારીખ', 'બુકિંગ', 'ગ્રાહક', 'વસ્તુ', 'તૂટેલો', 'ખોવાયેલ', 'નુકસાન ચાર્જ'],
        damageRows.map((r) => [r.returnId, formatDate(r.date), r.bookingId, r.customer, r.itemName, r.damagedQty, r.missingQty, r.charge])
      );
    } else {
      downloadCSV(
        `expense-profit-${stamp}.csv`,
        ['ખર્ચ કેટેગરી', 'રકમ'],
        expenseByCategory.map((r) => [r.category, r.amount])
      );
    }
    showToast('Excel / CSV ફાઇલ ડાઉનલોડ થઈ.');
  };

  return (
    <div>
      <div className="tabs">
        {REPORT_TABS.map((t) => (
          <button key={t.id} type="button" className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={16} />
            <input type="text" className="form-control" placeholder="શોધો..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <input type="date" className="form-control" style={{ width: 'auto' }} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} title="તારીખ થી" />
          <input type="date" className="form-control" style={{ width: 'auto' }} value={dateTo} onChange={(e) => setDateTo(e.target.value)} title="તારીખ સુધી" />
          {(dateFrom || dateTo) && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setDateFrom(''); setDateTo(''); }}>
              સાફ કરો
            </button>
          )}
        </div>
        <div className="flex gap-2">
          {tab === 'outstanding' && (
            <button type="button" className="btn btn-secondary" onClick={() => openPrint({ type: 'outstanding_report' })}>
              <Printer size={16} /> પ્રિન્ટ / PDF
            </button>
          )}
          <button type="button" className="btn btn-gold" onClick={handleExportCSV}>
            <Download size={16} /> Excel / CSV નિકાસ
          </button>
        </div>
      </div>

      <div className="card">
        {tab === 'outstanding' && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>ગ્રાહક</th><th>મોબાઇલ</th><th>ગામ</th><th className="text-right">કુલ બિલ</th><th className="text-right">મળેલ</th><th className="text-right">બાકી</th></tr></thead>
              <tbody>
                {outstandingRows.length === 0 ? <tr><td colSpan={6} className="text-center text-muted" style={{ padding: 24 }}>કોઈ બાકી ઉઘરાણી નથી.</td></tr> :
                  outstandingRows.map(({ c, l }) => (
                    <tr key={c.id}>
                      <td className="font-bold">{c.fullName}</td>
                      <td className="tabular">{c.mobile}</td>
                      <td>{c.village || '—'}</td>
                      <td className="text-right tabular">{formatINR(l.totalReceivable)}</td>
                      <td className="text-right tabular text-green">{formatINR(l.rentalReceived + l.damageReceived)}</td>
                      <td className="text-right tabular font-bold text-amber">{formatINR(l.totalOutstanding)}</td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        )}

        {tab === 'date_income' && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>તારીખ</th><th className="text-right">બુકિંગ સંખ્યા</th><th className="text-right">બિલ રકમ</th><th className="text-right">મળેલ રકમ</th></tr></thead>
              <tbody>
                {dateIncomeRows.length === 0 ? <tr><td colSpan={4} className="text-center text-muted" style={{ padding: 24 }}>કોઈ ડેટા નથી.</td></tr> :
                  dateIncomeRows.map((r) => (
                    <tr key={r.date}>
                      <td className="font-semibold">{formatDate(r.date)}</td>
                      <td className="text-right tabular">{r.count}</td>
                      <td className="text-right tabular font-semibold">{formatINR(r.billed)}</td>
                      <td className="text-right tabular text-green font-bold">{formatINR(r.received)}</td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        )}

        {tab === 'month_income' && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>મહિનો</th><th className="text-right">બુકિંગ</th><th className="text-right">ભાડાની આવક</th><th className="text-right">ખર્ચ</th><th className="text-right">નફો</th></tr></thead>
              <tbody>
                {monthIncomeRows.length === 0 ? <tr><td colSpan={5} className="text-center text-muted" style={{ padding: 24 }}>કોઈ ડેટા નથી.</td></tr> :
                  monthIncomeRows.map((r) => (
                    <tr key={r.month}>
                      <td className="font-bold">{formatMonthLabel(r.month)}</td>
                      <td className="text-right tabular">{r.bookings}</td>
                      <td className="text-right tabular">{formatINR(r.billed)}</td>
                      <td className="text-right tabular text-danger">{formatINR(r.expenses)}</td>
                      <td className={`text-right tabular font-bold ${r.billed - r.expenses >= 0 ? 'text-green' : 'text-danger'}`}>{formatINR(r.billed - r.expenses)}</td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        )}

        {tab === 'customer_income' && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>ગ્રાહક</th><th>મોબાઇલ</th><th className="text-right">બુકિંગ</th><th className="text-right">કુલ બિલ</th><th className="text-right">મળેલ</th><th className="text-right">બાકી</th></tr></thead>
              <tbody>
                {customerIncomeRows.length === 0 ? <tr><td colSpan={6} className="text-center text-muted" style={{ padding: 24 }}>કોઈ ડેટા નથી.</td></tr> :
                  customerIncomeRows.map((r) => (
                    <tr key={r.c.id}>
                      <td className="font-bold">{r.c.fullName}</td>
                      <td className="tabular">{r.c.mobile}</td>
                      <td className="text-right tabular">{r.bookingCount}</td>
                      <td className="text-right tabular font-semibold">{formatINR(r.totalReceivable)}</td>
                      <td className="text-right tabular text-green">{formatINR(r.rentalReceived + r.damageReceived)}</td>
                      <td className="text-right tabular text-amber font-bold">{formatINR(r.totalOutstanding)}</td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        )}

        {tab === 'item_income' && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>વસ્તુ</th><th className="text-right">બુકિંગ વખત</th><th className="text-right">કુલ જથ્થો</th><th className="text-right">ભાડાની આવક</th></tr></thead>
              <tbody>
                {itemIncomeRows.length === 0 ? <tr><td colSpan={4} className="text-center text-muted" style={{ padding: 24 }}>કોઈ ડેટા નથી.</td></tr> :
                  itemIncomeRows.map((r) => (
                    <tr key={r.itemId}>
                      <td><strong>{r.name}</strong> <span className="text-xs text-muted">({r.itemId})</span></td>
                      <td className="text-right tabular">{r.bookings}</td>
                      <td className="text-right tabular font-semibold">{formatInt(r.qty)} {r.unit}</td>
                      <td className="text-right tabular font-bold text-maroon">{formatINR(r.revenue)}</td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        )}

        {tab === 'damage' && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>પરત ID</th><th>તારીખ</th><th>ગ્રાહક</th><th>વસ્તુ</th><th className="text-right">તૂટેલો</th><th className="text-right">ખોવાયેલ</th><th className="text-right">વસૂલાત</th></tr></thead>
              <tbody>
                {damageRows.length === 0 ? <tr><td colSpan={7} className="text-center text-muted" style={{ padding: 24 }}>કોઈ નુકસાન નોંધાયેલ નથી.</td></tr> :
                  damageRows.map((r, i) => (
                    <tr key={i}>
                      <td className="font-semibold">{r.returnId}</td>
                      <td className="nowrap">{formatDate(r.date)}</td>
                      <td>{r.customer}</td>
                      <td className="font-semibold">{r.itemName}</td>
                      <td className="text-right tabular text-danger">{r.damagedQty}</td>
                      <td className="text-right tabular text-danger">{r.missingQty}</td>
                      <td className="text-right tabular font-bold">{formatINR(r.charge)}</td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        )}

        {tab === 'profit' && (
          <div className="card-padded">
            <div className="grid-3 mb-4">
              <div className="summary-box"><div className="text-xs text-muted">ભાડાની આવક</div><div className="font-bold text-maroon tabular" style={{ fontSize: '1.25rem' }}>{formatINR(profitSummary.income)}</div></div>
              <div className="summary-box"><div className="text-xs text-muted">કુલ ખર્ચ</div><div className="font-bold text-danger tabular" style={{ fontSize: '1.25rem' }}>{formatINR(profitSummary.exp)}</div></div>
              <div className="summary-box"><div className="text-xs text-muted">ચોખ્ખો નફો</div><div className={`font-bold tabular ${profitSummary.profit >= 0 ? 'text-green' : 'text-danger'}`} style={{ fontSize: '1.25rem' }}>{formatINR(profitSummary.profit)}</div></div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>ખર્ચ કેટેગરી</th><th className="text-right">કુલ રકમ</th></tr></thead>
                <tbody>
                  {expenseByCategory.length === 0 ? <tr><td colSpan={2} className="text-center text-muted" style={{ padding: 18 }}>કોઈ ખર્ચ નથી.</td></tr> :
                    expenseByCategory.map((r) => (
                      <tr key={r.category}>
                        <td className="font-semibold">{r.category}</td>
                        <td className="text-right tabular font-bold text-danger">{formatINR(r.amount)}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
