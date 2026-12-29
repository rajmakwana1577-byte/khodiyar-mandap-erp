import type { InventoryItem, ItemCategory, ItemUnit } from '../types/erp';

interface SeedItem {
  name: string;
  category: ItemCategory;
  unit: ItemUnit;
}

/**
 * Complete preloaded rental item master (92 items across categories A–G).
 * CRITICAL: All rental rates, purchase prices, damage charges, and opening stock
 * quantities are intentionally LEFT BLANK (null) for manual owner entry.
 */
const PRELOADED_SEED: SeedItem[] = [
  // A. મંડપ અને સ્ટેજ (18)
  { name: 'મંડપના કપડા', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'ચંદરવો', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'સાઈડના પડદા', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'ઝાલર', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'લાકડાની લગ્ન ચોરી', category: 'મંડપ અને સ્ટેજ', unit: 'સેટ' },
  { name: 'ફાઈબરની લગ્ન ચોરી', category: 'મંડપ અને સ્ટેજ', unit: 'સેટ' },
  { name: 'મંડપના થાંભલા', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'લોખંડના પાઇપ', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'મંડપ ફ્રેમ', category: 'મંડપ અને સ્ટેજ', unit: 'સેટ' },
  { name: 'લાકડાનું સ્ટેજ', category: 'મંડપ અને સ્ટેજ', unit: 'સેટ' },
  { name: 'લોખંડનું સ્ટેજ', category: 'મંડપ અને સ્ટેજ', unit: 'સેટ' },
  { name: 'સ્ટેજના પગથિયાં', category: 'મંડપ અને સ્ટેજ', unit: 'સેટ' },
  { name: 'લાલ કાર્પેટ', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'લીલી કાર્પેટ', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'પ્રવેશદ્વાર ગેટ', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'ફૂલ ડેકોરેશન ગેટ', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'વોટરપ્રૂફ તાડપત્રી', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },
  { name: 'શામિયાણું', category: 'મંડપ અને સ્ટેજ', unit: 'નંગ' },

  // B. બેઠક વ્યવસ્થા અને ફર્નિચર (17)
  { name: 'સાદી પ્લાસ્ટિક ખુરશી', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'હાથાવાળી ખુરશી', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'હાથ વગરની ખુરશી', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'VIP ખુરશી', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'ખુરશી કવર', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'ખુરશીની બો', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'મહારાજા સોફા', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'સેટ' },
  { name: 'રોયલ ચેર', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'ટુ-સીટર સોફા', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'થ્રી-સીટર સોફા', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'ગાદલા / તોશક', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'સફેદ ચાદર', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'જાજમ', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'તકિયા / લોડિયા', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'બાજોટ', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'પાટલા', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },
  { name: 'બેન્ચ', category: 'બેઠક વ્યવસ્થા અને ફર્નિચર', unit: 'નંગ' },

  // C. જમણવાર અને રસોડાનો સામાન (19)
  { name: 'લાંબા બફેટ ટેબલ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'ગોળ ટેબલ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'ટેબલ કવર', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'ટેબલની ફ્રિલ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'મોટા તપેલા', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'નાના તપેલા', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'કઢાઈ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'ડોલ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'તાવડી', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'ઝારા', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'મોટા ચમચા', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'થાળી', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'વાટકી', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'ગ્લાસ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'પાણીના જગ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'પાણીના કેન', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'બફેટ સર્વિંગ ડીશ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'ગેસ ભઠ્ઠી', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },
  { name: 'ગેસ સ્ટવ', category: 'જમણવાર અને રસોડાનો સામાન', unit: 'નંગ' },

  // D. લાઈટ અને ઇલેક્ટ્રિકલ સામાન (11)
  { name: 'હેલોજન લાઈટ', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'LED ફોકસ લાઈટ', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'LED પાર લાઈટ', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'ઝુમ્મર', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'ડેકોરેશન લાઈટ સીરીઝ', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'ટ્યુબલાઈટ', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'LED ફ્લડ લાઈટ', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'ઇલેક્ટ્રિકલ વાયર', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'મીટર' },
  { name: 'એક્સટેન્શન બોર્ડ', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'ડિસ્ટ્રિબ્યુશન બોક્સ', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },
  { name: 'જનરેટર', category: 'લાઈટ અને ઇલેક્ટ્રિકલ સામાન', unit: 'નંગ' },

  // E. પંખા અને કુલર (4)
  { name: 'સ્ટેન્ડ પંખા', category: 'પંખા અને કુલર', unit: 'નંગ' },
  { name: 'મિસ્ટ ફેન', category: 'પંખા અને કુલર', unit: 'નંગ' },
  { name: 'એર કુલર', category: 'પંખા અને કુલર', unit: 'નંગ' },
  { name: 'વોલ ફેન', category: 'પંખા અને કુલર', unit: 'નંગ' },

  // F. ડેકોરેશન અને લગ્ન વિધિ (13)
  { name: 'કૃત્રિમ ફૂલોની માળા', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'ગજરા', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'ડેકોરેશન કુંડા', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'પ્લાસ્ટિકના છોડ', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'સ્ટેજ બેકડ્રોપ', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'સેટ' },
  { name: 'ફૂલોના પિલર', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'સેલ્ફી પોઇન્ટ', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'સેટ' },
  { name: 'વેલકમ બોર્ડ', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'લગ્ન વિધિનો બાજોટ', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'લોખંડનો હવન કુંડ', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'તાંબાનો હવન કુંડ', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'ડેકોરેશન છત્રી', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'નંગ' },
  { name: 'લગ્ન વિધિનો સામાન', category: 'ડેકોરેશન અને લગ્ન વિધિ', unit: 'સેટ' },

  // G. સાઉન્ડ અને અન્ય સામાન (10)
  { name: 'સ્પીકર', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'નંગ' },
  { name: 'માઇક્રોફોન', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'નંગ' },
  { name: 'એમ્પ્લિફાયર', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'નંગ' },
  { name: 'સાઉન્ડ સિસ્ટમ', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'સેટ' },
  { name: 'મ્યુઝિક સિસ્ટમ', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'સેટ' },
  { name: 'ડસ્ટબિન', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'નંગ' },
  { name: 'પાણીનું સ્ટેન્ડ', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'નંગ' },
  { name: 'દોરડા', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'લોટ' },
  { name: 'મંડપ ક્લેમ્પ', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'નંગ' },
  { name: 'મેટિંગ', category: 'સાઉન્ડ અને અન્ય સામાન', unit: 'નંગ' },
];

export const PRELOADED_ITEM_COUNT = PRELOADED_SEED.length; // 92

export function buildPreloadedItems(): InventoryItem[] {
  const now = new Date().toISOString();
  return PRELOADED_SEED.map((seed, index) => ({
    id: `ITM-${String(index + 1).padStart(4, '0')}`,
    name: seed.name,
    category: seed.category,
    photo: '',
    totalStock: null, // Blank by default — owner enters manually
    damagedStock: 0,
    unit: seed.unit,
    dailyRate: null, // Blank by default
    eventRate: null, // Blank by default
    purchasePrice: null, // Blank by default
    damageCharge: null, // Blank by default
    stockLocation: '',
    condition: 'સારી હાલતમાં',
    notes: '',
    active: true,
    isPreloaded: true,
    createdAt: now,
    updatedAt: now,
  }));
}
