import {
  CheckCircle2,
  ClipboardCheck,
  HardHat,
  Plus,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  ATTENDANCE_STATUSES,
  PAYMENT_MODES,
  type AttendanceStatus,
  type PaymentMode,
  type TransportTrip,
  type Vehicle,
  type Worker,
} from '../types/erp';
import { formatDate, formatINR, getTodayIST, parseNullableNumber, parseNumberOrZero } from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

export function WorkersTransport() {
  const {
    workers,
    attendance,
    workerPayments,
    vehicles,
    trips,
    bookings,
    saveWorker,
    removeWorker,
    saveAttendance,
    removeAttendance,
    saveWorkerPayment,
    removeWorkerPayment,
    saveVehicle,
    removeVehicle,
    saveTrip,
    removeTrip,
    showToast,
  } = useERP();

  const [tab, setTab] = useState<'workers' | 'attendance' | 'vehicles' | 'trips'>('workers');

  // Worker modal state
  const [wrkModal, setWrkModal] = useState(false);
  const [wName, setWName] = useState('');
  const [wMobile, setWMobile] = useState('');
  const [wType, setWType] = useState('');
  const [wWage, setWWage] = useState(''); // blank initially!
  const [wNotes, setWNotes] = useState('');
  const [delWorker, setDelWorker] = useState<Worker | null>(null);

  // Attendance modal state
  const [attModal, setAttModal] = useState(false);
  const [attWorkerId, setAttWorkerId] = useState('');
  const [attDate, setAttDate] = useState(getTodayIST());
  const [attStatus, setAttStatus] = useState<AttendanceStatus>('હાજર');
  const [attBookingId, setAttBookingId] = useState('');
  const [attWage, setAttWage] = useState('');
  const [attNotes, setAttNotes] = useState('');

  // Worker payment modal state
  const [wpModal, setWpModal] = useState(false);
  const [wpWorkerId, setWpWorkerId] = useState('');
  const [wpDate, setWpDate] = useState(getTodayIST());
  const [wpAmount, setWpAmount] = useState('');
  const [wpMode, setWpMode] = useState<PaymentMode>('રોકડ');
  const [wpNotes, setWpNotes] = useState('');

  // Vehicle modal state
  const [vehModal, setVehModal] = useState(false);
  const [vNumber, setVNumber] = useState('');
  const [vType, setVType] = useState('');
  const [vDriver, setVDriver] = useState('');
  const [vMobile, setVMobile] = useState('');
  const [vCharge, setVCharge] = useState(''); // blank initially!
  const [vNotes, setVNotes] = useState('');
  const [delVehicle, setDelVehicle] = useState<Vehicle | null>(null);

  // Trip modal state
  const [tripModal, setTripModal] = useState(false);
  const [tVehicleId, setTVehicleId] = useState('');
  const [tBookingId, setTBookingId] = useState('');
  const [tDate, setTDate] = useState(getTodayIST());
  const [tType, setTType] = useState<TransportTrip['tripType']>('સામાન મોકલવા');
  const [tFrom, setTFrom] = useState('');
  const [tTo, setTTo] = useState('');
  const [tCharge, setTCharge] = useState('');
  const [tDriver, setTDriver] = useState('');
  const [tMobile, setTMobile] = useState('');
  const [tStatus, setTStatus] = useState<TransportTrip['status']>('શેડ્યૂલ કરેલ');
  const [tNotes, setTNotes] = useState('');

  const workerMap = useMemo(() => new Map(workers.map((w) => [w.id, w])), [workers]);
  const vehicleMap = useMemo(() => new Map(vehicles.map((v) => [v.id, v])), [vehicles]);

  const workerStats = useMemo(() => {
    const map = new Map<string, { days: number; earned: number; paid: number; pending: number }>();
    for (const w of workers) {
      const wAtt = attendance.filter((a) => a.workerId === w.id);
      const earned = wAtt.reduce((s, a) => s + (Number(a.wageAmount) || 0), 0);
      const days = wAtt.reduce((s, a) => s + (a.status === 'હાજર' ? 1 : a.status === 'અડધો દિવસ' ? 0.5 : 0), 0);
      const paid = workerPayments
        .filter((p) => p.workerId === w.id)
        .reduce((s, p) => s + (Number(p.amount) || 0), 0);
      map.set(w.id, { days, earned, paid, pending: Math.max(0, earned - paid) });
    }
    return map;
  }, [workers, attendance, workerPayments]);

  const handleSaveWorker = async () => {
    if (!wName.trim()) {
      showToast('કારીગરનું નામ લખો.', 'error');
      return;
    }
    await saveWorker({
      name: wName.trim(),
      mobile: wMobile.trim(),
      workType: wType.trim(),
      dailyWage: parseNullableNumber(wWage),
      notes: wNotes.trim(),
      active: true,
    });
    showToast('કારીગર ઉમેરાયો.');
    setWrkModal(false);
    setWName('');
    setWMobile('');
    setWType('');
    setWWage('');
    setWNotes('');
  };

  const handleSaveAttendance = async () => {
    if (!attWorkerId) {
      showToast('કારીગર પસંદ કરો.', 'error');
      return;
    }
    await saveAttendance({
      workerId: attWorkerId,
      date: attDate,
      status: attStatus,
      bookingId: attBookingId,
      wageAmount: parseNumberOrZero(attWage),
      notes: attNotes.trim(),
    });
    showToast('હાજરી નોંધાઈ.');
    setAttModal(false);
  };

  const handleSaveWorkerPay = async () => {
    const amt = parseNumberOrZero(wpAmount);
    if (!wpWorkerId || amt <= 0) {
      showToast('કારીગર અને માન્ય રકમ દાખલ કરો.', 'error');
      return;
    }
    await saveWorkerPayment({
      workerId: wpWorkerId,
      date: wpDate,
      amount: amt,
      paymentMode: wpMode,
      notes: wpNotes.trim(),
    });
    showToast('મજૂરી ચુકવણી નોંધાઈ.');
    setWpModal(false);
  };

  const handleSaveVehicle = async () => {
    if (!vNumber.trim()) {
      showToast('વાહન નંબર દાખલ કરો.', 'error');
      return;
    }
    await saveVehicle({
      vehicleNumber: vNumber.trim().toUpperCase(),
      vehicleType: vType.trim(),
      driverName: vDriver.trim(),
      driverMobile: vMobile.trim(),
      standardCharge: parseNullableNumber(vCharge),
      notes: vNotes.trim(),
      active: true,
    });
    showToast('વાહન ઉમેરાયું.');
    setVehModal(false);
    setVNumber('');
    setVType('');
    setVDriver('');
    setVMobile('');
    setVCharge('');
    setVNotes('');
  };

  const handleSaveTrip = async () => {
    if (!tVehicleId && !tDriver.trim()) {
      showToast('વાહન પસંદ કરો અથવા ડ્રાઈવરનું નામ લખો.', 'error');
      return;
    }
    await saveTrip({
      vehicleId: tVehicleId,
      bookingId: tBookingId,
      tripDate: tDate,
      tripType: tType,
      fromLocation: tFrom.trim(),
      toLocation: tTo.trim(),
      charge: parseNumberOrZero(tCharge),
      driverName: tDriver.trim(),
      driverMobile: tMobile.trim(),
      status: tStatus,
      notes: tNotes.trim(),
    });
    showToast('ડિલિવરી / ફેરો શેડ્યૂલ થયો.');
    setTripModal(false);
  };

  return (
    <div>
      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'workers' ? 'active' : ''}`} onClick={() => setTab('workers')}>
          <HardHat size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          કારીગરો ({workers.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'attendance' ? 'active' : ''}`} onClick={() => setTab('attendance')}>
          <ClipboardCheck size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          હાજરી અને મજૂરી ({attendance.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'vehicles' ? 'active' : ''}`} onClick={() => setTab('vehicles')}>
          <Truck size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          વાહનો ({vehicles.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'trips' ? 'active' : ''}`} onClick={() => setTab('trips')}>
          ડિલિવરી ફેરા ({trips.length})
        </button>
      </div>

      {tab === 'workers' && (
        <>
          <div className="toolbar">
            <span className="text-sm text-muted">નવા કારીગરના રોજની મજૂરીના દર શરૂઆતમાં ખાલી રાખ્યા છે — જાતે દાખલ કરો.</span>
            <div className="flex gap-2 flex-wrap">
              <button type="button" className="btn btn-secondary" onClick={() => { setWpDate(getTodayIST()); setWpAmount(''); setWpNotes(''); setWpModal(true); }}>
                <Wallet size={16} /> મજૂરી ચૂકવો
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setWrkModal(true)}>
                <Plus size={18} /> કારીગર ઉમેરો
              </button>
            </div>
          </div>

          {workers.length === 0 ? (
            <div className="card">
              <EmptyState icon={<HardHat size={28} />} title="કોઈ કારીગર નોંધાયેલ નથી" description="કાયમી અને છૂટક મજૂરોની વિગત, હાજરી અને ચૂકવેલ મજૂરી અહીં સાચવો." />
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>નામ</th>
                      <th>મોબાઇલ</th>
                      <th>કામનો પ્રકાર</th>
                      <th className="text-right">રોજની મજૂરી</th>
                      <th className="text-right">હાજર દિવસ</th>
                      <th className="text-right">ચૂકવેલ</th>
                      <th className="text-right">બાકી મજૂરી</th>
                      <th className="text-center">ક્રિયા</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workers.map((w) => {
                      const st = workerStats.get(w.id)!;
                      return (
                        <tr key={w.id}>
                          <td>
                            <div className="font-bold">{w.name}</div>
                            <div className="text-xs text-muted">{w.id}</div>
                          </td>
                          <td className="tabular nowrap">{w.mobile || '—'}</td>
                          <td>{w.workType || '—'}</td>
                          <td className="text-right tabular">{formatINR(w.dailyWage)}</td>
                          <td className="text-right tabular">{st.days}</td>
                          <td className="text-right tabular text-green">{formatINR(st.paid)}</td>
                          <td className={`text-right tabular font-bold ${st.pending > 0 ? 'text-amber' : ''}`}>{formatINR(st.pending)}</td>
                          <td className="text-center">
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} onClick={() => setDelWorker(w)}>
                              <Trash2 size={15} />
                            </button>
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

      {tab === 'attendance' && (
        <>
          <div className="toolbar">
            <span className="text-sm text-muted">દૈનિક હાજરી અને મજૂરી ચુકવણીનો સંપૂર્ણ ઇતિહાસ</span>
            <button type="button" className="btn btn-primary" onClick={() => { setAttDate(getTodayIST()); setAttWage(''); setAttNotes(''); setAttModal(true); }}>
              <Plus size={18} /> હાજરી નોંધો
            </button>
          </div>
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><h3 className="card-title">હાજરી નોંધ</h3></div>
              {attendance.length === 0 ? (
                <div className="card-padded text-muted text-sm text-center">કોઈ હાજરી નોંધાયેલ નથી.</div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>તારીખ</th><th>કારીગર</th><th>સ્થિતિ</th><th className="text-right">મજૂરી</th><th></th></tr></thead>
                    <tbody>
                      {attendance.map((a) => (
                        <tr key={a.id}>
                          <td className="nowrap">{formatDate(a.date)}</td>
                          <td>{workerMap.get(a.workerId)?.name || '—'}{a.bookingId ? <div className="text-xs text-muted">{a.bookingId}</div> : null}</td>
                          <td><span className={`badge ${a.status === 'હાજર' ? 'badge-green' : a.status === 'અડધો દિવસ' ? 'badge-amber' : 'badge-danger'}`}>{a.status}</span></td>
                          <td className="text-right tabular font-semibold">{formatINR(a.wageAmount)}</td>
                          <td><button type="button" className="icon-btn" style={{ width: 28, height: 28, color: 'var(--danger)' }} onClick={() => removeAttendance(a.id)}><Trash2 size={13} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header"><h3 className="card-title">ચૂકવેલ મજૂરી ઇતિહાસ</h3></div>
              {workerPayments.length === 0 ? (
                <div className="card-padded text-muted text-sm text-center">કોઈ મજૂરી ચુકવણી નથી.</div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>તારીખ</th><th>કારીગર</th><th>પદ્ધતિ</th><th className="text-right">રકમ</th><th></th></tr></thead>
                    <tbody>
                      {workerPayments.map((p) => (
                        <tr key={p.id}>
                          <td className="nowrap">{formatDate(p.date)}</td>
                          <td>{workerMap.get(p.workerId)?.name || '—'}</td>
                          <td>{p.paymentMode}</td>
                          <td className="text-right tabular font-bold text-green">{formatINR(p.amount)}</td>
                          <td><button type="button" className="icon-btn" style={{ width: 28, height: 28, color: 'var(--danger)' }} onClick={() => removeWorkerPayment(p.id)}><Trash2 size={13} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {tab === 'vehicles' && (
        <>
          <div className="toolbar">
            <span className="text-sm text-muted">વાહનો અને ડ્રાઈવરની માહિતી</span>
            <button type="button" className="btn btn-primary" onClick={() => setVehModal(true)}>
              <Plus size={18} /> વાહન ઉમેરો
            </button>
          </div>
          {vehicles.length === 0 ? (
            <div className="card">
              <EmptyState icon={<Truck size={28} />} title="કોઈ વાહન ઉમેરાયું નથી" description="ટેમ્પો, ટ્રક કે ટ્રેક્ટરની વિગતો અને ડ્રાઈવર નંબર અહીં ઉમેરો." />
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>વાહન નંબર</th><th>પ્રકાર</th><th>ડ્રાઈવર</th><th>મોબાઇલ</th><th className="text-right">સામાન્ય ભાડું</th><th className="text-center">ક્રિયા</th></tr></thead>
                  <tbody>
                    {vehicles.map((v) => (
                      <tr key={v.id}>
                        <td className="font-bold text-maroon nowrap">{v.vehicleNumber}</td>
                        <td>{v.vehicleType || '—'}</td>
                        <td>{v.driverName || '—'}</td>
                        <td className="tabular nowrap">{v.driverMobile || '—'}</td>
                        <td className="text-right tabular">{formatINR(v.standardCharge)}</td>
                        <td className="text-center">
                          <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} onClick={() => setDelVehicle(v)}><Trash2 size={15} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'trips' && (
        <>
          <div className="toolbar">
            <span className="text-sm text-muted">બુકિંગ પ્રમાણે ડિલિવરી અને ફેરા શેડ્યૂલ</span>
            <button type="button" className="btn btn-primary" onClick={() => { setTDate(getTodayIST()); setTCharge(''); setTNotes(''); setTripModal(true); }}>
              <Plus size={18} /> નવો ફેરો ઉમેરો
            </button>
          </div>
          {trips.length === 0 ? (
            <div className="card">
              <EmptyState icon={<Truck size={28} />} title="કોઈ ફેરો શેડ્યૂલ નથી" description="સામાન મોકલવા કે પરત લાવવાના ફેરાનું આયોજન અહીં કરો." />
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>તારીખ</th><th>પ્રકાર</th><th>વાહન / ડ્રાઈવર</th><th>બુકિંગ</th><th>સ્થળ</th><th className="text-right">ભાડું</th><th>સ્થિતિ</th><th></th></tr></thead>
                  <tbody>
                    {trips.map((t) => (
                      <tr key={t.id}>
                        <td className="nowrap">{formatDate(t.tripDate)}</td>
                        <td>{t.tripType}</td>
                        <td>{vehicleMap.get(t.vehicleId)?.vehicleNumber || t.driverName || '—'}</td>
                        <td className="nowrap">{t.bookingId || '—'}</td>
                        <td>{t.fromLocation} → {t.toLocation}</td>
                        <td className="text-right tabular font-semibold">{formatINR(t.charge)}</td>
                        <td><span className="badge badge-gold">{t.status}</span></td>
                        <td><button type="button" className="icon-btn" style={{ width: 28, height: 28, color: 'var(--danger)' }} onClick={() => removeTrip(t.id)}><Trash2 size={14} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Worker Modal */}
      <Modal open={wrkModal} onClose={() => setWrkModal(false)} title="નવો કારીગર ઉમેરો" footer={<><button type="button" className="btn btn-secondary" onClick={() => setWrkModal(false)}>રદ કરો</button><button type="button" className="btn btn-primary" onClick={handleSaveWorker}><CheckCircle2 size={16} /> સાચવો</button></>}>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">નામ <span className="req">*</span></label><input type="text" className="form-control" value={wName} onChange={(e) => setWName(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">મોબાઇલ</label><input type="tel" maxLength={10} className="form-control" value={wMobile} onChange={(e) => setWMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} /></div>
          <div className="form-group"><label className="form-label">કામનો પ્રકાર</label><input type="text" className="form-control" placeholder="દા.ત. મંડપ ફિટિંગ / લાઈટિંગ" value={wType} onChange={(e) => setWType(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">રોજની મજૂરી (₹)</label><input type="number" min="0" className="form-control" placeholder="ખાલી / જાતે દાખલ કરો" value={wWage} onChange={(e) => setWWage(e.target.value)} /></div>
          <div className="form-group full"><label className="form-label">નોંધ</label><input type="text" className="form-control" value={wNotes} onChange={(e) => setWNotes(e.target.value)} /></div>
        </div>
      </Modal>

      {/* Attendance Modal */}
      <Modal open={attModal} onClose={() => setAttModal(false)} title="હાજરી નોંધો" footer={<><button type="button" className="btn btn-secondary" onClick={() => setAttModal(false)}>રદ કરો</button><button type="button" className="btn btn-primary" onClick={handleSaveAttendance}>સાચવો</button></>}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">કારીગર <span className="req">*</span></label>
            <select className="form-control" value={attWorkerId} onChange={(e) => {
              const id = e.target.value;
              setAttWorkerId(id);
              const w = workerMap.get(id);
              if (w?.dailyWage !== null && w?.dailyWage !== undefined) setAttWage(String(w.dailyWage));
            }}>
              <option value="">પસંદ કરો...</option>
              {workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">તારીખ</label><input type="date" className="form-control" value={attDate} onChange={(e) => setAttDate(e.target.value)} /></div>
          <div className="form-group">
            <label className="form-label">હાજરી સ્થિતિ</label>
            <select className="form-control" value={attStatus} onChange={(e) => {
              const st = e.target.value as AttendanceStatus;
              setAttStatus(st);
              const w = workerMap.get(attWorkerId);
              if (st === 'ગેરહાજર') setAttWage('0');
              else if (st === 'અડધો દિવસ' && w?.dailyWage) setAttWage(String(w.dailyWage / 2));
              else if (st === 'હાજર' && w?.dailyWage) setAttWage(String(w.dailyWage));
            }}>
              {ATTENDANCE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">આ દિવસની મજૂરી (₹)</label><input type="number" min="0" className="form-control" value={attWage} onChange={(e) => setAttWage(e.target.value)} /></div>
          <div className="form-group">
            <label className="form-label">સંબંધિત પ્રસંગ</label>
            <select className="form-control" value={attBookingId} onChange={(e) => setAttBookingId(e.target.value)}>
              <option value="">કોઈ નહીં</option>
              {bookings.map((b) => <option key={b.id} value={b.id}>{b.id} — {b.eventName || b.eventType}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">નોંધ</label><input type="text" className="form-control" value={attNotes} onChange={(e) => setAttNotes(e.target.value)} /></div>
        </div>
      </Modal>

      {/* Worker Payment Modal */}
      <Modal open={wpModal} onClose={() => setWpModal(false)} title="મજૂરી ચૂકવો" footer={<><button type="button" className="btn btn-secondary" onClick={() => setWpModal(false)}>રદ કરો</button><button type="button" className="btn btn-primary" onClick={handleSaveWorkerPay}>સાચવો</button></>}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">કારીગર <span className="req">*</span></label>
            <select className="form-control" value={wpWorkerId} onChange={(e) => setWpWorkerId(e.target.value)}>
              <option value="">પસંદ કરો...</option>
              {workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">તારીખ</label><input type="date" className="form-control" value={wpDate} onChange={(e) => setWpDate(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">રકમ (₹) <span className="req">*</span></label><input type="number" min="0" className="form-control" value={wpAmount} onChange={(e) => setWpAmount(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">ચુકવણી પદ્ધતિ</label><select className="form-control" value={wpMode} onChange={(e) => setWpMode(e.target.value as PaymentMode)}>{PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}</select></div>
          <div className="form-group full"><label className="form-label">નોંધ</label><input type="text" className="form-control" value={wpNotes} onChange={(e) => setWpNotes(e.target.value)} /></div>
        </div>
      </Modal>

      {/* Vehicle Modal */}
      <Modal open={vehModal} onClose={() => setVehModal(false)} title="નવું વાહન ઉમેરો" footer={<><button type="button" className="btn btn-secondary" onClick={() => setVehModal(false)}>રદ કરો</button><button type="button" className="btn btn-primary" onClick={handleSaveVehicle}>સાચવો</button></>}>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">વાહન નંબર <span className="req">*</span></label><input type="text" className="form-control" placeholder="GJ-03-XX-1234" value={vNumber} onChange={(e) => setVNumber(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">વાહનનો પ્રકાર</label><input type="text" className="form-control" placeholder="ટેમ્પો / ટ્રેક્ટર / બોલેરો" value={vType} onChange={(e) => setVType(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">ડ્રાઈવરનું નામ</label><input type="text" className="form-control" value={vDriver} onChange={(e) => setVDriver(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">ડ્રાઈવર મોબાઇલ</label><input type="tel" maxLength={10} className="form-control" value={vMobile} onChange={(e) => setVMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} /></div>
          <div className="form-group"><label className="form-label">સામાન્ય ભાડું (₹)</label><input type="number" min="0" className="form-control" placeholder="ખાલી / જાતે દાખલ કરો" value={vCharge} onChange={(e) => setVCharge(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">નોંધ</label><input type="text" className="form-control" value={vNotes} onChange={(e) => setVNotes(e.target.value)} /></div>
        </div>
      </Modal>

      {/* Trip Modal */}
      <Modal open={tripModal} onClose={() => setTripModal(false)} title="ડિલિવરી ફેરો શેડ્યૂલ કરો" footer={<><button type="button" className="btn btn-secondary" onClick={() => setTripModal(false)}>રદ કરો</button><button type="button" className="btn btn-primary" onClick={handleSaveTrip}>સાચવો</button></>}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">વાહન</label>
            <select className="form-control" value={tVehicleId} onChange={(e) => {
              const id = e.target.value;
              setTVehicleId(id);
              const v = vehicleMap.get(id);
              if (v) {
                setTDriver(v.driverName);
                setTMobile(v.driverMobile);
                if (v.standardCharge !== null) setTCharge(String(v.standardCharge));
              }
            }}>
              <option value="">પસંદ કરો...</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleNumber} ({v.vehicleType})</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">તારીખ</label><input type="date" className="form-control" value={tDate} onChange={(e) => setTDate(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">ફેરાનો પ્રકાર</label><select className="form-control" value={tType} onChange={(e) => setTType(e.target.value as TransportTrip['tripType'])}><option value="સામાન મોકલવા">સામાન મોકલવા</option><option value="સામાન પરત લાવવા">સામાન પરત લાવવા</option><option value="અન્ય ફેરો">અન્ય ફેરો</option></select></div>
          <div className="form-group"><label className="form-label">બુકિંગ</label><select className="form-control" value={tBookingId} onChange={(e) => setTBookingId(e.target.value)}><option value="">કોઈ નહીં</option>{bookings.map((b) => <option key={b.id} value={b.id}>{b.id}</option>)}</select></div>
          <div className="form-group"><label className="form-label">ક્યાંથી</label><input type="text" className="form-control" value={tFrom} onChange={(e) => setTFrom(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">ક્યાં સુધી</label><input type="text" className="form-control" value={tTo} onChange={(e) => setTTo(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">ડ્રાઈવર</label><input type="text" className="form-control" value={tDriver} onChange={(e) => setTDriver(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">ટ્રાન્સપોર્ટ ભાડું (₹)</label><input type="number" min="0" className="form-control" value={tCharge} onChange={(e) => setTCharge(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">સ્થિતિ</label><select className="form-control" value={tStatus} onChange={(e) => setTStatus(e.target.value as TransportTrip['status'])}><option value="શેડ્યૂલ કરેલ">શેડ્યૂલ કરેલ</option><option value="ચાલુ">ચાલુ</option><option value="પૂર્ણ">પૂર્ણ</option><option value="રદ">રદ</option></select></div>
          <div className="form-group"><label className="form-label">નોંધ</label><input type="text" className="form-control" value={tNotes} onChange={(e) => setTNotes(e.target.value)} /></div>
        </div>
      </Modal>

      <ConfirmDialog open={Boolean(delWorker)} title="કારીગર ડિલીટ કરો" message={`"${delWorker?.name}" ને ડિલીટ કરવું છે?`} onConfirm={async () => { if (!delWorker) return; const r = await removeWorker(delWorker.id); showToast(r.ok ? 'કારીગર ડિલીટ થયો.' : (r.error || 'ભૂલ'), r.ok ? 'success' : 'error'); setDelWorker(null); }} onCancel={() => setDelWorker(null)} />
      <ConfirmDialog open={Boolean(delVehicle)} title="વાહન ડિલીટ કરો" message={`"${delVehicle?.vehicleNumber}" ને ડિલીટ કરવું છે?`} onConfirm={async () => { if (!delVehicle) return; const r = await removeVehicle(delVehicle.id); showToast(r.ok ? 'વાહન ડિલીટ થયું.' : (r.error || 'ભૂલ'), r.ok ? 'success' : 'error'); setDelVehicle(null); }} onCancel={() => setDelVehicle(null)} />
    </div>
  );
}
