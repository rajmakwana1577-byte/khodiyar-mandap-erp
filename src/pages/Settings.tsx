import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Moon,
  RefreshCcw,
  Save,
  ShieldAlert,
  Sun,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  downloadJSONBackup,
  resetBusinessDatabase,
  restoreFromBackupPayload,
  validateBackupJSON,
  type BackupPayload,
} from '../db/backup';
import type { BusinessSettings } from '../types/erp';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { formatDate } from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function Settings() {
  const { settings, saveSettings, refreshAll, showToast, toggleTheme } = useERP();
  const { isInstalled, promptInstall } = usePWAInstall();
  const [form, setForm] = useState<BusinessSettings>({ ...settings });
  const [pendingRestore, setPendingRestore] = useState<BackupPayload | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    await saveSettings(form);
    showToast('વ્યવસાયની વિગતો અને સેટિંગ્સ સાચવાયા.');
  };

  const handleBackup = async () => {
    setBusy(true);
    try {
      const payload = await downloadJSONBackup();
      showToast(
        `સંપૂર્ણ બેકઅપ ડાઉનલોડ થયો (ગ્રાહકો: ${payload.counts.customers}, બુકિંગ: ${payload.counts.bookings}, વસ્તુઓ: ${payload.counts.items}).`
      );
    } catch {
      showToast('બેકઅપ બનાવવામાં ભૂલ થઈ.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validation = validateBackupJSON(text);
      if (!validation.valid || !validation.payload) {
        showToast(validation.error || 'અમાન્ય બેકઅપ ફાઇલ.', 'error');
        return;
      }
      setPendingRestore(validation.payload);
    } catch {
      showToast('ફાઇલ વાંચવામાં ભૂલ થઈ.', 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const confirmRestore = async () => {
    if (!pendingRestore) return;
    setBusy(true);
    try {
      await restoreFromBackupPayload(pendingRestore);
      await refreshAll();
      setForm({ ...pendingRestore.data.settings });
      showToast('બેકઅપ સફળતાપૂર્વક રિસ્ટોર થયો!');
    } catch {
      showToast('રિસ્ટોર કરવામાં ભૂલ થઈ.', 'error');
    } finally {
      setBusy(false);
      setPendingRestore(null);
    }
  };

  const confirmReset = async () => {
    setBusy(true);
    try {
      await resetBusinessDatabase();
      await refreshAll();
      showToast('બધા વ્યવહારો સાફ થયા અને ૯૨ વસ્તુઓની ખાલી યાદી ફરી લોડ થઈ.');
    } finally {
      setBusy(false);
      setResetOpen(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Local-Only Storage Disclosure */}
      <div className="alert alert-warning">
        <ShieldAlert size={20} />
        <div>
          <strong>મહત્વની ગોપનીયતા અને સ્ટોરેજ સૂચના:</strong> તમારા બધા ગ્રાહકો, બુકિંગ, બિલ અને ફોટા ફક્ત આ જ ડિવાઇસના બ્રાઉઝરમાં (IndexedDB)
          <strong> લોકલ રીતે સંગ્રહિત</strong> થાય છે. કોઈ પણ ડેટા પબ્લિક GitHub રિપોઝિટરી કે બહારના સર્વર પર અપલોડ થતો નથી.
          <div className="mt-2">
            નોંધ: લોકલ સ્ટોરેજ અલગ-અલગ ફોન/કોમ્પ્યુટર વચ્ચે <strong>આપમેળે સિંક થતું નથી</strong>. નિયમિત રીતે નીચેથી <strong>સંપૂર્ણ JSON બેકઅપ</strong> ડાઉનલોડ કરીને સુરક્ષિત રાખો.
            (ભવિષ્યમાં સુરક્ષિત ક્લાઉડ સિંક ઉમેરવા માટે આર્કિટેક્ચર તૈયાર રાખવામાં આવ્યું છે.)
          </div>
        </div>
      </div>

      {/* Business Identity & Editable Blank Details */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">વ્યવસાયની ઓળખ અને બિલિંગ વિગતો</h3>
          <button type="button" className="btn btn-sm btn-secondary" onClick={toggleTheme}>
            {settings.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {settings.theme === 'dark' ? 'લાઇટ મોડ' : 'ડાર્ક મોડ'}
          </button>
        </div>
        <div className="card-padded">
          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">ધાર્મિક હેડર</label>
              <input type="text" className="form-control" value={form.religiousHeader} onChange={(e) => setForm({ ...form, religiousHeader: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">વ્યવસાયનું નામ</label>
              <input type="text" className="form-control" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label">માલિક ૧ નું નામ</label>
              <input type="text" className="form-control" value={form.owner1Name} onChange={(e) => setForm({ ...form, owner1Name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">માલિક ૧ નો મોબાઇલ</label>
              <input type="text" className="form-control" value={form.owner1Phone} onChange={(e) => setForm({ ...form, owner1Phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">GSTIN (લાગુ હોય તો જ લખો)</label>
              <input type="text" className="form-control" placeholder="ખાલી" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label">માલિક ૨ નું નામ</label>
              <input type="text" className="form-control" value={form.owner2Name} onChange={(e) => setForm({ ...form, owner2Name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">માલિક ૨ નો મોબાઇલ</label>
              <input type="text" className="form-control" value={form.owner2Phone} onChange={(e) => setForm({ ...form, owner2Phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">નોંધણી નંબર (મરજિયાત)</label>
              <input type="text" className="form-control" placeholder="ખાલી" value={form.registrationNo} onChange={(e) => setForm({ ...form, registrationNo: e.target.value })} />
            </div>

            <div className="form-group full">
              <label className="form-label">વ્યવસાયનું સરનામું (મરજિયાત)</label>
              <input type="text" className="form-control" placeholder="ખાલી — બિલમાં દર્શાવવું હોય તો લખો" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label">ગામ / શહેર</label>
              <input type="text" className="form-control" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">તાલુકો</label>
              <input type="text" className="form-control" value={form.taluka} onChange={(e) => setForm({ ...form, taluka: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">જિલ્લો</label>
              <input type="text" className="form-control" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label">UPI ID (મરજિયાત)</label>
              <input type="text" className="form-control" placeholder="ખાલી" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">ડિફોલ્ટ GST દર (%)</label>
              <input type="number" min="0" max="100" className="form-control" value={form.defaultGstPercent} onChange={(e) => setForm({ ...form, defaultGstPercent: Number(e.target.value) || 0 })} />
            </div>
            <div className="form-group" style={{ justifyContent: 'center' }}>
              <label className="checkbox-row">
                <input type="checkbox" checked={form.defaultGstEnabled} onChange={(e) => setForm({ ...form, defaultGstEnabled: e.target.checked })} />
                નવા બુકિંગમાં GST ચાલુ રાખો
              </label>
            </div>

            <div className="form-group full">
              <label className="form-label">કોટેશનના નિયમો અને શરતો</label>
              <textarea className="form-control" rows={3} value={form.quotationTerms} onChange={(e) => setForm({ ...form, quotationTerms: e.target.value })} />
            </div>
            <div className="form-group full">
              <label className="form-label">બિલના નિયમો અને શરતો</label>
              <textarea className="form-control" rows={3} value={form.invoiceTerms} onChange={(e) => setForm({ ...form, invoiceTerms: e.target.value })} />
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center flex-wrap gap-2">
            <span className="text-xs text-muted">છેલ્લે અપડેટ: {formatDate(settings.updatedAt)}</span>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              <Save size={17} /> સેટિંગ્સ સાચવો
            </button>
          </div>
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title"><Database size={18} /> સંપૂર્ણ બેકઅપ અને રિસ્ટોર (JSON)</h3>
        </div>
        <div className="card-padded">
          <p className="text-sm text-muted mb-4">
            બેકઅપ ફાઇલમાં બધા ગ્રાહકો, ૯૨+ સામાનની યાદી, બુકિંગ, ચલણ, ચુકવણી, ખર્ચ, કારીગરો, વાહનો, ફોટા અને સહીઓ સંપૂર્ણ રીતે સંગ્રહિત થાય છે.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-gold" disabled={busy} onClick={handleBackup}>
              <Download size={18} /> બેકઅપ ડાઉનલોડ કરો (JSON)
            </button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Upload size={18} /> બેકઅપ રિસ્ટોર કરો
            </button>
            <button type="button" className="btn btn-danger-outline" disabled={busy} onClick={() => setResetOpen(true)}>
              <RefreshCcw size={17} /> ડેટાબેઝ રીસેટ કરો
            </button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={handleSelectRestoreFile} />

          {pendingRestore && (
            <div className="alert alert-info mt-4">
              <CheckCircle2 size={19} />
              <div style={{ flex: 1 }}>
                <strong>માન્ય બેકઅપ ફાઇલ મળી!</strong>
                <div className="text-sm mt-2">
                  તારીખ: {formatDate(pendingRestore.exportedAt)} • ગ્રાહકો: {pendingRestore.counts.customers} • બુકિંગ: {pendingRestore.counts.bookings} • વસ્તુઓ: {pendingRestore.counts.items} • ચુકવણી: {pendingRestore.counts.payments}
                </div>
                <div className="flex gap-2 mt-3">
                  <button type="button" className="btn btn-sm btn-primary" onClick={confirmRestore}>હા, રિસ્ટોર કરો (હાલનો ડેટા બદલાશે)</button>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => setPendingRestore(null)}>રદ કરો</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Offline PWA Install */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title"><AlertTriangle size={18} /> મોબાઇલમાં એપ તરીકે ઇન્સ્ટોલ કરો (Offline PWA)</h3>
          {isInstalled ? (
            <span className="badge badge-green">એપ ઇન્સ્ટોલ થયેલ છે</span>
          ) : (
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={async () => {
                const res = await promptInstall();
                if (res === 'accepted') {
                  showToast('Khodiyar Mandap ERP સફળતાપૂર્વક ઇન્સ્ટોલ થઈ!');
                } else if (res === 'manual') {
                  showToast('બ્રાઉઝર મેનુ (⋮) ખોલી "Install app" અથવા "Add to Home screen" પસંદ કરો.', 'info');
                }
              }}
            >
              📲 એપ ઇન્સ્ટોલ કરો
            </button>
          )}
        </div>
        <div className="card-padded text-sm">
          <p>
            <strong>Android Chrome માં:</strong> બ્રાઉઝરનું મેનુ (⋮) ખોલો → <strong>"Install app" / "Add to Home screen"</strong> પસંદ કરો.
            એકવાર ઇન્સ્ટોલ થયા પછી આ એપ આઈકન સાથે હોમ સ્ક્રીન પર ખુલશે અને ઇન્ટરનેટ વગર પણ સંપૂર્ણ કામ કરશે.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="સાવધાન! ડેટાબેઝ રીસેટ"
        message="આનાથી બધા ગ્રાહકો, બુકિંગ, ચુકવણી, ખર્ચ અને ચલણ કાયમી ડિલીટ થશે અને ફરીથી ૯૨ ખાલી વસ્તુઓની યાદી લોડ થશે. પહેલાં બેકઅપ ડાઉનલોડ કરી લો!"
        confirmLabel="હા, બધું સાફ કરો"
        onConfirm={confirmReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
