/** SYNTHETIC DATA ONLY. What a made-up hospital holds about two of the demo's patients. */
export type OutsideKind = 'visit' | 'allergy' | 'medicine' | 'vaccine' | 'result'
export interface OutsideEntry { id: string; kind: OutsideKind; name: string; detail: string; date: string; /** An allergy, medicine or vaccine that isn't on the patient's own record here. */ missing?: boolean }

export const HOSPITAL = 'Example Valley Hospital'
export const outside: Record<string, OutsideEntry[]> = {
  jordan: [
    { id: 'ox1', kind: 'visit', name: 'Emergency room visit', detail: 'Sprained ankle', date: '2025-08-17' },
    { id: 'ox2', kind: 'allergy', name: 'Latex', detail: 'Skin rash', date: '2025-08-17', missing: true },
    { id: 'ox3', kind: 'allergy', name: 'Penicillin', detail: 'Hives', date: '2025-08-17' },
    { id: 'ox4', kind: 'medicine', name: 'Ibuprofen 600 mg', detail: 'For pain, as needed', date: '2025-08-17', missing: true },
    { id: 'ox5', kind: 'result', name: 'Ankle X-ray', detail: 'No broken bones', date: '2025-08-17' },
  ],
  evelyn: [
    { id: 'oe1', kind: 'visit', name: 'Hospital stay, 2 nights', detail: 'Pneumonia', date: '2025-01-22' },
    { id: 'oe2', kind: 'allergy', name: 'Sulfa drugs', detail: 'Rash', date: '2025-01-22' },
    { id: 'oe3', kind: 'medicine', name: 'Vitamin D, 1,000 units', detail: 'One a day', date: '2025-01-24', missing: true },
    { id: 'oe4', kind: 'result', name: 'Chest X-ray', detail: 'Clear at follow-up', date: '2025-02-20' },
  ],
}
