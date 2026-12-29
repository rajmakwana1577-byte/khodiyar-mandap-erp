import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDB, loadFullSnapshot, nextId, putRecord, resetDBConnection } from '../db';
import {
  createBackupPayload,
  resetBusinessDatabase,
  restoreFromBackupPayload,
  validateBackupJSON,
} from '../db/backup';

describe('IndexedDB persistence, seeding & Backup/Restore', () => {
  beforeEach(async () => {
    resetDBConnection();
    await getDB();
    await resetBusinessDatabase();
  });

  it('seeds 92 blank preloaded items and blank GSTIN/address settings', async () => {
    const snap = await loadFullSnapshot();
    expect(snap.items.length).toBe(92);
    expect(snap.items.every((i) => i.totalStock === null && i.dailyRate === null && i.eventRate === null)).toBe(true);
    expect(snap.settings.gstin).toBe('');
    expect(snap.settings.address).toBe('');
    expect(snap.settings.registrationNo).toBe('');
    expect(snap.customers.length).toBe(0);
    expect(snap.bookings.length).toBe(0);
  });

  it('generates sequential IDs and supports full JSON backup & validated restore', async () => {
    const custId = await nextId('CUST');
    expect(custId).toBe('CUST-0001');
    await putRecord('customers', {
      id: custId,
      fullName: 'પરીક્ષણ ગ્રાહક',
      fatherName: '',
      mobile: '9876543210',
      altMobile: '',
      whatsapp: '9876543210',
      village: 'જૂનાગઢ',
      taluka: '',
      district: '',
      address: '',
      customerType: 'વ્યક્તિગત',
      reference: '',
      registrationDate: '2026-12-29',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const payload = await createBackupPayload();
    const raw = JSON.stringify(payload);
    const check = validateBackupJSON(raw);
    expect(check.valid).toBe(true);
    expect(check.payload?.counts.customers).toBe(1);
    expect(check.payload?.counts.items).toBe(92);

    // Reject tampered/invalid backup
    expect(validateBackupJSON('not json').valid).toBe(false);
    expect(validateBackupJSON(JSON.stringify({ app: 'other' })).valid).toBe(false);

    // Wipe and restore
    await resetBusinessDatabase();
    expect((await loadFullSnapshot()).customers.length).toBe(0);

    await restoreFromBackupPayload(check.payload!);
    const restored = await loadFullSnapshot();
    expect(restored.customers.length).toBe(1);
    expect(restored.customers[0].fullName).toBe('પરીક્ષણ ગ્રાહક');
    expect(restored.items.length).toBe(92);
  });
});
