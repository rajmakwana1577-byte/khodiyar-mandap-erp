import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { buildPreloadedItems } from '../data/preloadedItems';
import {
  BUSINESS_IDENTITY,
  type Booking,
  type BusinessSettings,
  type Customer,
  type DeliveryChallan,
  type Expense,
  type InventoryItem,
  type Payment,
  type ReturnChallan,
  type SequenceState,
  type StockMovement,
  type TransportTrip,
  type Vehicle,
  type Worker,
  type WorkerAttendance,
  type WorkerPayment,
} from '../types/erp';

export const DB_NAME = 'khodiyar_mandap_erp_db';
export const DB_VERSION = 1;

export interface KhodiyarDB extends DBSchema {
  settings: { key: string; value: BusinessSettings };
  customers: { key: string; value: Customer };
  items: { key: string; value: InventoryItem };
  bookings: { key: string; value: Booking };
  deliveries: { key: string; value: DeliveryChallan };
  returns: { key: string; value: ReturnChallan };
  payments: { key: string; value: Payment };
  expenses: { key: string; value: Expense };
  workers: { key: string; value: Worker };
  attendance: { key: string; value: WorkerAttendance };
  workerPayments: { key: string; value: WorkerPayment };
  vehicles: { key: string; value: Vehicle };
  trips: { key: string; value: TransportTrip };
  movements: { key: string; value: StockMovement };
  sequences: { key: string; value: SequenceState };
}

export const ALL_STORE_NAMES = [
  'settings',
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
] as const;

export type StoreName = (typeof ALL_STORE_NAMES)[number];

export function createDefaultSettings(): BusinessSettings {
  return {
    id: 'default',
    businessName: BUSINESS_IDENTITY.businessName,
    religiousHeader: BUSINESS_IDENTITY.religiousHeader,
    owner1Name: BUSINESS_IDENTITY.owners[0].name,
    owner1Phone: BUSINESS_IDENTITY.owners[0].phone,
    owner2Name: BUSINESS_IDENTITY.owners[1].name,
    owner2Phone: BUSINESS_IDENTITY.owners[1].phone,
    address: '',
    village: '',
    taluka: '',
    district: '',
    gstin: '',
    registrationNo: '',
    bankDetails: '',
    upiId: '',
    defaultGstEnabled: false,
    defaultGstPercent: 18,
    quotationTerms:
      '1. ભાડાની રકમ નક્કી કરેલ સમય મુજબ ચૂકવવાની રહેશે.\n2. સામાનની જાળવણી ગ્રાહકની જવાબદારી રહેશે; તૂટેલા કે ખોવાયેલા સામાનની વસૂલાત અલગથી લેવાશે.\n3. પ્રસંગમાં ફેરફાર અથવા રદ કરવા માટે ઓછામાં ઓછા ૩ દિવસ અગાઉ જાણ કરવી.',
    invoiceTerms:
      '1. બાકી રકમ પ્રસંગ પૂર્ણ થયા બાદ તાત્કાલિક ચૂકવવા વિનંતી.\n2. પરતપાત્ર ડિપોઝિટ સામાન સંપૂર્ણ અને સારી હાલતમાં પરત મળ્યા બાદ જ પરત કરાશે.\n3. સામાનની ખોટ અથવા નુકસાનની રકમ અલગથી ગણવામાં આવશે.',
    theme: 'light',
    updatedAt: new Date().toISOString(),
  };
}

let dbPromise: Promise<IDBPDatabase<KhodiyarDB>> | null = null;

export function resetDBConnection(): void {
  dbPromise = null;
}

export async function getDB(): Promise<IDBPDatabase<KhodiyarDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KhodiyarDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        for (const name of ALL_STORE_NAMES) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: 'id' });
          }
        }
      },
    }).then(async (db) => {
      await ensureSeeded(db);
      return db;
    });
  }
  return dbPromise;
}

async function ensureSeeded(db: IDBPDatabase<KhodiyarDB>): Promise<void> {
  const existingSettings = await db.get('settings', 'default');
  if (!existingSettings) {
    await db.put('settings', createDefaultSettings());
  }

  const itemCount = await db.count('items');
  if (itemCount === 0) {
    const seededItems = buildPreloadedItems();
    const tx = db.transaction(['items', 'sequences'], 'readwrite');
    for (const item of seededItems) {
      await tx.objectStore('items').put(item);
    }
    await tx.objectStore('sequences').put({ id: 'ITM', lastNumber: seededItems.length });
    await tx.done;
  }
}

/** Generate next unique sequential ID like BKG-0001 */
export async function nextId(prefix: string, padLength = 4): Promise<string> {
  const db = await getDB();
  const tx = db.transaction('sequences', 'readwrite');
  const store = tx.objectStore('sequences');
  const current = await store.get(prefix);
  const nextNum = (current?.lastNumber ?? 0) + 1;
  await store.put({ id: prefix, lastNumber: nextNum });
  await tx.done;
  return `${prefix}-${String(nextNum).padStart(padLength, '0')}`;
}

/** Generic CRUD helpers */
export async function getAllRecords<K extends StoreName>(
  storeName: K
): Promise<KhodiyarDB[K]['value'][]> {
  const db = await getDB();
  return db.getAll(storeName);
}

export async function putRecord<K extends StoreName>(
  storeName: K,
  value: KhodiyarDB[K]['value']
): Promise<void> {
  const db = await getDB();
  await db.put(storeName, value);
}

export async function deleteRecord<K extends StoreName>(
  storeName: K,
  id: string
): Promise<void> {
  const db = await getDB();
  await db.delete(storeName, id);
}

export interface FullSnapshot {
  settings: BusinessSettings;
  customers: Customer[];
  items: InventoryItem[];
  bookings: Booking[];
  deliveries: DeliveryChallan[];
  returns: ReturnChallan[];
  payments: Payment[];
  expenses: Expense[];
  workers: Worker[];
  attendance: WorkerAttendance[];
  workerPayments: WorkerPayment[];
  vehicles: Vehicle[];
  trips: TransportTrip[];
  movements: StockMovement[];
  sequences: SequenceState[];
}

export async function loadFullSnapshot(): Promise<FullSnapshot> {
  const db = await getDB();
  const [
    settingsRow,
    customers,
    items,
    bookings,
    deliveries,
    returns,
    payments,
    expenses,
    workers,
    attendance,
    workerPayments,
    vehicles,
    trips,
    movements,
    sequences,
  ] = await Promise.all([
    db.get('settings', 'default'),
    db.getAll('customers'),
    db.getAll('items'),
    db.getAll('bookings'),
    db.getAll('deliveries'),
    db.getAll('returns'),
    db.getAll('payments'),
    db.getAll('expenses'),
    db.getAll('workers'),
    db.getAll('attendance'),
    db.getAll('workerPayments'),
    db.getAll('vehicles'),
    db.getAll('trips'),
    db.getAll('movements'),
    db.getAll('sequences'),
  ]);

  return {
    settings: settingsRow ?? createDefaultSettings(),
    customers,
    items: [...items].sort((a, b) => a.id.localeCompare(b.id)),
    bookings: [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    deliveries: [...deliveries].sort((a, b) => b.dispatchDate.localeCompare(a.dispatchDate)),
    returns: [...returns].sort((a, b) => b.returnDate.localeCompare(a.returnDate)),
    payments: [...payments].sort((a, b) => b.date.localeCompare(a.date)),
    expenses: [...expenses].sort((a, b) => b.date.localeCompare(a.date)),
    workers: [...workers].sort((a, b) => a.name.localeCompare(b.name)),
    attendance: [...attendance].sort((a, b) => b.date.localeCompare(a.date)),
    workerPayments: [...workerPayments].sort((a, b) => b.date.localeCompare(a.date)),
    vehicles,
    trips: [...trips].sort((a, b) => b.tripDate.localeCompare(a.tripDate)),
    movements: [...movements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    sequences,
  };
}
