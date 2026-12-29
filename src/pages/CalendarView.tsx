import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  addDaysISO,
  formatDate,
  getTodayIST,
  GUJARATI_MONTHS,
  GUJARATI_WEEKDAYS_SHORT,
} from '../utils/format';
import { BookingStatusBadge } from '../components/ui/StatusBadge';

type CalMode = 'month' | 'week' | 'day';

interface CalMarker {
  bookingId: string;
  title: string;
  customerName: string;
  kind: 'event' | 'setup' | 'dispatch' | 'return';
  kindLabel: string;
}

export function CalendarView() {
  const { bookings, customers } = useERP();
  const today = getTodayIST();
  const tomorrow = addDaysISO(today, 1);

  const [mode, setMode] = useState<CalMode>('month');
  const [cursorDate, setCursorDate] = useState(today);
  const [selectedDay, setSelectedDay] = useState(today);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  // Build map of date -> markers for event, setup, dispatch, return
  const markersByDate = useMemo(() => {
    const map = new Map<string, CalMarker[]>();
    const push = (date: string, m: CalMarker) => {
      if (!date) return;
      const list = map.get(date) || [];
      list.push(m);
      map.set(date, list);
    };
    for (const b of bookings) {
      if (b.status === 'રદ થયેલ') continue;
      const custName = customerMap.get(b.customerId)?.fullName || '';
      const baseTitle = b.eventName || b.eventType;
      push(b.eventDate, { bookingId: b.id, title: baseTitle, customerName: custName, kind: 'event', kindLabel: 'પ્રસંગ' });
      if (b.setupDate && b.setupDate !== b.eventDate) {
        push(b.setupDate, { bookingId: b.id, title: baseTitle, customerName: custName, kind: 'setup', kindLabel: 'મંડપ ફિટિંગ' });
      }
      if (b.deliveryDate && b.deliveryDate !== b.eventDate) {
        push(b.deliveryDate, { bookingId: b.id, title: baseTitle, customerName: custName, kind: 'dispatch', kindLabel: 'સામાન મોકલવાનો' });
      }
      if (b.returnDate && b.returnDate !== b.eventDate) {
        push(b.returnDate, { bookingId: b.id, title: baseTitle, customerName: custName, kind: 'return', kindLabel: 'સામાન પરત' });
      }
    }
    return map;
  }, [bookings, customerMap]);

  const [curYear, curMonth] = cursorDate.split('-').map(Number);

  const monthCells = useMemo(() => {
    const first = new Date(Date.UTC(curYear, curMonth - 1, 1));
    const startWeekday = first.getUTCDay();
    const startDate = new Date(first);
    startDate.setUTCDate(startDate.getUTCDate() - startWeekday);
    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      cells.push({
        iso: d.toISOString().slice(0, 10),
        day: d.getUTCDate(),
        inMonth: d.getUTCMonth() === curMonth - 1,
      });
    }
    return cells;
  }, [curYear, curMonth]);

  const weekCells = useMemo(() => {
    const [y, m, d] = cursorDate.split('-').map(Number);
    const base = new Date(Date.UTC(y, m - 1, d));
    const start = new Date(base);
    start.setUTCDate(base.getUTCDate() - base.getUTCDay());
    const cells: { iso: string; day: number; weekday: string }[] = [];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(start);
      cur.setUTCDate(start.getUTCDate() + i);
      cells.push({
        iso: cur.toISOString().slice(0, 10),
        day: cur.getUTCDate(),
        weekday: GUJARATI_WEEKDAYS_SHORT[i],
      });
    }
    return cells;
  }, [cursorDate]);

  const navigate = (dir: -1 | 1) => {
    if (mode === 'month') {
      const next = new Date(Date.UTC(curYear, curMonth - 1 + dir, 1));
      setCursorDate(next.toISOString().slice(0, 10));
    } else if (mode === 'week') {
      setCursorDate(addDaysISO(cursorDate, dir * 7));
    } else {
      const next = addDaysISO(cursorDate, dir);
      setCursorDate(next);
      setSelectedDay(next);
    }
  };

  const todayCount = (markersByDate.get(today) || []).filter((m) => m.kind === 'event').length;
  const tomorrowCount = (markersByDate.get(tomorrow) || []).filter((m) => m.kind === 'event').length;
  const selectedMarkers = markersByDate.get(mode === 'day' ? cursorDate : selectedDay) || [];

  return (
    <div>
      {/* Quick strip */}
      <div className="grid-4 mb-4">
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => { setCursorDate(today); setSelectedDay(today); }}>
          <div><div className="kpi-label">આજના પ્રસંગો</div><div className="kpi-value maroon">{todayCount}</div><div className="kpi-sub">{formatDate(today)}</div></div>
        </div>
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => { setCursorDate(tomorrow); setSelectedDay(tomorrow); }}>
          <div><div className="kpi-label">આવતીકાલના પ્રસંગો</div><div className="kpi-value">{tomorrowCount}</div><div className="kpi-sub">{formatDate(tomorrow)}</div></div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">મંડપ લગાવવાના (કુલ)</div>
            <div className="kpi-value">{bookings.filter((b) => b.status !== 'રદ થયેલ' && b.setupDate >= today).length}</div>
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">સામાન પરત લેવાના (કુલ)</div>
            <div className="kpi-value green">{bookings.filter((b) => b.status !== 'રદ થયેલ' && b.returnDate >= today).length}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="flex items-center gap-2">
            <button type="button" className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => navigate(-1)}><ChevronLeft size={18} /></button>
            <h3 className="card-title" style={{ minWidth: 150, justifyContent: 'center' }}>
              <CalendarDays size={18} />
              {mode === 'day' ? formatDate(cursorDate) : `${GUJARATI_MONTHS[curMonth - 1]} ${curYear}`}
            </h3>
            <button type="button" className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => navigate(1)}><ChevronRight size={18} /></button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => { setCursorDate(today); setSelectedDay(today); }}>આજે</button>
          </div>
          <div className="flex gap-2">
            <button type="button" className={`btn btn-sm ${mode === 'day' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('day')}>દૈનિક</button>
            <button type="button" className={`btn btn-sm ${mode === 'week' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('week')}>સાપ્તાહિક</button>
            <button type="button" className={`btn btn-sm ${mode === 'month' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('month')}>માસિક</button>
          </div>
        </div>

        {/* Color Legend */}
        <div className="flex flex-wrap gap-2" style={{ padding: '8px 14px', borderBottom: '1px solid var(--border)', fontSize: '0.78rem' }}>
          <span className="cal-chip event">પ્રસંગ</span>
          <span className="cal-chip setup">મંડપ લગાવવાની તારીખ</span>
          <span className="cal-chip dispatch">સામાન મોકલવાની તારીખ</span>
          <span className="cal-chip return">સામાન પરત લેવાની તારીખ</span>
        </div>

        {mode === 'month' && (
          <div className="cal-grid">
            {GUJARATI_WEEKDAYS_SHORT.map((wd) => (
              <div key={wd} className="cal-day-head">{wd}</div>
            ))}
            {monthCells.map((cell) => {
              const list = markersByDate.get(cell.iso) || [];
              return (
                <div
                  key={cell.iso}
                  className={`cal-cell ${cell.inMonth ? '' : 'other-month'} ${cell.iso === today ? 'today' : ''}`}
                  style={cell.iso === selectedDay ? { outline: '2px solid var(--gold)', outlineOffset: -2 } : undefined}
                  onClick={() => setSelectedDay(cell.iso)}
                >
                  <div className="cal-date-num">{cell.day}</div>
                  {list.slice(0, 3).map((m, i) => (
                    <div key={i} className={`cal-chip ${m.kind}`} title={`${m.kindLabel}: ${m.title}`}>
                      {m.kindLabel}: {m.title}
                    </div>
                  ))}
                  {list.length > 3 && <div className="text-xs text-muted">+{list.length - 3} વધુ</div>}
                </div>
              );
            })}
          </div>
        )}

        {mode === 'week' && (
          <div className="cal-grid">
            {weekCells.map((cell) => {
              const list = markersByDate.get(cell.iso) || [];
              return (
                <div
                  key={cell.iso}
                  className={`cal-cell ${cell.iso === today ? 'today' : ''}`}
                  style={{ minHeight: 190 }}
                  onClick={() => setSelectedDay(cell.iso)}
                >
                  <div className="font-bold text-xs text-maroon mb-2">{cell.weekday} • {formatDate(cell.iso).slice(0, 5)}</div>
                  {list.map((m, i) => (
                    <div key={i} className={`cal-chip ${m.kind}`} style={{ whiteSpace: 'normal' }}>
                      <strong>{m.kindLabel}:</strong> {m.title}
                      <div className="text-xs">{m.customerName}</div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        <div className="card-padded" style={{ borderTop: '1px solid var(--border)' }}>
          <h4 className="font-bold mb-3 text-maroon">
            તારીખ {formatDate(mode === 'day' ? cursorDate : selectedDay)} નું સમયપત્રક ({selectedMarkers.length})
          </h4>
          {selectedMarkers.length === 0 ? (
            <div className="text-muted text-sm">આ તારીખે કોઈ પ્રસંગ કે ડિલિવરી નિર્ધારિત નથી.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {selectedMarkers.map((m, idx) => {
                const booking = bookings.find((b) => b.id === m.bookingId);
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: 'var(--surface-alt)',
                    }}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`cal-chip ${m.kind}`}>{m.kindLabel}</span>
                        <span className="font-bold">{m.title}</span>
                        <span className="text-xs text-muted">({m.bookingId})</span>
                      </div>
                      <div className="text-xs text-muted mt-2">
                        ગ્રાહક: {m.customerName || '—'} {booking?.venue ? `• સ્થળ: ${booking.venue}` : ''}
                      </div>
                    </div>
                    {booking && <BookingStatusBadge status={booking.status} />}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
