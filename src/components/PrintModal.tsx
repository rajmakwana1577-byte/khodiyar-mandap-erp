import { Download, Printer, Share2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useERP } from '../context/ERPContext';
import type { PrintTarget } from '../types/erp';
import {
  calculateBookingFinancials,
  computeBookingLedger,
  computeCustomerLedger,
} from '../utils/calculations';
import { formatDate, formatINR, formatInt, getTodayIST } from '../utils/format';

const DOC_TITLES: Record<PrintTarget['type'], string> = {
  quotation: 'ભાડાનું કોટેશન',
  confirmation: 'બુકિંગ કન્ફર્મેશન',
  invoice: 'ભાડાનું બિલ',
  receipt: 'ચુકવણીની રસીદ',
  delivery_challan: 'ડિલિવરી ચલણ (સામાન મોકલવાની પાવતી)',
  return_challan: 'સામાન પરત ચલણ',
  customer_ledger: 'ગ્રાહકનું ખાતું',
  outstanding_report: 'બાકી ઉઘરાણી રિપોર્ટ',
};

export function PrintModal() {
  const {
    printTarget,
    closePrint,
    settings,
    customers,
    bookings,
    deliveries,
    returns,
    payments,
    expenses,
    showToast,
  } = useERP();

  if (!printTarget) return null;

  const title = DOC_TITLES[printTarget.type];
  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const bookingMap = new Map(bookings.map((b) => [b.id, b]));

  const addressLine = [
    settings.address,
    settings.village,
    settings.taluka,
    settings.district,
  ]
    .filter(Boolean)
    .join(', ');

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    const text = `${settings.religiousHeader}\n${settings.businessName}\n${title}\n${settings.owner1Name}: ${settings.owner1Phone} | ${settings.owner2Name}: ${settings.owner2Phone}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
      } catch {
        // user cancelled share
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      showToast('વિગત ક્લિપબોર્ડમાં કોપી થઈ.');
    }
  };

  const handleDownloadHTML = () => {
    const el = document.getElementById('khodiyar-a4-printable');
    if (!el) return;
    const html = `<!doctype html><html lang="gu"><head><meta charset="UTF-8"><title>${title}</title>
<style>
body{font-family:'Noto Sans Gujarati','Shruti','Nirmala UI',sans-serif;margin:0;padding:16px;color:#1F1C1E;background:#fff}
.a4-doc{max-width:210mm;margin:0 auto;font-size:12.5px;line-height:1.5}
.a4-frame{border:2px solid #741D35;padding:14px}
.a4-header{text-align:center;border-bottom:2px solid #C9A24D;padding-bottom:10px;margin-bottom:12px}
.a4-mantra{color:#741D35;font-weight:700;font-size:12px}
.a4-business{color:#501326;font-size:22px;font-weight:700;margin:2px 0}
.a4-doc-badge{display:inline-block;margin-top:8px;background:#741D35;color:#FFF9EF;padding:4px 16px;border-radius:999px;font-weight:700}
.a4-info-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
.a4-info-box{border:1px solid #DFD3BC;padding:8px 10px;border-radius:6px;background:#FFFDF8}
.a4-info-box h4{margin:0 0 4px;color:#741D35;font-size:12px;border-bottom:1px solid #EEE4D2}
.a4-table{width:100%;border-collapse:collapse;margin-bottom:12px;font-size:12px}
.a4-table th{background:#741D35;color:#FFF9EF;padding:6px;border:1px solid #501326;text-align:left}
.a4-table td{padding:5px 6px;border:1px solid #D9CCB5}
.text-right{text-align:right}
.a4-totals{margin-left:auto;width:280px;border:1px solid #C9A24D;padding:8px 10px;background:#FFFBF2}
.a4-total-row{display:flex;justify-content:space-between;padding:2px 0}
.a4-total-row.grand{border-top:1.5px solid #741D35;margin-top:4px;padding-top:4px;font-weight:700;font-size:14px}
.a4-terms{font-size:10.5px;color:#52484C;border-top:1px solid #E5D9C3;padding-top:6px;margin-top:18px;white-space:pre-line}
.a4-signatures{display:grid;grid-template-columns:1fr 1fr;gap:24px;text-align:center;margin-top:34px;font-weight:600}
.a4-sig-line{border-top:1px solid #3D3538;padding-top:5px}
.a4-logo{display:none}
.a4-sig-img{max-height:52px;display:block;margin:0 auto 4px}
</style></head><body>${el.outerHTML}</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${printTarget.type}-${getTodayIST()}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('ડોક્યુમેન્ટ ફાઇલ ડાઉનલોડ થઈ.');
  };

  const renderDocBody = () => {
    // 1. Quotation / Confirmation / Invoice
    if (
      printTarget.type === 'quotation' ||
      printTarget.type === 'confirmation' ||
      printTarget.type === 'invoice'
    ) {
      const booking = bookings.find((b) => b.id === printTarget.bookingId);
      if (!booking) return <p>બુકિંગ મળ્યું નથી.</p>;
      const customer = customerMap.get(booking.customerId);
      const fin = calculateBookingFinancials(booking);
      const ledger = computeBookingLedger(booking, payments, returns, expenses);

      return (
        <>
          <div className="a4-info-grid">
            <div className="a4-info-box">
              <h4>ગ્રાહકની વિગત</h4>
              <div><strong>નામ:</strong> {customer?.fullName || '—'}</div>
              <div><strong>મોબાઇલ:</strong> {customer?.mobile || '—'}</div>
              <div><strong>સરનામું:</strong> {[customer?.address, customer?.village, customer?.taluka, customer?.district].filter(Boolean).join(', ') || '—'}</div>
            </div>
            <div className="a4-info-box">
              <h4>પ્રસંગ અને બુકિંગ વિગત</h4>
              <div><strong>બુકિંગ નં.:</strong> {booking.id} &nbsp;|&nbsp; <strong>સ્થિતિ:</strong> {booking.status}</div>
              <div><strong>પ્રસંગ:</strong> {booking.eventName || booking.eventType} ({booking.eventType})</div>
              <div><strong>તારીખ:</strong> {formatDate(booking.eventDate)}{booking.eventEndDate !== booking.eventDate ? ` થી ${formatDate(booking.eventEndDate)}` : ''}</div>
              <div><strong>સ્થળ:</strong> {[booking.venue, booking.village].filter(Boolean).join(', ') || '—'}</div>
            </div>
          </div>

          <table className="a4-table">
            <thead>
              <tr>
                <th style={{ width: 34 }}>ક્રમ</th>
                <th>વસ્તુની વિગત</th>
                <th className="text-right" style={{ width: 70 }}>જથ્થો</th>
                <th style={{ width: 62 }}>એકમ</th>
                <th style={{ width: 82 }}>પ્રકાર</th>
                <th className="text-right" style={{ width: 46 }}>દિવસ</th>
                <th className="text-right" style={{ width: 80 }}>દર (₹)</th>
                <th className="text-right" style={{ width: 92 }}>રકમ (₹)</th>
              </tr>
            </thead>
            <tbody>
              {booking.items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 14 }}>કોઈ વસ્તુ ઉમેરેલ નથી</td></tr>
              ) : (
                booking.items.map((l, idx) => (
                  <tr key={l.lineId}>
                    <td>{idx + 1}</td>
                    <td>
                      <strong>{l.itemName}</strong>
                      {l.note && <div style={{ fontSize: '10.5px', color: '#665C5F' }}>{l.note}</div>}
                    </td>
                    <td className="text-right">{formatInt(l.quantity)}</td>
                    <td>{l.unit}</td>
                    <td>{l.rentalType}</td>
                    <td className="text-right">{l.rentalType === 'દૈનિક ભાડું' ? l.days : '—'}</td>
                    <td className="text-right">{formatINR(l.rate)}</td>
                    <td className="text-right"><strong>{formatINR(l.lineTotal)}</strong></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="a4-totals">
            <div className="a4-total-row">
              <span>{booking.usePackagePrice ? 'નક્કી કરેલ પેકેજ ભાડું' : 'સામાનનું પેટા-ટોટલ'}</span>
              <span>{formatINR(fin.rentalSubtotal)}</span>
            </div>
            {booking.setupLaborCharge > 0 && <div className="a4-total-row"><span>મંડપ લગાવવાની મજૂરી</span><span>{formatINR(booking.setupLaborCharge)}</span></div>}
            {booking.removalLaborCharge > 0 && <div className="a4-total-row"><span>મંડપ કાઢવાની મજૂરી</span><span>{formatINR(booking.removalLaborCharge)}</span></div>}
            {booking.decorationCharge > 0 && <div className="a4-total-row"><span>ડેકોરેશન ચાર્જ</span><span>{formatINR(booking.decorationCharge)}</span></div>}
            {booking.vehicleCharge > 0 && <div className="a4-total-row"><span>વાહન ભાડું</span><span>{formatINR(booking.vehicleCharge)}</span></div>}
            {booking.deliveryCharge > 0 && <div className="a4-total-row"><span>ડિલિવરી ચાર્જ</span><span>{formatINR(booking.deliveryCharge)}</span></div>}
            {booking.otherCharge > 0 && <div className="a4-total-row"><span>અન્ય ચાર્જ</span><span>{formatINR(booking.otherCharge)}</span></div>}
            {fin.discount > 0 && <div className="a4-total-row"><span>ડિસ્કાઉન્ટ</span><span>-{formatINR(fin.discount)}</span></div>}
            {booking.gstEnabled && <div className="a4-total-row"><span>GST ({booking.gstPercent}%)</span><span>{formatINR(fin.gstAmount)}</span></div>}
            <div className="a4-total-row grand"><span>કુલ ભાડાનું બિલ</span><span>{formatINR(fin.finalBill)}</span></div>
            {fin.refundableDeposit > 0 && <div className="a4-total-row"><span>પરતપાત્ર ડિપોઝિટ (અલગ)</span><span>{formatINR(fin.refundableDeposit)}</span></div>}
            {printTarget.type !== 'quotation' && (
              <>
                <div className="a4-total-row"><span>મળેલ રકમ</span><span>{formatINR(ledger.rentalReceived)}</span></div>
                {ledger.damageChargeTotal > 0 && <div className="a4-total-row"><span>નુકસાન વસૂલાત</span><span>{formatINR(ledger.damageChargeTotal)}</span></div>}
                <div className="a4-total-row" style={{ fontWeight: 700, color: '#B42318' }}><span>બાકી રકમ</span><span>{formatINR(ledger.totalOutstanding)}</span></div>
              </>
            )}
          </div>

          {booking.specialInstructions && (
            <div style={{ marginTop: 10, fontSize: 11.5 }}>
              <strong>વિશેષ સૂચનાઓ:</strong> {booking.specialInstructions}
            </div>
          )}

          <div className="a4-footer">
            <div className="a4-terms" style={{ whiteSpace: 'pre-line' }}>
              <strong>નિયમો અને શરતો:</strong>{'\n'}
              {printTarget.type === 'quotation' ? settings.quotationTerms : settings.invoiceTerms}
            </div>
            <div className="a4-signatures">
              <div><div className="a4-sig-line">ગ્રાહકની સહી</div></div>
              <div><div className="a4-sig-line">{settings.businessName} વતી</div></div>
            </div>
          </div>
        </>
      );
    }

    // 2. Payment Receipt
    if (printTarget.type === 'receipt') {
      const payment = payments.find((p) => p.id === printTarget.paymentId);
      if (!payment) return <p>રસીદ મળી નથી.</p>;
      const customer = customerMap.get(payment.customerId);
      return (
        <>
          <div className="a4-info-grid">
            <div className="a4-info-box">
              <h4>રસીદ વિગત</h4>
              <div><strong>રસીદ નં.:</strong> {payment.receiptNo}</div>
              <div><strong>તારીખ:</strong> {formatDate(payment.date)}</div>
              <div><strong>બુકિંગ ID:</strong> {payment.bookingId || '—'}</div>
            </div>
            <div className="a4-info-box">
              <h4>ગ્રાહક વિગત</h4>
              <div><strong>નામ:</strong> {customer?.fullName || '—'}</div>
              <div><strong>મોબાઇલ:</strong> {customer?.mobile || '—'}</div>
              <div><strong>ગામ / શહેર:</strong> {customer?.village || '—'}</div>
            </div>
          </div>

          <div style={{ border: '1.5px solid #C9A24D', borderRadius: 8, padding: 18, background: '#FFFBF2', margin: '18px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginBottom: 8 }}>
              <span><strong>ચુકવણીનો પ્રકાર:</strong> {payment.paymentType}</span>
              <span><strong>પદ્ધતિ:</strong> {payment.paymentMode}</span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#501326', textAlign: 'center', margin: '14px 0', borderTop: '1px dashed #C9A24D', borderBottom: '1px dashed #C9A24D', padding: '12px 0' }}>
              રકમ: {formatINR(payment.amount)}
            </div>
            {payment.referenceNo && <div><strong>રેફરન્સ નં.:</strong> {payment.referenceNo}</div>}
            {payment.remarks && <div><strong>વિગત / નોંધ:</strong> {payment.remarks}</div>}
          </div>

          <div className="a4-footer">
            <div className="a4-signatures">
              <div><div className="a4-sig-line">ચુકવનારની સહી</div></div>
              <div><div className="a4-sig-line">સ્વીકારનારની સહી ({settings.businessName})</div></div>
            </div>
          </div>
        </>
      );
    }

    // 3. Delivery Challan
    if (printTarget.type === 'delivery_challan') {
      const ch = deliveries.find((d) => d.id === printTarget.deliveryId);
      if (!ch) return <p>ડિલિવરી ચલણ મળ્યું નથી.</p>;
      const customer = customerMap.get(ch.customerId);
      const booking = bookingMap.get(ch.bookingId);
      return (
        <>
          <div className="a4-info-grid">
            <div className="a4-info-box">
              <h4>ગ્રાહક અને સ્થળ</h4>
              <div><strong>ચલણ નં.:</strong> {ch.id} &nbsp;|&nbsp; <strong>બુકિંગ:</strong> {ch.bookingId}</div>
              <div><strong>ગ્રાહક:</strong> {customer?.fullName || '—'} ({customer?.mobile || '—'})</div>
              <div><strong>સ્થળ:</strong> {ch.venue || booking?.venue || '—'}</div>
            </div>
            <div className="a4-info-box">
              <h4>વાહન અને ડિલિવરી વિગત</h4>
              <div><strong>મોકલવાની તારીખ:</strong> {formatDate(ch.dispatchDate)}</div>
              <div><strong>વાહન નંબર:</strong> {ch.vehicleNumber || '—'}</div>
              <div><strong>ડ્રાઈવર:</strong> {ch.driverName || '—'} {ch.driverMobile ? `(${ch.driverMobile})` : ''}</div>
              <div><strong>સ્થિતિ:</strong> {ch.deliveryStatus}</div>
            </div>
          </div>
          <table className="a4-table">
            <thead><tr><th>ક્રમ</th><th>સામાનની વિગત</th><th>એકમ</th><th className="text-right">બુક કરેલ</th><th className="text-right">મોકલેલ જથ્થો</th></tr></thead>
            <tbody>
              {ch.items.map((l, i) => (
                <tr key={l.itemId}>
                  <td>{i + 1}</td>
                  <td><strong>{l.itemName}</strong></td>
                  <td>{l.unit}</td>
                  <td className="text-right">{formatInt(l.orderedQty)}</td>
                  <td className="text-right"><strong>{formatInt(l.dispatchedQty)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
          {ch.notes && <div><strong>નોંધ:</strong> {ch.notes}</div>}
          <div className="a4-footer">
            <div className="a4-signatures">
              <div>
                {ch.customerSignature && <img src={ch.customerSignature} alt="ગ્રાહકની સહી" className="a4-sig-img" />}
                <div className="a4-sig-line">ગ્રાહકની સહી / સ્વીકૃતિ</div>
              </div>
              <div><div className="a4-sig-line">મોકલનારની સહી ({settings.businessName})</div></div>
            </div>
          </div>
        </>
      );
    }

    // 4. Return Challan
    if (printTarget.type === 'return_challan') {
      const ret = returns.find((r) => r.id === printTarget.returnId);
      if (!ret) return <p>પરત ચલણ મળ્યું નથી.</p>;
      const customer = customerMap.get(ret.customerId);
      return (
        <>
          <div className="a4-info-grid">
            <div className="a4-info-box">
              <h4>ચલણ વિગત</h4>
              <div><strong>પરત ચલણ નં.:</strong> {ret.id}</div>
              <div><strong>બુકિંગ:</strong> {ret.bookingId}</div>
              <div><strong>પરત તારીખ:</strong> {formatDate(ret.returnDate)}</div>
            </div>
            <div className="a4-info-box">
              <h4>ગ્રાહક અને તપાસ વિગત</h4>
              <div><strong>ગ્રાહક:</strong> {customer?.fullName || '—'}</div>
              <div><strong>મોબાઇલ:</strong> {customer?.mobile || '—'}</div>
              <div><strong>તપાસ કરનાર:</strong> {ret.inspectorName || '—'}</div>
            </div>
          </div>
          <table className="a4-table">
            <thead>
              <tr>
                <th>ક્રમ</th>
                <th>વસ્તુ</th>
                <th className="text-right">મોકલેલ</th>
                <th className="text-right">સારી હાલત</th>
                <th className="text-right">તૂટેલો</th>
                <th className="text-right">ખોવાયેલ</th>
                <th className="text-right">નુકસાન ચાર્જ</th>
              </tr>
            </thead>
            <tbody>
              {ret.items.map((l, i) => (
                <tr key={l.itemId}>
                  <td>{i + 1}</td>
                  <td><strong>{l.itemName}</strong></td>
                  <td className="text-right">{formatInt(l.dispatchedQty)}</td>
                  <td className="text-right">{formatInt(l.goodQty)}</td>
                  <td className="text-right">{formatInt(l.damagedQty)}</td>
                  <td className="text-right">{formatInt(l.missingQty)}</td>
                  <td className="text-right">{formatINR(l.damageChargeAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="a4-totals">
            <div className="a4-total-row grand"><span>કુલ નુકસાન વસૂલાત</span><span>{formatINR(ret.totalDamageCharge)}</span></div>
          </div>
          {ret.notes && <div style={{ marginTop: 10 }}><strong>નોંધ:</strong> {ret.notes}</div>}
          <div className="a4-footer">
            <div className="a4-signatures">
              <div><div className="a4-sig-line">ગ્રાહકની સહી</div></div>
              <div><div className="a4-sig-line">તપાસ કરનારની સહી</div></div>
            </div>
          </div>
        </>
      );
    }

    // 5. Customer Ledger
    if (printTarget.type === 'customer_ledger') {
      const customer = customerMap.get(printTarget.customerId || '');
      if (!customer) return <p>ગ્રાહક મળ્યો નથી.</p>;
      const ledger = computeCustomerLedger(customer.id, bookings, payments, returns);
      return (
        <>
          <div className="a4-info-grid">
            <div className="a4-info-box">
              <h4>ગ્રાહકની માહિતી</h4>
              <div><strong>નામ:</strong> {customer.fullName} ({customer.id})</div>
              <div><strong>મોબાઇલ:</strong> {customer.mobile}</div>
              <div><strong>સરનામું:</strong> {[customer.address, customer.village, customer.taluka].filter(Boolean).join(', ') || '—'}</div>
            </div>
            <div className="a4-info-box">
              <h4>ખાતાનો સારાંશ (તારીખ: {formatDate(getTodayIST())})</h4>
              <div><strong>કુલ બિલ રકમ:</strong> {formatINR(ledger.totalReceivable)}</div>
              <div><strong>મળેલ રકમ:</strong> {formatINR(ledger.rentalReceived + ledger.damageReceived)}</div>
              <div><strong>જમા ડિપોઝિટ (અલગ):</strong> {formatINR(ledger.depositHeld)}</div>
              <div><strong>બાકી ઉઘરાણી:</strong> <strong style={{ color: '#B42318' }}>{formatINR(ledger.totalOutstanding)}</strong></div>
            </div>
          </div>

          <h4 style={{ color: '#741D35', marginBottom: 4 }}>બુકિંગ ઇતિહાસ</h4>
          <table className="a4-table">
            <thead><tr><th>બુકિંગ ID</th><th>પ્રસંગ</th><th>તારીખ</th><th>સ્થિતિ</th><th className="text-right">રકમ</th></tr></thead>
            <tbody>
              {ledger.bookings.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center' }}>કોઈ બુકિંગ નથી</td></tr>
              ) : (
                ledger.bookings.map((b) => (
                  <tr key={b.id}>
                    <td>{b.id}</td><td>{b.eventName || b.eventType}</td><td>{formatDate(b.eventDate)}</td><td>{b.status}</td>
                    <td className="text-right">{formatINR(b.finalBill)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <h4 style={{ color: '#741D35', marginBottom: 4 }}>ચુકવણી ઇતિહાસ</h4>
          <table className="a4-table">
            <thead><tr><th>રસીદ નં.</th><th>તારીખ</th><th>પ્રકાર</th><th>પદ્ધતિ</th><th className="text-right">રકમ</th></tr></thead>
            <tbody>
              {ledger.payments.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center' }}>કોઈ ચુકવણી નથી</td></tr>
              ) : (
                ledger.payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.receiptNo}</td><td>{formatDate(p.date)}</td><td>{p.paymentType}</td><td>{p.paymentMode}</td>
                    <td className="text-right">{formatINR(p.amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="a4-footer">
            <div className="a4-signatures">
              <div><div className="a4-sig-line">ગ્રાહકની સહી</div></div>
              <div><div className="a4-sig-line">{settings.businessName} વતી</div></div>
            </div>
          </div>
        </>
      );
    }

    // 6. Outstanding Report
    const rows = customers
      .map((c) => ({ c, l: computeCustomerLedger(c.id, bookings, payments, returns) }))
      .filter((r) => r.l.totalOutstanding > 0)
      .sort((a, b) => b.l.totalOutstanding - a.l.totalOutstanding);
    const totalPending = rows.reduce((s, r) => s + r.l.totalOutstanding, 0);

    return (
      <>
        <div style={{ marginBottom: 10, fontSize: 12 }}>
          <strong>રિપોર્ટ તારીખ:</strong> {formatDate(getTodayIST())} &nbsp;|&nbsp;
          <strong>કુલ બાકી ગ્રાહકો:</strong> {rows.length}
        </div>
        <table className="a4-table">
          <thead>
            <tr>
              <th>ક્રમ</th>
              <th>ગ્રાહકનું નામ</th>
              <th>મોબાઇલ</th>
              <th>ગામ</th>
              <th className="text-right">કુલ બિલ</th>
              <th className="text-right">મળેલ</th>
              <th className="text-right">બાકી ઉઘરાણી</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 12 }}>હાલમાં કોઈ બાકી ઉઘરાણી નથી.</td></tr>
            ) : (
              rows.map(({ c, l }, i) => (
                <tr key={c.id}>
                  <td>{i + 1}</td>
                  <td><strong>{c.fullName}</strong></td>
                  <td>{c.mobile}</td>
                  <td>{c.village || '—'}</td>
                  <td className="text-right">{formatINR(l.totalReceivable)}</td>
                  <td className="text-right">{formatINR(l.rentalReceived + l.damageReceived)}</td>
                  <td className="text-right"><strong>{formatINR(l.totalOutstanding)}</strong></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="a4-totals">
          <div className="a4-total-row grand"><span>કુલ બાકી ઉઘરાણી</span><span>{formatINR(totalPending)}</span></div>
        </div>
      </>
    );
  };

  const docNode = (
    <div id="khodiyar-a4-printable" className="a4-doc">
      <div className="a4-frame">
        <div className="a4-header">
          <div className="a4-mantra">{settings.religiousHeader}</div>
          <div className="a4-header-row">
            <img src="./icons/icon-192.png" alt="લોગો" className="a4-logo" />
            <div>
              <div className="a4-business">{settings.businessName}</div>
              <div className="a4-owners">
                {settings.owner1Name}: {settings.owner1Phone} &nbsp;|&nbsp; {settings.owner2Name}: {settings.owner2Phone}
              </div>
              {addressLine && <div className="a4-meta-sub">{addressLine}</div>}
              {(settings.gstin || settings.registrationNo) && (
                <div className="a4-meta-sub">
                  {settings.gstin ? `GSTIN: ${settings.gstin}` : ''}
                  {settings.gstin && settings.registrationNo ? ' | ' : ''}
                  {settings.registrationNo ? `નોંધણી નં.: ${settings.registrationNo}` : ''}
                </div>
              )}
            </div>
          </div>
          <div className="a4-doc-badge">{title}</div>
        </div>
        {renderDocBody()}
      </div>
    </div>
  );

  return (
    <>
      <div className="modal-overlay no-print" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal modal-xl" style={{ maxHeight: '95vh' }}>
          <div className="modal-header">
            <h2 className="modal-title">{title}</h2>
            <div className="flex gap-2 flex-wrap">
              <button type="button" className="btn btn-sm btn-primary" onClick={handlePrint}>
                <Printer size={15} /> પ્રિન્ટ / PDF સેવ કરો
              </button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={handleDownloadHTML}>
                <Download size={15} /> ડાઉનલોડ
              </button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={handleShare}>
                <Share2 size={15} /> શેર
              </button>
              <button type="button" className="icon-btn" style={{ width: 34, height: 34 }} onClick={closePrint}>
                <X size={18} />
              </button>
            </div>
          </div>
          <div className="modal-body" style={{ padding: 12 }}>
            <div className="alert alert-info mb-3" style={{ fontSize: '0.82rem', padding: '8px 12px' }}>
              PDF બનાવવા માટે "પ્રિન્ટ / PDF સેવ કરો" બટન દબાવીને ડેસ્ટિનેશનમાં <strong>"Save as PDF"</strong> પસંદ કરો — આનાથી ગુજરાતી અક્ષરો અને જોડાક્ષરો 100% ચોક્કસ છપાશે.
            </div>
            <div className="print-preview-stage">{docNode}</div>
          </div>
        </div>
      </div>

      {/* Dedicated portal mounted directly on body for clean @media print A4 output */}
      {createPortal(<div className="print-only-portal">{docNode}</div>, document.body)}
    </>
  );
}
