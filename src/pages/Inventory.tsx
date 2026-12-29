import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  History,
  Image as ImageIcon,
  Package,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useERP } from '../context/ERPContext';
import {
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
  ITEM_UNITS,
  type InventoryItem,
  type ItemCondition,
  type ItemUnit,
} from '../types/erp';
import { computeLiveStockMap } from '../utils/calculations';
import { formatDate, formatINR, formatInt, parseNullableNumber, parseNumberOrZero } from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { ImageUploader } from '../components/ui/ImageUploader';
import { Modal } from '../components/ui/Modal';

interface ItemFormState {
  name: string;
  category: string;
  photo: string;
  totalStock: string;
  damagedStock: string;
  unit: ItemUnit;
  dailyRate: string;
  eventRate: string;
  purchasePrice: string;
  damageCharge: string;
  stockLocation: string;
  condition: ItemCondition;
  notes: string;
  active: boolean;
  stockReason: string;
}

function emptyItemForm(): ItemFormState {
  return {
    name: '',
    category: ITEM_CATEGORIES[0],
    photo: '',
    totalStock: '',
    damagedStock: '0',
    unit: 'નંગ',
    dailyRate: '',
    eventRate: '',
    purchasePrice: '',
    damageCharge: '',
    stockLocation: '',
    condition: 'સારી હાલતમાં',
    notes: '',
    active: true,
    stockReason: '',
  };
}

export function Inventory() {
  const { items, deliveries, returns, movements, saveItem, removeItem, showToast } = useERP();

  const [tab, setTab] = useState<'items' | 'movements'>('items');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'blank' | 'damaged'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState<ItemFormState>(emptyItemForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  const liveStockMap = useMemo(
    () => computeLiveStockMap(items, deliveries, returns),
    [items, deliveries, returns]
  );

  const categories = useMemo(() => {
    const set = new Set<string>(ITEM_CATEGORIES);
    for (const i of items) {
      if (i.category) set.add(i.category);
    }
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (statusFilter === 'active' && !item.active) return false;
      if (statusFilter === 'inactive' && item.active) return false;
      if (statusFilter === 'blank' && item.totalStock !== null && item.dailyRate !== null && item.eventRate !== null) return false;
      if (statusFilter === 'damaged' && (item.damagedStock || 0) <= 0) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.stockLocation.toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyItemForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      photo: item.photo,
      totalStock: item.totalStock === null ? '' : String(item.totalStock),
      damagedStock: String(item.damagedStock || 0),
      unit: item.unit,
      dailyRate: item.dailyRate === null ? '' : String(item.dailyRate),
      eventRate: item.eventRate === null ? '' : String(item.eventRate),
      purchasePrice: item.purchasePrice === null ? '' : String(item.purchasePrice),
      damageCharge: item.damageCharge === null ? '' : String(item.damageCharge),
      stockLocation: item.stockLocation,
      condition: item.condition,
      notes: item.notes,
      active: item.active,
      stockReason: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'વસ્તુનું નામ ફરજિયાત છે.';
    if (!form.category.trim()) errs.category = 'કેટેગરી પસંદ કરો.';

    const dup = items.find(
      (i) =>
        i.name.trim().toLowerCase() === form.name.trim().toLowerCase() &&
        i.id !== editing?.id
    );
    if (dup) {
      errs.name = `આ નામની વસ્તુ "${dup.name}" (${dup.id}) પહેલેથી યાદીમાં છે.`;
    }

    const totalStock = parseNullableNumber(form.totalStock);
    const damagedStock = parseNumberOrZero(form.damagedStock);
    if (totalStock !== null && damagedStock > totalStock) {
      errs.damagedStock = 'નુકસાન થયેલ જથ્થો કુલ સ્ટોકથી વધુ ન હોઈ શકે.';
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    await saveItem(
      {
        name: form.name.trim(),
        category: form.category.trim(),
        photo: form.photo,
        totalStock,
        damagedStock,
        unit: form.unit,
        dailyRate: parseNullableNumber(form.dailyRate),
        eventRate: parseNullableNumber(form.eventRate),
        purchasePrice: parseNullableNumber(form.purchasePrice),
        damageCharge: parseNullableNumber(form.damageCharge),
        stockLocation: form.stockLocation.trim(),
        condition: form.condition,
        notes: form.notes.trim(),
        active: form.active,
        isPreloaded: editing ? editing.isPreloaded : false,
      },
      editing?.id,
      form.stockReason.trim() || undefined
    );
    showToast(editing ? 'વસ્તુની વિગત અપડેટ થઈ.' : 'નવી વસ્તુ યાદીમાં ઉમેરાઈ.');
    setModalOpen(false);
  };

  const toggleActive = async (item: InventoryItem) => {
    await saveItem(
      {
        ...item,
        active: !item.active,
      },
      item.id
    );
    showToast(item.active ? 'વસ્તુ નિષ્ક્રિય કરવામાં આવી.' : 'વસ્તુ સક્રિય કરવામાં આવી.');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await removeItem(deleteTarget.id);
    if (res.ok) showToast('વસ્તુ ડિલીટ થઈ.');
    else showToast(res.error || 'ડિલીટ થઈ શક્યું નથી.', 'error');
    setDeleteTarget(null);
  };

  const enteredCount = items.filter((i) => i.totalStock !== null).length;

  return (
    <div>
      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'items' ? 'active' : ''}`} onClick={() => setTab('items')}>
          <Package size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          સામાનની યાદી ({items.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'movements' ? 'active' : ''}`} onClick={() => setTab('movements')}>
          <History size={16} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
          સ્ટોક હલચલ ઇતિહાસ ({movements.length})
        </button>
      </div>

      {tab === 'items' ? (
        <>
          <div className="alert alert-info mb-3">
            <AlertTriangle size={18} />
            <div>
              કુલ <strong>{items.length}</strong> વસ્તુઓ ઉપલબ્ધ છે (જેમાંથી <strong>{enteredCount}</strong> વસ્તુઓમાં સ્ટોક દાખલ થયો છે).
              કોઈ પણ ભાડાનો દર કે સ્ટોક અંદાજિત ભરેલ નથી — "ફેરફાર" બટન પર ક્લિક કરી તમારા પોતાના દર અને સ્ટોક દાખલ કરો.
            </div>
          </div>

          <div className="toolbar">
            <div className="toolbar-group">
              <div className="search-box">
                <Search size={17} />
                <input
                  type="text"
                  className="form-control"
                  placeholder="વસ્તુનું નામ, ID કે કેટેગરી શોધો..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="form-control"
                style={{ width: 'auto', minWidth: 195 }}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">બધી કેટેગરી ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                className="form-control"
                style={{ width: 'auto', minWidth: 165 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              >
                <option value="all">બધી વસ્તુઓ</option>
                <option value="active">સક્રિય (Active)</option>
                <option value="inactive">નિષ્ક્રિય (Inactive)</option>
                <option value="blank">દર/સ્ટોક બાકી</option>
                <option value="damaged">નુકસાન થયેલ</option>
              </select>
            </div>
            <button type="button" className="btn btn-primary" onClick={openAdd}>
              <Plus size={18} /> નવી વસ્તુ ઉમેરો
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<Package size={28} />}
                title="કોઈ વસ્તુ મળી નથી"
                description="ફિલ્ટર બદલો અથવા નવી ભાડાની વસ્તુ ઉમેરો."
              />
            </div>
          ) : (
            <>
              <div className="card desktop-table">
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>વસ્તુ</th>
                        <th>કેટેગરી</th>
                        <th>એકમ</th>
                        <th className="text-right">કુલ સ્ટોક</th>
                        <th className="text-right">ઉપલબ્ધ</th>
                        <th className="text-right">ભાડે</th>
                        <th className="text-right">નુકસાન</th>
                        <th className="text-right">દૈનિક દર</th>
                        <th className="text-right">પ્રસંગ દર</th>
                        <th className="text-center">ક્રિયાઓ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((item) => {
                        const live = liveStockMap.get(item.id);
                        return (
                          <tr key={item.id} style={{ opacity: item.active ? 1 : 0.55 }}>
                            <td>
                              <div className="flex items-center gap-2">
                                {item.photo ? (
                                  <img src={item.photo} alt={item.name} className="item-thumb" />
                                ) : (
                                  <div className="item-thumb"><ImageIcon size={17} /></div>
                                )}
                                <div>
                                  <div className="font-bold">
                                    {item.name}
                                    {!item.active && <span className="badge badge-neutral" style={{ marginLeft: 6 }}>નિષ્ક્રિય</span>}
                                  </div>
                                  <div className="text-xs text-muted">{item.id}{item.stockLocation ? ` • ${item.stockLocation}` : ''}</div>
                                </div>
                              </div>
                            </td>
                            <td className="text-sm">{item.category}</td>
                            <td className="nowrap">{item.unit}</td>
                            <td className="text-right tabular font-semibold">
                              {item.totalStock === null ? <span className="text-amber text-xs">બાકી</span> : formatInt(item.totalStock)}
                            </td>
                            <td className="text-right tabular font-bold text-green">
                              {live?.availableStock === null || live?.availableStock === undefined ? '—' : formatInt(live.availableStock)}
                            </td>
                            <td className="text-right tabular">
                              {formatInt(live?.rentedOutQty || 0)}
                            </td>
                            <td className={`text-right tabular ${(item.damagedStock || 0) > 0 ? 'text-danger font-bold' : ''}`}>
                              {formatInt(item.damagedStock || 0)}
                            </td>
                            <td className="text-right tabular">
                              {formatINR(item.dailyRate)}
                            </td>
                            <td className="text-right tabular">
                              {formatINR(item.eventRate)}
                            </td>
                            <td>
                              <div className="row-actions" style={{ justifyContent: 'center' }}>
                                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="દર અને સ્ટોક સુધારો" onClick={() => openEdit(item)}>
                                  <Edit3 size={15} />
                                </button>
                                <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: item.active ? 'var(--amber)' : 'var(--green)' }} title={item.active ? 'નિષ્ક્રિય કરો' : 'સક્રિય કરો'} onClick={() => toggleActive(item)}>
                                  <Power size={15} />
                                </button>
                                <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} title="ડિલીટ કરો" onClick={() => setDeleteTarget(item)}>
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

              <div className="mobile-cards">
                {filtered.map((item) => {
                  const live = liveStockMap.get(item.id);
                  return (
                    <div key={item.id} className="mobile-record-card" style={{ opacity: item.active ? 1 : 0.6 }}>
                      <div className="mobile-record-head">
                        <div className="flex items-center gap-2">
                          {item.photo ? (
                            <img src={item.photo} alt={item.name} className="item-thumb" />
                          ) : (
                            <div className="item-thumb"><ImageIcon size={17} /></div>
                          )}
                          <div>
                            <div className="font-bold">{item.name}</div>
                            <div className="text-xs text-muted">{item.id} • {item.category}</div>
                          </div>
                        </div>
                        <span className="badge badge-neutral">{item.unit}</span>
                      </div>
                      <div className="mobile-record-grid">
                        <div>
                          <div className="mobile-record-label">કુલ / ઉપલબ્ધ સ્ટોક</div>
                          <div className="tabular font-semibold">
                            {item.totalStock === null ? 'દાખલ બાકી' : `${formatInt(item.totalStock)} / ${formatInt(live?.availableStock)}`}
                          </div>
                        </div>
                        <div>
                          <div className="mobile-record-label">ભાડે / નુકસાન</div>
                          <div className="tabular">
                            {formatInt(live?.rentedOutQty || 0)} / {formatInt(item.damagedStock || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="mobile-record-label">દૈનિક ભાડું</div>
                          <div className="tabular">{formatINR(item.dailyRate)}</div>
                        </div>
                        <div>
                          <div className="mobile-record-label">પ્રસંગ ભાડું</div>
                          <div className="tabular">{formatINR(item.eventRate)}</div>
                        </div>
                      </div>
                      <div className="mobile-record-actions">
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => openEdit(item)}>
                          <Edit3 size={14} /> દર / સ્ટોક
                        </button>
                        <button type="button" className="btn btn-sm btn-secondary" onClick={() => toggleActive(item)}>
                          {item.active ? 'નિષ્ક્રિય' : 'સક્રિય'}
                        </button>
                        <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => setDeleteTarget(item)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="card">
          {movements.length === 0 ? (
            <EmptyState
              icon={<History size={28} />}
              title="હજી સુધી કોઈ સ્ટોક હલચલ નથી"
              description="સ્ટોક દાખલ કર્યા પછી, સામાન મોકલ્યા પછી કે પરત આવ્યા પછી બધી નોંધ અહીં આપમેળે સંગ્રહિત થશે."
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>તારીખ</th>
                    <th>વસ્તુ</th>
                    <th>પ્રકાર</th>
                    <th className="text-right">જથ્થો</th>
                    <th>બુકિંગ / સંદર્ભ</th>
                    <th>નોંધ</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td className="nowrap">{formatDate(m.date)}</td>
                      <td>
                        <div className="font-semibold">{m.itemName}</div>
                        <div className="text-xs text-muted">{m.itemId}</div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            m.type === 'નુકસાન થયેલ' || m.type === 'ખોવાયેલ'
                              ? 'badge-danger'
                              : m.type === 'સામાન મોકલેલ'
                              ? 'badge-info'
                              : 'badge-green'
                          }`}
                        >
                          {m.type}
                        </span>
                      </td>
                      <td className="text-right tabular font-bold">{formatInt(m.quantity)}</td>
                      <td className="nowrap text-sm">{[m.bookingId, m.referenceId].filter(Boolean).join(' / ') || '—'}</td>
                      <td className="text-sm text-muted">{m.note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Item Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `વસ્તુ સુધારો — ${editing.name} (${editing.id})` : 'નવી ભાડાની વસ્તુ ઉમેરો'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              રદ કરો
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              <CheckCircle2 size={17} /> સાચવો
            </button>
          </>
        }
      >
        <div className="form-grid-3">
          <div className="form-group full">
            <label className="form-label">
              વસ્તુનું નામ <span className="req">*</span>
            </label>
            <input
              type="text"
              className={`form-control ${errors.name ? 'error' : ''}`}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">
              કેટેગરી <span className="req">*</span>
            </label>
            <input
              type="text"
              list="item-categories-list"
              className={`form-control ${errors.category ? 'error' : ''}`}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
            <datalist id="item-categories-list">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            {errors.category && <span className="form-error">{errors.category}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">એકમ</label>
            <select
              className="form-control"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value as ItemUnit })}
            >
              {ITEM_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">વસ્તુની હાલત</label>
            <select
              className="form-control"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value as ItemCondition })}
            >
              {ITEM_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">કુલ જથ્થો (ખૂલતો સ્ટોક)</label>
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="ખાલી / જાતે દાખલ કરો"
              value={form.totalStock}
              onChange={(e) => setForm({ ...form, totalStock: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">નુકસાન થયેલો જથ્થો</label>
            <input
              type="number"
              min="0"
              className={`form-control ${errors.damagedStock ? 'error' : ''}`}
              value={form.damagedStock}
              onChange={(e) => setForm({ ...form, damagedStock: e.target.value })}
            />
            {errors.damagedStock && <span className="form-error">{errors.damagedStock}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">સ્ટોક સ્થાન (ગોડાઉન)</label>
            <input
              type="text"
              className="form-control"
              placeholder="દા.ત. ગોડાઉન ૧ / રેક B"
              value={form.stockLocation}
              onChange={(e) => setForm({ ...form, stockLocation: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">પ્રતિ દિવસ ભાડું (₹)</label>
            <input
              type="number"
              min="0"
              step="any"
              className="form-control"
              placeholder="ખાલી / જાતે દાખલ કરો"
              value={form.dailyRate}
              onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">પ્રતિ પ્રસંગ ભાડું (₹)</label>
            <input
              type="number"
              min="0"
              step="any"
              className="form-control"
              placeholder="ખાલી / જાતે દાખલ કરો"
              value={form.eventRate}
              onChange={(e) => setForm({ ...form, eventRate: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">ખરીદી કિંમત (₹)</label>
            <input
              type="number"
              min="0"
              step="any"
              className="form-control"
              placeholder="ખાલી / જાતે દાખલ કરો"
              value={form.purchasePrice}
              onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">નુકસાનની વસૂલાત રકમ (₹)</label>
            <input
              type="number"
              min="0"
              step="any"
              className="form-control"
              placeholder="ખાલી / જાતે દાખલ કરો"
              value={form.damageCharge}
              onChange={(e) => setForm({ ...form, damageCharge: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">સ્ટોક ફેરફારનું કારણ (મરજિયાત)</label>
            <input
              type="text"
              className="form-control"
              placeholder="દા.ત. નવી ખરીદી / રિપેર"
              value={form.stockReason}
              onChange={(e) => setForm({ ...form, stockReason: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ justifyContent: 'center' }}>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              વસ્તુ સક્રિય (બુકિંગ માટે ઉપલબ્ધ)
            </label>
          </div>

          <div className="form-group full">
            <label className="form-label">નોંધ</label>
            <textarea
              className="form-control"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="form-group full">
            <ImageUploader
              label="વસ્તુનો ફોટો (લોકલ IndexedDB માં સાચવાશે)"
              images={form.photo ? [form.photo] : []}
              multiple={false}
              onChange={(imgs) => setForm({ ...form, photo: imgs[0] || '' })}
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="વસ્તુ ડિલીટ કરો"
        message={`શું તમે "${deleteTarget?.name}" (${deleteTarget?.id}) ને યાદીમાંથી ડિલીટ કરવા માંગો છો? (બુકિંગ ઇતિહાસ ધરાવતી વસ્તુ ડિલીટ નહીં થાય.)`}
        confirmLabel="હા, ડિલીટ કરો"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
