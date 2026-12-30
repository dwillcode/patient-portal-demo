/**
 * SYNTHETIC DATA ONLY. Every person, clinic, plan and number here is made up
 * for the demo. No real protected health information is used anywhere.
 */

export interface PatientInfo {
  id: string; name: string; preferred: string; dob: string; mrn: string; phone: string; email: string
  address: string; plan: string; memberId: string; pcp: string; pcpId: string
}
export interface ClinicalSummary {
  conditions: string[]
  allergies: { name: string; reaction: string; severity: string }[]
  immunizations: { name: string; date: string }[]
  vitals: { label: string; value: string; unit: string; date: string }[]
  careGaps: { label: string; due: string }[]
}

// Jordan Rivera: the single-patient account.
export const patient: PatientInfo = {
  id: 'jordan',
  name: 'Jordan Rivera',
  preferred: 'Jordan',
  dob: '1984-03-14',
  mrn: 'OFM-2048-4821',
  phone: '(555) 010-4821',
  email: 'jordan.rivera@example.com',
  address: '1200 Example Ave, Springfield, OH 45000',
  plan: 'Demo Health Plan PPO',
  memberId: 'DHP-77310-4821',
  pcp: 'Dr. Amara Okafor',
  pcpId: 'okafor',
}

export interface Provider {
  id: string; name: string; role: string
  /** Where they see patients: a name in data/places.ts. */
  place?: string
  /** A team rather than one person: an icon stands in for a photo. */
  icon?: string
}
export const providers: Provider[] = [
  { id: 'okafor', name: 'Dr. Amara Okafor', role: 'Family medicine, primary care', place: 'Oakridge Family Medicine, suite 210' },
  { id: 'park', name: 'Dr. Lena Park', role: 'Endocrinology', place: 'Oakridge Specialty Center' },
  { id: 'shah', name: 'Dr. Nina Shah', role: 'Pediatrics', place: 'Oakridge Pediatrics, suite 120' },
  { id: 'nurse', name: 'Nurse triage team', role: 'Questions, refills, forms', icon: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10zM12 10v5M9.5 12.5h5' },
  { id: 'billing', name: 'Billing office', role: 'Statements and insurance', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
]

export interface Appointment {
  id: string; providerId: string; type: string; start: string; minutes: number
  mode: 'In person' | 'Video visit'; status: 'Upcoming' | 'Completed' | 'Cancelled'; location: string; note?: string
  /** Observation ids this visit follows up on. */
  resultIds?: string[]
  /** What the patient asked for at booking, such as an interpreter or captions. */
  accommodations?: Accommodations
  /** The last thing someone did to it in the portal, and their name. */
  act?: { what: 'booked' | 'moved' | 'cancelled'; by: string }
  /** Who wrote the note, when it was typed at booking. A teen's stays private. */
  noteBy?: string
  /** Who finished online check-in. */
  checkedIn?: string
}
export interface Accommodations {
  /** Sign language interpreter: ASL or another sign language. */
  sign?: 'asl' | 'other'
  /** Spoken-language interpreter, by language code (es, vi, zh, ar) or 'other'. */
  spoken?: string
  /** Live captions during a video visit. */
  captions?: boolean
  /** Large-print forms and handouts. */
  largePrint?: boolean
  /** Contact by text or secure message only, never a voice call. */
  textOnly?: boolean
  other?: string
}
export const appointments: Appointment[] = [
  { id: 'a1', providerId: 'okafor', type: 'Diabetes follow-up', start: '2027-01-08T09:30', minutes: 30, mode: 'In person', status: 'Upcoming', location: 'Oakridge Family Medicine, suite 210', note: 'Fast for 8 hours before your lab draw.', resultIds: ['obs-a1c-2026-12'] },
  { id: 'a2', providerId: 'park', type: 'Endocrinology check-in', start: '2027-02-03T14:00', minutes: 20, mode: 'Video visit', status: 'Upcoming', location: 'Video link opens 15 minutes before' },
  { id: 'a3', providerId: 'okafor', type: 'Annual physical', start: '2026-10-02T08:45', minutes: 45, mode: 'In person', status: 'Completed', location: 'Oakridge Family Medicine, suite 210' },
  { id: 'a4', providerId: 'park', type: 'Endocrinology consult', start: '2026-07-15T10:15', minutes: 40, mode: 'In person', status: 'Completed', location: 'Oakridge Specialty Center' },
]

export const openSlots: Record<string, string[]> = {
  okafor: ['2027-01-05T08:30', '2027-01-05T13:15', '2027-01-07T10:00', '2027-01-12T15:30'],
  park: ['2027-01-14T09:00', '2027-01-21T11:20', '2027-01-28T14:40'],
  shah: ['2027-01-04T15:30', '2027-01-06T08:00', '2027-01-11T16:10', '2027-01-13T10:40'],
}

export interface Message { id: string; from: 'patient' | string; body: string; at: string;   /** Who wrote it, when someone else wrote for the patient. */ by?: string }
export interface Thread { id: string; providerId: string; subject: string; unread: boolean; messages: Message[] }
export const threads: Thread[] = [
  {
    id: 't1', providerId: 'okafor', subject: 'Your October lab results', unread: true,
    messages: [
      { id: 'm1', from: 'okafor', at: '2026-12-15T16:05', body: 'Hi Jordan, your A1c came down to 6.6%, which is real progress from 7.4% last spring. Keep the evening walks going. We can talk about the metformin dose at your January visit.' },
    ],
  },
  {
    id: 't2', providerId: 'nurse', subject: 'Refill for atorvastatin', unread: false,
    messages: [
      { id: 'm2', from: 'patient', at: '2026-11-20T09:12', body: 'Can I get a refill of atorvastatin sent to my usual pharmacy? I have about a week left.' },
      { id: 'm3', from: 'nurse', at: '2026-11-20T13:40', body: 'Done. Dr. Okafor approved 90 days with 3 refills. It should be ready tomorrow afternoon.' },
    ],
  },
  {
    id: 't3', providerId: 'billing', subject: 'Question about my October statement', unread: false,
    messages: [
      { id: 'm4', from: 'patient', at: '2026-11-03T11:00', body: 'Why was I charged a $45 copay for my physical? I thought preventive visits were covered.' },
      { id: 'm5', from: 'billing', at: '2026-11-04T10:22', body: 'The physical itself was covered in full. The $45 is for the separate diabetes management discussed during the same visit, which your plan bills as an office visit.' },
    ],
  },
]

// Lab results live in ./fhir-bundle.ts as FHIR R4 Observation and DiagnosticReport resources.

export interface Medication { id: string; name: string; dose: string; directions: string; prescriber: string; refillsLeft: number; lastFilled: string; forCondition: string }
export const medications: Medication[] = [
  { id: 'rx1', name: 'Metformin ER', dose: '500 mg tablet', directions: 'Take 2 tablets by mouth with dinner', prescriber: 'Dr. Amara Okafor', refillsLeft: 2, lastFilled: '2026-11-28', forCondition: 'Type 2 diabetes' },
  { id: 'rx2', name: 'Lisinopril', dose: '10 mg tablet', directions: 'Take 1 tablet by mouth every morning', prescriber: 'Dr. Amara Okafor', refillsLeft: 0, lastFilled: '2026-09-30', forCondition: 'High blood pressure' },
  { id: 'rx3', name: 'Atorvastatin', dose: '20 mg tablet', directions: 'Take 1 tablet by mouth at bedtime', prescriber: 'Dr. Amara Okafor', refillsLeft: 3, lastFilled: '2026-11-21', forCondition: 'High cholesterol' },
]

export const record: ClinicalSummary = {
  conditions: ['Type 2 diabetes, diagnosed 2023', 'High blood pressure', 'High cholesterol'],
  allergies: [{ name: 'Penicillin', reaction: 'Hives', severity: 'Moderate' }],
  immunizations: [
    { name: 'Influenza', date: '2026-10-02' },
    { name: 'COVID-19 updated dose', date: '2026-10-02' },
    { name: 'Tdap', date: '2021-05-18' },
    { name: 'Pneumococcal (PCV20)', date: '2024-03-09' },
  ],
  vitals: [
    { label: 'Blood pressure', value: '128/82', unit: 'mmHg', date: '2026-10-02' },
    { label: 'Weight', value: '196', unit: 'lb', date: '2026-10-02' },
    { label: 'BMI', value: '28.1', unit: '', date: '2026-10-02' },
    { label: 'Pulse', value: '72', unit: 'bpm', date: '2026-10-02' },
  ],
  careGaps: [
    { label: 'Diabetic eye exam', due: 'Overdue since November 2026' },
    { label: 'Urine albumin test', due: 'Due at your January visit' },
  ],
}

export interface Statement { id: string; date: string; service: string; charged: number; insurancePaid: number; adjustments: number; youOwe: number; status: 'Due' | 'Paid' | 'Plan'; /** For a child: the account of the parent the bill goes to. */ billTo?: string }
export const statements: Statement[] = [
  { id: 's1', date: '2026-10-02', service: 'Annual physical with diabetes management', charged: 312, insurancePaid: 214, adjustments: 53, youOwe: 45, status: 'Due' },
  { id: 's2', date: '2026-07-15', service: 'Endocrinology consult', charged: 285, insurancePaid: 182, adjustments: 63, youOwe: 40, status: 'Paid' },
  { id: 's3', date: '2026-04-11', service: 'Lab work, A1c and lipid panel', charged: 96, insurancePaid: 71, adjustments: 25, youOwe: 0, status: 'Paid' },
]
