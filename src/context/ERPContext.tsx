import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createDefaultSettings,
  deleteRecord,
  loadFullSnapshot,
  nextId,
  putRecord,
  type FullSnapshot,
  type StoreName,
} from '../db';
import type {
  Booking,
  BusinessSettings,
  Customer,
  DeliveryChallan,
  Expense,
  InventoryItem,
  PageId,
  Payment,
  PrintTarget,
  ReturnChallan,
  StockMovement,
  StockMovementType,
  TransportTrip,
  Vehicle,
  Worker,
  WorkerAttendance,
  WorkerPayment,
} from '../types/erp';
import { getTodayIST } from '../utils/format';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface ERPContextValue extends FullSnapshot {
  loading: boolean;
  error: string | null;
  isOnline: boolean;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  navBookingCustomerId: string | null;
  openNewBookingForCustomer: (customerId: string) => void;
  clearNavBookingCustomer: () => void;
  printTarget: PrintTarget | null;
  openPrint: (target: PrintTarget) => void;
  closePrint: () => void;
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  refreshAll: () => Promise<void>;
  // Theme & settings
  saveSettings: (next: BusinessSettings) => Promise<void>;
  toggleTheme: () => Promise<void>;
  // Customers
  saveCustomer: (customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Customer>;
  removeCustomer: (id: string) => Promise<{ ok: boolean; error?: string }>;
  // Inventory
  saveItem: (item: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string, stockReason?: string) => Promise<InventoryItem>;
  removeItem: (id: string) => Promise<{ ok: boolean; error?: string }>;
  logMovement: (params: {
    itemId: string;
    itemName: string;
    date?: string;
    type: StockMovementType;
    quantity: number;
    bookingId?: string;
    referenceId?: string;
    note?: string;
  }) => Promise<void>;
  // Bookings
  saveBooking: (booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Booking>;
  removeBooking: (id: string) => Promise<{ ok: boolean; error?: string }>;
  // Delivery & Returns
  saveDelivery: (challan: Omit<DeliveryChallan, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<DeliveryChallan>;
  removeDelivery: (id: string) => Promise<void>;
  saveReturn: (challan: Omit<ReturnChallan, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<ReturnChallan>;
  removeReturn: (id: string) => Promise<void>;
  // Payments
  savePayment: (payment: Omit<Payment, 'id' | 'receiptNo' | 'createdAt' | 'updatedAt'>, existing?: Payment) => Promise<Payment>;
  removePayment: (id: string) => Promise<void>;
  // Expenses
  saveExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Expense>;
  removeExpense: (id: string) => Promise<void>;
  // Workers & Transport
  saveWorker: (worker: Omit<Worker, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Worker>;
  removeWorker: (id: string) => Promise<{ ok: boolean; error?: string }>;
  saveAttendance: (att: Omit<WorkerAttendance, 'id' | 'createdAt'>, existingId?: string) => Promise<WorkerAttendance>;
  removeAttendance: (id: string) => Promise<void>;
  saveWorkerPayment: (wp: Omit<WorkerPayment, 'id' | 'createdAt'>) => Promise<WorkerPayment>;
  removeWorkerPayment: (id: string) => Promise<void>;
  saveVehicle: (v: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<Vehicle>;
  removeVehicle: (id: string) => Promise<{ ok: boolean; error?: string }>;
  saveTrip: (t: Omit<TransportTrip, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<TransportTrip>;
  removeTrip: (id: string) => Promise<void>;
  // Utility
  removeGeneric: (store: StoreName, id: string) => Promise<void>;
}

const ERPContext = createContext<ERPContextValue | null>(null);

const EMPTY_SNAPSHOT: FullSnapshot = {
  settings: createDefaultSettings(),
  customers: [],
  items: [],
  bookings: [],
  deliveries: [],
  returns: [],
  payments: [],
  expenses: [],
  workers: [],
  attendance: [],
  workerPayments: [],
  vehicles: [],
  trips: [],
  movements: [],
  sequences: [],
};

export function ERPProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<FullSnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [navBookingCustomerId, setNavBookingCustomerId] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<PrintTarget | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  const refreshAll = useCallback(async () => {
    try {
      const data = await loadFullSnapshot();
      setSnapshot(data);
      document.documentElement.dataset.theme = data.settings.theme || 'light';
      setError(null);
    } catch (err) {
      console.error('Database load error:', err);
      setError('ડેટાબેઝ લોડ કરવામાં સમસ્યા આવી. કૃપા કરીને પેજ રિફ્રેશ કરો.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const openNewBookingForCustomer = useCallback((customerId: string) => {
    setNavBookingCustomerId(customerId);
    setActivePage('bookings');
  }, []);

  const clearNavBookingCustomer = useCallback(() => setNavBookingCustomerId(null), []);
  const openPrint = useCallback((target: PrintTarget) => setPrintTarget(target), []);
  const closePrint = useCallback(() => setPrintTarget(null), []);

  const saveSettings = useCallback(
    async (next: BusinessSettings) => {
      const updated: BusinessSettings = {
        ...next,
        id: 'default',
        updatedAt: new Date().toISOString(),
      };
      await putRecord('settings', updated);
      document.documentElement.dataset.theme = updated.theme || 'light';
      setSnapshot((prev) => ({ ...prev, settings: updated }));
    },
    []
  );

  const toggleTheme = useCallback(async () => {
    const nextTheme: 'light' | 'dark' =
      snapshot.settings.theme === 'dark' ? 'light' : 'dark';
    await saveSettings({ ...snapshot.settings, theme: nextTheme });
  }, [saveSettings, snapshot.settings]);

  const logMovement = useCallback(
    async (params: {
      itemId: string;
      itemName: string;
      date?: string;
      type: StockMovementType;
      quantity: number;
      bookingId?: string;
      referenceId?: string;
      note?: string;
    }) => {
      const id = await nextId('MOV');
      const movement: StockMovement = {
        id,
        itemId: params.itemId,
        itemName: params.itemName,
        date: params.date || getTodayIST(),
        type: params.type,
        quantity: params.quantity,
        bookingId: params.bookingId || '',
        referenceId: params.referenceId || '',
        note: params.note || '',
        createdAt: new Date().toISOString(),
      };
      await putRecord('movements', movement);
    },
    []
  );

  // ---- Customers ----
  const saveCustomer = useCallback(
    async (
      input: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<Customer> => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.customers.find((c) => c.id === existingId)
        : undefined;
      const record: Customer = {
        ...input,
        id: existing ? existing.id : await nextId('CUST'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('customers', record);
      await refreshAll();
      return record;
    },
    [refreshAll, snapshot.customers]
  );

  const removeCustomer = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      const hasBooking = snapshot.bookings.some((b) => b.customerId === id);
      const hasPayment = snapshot.payments.some((p) => p.customerId === id);
      if (hasBooking || hasPayment) {
        return {
          ok: false,
          error:
            'આ ગ્રાહક સાથે બુકિંગ અથવા ચુકવણીનો ઇતિહાસ જોડાયેલ હોવાથી તેને ડિલીટ કરી શકાશે નહીં.',
        };
      }
      await deleteRecord('customers', id);
      await refreshAll();
      return { ok: true };
    },
    [refreshAll, snapshot.bookings, snapshot.payments]
  );

  // ---- Inventory ----
  const saveItem = useCallback(
    async (
      input: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
      stockReason?: string
    ): Promise<InventoryItem> => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.items.find((i) => i.id === existingId)
        : undefined;
      const record: InventoryItem = {
        ...input,
        id: existing ? existing.id : await nextId('ITM'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('items', record);

      // Log stock movements when stock changes
      if (!existing && record.totalStock !== null && record.totalStock > 0) {
        await logMovement({
          itemId: record.id,
          itemName: record.name,
          type: 'ખૂલતો સ્ટોક',
          quantity: record.totalStock,
          note: stockReason || 'નવી વસ્તુ ઉમેરતી વખતે દાખલ કરેલ સ્ટોક',
        });
      } else if (existing) {
        const oldStock = existing.totalStock ?? 0;
        const newStock = record.totalStock ?? 0;
        if (existing.totalStock === null && record.totalStock !== null && record.totalStock > 0) {
          await logMovement({
            itemId: record.id,
            itemName: record.name,
            type: 'ખૂલતો સ્ટોક',
            quantity: record.totalStock,
            note: stockReason || 'પ્રથમ વખત ખૂલતો સ્ટોક દાખલ કર્યો',
          });
        } else if (existing.totalStock !== null && record.totalStock !== null && newStock !== oldStock) {
          const diff = newStock - oldStock;
          await logMovement({
            itemId: record.id,
            itemName: record.name,
            type: diff > 0 ? 'સ્ટોક ઉમેરો' : 'સ્ટોક ઘટાડો',
            quantity: Math.abs(diff),
            note: stockReason || `સ્ટોક સુધારો: ${oldStock} → ${newStock}`,
          });
        }
        const oldDmg = existing.damagedStock || 0;
        const newDmg = record.damagedStock || 0;
        if (newDmg < oldDmg) {
          await logMovement({
            itemId: record.id,
            itemName: record.name,
            type: 'રિપેર થયેલ',
            quantity: oldDmg - newDmg,
            note: stockReason || 'રિપેર થયેલો સામાન સારી હાલતમાં ઉમેર્યો',
          });
        } else if (newDmg > oldDmg) {
          await logMovement({
            itemId: record.id,
            itemName: record.name,
            type: 'નુકસાન થયેલ',
            quantity: newDmg - oldDmg,
            note: stockReason || 'મેન્યુઅલ નુકસાન નોંધ',
          });
        }
      }

      await refreshAll();
      return record;
    },
    [logMovement, refreshAll, snapshot.items]
  );

  const removeItem = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      const usedInBooking = snapshot.bookings.some((b) =>
        b.items.some((line) => line.itemId === id)
      );
      const usedInDelivery = snapshot.deliveries.some((d) =>
        d.items.some((line) => line.itemId === id)
      );
      const usedInReturn = snapshot.returns.some((r) =>
        r.items.some((line) => line.itemId === id)
      );
      if (usedInBooking || usedInDelivery || usedInReturn) {
        return {
          ok: false,
          error:
            'આ વસ્તુનો ઉપયોગ બુકિંગ અથવા ચલણના ઇતિહાસમાં થયેલો છે. તેને ડિલીટ કરવાને બદલે "નિષ્ક્રિય (Inactive)" કરો.',
        };
      }
      await deleteRecord('items', id);
      await refreshAll();
      return { ok: true };
    },
    [refreshAll, snapshot.bookings, snapshot.deliveries, snapshot.returns]
  );

  // ---- Bookings ----
  const saveBooking = useCallback(
    async (
      input: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<Booking> => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.bookings.find((b) => b.id === existingId)
        : undefined;
      const record: Booking = {
        ...input,
        id: existing ? existing.id : await nextId('BKG'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('bookings', record);
      await refreshAll();
      return record;
    },
    [refreshAll, snapshot.bookings]
  );

  const removeBooking = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      const hasDeps =
        snapshot.deliveries.some((d) => d.bookingId === id) ||
        snapshot.returns.some((r) => r.bookingId === id) ||
        snapshot.payments.some((p) => p.bookingId === id);
      if (hasDeps) {
        return {
          ok: false,
          error:
            'આ બુકિંગ સાથે ચલણ અથવા ચુકવણી જોડાયેલી હોવાથી ડિલીટ નહીં થાય. તેને "રદ થયેલ" સ્ટેટસ આપી શકો છો.',
        };
      }
      await deleteRecord('bookings', id);
      await refreshAll();
      return { ok: true };
    },
    [refreshAll, snapshot.deliveries, snapshot.payments, snapshot.returns]
  );

  // ---- Delivery Challan ----
  const saveDelivery = useCallback(
    async (
      input: Omit<DeliveryChallan, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<DeliveryChallan> => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.deliveries.find((d) => d.id === existingId)
        : undefined;
      const record: DeliveryChallan = {
        ...input,
        id: existing ? existing.id : await nextId('CHL'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('deliveries', record);

      if (!existing) {
        for (const line of record.items) {
          if (line.dispatchedQty > 0) {
            await logMovement({
              itemId: line.itemId,
              itemName: line.itemName,
              date: record.dispatchDate,
              type: 'સામાન મોકલેલ',
              quantity: line.dispatchedQty,
              bookingId: record.bookingId,
              referenceId: record.id,
              note: `વાહન: ${record.vehicleNumber || '—'} | ડ્રાઈવર: ${record.driverName || '—'}`,
            });
          }
        }
        // Automatically move confirmed/preparing booking to 'સામાન મોકલેલ'
        const booking = snapshot.bookings.find((b) => b.id === record.bookingId);
        if (
          booking &&
          ['બુકિંગ કન્ફર્મ', 'તૈયારી ચાલુ'].includes(booking.status)
        ) {
          await putRecord('bookings', {
            ...booking,
            status: 'સામાન મોકલેલ',
            updatedAt: now,
          });
        }
      }

      await refreshAll();
      return record;
    },
    [logMovement, refreshAll, snapshot.bookings, snapshot.deliveries]
  );

  const removeDelivery = useCallback(
    async (id: string) => {
      await deleteRecord('deliveries', id);
      await refreshAll();
    },
    [refreshAll]
  );

  // ---- Return Challan ----
  const saveReturn = useCallback(
    async (
      input: Omit<ReturnChallan, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<ReturnChallan> => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.returns.find((r) => r.id === existingId)
        : undefined;
      const record: ReturnChallan = {
        ...input,
        id: existing ? existing.id : await nextId('RET'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('returns', record);

      if (!existing) {
        for (const line of record.items) {
          const item = snapshot.items.find((i) => i.id === line.itemId);
          if (line.goodQty > 0) {
            await logMovement({
              itemId: line.itemId,
              itemName: line.itemName,
              date: record.returnDate,
              type: 'સારી હાલતમાં પરત',
              quantity: line.goodQty,
              bookingId: record.bookingId,
              referenceId: record.id,
              note: `તપાસ: ${record.inspectorName || '—'}`,
            });
          }
          if (line.damagedQty > 0) {
            await logMovement({
              itemId: line.itemId,
              itemName: line.itemName,
              date: record.returnDate,
              type: 'નુકસાન થયેલ',
              quantity: line.damagedQty,
              bookingId: record.bookingId,
              referenceId: record.id,
              note: `પરત ચલણ ${record.id} માં તૂટેલો/નુકસાન થયેલ સામાન`,
            });
          }
          if (line.missingQty > 0) {
            await logMovement({
              itemId: line.itemId,
              itemName: line.itemName,
              date: record.returnDate,
              type: 'ખોવાયેલ',
              quantity: line.missingQty,
              bookingId: record.bookingId,
              referenceId: record.id,
              note: `પરત ચલણ ${record.id} માં ખોવાયેલ સામાન`,
            });
          }
          // Increment damagedStock for damaged + missing units so they are NOT counted as available!
          const badDelta = (Number(line.damagedQty) || 0) + (Number(line.missingQty) || 0);
          if (item && badDelta > 0) {
            await putRecord('items', {
              ...item,
              damagedStock: (Number(item.damagedStock) || 0) + badDelta,
              updatedAt: now,
            });
          }
        }

        // Check if all dispatched items for this booking are now returned
        const allDispatched = new Map<string, number>();
        for (const ch of snapshot.deliveries.filter((d) => d.bookingId === record.bookingId)) {
          for (const l of ch.items) {
            allDispatched.set(l.itemId, (allDispatched.get(l.itemId) || 0) + l.dispatchedQty);
          }
        }
        const allReturned = new Map<string, number>();
        const relevantReturns = [...snapshot.returns.filter((r) => r.bookingId === record.bookingId), record];
        for (const ret of relevantReturns) {
          for (const l of ret.items) {
            allReturned.set(
              l.itemId,
              (allReturned.get(l.itemId) || 0) + l.goodQty + l.damagedQty + l.missingQty
            );
          }
        }
        let fullyReturned = allDispatched.size > 0;
        for (const [iid, qty] of allDispatched.entries()) {
          if ((allReturned.get(iid) || 0) < qty) {
            fullyReturned = false;
            break;
          }
        }
        const booking = snapshot.bookings.find((b) => b.id === record.bookingId);
        if (booking && fullyReturned && booking.status !== 'પૂર્ણ' && booking.status !== 'રદ થયેલ') {
          await putRecord('bookings', {
            ...booking,
            status: 'સામાન પરત આવેલ',
            updatedAt: now,
          });
        }
      }

      await refreshAll();
      return record;
    },
    [logMovement, refreshAll, snapshot.bookings, snapshot.deliveries, snapshot.items, snapshot.returns]
  );

  const removeReturn = useCallback(
    async (id: string) => {
      await deleteRecord('returns', id);
      await refreshAll();
    },
    [refreshAll]
  );

  // ---- Payments ----
  const savePayment = useCallback(
    async (
      input: Omit<Payment, 'id' | 'receiptNo' | 'createdAt' | 'updatedAt'>,
      existing?: Payment
    ): Promise<Payment> => {
      const now = new Date().toISOString();
      const record: Payment = {
        ...input,
        id: existing ? existing.id : await nextId('PAY'),
        receiptNo: existing ? existing.receiptNo : await nextId('RCP'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('payments', record);
      await refreshAll();
      return record;
    },
    [refreshAll]
  );

  const removePayment = useCallback(
    async (id: string) => {
      await deleteRecord('payments', id);
      await refreshAll();
    },
    [refreshAll]
  );

  // ---- Expenses ----
  const saveExpense = useCallback(
    async (
      input: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<Expense> => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.expenses.find((e) => e.id === existingId)
        : undefined;
      const record: Expense = {
        ...input,
        id: existing ? existing.id : await nextId('EXP'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('expenses', record);
      await refreshAll();
      return record;
    },
    [refreshAll, snapshot.expenses]
  );

  const removeExpense = useCallback(
    async (id: string) => {
      await deleteRecord('expenses', id);
      await refreshAll();
    },
    [refreshAll]
  );

  // ---- Workers & Transport ----
  const saveWorker = useCallback(
    async (
      input: Omit<Worker, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<Worker> => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.workers.find((w) => w.id === existingId)
        : undefined;
      const record: Worker = {
        ...input,
        id: existing ? existing.id : await nextId('WRK'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('workers', record);
      await refreshAll();
      return record;
    },
    [refreshAll, snapshot.workers]
  );

  const removeWorker = useCallback(
    async (id: string) => {
      const hasHistory =
        snapshot.attendance.some((a) => a.workerId === id) ||
        snapshot.workerPayments.some((p) => p.workerId === id);
      if (hasHistory) {
        return {
          ok: false,
          error: 'આ કારીગરની હાજરી અથવા મજૂરીનો ઇતિહાસ હોવાથી ડિલીટ નહીં થાય.',
        };
      }
      await deleteRecord('workers', id);
      await refreshAll();
      return { ok: true };
    },
    [refreshAll, snapshot.attendance, snapshot.workerPayments]
  );

  const saveAttendance = useCallback(
    async (input: Omit<WorkerAttendance, 'id' | 'createdAt'>, existingId?: string) => {
      const existing = existingId
        ? snapshot.attendance.find((a) => a.id === existingId)
        : undefined;
      const record: WorkerAttendance = {
        ...input,
        id: existing ? existing.id : await nextId('ATT'),
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
      };
      await putRecord('attendance', record);
      await refreshAll();
      return record;
    },
    [refreshAll, snapshot.attendance]
  );

  const removeAttendance = useCallback(
    async (id: string) => {
      await deleteRecord('attendance', id);
      await refreshAll();
    },
    [refreshAll]
  );

  const saveWorkerPayment = useCallback(
    async (input: Omit<WorkerPayment, 'id' | 'createdAt'>) => {
      const record: WorkerPayment = {
        ...input,
        id: await nextId('WP'),
        createdAt: new Date().toISOString(),
      };
      await putRecord('workerPayments', record);
      await refreshAll();
      return record;
    },
    [refreshAll]
  );

  const removeWorkerPayment = useCallback(
    async (id: string) => {
      await deleteRecord('workerPayments', id);
      await refreshAll();
    },
    [refreshAll]
  );

  const saveVehicle = useCallback(
    async (
      input: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.vehicles.find((v) => v.id === existingId)
        : undefined;
      const record: Vehicle = {
        ...input,
        id: existing ? existing.id : await nextId('VEH'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('vehicles', record);
      await refreshAll();
      return record;
    },
    [refreshAll, snapshot.vehicles]
  );

  const removeVehicle = useCallback(
    async (id: string) => {
      const hasTrips = snapshot.trips.some((t) => t.vehicleId === id);
      if (hasTrips) {
        return {
          ok: false,
          error: 'આ વાહન સાથે ટ્રાન્સપોર્ટ ફેરાનો ઇતિહાસ જોડાયેલ છે.',
        };
      }
      await deleteRecord('vehicles', id);
      await refreshAll();
      return { ok: true };
    },
    [refreshAll, snapshot.trips]
  );

  const saveTrip = useCallback(
    async (
      input: Omit<TransportTrip, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      const now = new Date().toISOString();
      const existing = existingId
        ? snapshot.trips.find((t) => t.id === existingId)
        : undefined;
      const record: TransportTrip = {
        ...input,
        id: existing ? existing.id : await nextId('TRP'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putRecord('trips', record);
      await refreshAll();
      return record;
    },
    [refreshAll, snapshot.trips]
  );

  const removeTrip = useCallback(
    async (id: string) => {
      await deleteRecord('trips', id);
      await refreshAll();
    },
    [refreshAll]
  );

  const removeGeneric = useCallback(
    async (store: StoreName, id: string) => {
      await deleteRecord(store, id);
      await refreshAll();
    },
    [refreshAll]
  );

  const value = useMemo<ERPContextValue>(
    () => ({
      ...snapshot,
      loading,
      error,
      isOnline,
      activePage,
      setActivePage,
      navBookingCustomerId,
      openNewBookingForCustomer,
      clearNavBookingCustomer,
      printTarget,
      openPrint,
      closePrint,
      toasts,
      showToast,
      dismissToast,
      refreshAll,
      saveSettings,
      toggleTheme,
      saveCustomer,
      removeCustomer,
      saveItem,
      removeItem,
      logMovement,
      saveBooking,
      removeBooking,
      saveDelivery,
      removeDelivery,
      saveReturn,
      removeReturn,
      savePayment,
      removePayment,
      saveExpense,
      removeExpense,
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
      removeGeneric,
    }),
    [
      snapshot,
      loading,
      error,
      isOnline,
      activePage,
      navBookingCustomerId,
      openNewBookingForCustomer,
      clearNavBookingCustomer,
      printTarget,
      openPrint,
      closePrint,
      toasts,
      showToast,
      dismissToast,
      refreshAll,
      saveSettings,
      toggleTheme,
      saveCustomer,
      removeCustomer,
      saveItem,
      removeItem,
      logMovement,
      saveBooking,
      removeBooking,
      saveDelivery,
      removeDelivery,
      saveReturn,
      removeReturn,
      savePayment,
      removePayment,
      saveExpense,
      removeExpense,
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
      removeGeneric,
    ]
  );

  return <ERPContext.Provider value={value}>{children}</ERPContext.Provider>;
}

export function useERP(): ERPContextValue {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used within ERPProvider');
  return ctx;
}
