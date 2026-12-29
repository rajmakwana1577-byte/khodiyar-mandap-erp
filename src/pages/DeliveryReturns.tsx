import {
  CheckCircle2,
  PackageCheck,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Truck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  DELIVERY_STATUSES,
  type DeliveryChallan,
  type DeliveryLineItem,
  type DeliveryStatus,
  type ReturnChallan,
  type ReturnLineItem,
} from '../types/erp';
import { formatDate, formatINR, formatInt, getTodayIST, parseNumberOrZero } from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { ImageUploader } from '../components/ui/ImageUploader';
import { Modal } from '../components/ui/Modal';
import { SearchableSelect } from '../components/ui/SearchableSelect';
import { SignaturePad } from '../components/ui/SignaturePad';
import { DeliveryStatusBadge } from '../components/ui/StatusBadge';

export function DeliveryReturns() {
  const {
    bookings,
    customers,
    items,
    deliveries,
    returns,
    saveDelivery,
    removeDelivery,
    saveReturn,
    removeReturn,
    openPrint,
    showToast,
  } = useERP();

  const [tab, setTab] = useState<'delivery' | 'return'>('delivery');
  const [delModalOpen, setDelModalOpen] = useState(false);
  const [retModalOpen, setRetModalOpen] = useState(false);
  const [deleteDel, setDeleteDel] = useState<DeliveryChallan | null>(null);
  const [deleteRet, setDeleteRet] = useState<ReturnChallan | null>(null);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const bookingMap = useMemo(() => new Map(bookings.map((b) => [b.id, b])), [bookings]);

  const bookingOptions = useMemo(
    () =>
      bookings
        .filter((b) => b.status !== 'રદ થયેલ')
        .map((b) => ({
          value: b.id,
          label: `${b.id} — ${customerMap.get(b.customerId)?.fullName || '—'}`,
          subLabel: `${b.eventName || b.eventType} • ${formatDate(b.eventDate)}`,
        })),
    [bookings, customerMap]
  );

  // ---- Delivery Form State ----
  const [delBookingId, setDelBookingId] = useState('');
  const [delVenue, setDelVenue] = useState('');
  const [delVehicleNo, setDelVehicleNo] = useState('');
  const [delDriverName, setDelDriverName] = useState('');
  const [delDriverMobile, setDelDriverMobile] = useState('');
  const [delDate, setDelDate] = useState(getTodayIST());
  const [delStatus, setDelStatus] = useState<DeliveryStatus>('રવાના થવાની બાકી');
  const [delLines, setDelLines] = useState<DeliveryLineItem[]>([]);
  const [delSig, setDelSig] = useState('');
  const [delPhotos, setDelPhotos] = useState<string[]>([]);
  const [delNotes, setDelNotes] = useState('');

  const selectBookingForDelivery = (bookingId: string) => {
    setDelBookingId(bookingId);
    const b = bookingMap.get(bookingId);
    if (!b) {
      setDelLines([]);
      return;
    }
    setDelVenue([b.venue, b.village].filter(Boolean).join(', '));
    setDelDate(b.deliveryDate || getTodayIST());

    // Calculate remaining undispatched quantity per item (supports partial dispatch!)
    const prevDispatched = new Map<string, number>();
    for (const ch of deliveries.filter((d) => d.bookingId === bookingId)) {
      for (const l of ch.items) {
        prevDispatched.set(l.itemId, (prevDispatched.get(l.itemId) || 0) + l.dispatchedQty);
      }
    }

    const lines: DeliveryLineItem[] = b.items.map((line) => {
      const already = prevDispatched.get(line.itemId) || 0;
      const remaining = Math.max(0, line.quantity - already);
      return {
        itemId: line.itemId,
        itemName: line.itemName,
        unit: line.unit,
        orderedQty: line.quantity,
        dispatchedQty: remaining,
      };
    });
    setDelLines(lines);
  };

  const openNewDelivery = () => {
    setDelBookingId('');
    setDelVenue('');
    setDelVehicleNo('');
    setDelDriverName('');
    setDelDriverMobile('');
    setDelDate(getTodayIST());
    setDelStatus('પહોંચી ગયેલ');
    setDelLines([]);
    setDelSig('');
    setDelPhotos([]);
    setDelNotes('');
    setDelModalOpen(true);
  };

  const handleSaveDelivery = async () => {
    if (!delBookingId) {
      showToast('કૃપા કરીને બુકિંગ પસંદ કરો.', 'error');
      return;
    }
    const nonZero = delLines.filter((l) => l.dispatchedQty > 0);
    if (nonZero.length === 0) {
      showToast('ઓછામાં ઓછી એક વસ્તુનો મોકલેલ જથ્થો દાખલ કરો.', 'error');
      return;
    }
    const b = bookingMap.get(delBookingId);
    await saveDelivery({
      bookingId: delBookingId,
      customerId: b?.customerId || '',
      venue: delVenue.trim(),
      vehicleNumber: delVehicleNo.trim(),
      driverName: delDriverName.trim(),
      driverMobile: delDriverMobile.trim(),
      dispatchDate: delDate,
      deliveryStatus: delStatus,
      items: nonZero,
      customerSignature: delSig,
      photos: delPhotos,
      notes: delNotes.trim(),
    });
    showToast('ડિલિવરી ચલણ સાચવાયું અને સ્ટોક અપડેટ થયો.');
    setDelModalOpen(false);
  };

  // ---- Return Form State ----
  const [retBookingId, setRetBookingId] = useState('');
  const [retDate, setRetDate] = useState(getTodayIST());
  const [retInspector, setRetInspector] = useState('');
  const [retLines, setRetLines] = useState<ReturnLineItem[]>([]);
  const [retPhotos, setRetPhotos] = useState<string[]>([]);
  const [retNotes, setRetNotes] = useState('');

  const dispatchedBookingOptions = useMemo(() => {
    const dispatchedIds = new Set(deliveries.map((d) => d.bookingId));
    return bookings
      .filter((b) => dispatchedIds.has(b.id))
      .map((b) => ({
        value: b.id,
        label: `${b.id} — ${customerMap.get(b.customerId)?.fullName || '—'}`,
        subLabel: `${b.eventName || b.eventType} • ${formatDate(b.eventDate)}`,
      }));
  }, [deliveries, bookings, customerMap]);

  const selectBookingForReturn = (bookingId: string) => {
    setRetBookingId(bookingId);
    const totalOut = new Map<string, { name: string; unit: ReturnLineItem['unit']; qty: number }>();
    for (const ch of deliveries.filter((d) => d.bookingId === bookingId)) {
      for (const l of ch.items) {
        const prev = totalOut.get(l.itemId);
        totalOut.set(l.itemId, {
          name: l.itemName,
          unit: l.unit,
          qty: (prev?.qty || 0) + l.dispatchedQty,
        });
      }
    }
    const alreadyProcessed = new Map<string, number>();
    for (const ret of returns.filter((r) => r.bookingId === bookingId)) {
      for (const l of ret.items) {
        alreadyProcessed.set(
          l.itemId,
          (alreadyProcessed.get(l.itemId) || 0) + l.goodQty + l.damagedQty + l.missingQty
        );
      }
    }

    const rows: ReturnLineItem[] = [];
    for (const [itemId, info] of totalOut.entries()) {
      const done = alreadyProcessed.get(itemId) || 0;
      const pending = Math.max(0, info.qty - done);
      if (pending > 0) {
        rows.push({
          itemId,
          itemName: info.name,
          unit: info.unit,
          dispatchedQty: pending,
          goodQty: pending,
          damagedQty: 0,
          missingQty: 0,
          damageChargeAmount: 0,
        });
      }
    }
    setRetLines(rows);
  };

  const updateRetLine = (itemId: string, patch: Partial<ReturnLineItem>) => {
    setRetLines((prev) =>
      prev.map((l) => {
        if (l.itemId !== itemId) return l;
        const next: ReturnLineItem = { ...l, ...patch };
        // Auto-suggest damage recovery charge if item has configured damageCharge
        const master = itemMap.get(itemId);
        if (
          (patch.damagedQty !== undefined || patch.missingQty !== undefined) &&
          master?.damageCharge
        ) {
          next.damageChargeAmount = (next.damagedQty + next.missingQty) * master.damageCharge;
        }
        return next;
      })
    );
  };

  const openNewReturn = () => {
    setRetBookingId('');
    setRetDate(getTodayIST());
    setRetInspector('');
    setRetLines([]);
    setRetPhotos([]);
    setRetNotes('');
    setRetModalOpen(true);
  };

  const handleSaveReturn = async () => {
    if (!retBookingId) {
      showToast('કૃપા કરીને બુકિંગ પસંદ કરો.', 'error');
      return;
    }
    const activeLines = retLines.filter((l) => l.goodQty > 0 || l.damagedQty > 0 || l.missingQty > 0);
    if (activeLines.length === 0) {
      showToast('પરત આવેલ સામાનનો જથ્થો દાખલ કરો.', 'error');
      return;
    }
    for (const l of activeLines) {
      if (l.goodQty + l.damagedQty + l.missingQty > l.dispatchedQty) {
        showToast(
          `"${l.itemName}" માટે કુલ પરત/નુકસાન/ખોવાયેલ જથ્થો બાકી મોકલેલ જથ્થા (${l.dispatchedQty}) કરતાં વધુ છે.`,
          'error'
        );
        return;
      }
    }

    const totalDamageCharge = activeLines.reduce((s, l) => s + (Number(l.damageChargeAmount) || 0), 0);
    const b = bookingMap.get(retBookingId);

    await saveReturn({
      bookingId: retBookingId,
      customerId: b?.customerId || '',
      returnDate: retDate,
      inspectorName: retInspector.trim(),
      items: activeLines,
      totalDamageCharge,
      photos: retPhotos,
      notes: retNotes.trim(),
    });
    showToast('સામાન પરત ચલણ સાચવાયું. માત્ર સારી હાલતનો સામાન જ સ્ટોકમાં પાછો ઉમેરાયો.');
    setRetModalOpen(false);
  };

  const totalDamagePreview = retLines.reduce((s, l) => s + (Number(l.damageChargeAmount) || 0), 0);

  return (
    <div>
      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'delivery' ? 'active' : ''}`} onClick={() => setTab('delivery')}>
          <Truck size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          સામાન મોકલવાની પાવતી ({deliveries.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'return' ? 'active' : ''}`} onClick={() => setTab('return')}>
          <RotateCcw size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          સામાન પરત લેવાની પાવતી ({returns.length})
        </button>
      </div>

      {tab === 'delivery' ? (
        <>
          <div className="toolbar">
            <p className="text-sm text-muted">
              આંશિક (Partial) ડિસ્પેચ, વાહન/ડ્રાઈવર વિગત, ગ્રાહકની સહી અને સામાનના ફોટા સાથે ડિલિવરી ચલણ બનાવો.
            </p>
            <button type="button" className="btn btn-primary" onClick={openNewDelivery}>
              <Plus size={18} /> નવું ડિલિવરી ચલણ
            </button>
          </div>

          {deliveries.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<Truck size={28} />}
                title="કોઈ ડિલિવરી ચલણ નથી"
                description="બુકિંગ કન્ફર્મ થયા પછી સામાન રવાના કરવા માટે ડિલિવરી ચલણ બનાવો."
                action={<button type="button" className="btn btn-primary" onClick={openNewDelivery}><Plus size={17} /> ડિલિવરી ચલણ બનાવો</button>}
              />
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ચલણ ID</th>
                      <th>બુકિંગ</th>
                      <th>ગ્રાહક</th>
                      <th>વાહન / ડ્રાઈવર</th>
                      <th>તારીખ</th>
                      <th>સ્થિતિ</th>
                      <th className="text-right">કુલ વસ્તુઓ</th>
                      <th className="text-center">ક્રિયાઓ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deliveries.map((d) => {
                      const cust = customerMap.get(d.customerId);
                      const qtySum = d.items.reduce((s, l) => s + l.dispatchedQty, 0);
                      return (
                        <tr key={d.id}>
                          <td className="font-bold text-maroon nowrap">{d.id}</td>
                          <td className="nowrap">{d.bookingId}</td>
                          <td>{cust?.fullName || '—'}</td>
                          <td className="text-sm">
                            {d.vehicleNumber || '—'}
                            {d.driverName && <div className="text-xs text-muted">{d.driverName} {d.driverMobile}</div>}
                          </td>
                          <td className="nowrap">{formatDate(d.dispatchDate)}</td>
                          <td><DeliveryStatusBadge status={d.deliveryStatus} /></td>
                          <td className="text-right tabular font-semibold">{d.items.length} ({formatInt(qtySum)})</td>
                          <td>
                            <div className="row-actions" style={{ justifyContent: 'center' }}>
                              <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="ચલણ પ્રિન્ટ" onClick={() => openPrint({ type: 'delivery_challan', deliveryId: d.id })}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} title="ડિલીટ" onClick={() => setDeleteDel(d)}>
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
            <p className="text-sm text-muted">
              આંશિક પરત સપોર્ટ — માત્ર સારી હાલતમાં પરત આવેલો સામાન ઉપલબ્ધ સ્ટોકમાં ઉમેરાશે; તૂટેલો/ખોવાયેલો અલગ નોંધાશે.
            </p>
            <button type="button" className="btn btn-primary" onClick={openNewReturn}>
              <Plus size={18} /> નવું પરત ચલણ
            </button>
          </div>

          {returns.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<PackageCheck size={28} />}
                title="કોઈ પરત ચલણ નથી"
                description="ડિલિવરી ચલણ દ્વારા સામાન મોકલ્યા પછી પરત આવે ત્યારે તેની નોંધ અહીં કરો."
                action={<button type="button" className="btn btn-primary" onClick={openNewReturn}><Plus size={17} /> પરત ચલણ બનાવો</button>}
              />
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>પરત ID</th>
                      <th>બુકિંગ</th>
                      <th>ગ્રાહક</th>
                      <th>પરત તારીખ</th>
                      <th>તપાસ કરનાર</th>
                      <th className="text-right">નુકસાન વસૂલાત</th>
                      <th className="text-center">ક્રિયાઓ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returns.map((r) => (
                      <tr key={r.id}>
                        <td className="font-bold text-maroon nowrap">{r.id}</td>
                        <td className="nowrap">{r.bookingId}</td>
                        <td>{customerMap.get(r.customerId)?.fullName || '—'}</td>
                        <td className="nowrap">{formatDate(r.returnDate)}</td>
                        <td>{r.inspectorName || '—'}</td>
                        <td className={`text-right tabular font-bold ${r.totalDamageCharge > 0 ? 'text-danger' : ''}`}>
                          {formatINR(r.totalDamageCharge)}
                        </td>
                        <td>
                          <div className="row-actions" style={{ justifyContent: 'center' }}>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="પરત ચલણ પ્રિન્ટ" onClick={() => openPrint({ type: 'return_challan', returnId: r.id })}>
                              <Printer size={15} />
                            </button>
                            <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} title="ડિલીટ" onClick={() => setDeleteRet(r)}>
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
      )}

      {/* Delivery Challan Modal */}
      <Modal
        open={delModalOpen}
        onClose={() => setDelModalOpen(false)}
        title="નવું ડિલિવરી ચલણ — સામાન મોકલવાની પાવતી"
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDelModalOpen(false)}>રદ કરો</button>
            <button type="button" className="btn btn-primary" onClick={handleSaveDelivery}>
              <CheckCircle2 size={17} /> ચલણ સાચવો
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group full">
            <label className="form-label">બુકિંગ પસંદ કરો <span className="req">*</span></label>
            <SearchableSelect
              options={bookingOptions}
              value={delBookingId}
              onChange={selectBookingForDelivery}
              placeholder="બુકિંગ શોધો..."
              emptyText="કોઈ સક્રિય બુકિંગ નથી"
            />
          </div>
          <div className="form-group">
            <label className="form-label">મોકલવાની તારીખ</label>
            <input type="date" className="form-control" value={delDate} onChange={(e) => setDelDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">ડિલિવરી સ્થિતિ</label>
            <select className="form-control" value={delStatus} onChange={(e) => setDelStatus(e.target.value as DeliveryStatus)}>
              {DELIVERY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group full">
            <label className="form-label">પ્રસંગનું સ્થળ</label>
            <input type="text" className="form-control" value={delVenue} onChange={(e) => setDelVenue(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">વાહન નંબર</label>
            <input type="text" className="form-control" placeholder="દા.ત. GJ-03-XX-1234" value={delVehicleNo} onChange={(e) => setDelVehicleNo(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">ડ્રાઈવરનું નામ</label>
            <input type="text" className="form-control" value={delDriverName} onChange={(e) => setDelDriverName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">ડ્રાઈવરનો મોબાઇલ</label>
            <input type="tel" maxLength={10} className="form-control" value={delDriverMobile} onChange={(e) => setDelDriverMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} />
          </div>
          <div className="form-group">
            <label className="form-label">નોંધ</label>
            <input type="text" className="form-control" value={delNotes} onChange={(e) => setDelNotes(e.target.value)} />
          </div>
        </div>

        {delLines.length > 0 && (
          <div className="mt-4">
            <h4 className="font-bold mb-2 text-maroon">મોકલવાના સામાનની યાદી</h4>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>વસ્તુ</th>
                    <th className="text-right">બુક કરેલ</th>
                    <th className="text-right">મોકલેલ જથ્થો</th>
                  </tr>
                </thead>
                <tbody>
                  {delLines.map((l) => (
                    <tr key={l.itemId}>
                      <td className="font-semibold">{l.itemName} <span className="text-xs text-muted">({l.unit})</span></td>
                      <td className="text-right tabular">{l.orderedQty}</td>
                      <td className="text-right" style={{ width: 140 }}>
                        <input
                          type="number"
                          min="0"
                          className="form-control"
                          style={{ minHeight: 34, textAlign: 'right' }}
                          value={l.dispatchedQty}
                          onChange={(e) =>
                            setDelLines((prev) =>
                              prev.map((x) =>
                                x.itemId === l.itemId
                                  ? { ...x, dispatchedQty: parseNumberOrZero(e.target.value) }
                                  : x
                              )
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-4">
          <SignaturePad value={delSig} onChange={setDelSig} />
        </div>
        <div className="mt-3">
          <ImageUploader label="સામાનના ફોટા" images={delPhotos} onChange={setDelPhotos} />
        </div>
      </Modal>

      {/* Return Challan Modal */}
      <Modal
        open={retModalOpen}
        onClose={() => setRetModalOpen(false)}
        title="નવું પરત ચલણ — સામાન પરત લેવાની પાવતી"
        size="xl"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setRetModalOpen(false)}>રદ કરો</button>
            <button type="button" className="btn btn-primary" onClick={handleSaveReturn}>
              <CheckCircle2 size={17} /> પરત ચલણ સાચવો
            </button>
          </>
        }
      >
        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">બુકિંગ પસંદ કરો <span className="req">*</span></label>
            <SearchableSelect
              options={dispatchedBookingOptions}
              value={retBookingId}
              onChange={selectBookingForReturn}
              placeholder="મોકલેલ બુકિંગ પસંદ કરો..."
              emptyText="હજી કોઈ સામાન મોકલવામાં આવ્યો નથી"
            />
          </div>
          <div className="form-group">
            <label className="form-label">પરત તારીખ</label>
            <input type="date" className="form-control" value={retDate} onChange={(e) => setRetDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">તપાસ કરનાર વ્યક્તિ</label>
            <input type="text" className="form-control" value={retInspector} onChange={(e) => setRetInspector(e.target.value)} />
          </div>
        </div>

        {retLines.length > 0 && (
          <div className="mt-4">
            <h4 className="font-bold mb-2 text-maroon">પરત તપાસ વિગત</h4>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>વસ્તુ</th>
                    <th className="text-right">બાકી</th>
                    <th className="text-right">સારી હાલત</th>
                    <th className="text-right">તૂટેલો</th>
                    <th className="text-right">ખોવાયેલ</th>
                    <th className="text-right">નુકસાન વસૂલાત (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {retLines.map((l) => (
                    <tr key={l.itemId}>
                      <td className="font-semibold">{l.itemName}</td>
                      <td className="text-right tabular font-bold">{l.dispatchedQty}</td>
                      <td style={{ width: 95 }}>
                        <input type="number" min="0" className="form-control" style={{ minHeight: 34, textAlign: 'right' }} value={l.goodQty} onChange={(e) => updateRetLine(l.itemId, { goodQty: parseNumberOrZero(e.target.value) })} />
                      </td>
                      <td style={{ width: 95 }}>
                        <input type="number" min="0" className="form-control" style={{ minHeight: 34, textAlign: 'right' }} value={l.damagedQty} onChange={(e) => updateRetLine(l.itemId, { damagedQty: parseNumberOrZero(e.target.value) })} />
                      </td>
                      <td style={{ width: 95 }}>
                        <input type="number" min="0" className="form-control" style={{ minHeight: 34, textAlign: 'right' }} value={l.missingQty} onChange={(e) => updateRetLine(l.itemId, { missingQty: parseNumberOrZero(e.target.value) })} />
                      </td>
                      <td style={{ width: 130 }}>
                        <input type="number" min="0" className="form-control" style={{ minHeight: 34, textAlign: 'right' }} value={l.damageChargeAmount || ''} placeholder="0" onChange={(e) => updateRetLine(l.itemId, { damageChargeAmount: parseNumberOrZero(e.target.value) })} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="summary-box mt-3" style={{ maxWidth: 320, marginLeft: 'auto' }}>
              <div className="summary-row total" style={{ borderTop: 'none', marginTop: 0, paddingTop: 0 }}>
                <span>કુલ નુકસાન વસૂલાત</span>
                <span className="tabular">{formatINR(totalDamagePreview)}</span>
              </div>
            </div>
          </div>
        )}

        <div className="form-group mt-3">
          <label className="form-label">નોંધ</label>
          <textarea className="form-control" rows={2} value={retNotes} onChange={(e) => setRetNotes(e.target.value)} />
        </div>
        <div className="mt-3">
          <ImageUploader label="પરત / નુકસાનના ફોટા" images={retPhotos} onChange={setRetPhotos} />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteDel)}
        title="ડિલિવરી ચલણ ડિલીટ કરો"
        message={`ચલણ ${deleteDel?.id} ડિલીટ કરવાની ખાતરી કરો.`}
        onConfirm={async () => {
          if (deleteDel) await removeDelivery(deleteDel.id);
          setDeleteDel(null);
          showToast('ચલણ ડિલીટ થયું.');
        }}
        onCancel={() => setDeleteDel(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteRet)}
        title="પરત ચલણ ડિલીટ કરો"
        message={`પરત ચલણ ${deleteRet?.id} ડિલીટ કરવાની ખાતરી કરો.`}
        onConfirm={async () => {
          if (deleteRet) await removeReturn(deleteRet.id);
          setDeleteRet(null);
          showToast('પરત ચલણ ડિલીટ થયું.');
        }}
        onCancel={() => setDeleteRet(null)}
      />
    </div>
  );
}
