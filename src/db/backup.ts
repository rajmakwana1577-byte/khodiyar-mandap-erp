import { buildPreloadedItems } from '../data/preloadedItems';
import {
  ALL_STORE_NAMES,
  DB_VERSION,
  createDefaultSettings,
  getDB,
  loadFullSnapshot,
  type FullSnapshot,
} from './index';

export interface BackupPayload {
  app: 'khodiyar-mandap-erp';
  schemaVersion: number;
  exportedAt: string;
  businessName: string;
  counts: {
    customers: number;
    items: number;
    bookings: number;
    deliveries: number;
    returns: number;
    payments: number;
    expenses: number;
    workers: number;
    vehicles: number;
    trips: number;
    movements: number;
  };
  data: FullSnapshot;
}

export async function createBackupPayload(): Promise<BackupPayload> {
  const data = await loadFullSnapshot();
  return {
    app: 'khodiyar-mandap-erp',
    schemaVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    businessName: data.settings.businessName,
    counts: {
      customers: data.customers.length,
      items: data.items.length,
      bookings: data.bookings.length,
      deliveries: data.deliveries.length,
      returns: data.returns.length,
      payments: data.payments.length,
      expenses: data.expenses.length,
      workers: data.workers.length,
      vehicles: data.vehicles.length,
      trips: data.trips.length,
      movements: data.movements.length,
    },
    data,
  };
}

export async function downloadJSONBackup(): Promise<BackupPayload> {
  const payload = await createBackupPayload();
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `khodiyar-mandap-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return payload;
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
}

const REQUIRED_ARRAY_KEYS: (keyof FullSnapshot)[] = [
  'customers',
  'items',
  'bookings',
  'deliveries',
  'returns',
  'payments',
  'expenses',
  'workers',
  'attendance',
  'workerPayments',
  'vehicles',
  'trips',
  'movements',
  'sequences',
];

export function validateBackupJSON(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'બેકઅપ ફાઇલ અમાન્ય JSON ફોર્મેટમાં છે.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'બેકઅપ ફાઇલનું માળખું યોગ્ય નથી.' };
  }

  const obj = parsed as Partial<BackupPayload>;
  if (obj.app !== 'khodiyar-mandap-erp') {
    return {
      valid: false,
      error: 'આ ફાઇલ Khodiyar Mandap ERP નો માન્ય બેકઅપ નથી.',
    };
  }

  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > DB_VERSION) {
    return {
      valid: false,
      error: 'બેકઅપ ફાઇલનું વર્ઝન આ એપ સાથે સુસંગત નથી.',
    };
  }

  if (!obj.data || typeof obj.data !== 'object') {
    return { valid: false, error: 'બેકઅપ ફાઇલમાં ડેટા વિભાગ મળ્યો નથી.' };
  }

  const data = obj.data as unknown as Record<string, unknown>;
  for (const key of REQUIRED_ARRAY_KEYS) {
    if (!Array.isArray(data[key])) {
      return {
        valid: false,
        error: `બેકઅપ ફાઇલમાં "${key}" યાદી અપૂર્ણ અથવા અમાન્ય છે.`,
      };
    }
    for (const row of data[key] as unknown[]) {
      if (!row || typeof row !== 'object' || typeof (row as { id?: unknown }).id !== 'string') {
        return {
          valid: false,
          error: `બેકઅપ ફાઇલમાં "${key}" નો એક રેકોર્ડ અમાન્ય છે (ID ગુમ છે).`,
        };
      }
    }
  }

  return { valid: true, payload: obj as BackupPayload };
}

export async function restoreFromBackupPayload(payload: BackupPayload): Promise<void> {
  const db = await getDB();
  const tx = db.transaction([...ALL_STORE_NAMES], 'readwrite');

  for (const storeName of ALL_STORE_NAMES) {
    await tx.objectStore(storeName).clear();
  }

  const safeSettings = {
    ...createDefaultSettings(),
    ...(payload.data.settings || {}),
    id: 'default' as const,
  };
  await tx.objectStore('settings').put(safeSettings);

  for (const c of payload.data.customers) await tx.objectStore('customers').put(c);
  for (const i of payload.data.items) await tx.objectStore('items').put(i);
  for (const b of payload.data.bookings) await tx.objectStore('bookings').put(b);
  for (const d of payload.data.deliveries) await tx.objectStore('deliveries').put(d);
  for (const r of payload.data.returns) await tx.objectStore('returns').put(r);
  for (const p of payload.data.payments) await tx.objectStore('payments').put(p);
  for (const e of payload.data.expenses) await tx.objectStore('expenses').put(e);
  for (const w of payload.data.workers) await tx.objectStore('workers').put(w);
  for (const a of payload.data.attendance) await tx.objectStore('attendance').put(a);
  for (const wp of payload.data.workerPayments) await tx.objectStore('workerPayments').put(wp);
  for (const v of payload.data.vehicles) await tx.objectStore('vehicles').put(v);
  for (const t of payload.data.trips) await tx.objectStore('trips').put(t);
  for (const m of payload.data.movements) await tx.objectStore('movements').put(m);
  for (const s of payload.data.sequences) await tx.objectStore('sequences').put(s);

  await tx.done;
}

/** Wipe transactional data and re-seed fresh 92 blank items (keeps settings optionally) */
export async function resetBusinessDatabase(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction([...ALL_STORE_NAMES], 'readwrite');
  for (const storeName of ALL_STORE_NAMES) {
    if (storeName !== 'settings') {
      await tx.objectStore(storeName).clear();
    }
  }
  await tx.done;
  // Trigger item re-seed
  const seeded = buildPreloadedItems();
  const tx2 = db.transaction(['items', 'sequences'], 'readwrite');
  for (const item of seeded) {
    await tx2.objectStore('items').put(item);
  }
  await tx2.objectStore('sequences').put({ id: 'ITM', lastNumber: seeded.length });
  await tx2.done;
}
