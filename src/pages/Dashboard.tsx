import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  CalendarCheck2,
  CalendarClock,
  CalendarHeart,
  CheckCircle2,
  Clock,
  IndianRupee,
  PackageCheck,
  PackageMinus,
  PackageX,
  Phone,
  Plus,
  ReceiptIndianRupee,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useERP } from '../context/ERPContext';
import {
  calculateBookingFinancials,
  computeCustomerLedger,
  computeDashboardMetrics,
} from '../utils/calculations';
import {
  buildTelLink,
  formatDate,
  formatINR,
  formatInt,
  formatMonthLabel,
  getTodayIST,
} from '../utils/format';
import { BookingStatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';

export function Dashboard() {
  const {
    settings,
    customers,
    bookings,
    items,
    deliveries,
    returns,
    payments,
    expenses,
    setActivePage,
  } = useERP();

  const today = getTodayIST();

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        customers,
        bookings,
        items,
        deliveries,
        returns,
        payments,
        expenses,
        today,
      }),
    [customers, bookings, items, deliveries, returns, payments, expenses, today]
  );

  // Build last 6 months income & expense + booking chart data from REAL records
  const monthlyData = useMemo(() => {
    const now = new Date(`${today}T00:00:00Z`);
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      months.push(dt.toISOString().slice(0, 7));
    }

    const map = new Map(
      months.map((m) => [
        m,
        { monthKey: m, label: formatMonthLabel(m).split(' ')[0], income: 0, expense: 0, bookings: 0 },
      ])
    );

    for (const b of bookings) {
      if (b.status === 'રદ થયેલ') continue;
      const key = (b.eventDate || '').slice(0, 7);
      const bucket = map.get(key);
      if (bucket) {
        bucket.bookings += 1;
        if (b.status !== 'પૂછપરછ' && b.status !== 'કોટેશન આપેલ') {
          bucket.income += calculateBookingFinancials(b).finalBill;
        }
      }
    }

    for (const e of expenses) {
      const key = (e.date || '').slice(0, 7);
      const bucket = map.get(key);
      if (bucket) {
        bucket.expense += Number(e.amount) || 0;
      }
    }

    return Array.from(map.values());
  }, [bookings, expenses, today]);

  // Frequently rented items
  const topItems = useMemo(() => {
    const counts = new Map<string, { name: string; count: number; totalQty: number; unit: string }>();
    for (const b of bookings) {
      if (b.status === 'રદ થયેલ') continue;
      for (const line of b.items) {
        const prev = counts.get(line.itemId);
        counts.set(line.itemId, {
          name: line.itemName,
          unit: line.unit,
          count: (prev?.count || 0) + 1,
          totalQty: (prev?.totalQty || 0) + (Number(line.quantity) || 0),
        });
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.totalQty - a.totalQty)
      .slice(0, 6);
  }, [bookings]);

  // Pending payment summaries by customer
  const pendingCustomers = useMemo(() => {
    return customers
      .map((c) => {
        const ledger = computeCustomerLedger(c.id, bookings, payments, returns);
        return { customer: c, outstanding: ledger.totalOutstanding };
      })
      .filter((row) => row.outstanding > 0)
      .sort((a, b) => b.outstanding - a.outstanding)
      .slice(0, 6);
  }, [customers, bookings, payments, returns]);

  // Upcoming events preview
  const upcomingList = useMemo(() => {
    return bookings
      .filter((b) => b.status !== 'રદ થયેલ' && b.eventDate >= today)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
      .slice(0, 5);
  }, [bookings, today]);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const hasChartActivity = monthlyData.some((m) => m.income > 0 || m.expense > 0 || m.bookings > 0);

  return (
    <div>
      {/* Traditional Branded Hero Banner */}
      <section className="hero-card motif-banner">
        <div className="hero-content">
          <div className="hero-mantra">{settings.religiousHeader}</div>
          <h2 className="hero-title">{settings.businessName}</h2>
          <div className="hero-owners">
            <span className="hero-owner-chip">
              <Phone size={13} />
              {settings.owner1Name} —{' '}
              <a href={buildTelLink(settings.owner1Phone)}>{settings.owner1Phone}</a>
            </span>
            <span className="hero-owner-chip">
              <Phone size={13} />
              {settings.owner2Name} —{' '}
              <a href={buildTelLink(settings.owner2Phone)}>{settings.owner2Phone}</a>
            </span>
          </div>
        </div>
        <div className="hero-quick-actions">
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => setActivePage('bookings')}
          >
            <Plus size={18} /> નવું બુકિંગ
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ background: 'rgba(255,249,239,0.14)', color: '#FFF9EF', borderColor: 'rgba(201,162,77,0.45)' }}
            onClick={() => setActivePage('customers')}
          >
            <UserPlus size={17} /> ગ્રાહક ઉમેરો
          </button>
        </div>
      </section>

      {/* Blank opening stock reminder banner if owner hasn't entered quantities yet */}
      {metrics.stockEnteredItemCount === 0 && (
        <div className="alert alert-warning mb-4">
          <AlertTriangle size={19} />
          <div style={{ flex: 1 }}>
            <strong>શરૂઆતની સૂચના:</strong> {items.length} ભાડાની વસ્તુઓની યાદી તૈયાર છે. બધા દર અને ખૂલતો સ્ટોક ખાલી રાખવામાં આવ્યા છે.
            કૃપા કરીને{' '}
            <button
              type="button"
              onClick={() => setActivePage('inventory')}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'inherit',
                fontWeight: 700,
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              ભાડાના સામાનની યાદી
            </button>{' '}
            માં જઈને તમારા પોતાના સ્ટોક અને ભાડાના દર દાખલ કરો.
          </div>
        </div>
      )}

      {/* Section 1: ગ્રાહક અને બુકિંગ સારાંશ (6 metrics) */}
      <h3 className="section-heading">
        <CalendarHeart size={17} /> ગ્રાહક અને પ્રસંગ સારાંશ
      </h3>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">કુલ ગ્રાહકો</div>
            <div className="kpi-value">{formatInt(metrics.totalCustomers)}</div>
          </div>
          <div className="kpi-icon maroon"><Users size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">કુલ બુકિંગ</div>
            <div className="kpi-value">{formatInt(metrics.totalBookings)}</div>
          </div>
          <div className="kpi-icon gold"><CalendarHeart size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">આજના પ્રસંગો</div>
            <div className="kpi-value maroon">{formatInt(metrics.todayEvents)}</div>
            <div className="kpi-sub">{formatDate(today)}</div>
          </div>
          <div className="kpi-icon amber"><CalendarCheck2 size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">આવનારા પ્રસંગો</div>
            <div className="kpi-value">{formatInt(metrics.upcomingEvents)}</div>
          </div>
          <div className="kpi-icon info"><CalendarClock size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">ચાલુ બુકિંગ</div>
            <div className="kpi-value">{formatInt(metrics.ongoingBookings)}</div>
          </div>
          <div className="kpi-icon amber"><Clock size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">પૂર્ણ થયેલા બુકિંગ</div>
            <div className="kpi-value green">{formatInt(metrics.completedBookings)}</div>
          </div>
          <div className="kpi-icon green"><CheckCircle2 size={20} /></div>
        </div>
      </div>

      {/* Section 2: નાણાકીય સ્થિતિ (5 metrics + deposit note) */}
      <h3 className="section-heading">
        <IndianRupee size={17} /> આવક, ખર્ચ અને નફાનો સારાંશ
      </h3>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">કુલ ભાડાની આવક</div>
            <div className="kpi-value maroon">{formatINR(metrics.totalRentalIncome)}</div>
            <div className="kpi-sub">ડિપોઝિટ વગરની રકમ</div>
          </div>
          <div className="kpi-icon maroon"><IndianRupee size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">મળેલ રકમ</div>
            <div className="kpi-value green">{formatINR(metrics.receivedAmount)}</div>
            {metrics.depositHeld > 0 && (
              <div className="kpi-sub">પરતપાત્ર ડિપોઝિટ અલગ: {formatINR(metrics.depositHeld)}</div>
            )}
          </div>
          <div className="kpi-icon green"><Wallet size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">બાકી ઉઘરાણી</div>
            <div className={`kpi-value ${metrics.pendingOutstanding > 0 ? 'amber' : ''}`}>
              {formatINR(metrics.pendingOutstanding)}
            </div>
          </div>
          <div className="kpi-icon amber"><AlertTriangle size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">કુલ ખર્ચ</div>
            <div className="kpi-value danger">{formatINR(metrics.totalExpenses)}</div>
          </div>
          <div className="kpi-icon danger"><ReceiptIndianRupee size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">નફો</div>
            <div className={`kpi-value ${metrics.profit >= 0 ? 'green' : 'danger'}`}>
              {formatINR(metrics.profit)}
            </div>
            <div className="kpi-sub">ભાડાની આવક − કુલ ખર્ચ</div>
          </div>
          <div className={`kpi-icon ${metrics.profit >= 0 ? 'green' : 'danger'}`}>
            <TrendingUp size={20} />
          </div>
        </div>
      </div>

      {/* Section 3: સ્ટોક સ્થિતિ (5 metrics) */}
      <h3 className="section-heading">
        <Boxes size={17} /> સામાન અને સ્ટોક સ્થિતિ
      </h3>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">કુલ સ્ટોક</div>
            <div className="kpi-value">{formatInt(metrics.totalStockUnits)}</div>
            <div className="kpi-sub">{metrics.stockEnteredItemCount} / {items.filter((i) => i.active).length} વસ્તુઓમાં જથ્થો દાખલ</div>
          </div>
          <div className="kpi-icon gold"><Boxes size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">ઉપલબ્ધ સામાન</div>
            <div className="kpi-value green">{formatInt(metrics.availableStockUnits)}</div>
          </div>
          <div className="kpi-icon green"><PackageCheck size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">ભાડે ગયેલો સામાન</div>
            <div className="kpi-value">{formatInt(metrics.rentedOutUnits)}</div>
          </div>
          <div className="kpi-icon info"><PackageMinus size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">પરત આવવાનો બાકી સામાન</div>
            <div className={`kpi-value ${metrics.pendingReturnUnits > 0 ? 'amber' : ''}`}>
              {formatInt(metrics.pendingReturnUnits)}
            </div>
          </div>
          <div className="kpi-icon amber"><Clock size={20} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">નુકસાન થયેલો સામાન</div>
            <div className={`kpi-value ${metrics.damagedUnits > 0 ? 'danger' : ''}`}>
              {formatInt(metrics.damagedUnits)}
            </div>
          </div>
          <div className="kpi-icon danger"><PackageX size={20} /></div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2 mt-4">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <TrendingUp size={18} /> માસિક આવક અને ખર્ચ (છેલ્લા ૬ મહિના)
            </h3>
          </div>
          <div className="card-padded" style={{ height: 290 }}>
            {hasChartActivity ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <Tooltip
                    formatter={(val) => formatINR(Number(val) || 0)}
                    contentStyle={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 8,
                    }}
                  />
                  <Legend />
                  <Bar dataKey="income" name="ભાડાની આવક" fill="#741D35" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="ખર્ચ" fill="#C9A24D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={<TrendingUp size={26} />}
                title="હજી સુધી કોઈ આવક કે ખર્ચ નથી"
                description="બુકિંગ અને ખર્ચ ઉમેરતા જ અહીં માસિક ચાર્ટ આપમેળે દેખાશે."
              />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <CalendarHeart size={18} /> માસિક બુકિંગ સંખ્યા
            </h3>
          </div>
          <div className="card-padded" style={{ height: 290 }}>
            {hasChartActivity ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="bookings" name="બુકિંગ સંખ્યા" fill="#27834D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={<CalendarHeart size={26} />}
                title="હજી સુધી કોઈ બુકિંગ નથી"
                description="નવું બુકિંગ નોંધાવતા જ માસિક બુકિંગ ચાર્ટ અહીં દેખાશે."
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom panels: Upcoming Events, Top Items, Pending Payments */}
      <div className="grid-3 mt-4">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><CalendarClock size={17} /> આવનારા પ્રસંગો</h3>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setActivePage('bookings')}>
              બધા <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="card-padded">
            {upcomingList.length === 0 ? (
              <div className="text-muted text-sm text-center" style={{ padding: '24px 0' }}>
                હાલમાં કોઈ આવનારા પ્રસંગ નથી.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {upcomingList.map((b) => (
                  <div
                    key={b.id}
                    style={{
                      padding: '9px 11px',
                      borderRadius: 9,
                      border: '1px solid var(--border)',
                      background: 'var(--surface-alt)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm">{b.eventName || b.eventType}</span>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <div className="text-xs text-muted mt-2 flex justify-between">
                      <span>{customerMap.get(b.customerId)?.fullName || '—'}</span>
                      <span>{formatDate(b.eventDate)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Boxes size={17} /> સૌથી વધુ ભાડે જતી વસ્તુઓ</h3>
          </div>
          <div className="card-padded">
            {topItems.length === 0 ? (
              <div className="text-muted text-sm text-center" style={{ padding: '24px 0' }}>
                હજી સુધી કોઈ વસ્તુ બુક થઈ નથી.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {topItems.map((it) => (
                  <div key={it.name} className="flex items-center justify-between" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <span className="font-semibold text-sm">{it.name}</span>
                    <span className="badge badge-maroon tabular">
                      {formatInt(it.totalQty)} {it.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Wallet size={17} /> બાકી ઉઘરાણી સારાંશ</h3>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setActivePage('payments')}>
              બધા <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="card-padded">
            {pendingCustomers.length === 0 ? (
              <div className="text-muted text-sm text-center" style={{ padding: '24px 0' }}>
                કોઈ બાકી ઉઘરાણી નથી.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {pendingCustomers.map(({ customer, outstanding }) => (
                  <div key={customer.id} className="flex items-center justify-between gap-2" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ minWidth: 0 }}>
                      <div className="font-semibold text-sm">{customer.fullName}</div>
                      <div className="text-xs text-muted">{customer.mobile}</div>
                    </div>
                    <span className="font-bold text-amber tabular nowrap">{formatINR(outstanding)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
