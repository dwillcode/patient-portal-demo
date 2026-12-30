/**
 * SYNTHETIC DATA ONLY. Six demo accounts and the patient records each one
 * can open. Every person, number and note here is made up.
 *
 * - Single patient: Jordan Rivera, own record only.
 * - Caregiver: Marcus Bell, own record plus proxy access to Evelyn Bell.
 * - Sharing: Evelyn Bell, own record, and what Marcus can see of it.
 * - Parent: Alicia Moreno, own record plus Sofia (9), Mateo (6) and Lucas (15).
 *   Lucas is a teen, so the parent's access is limited by policy.
 * - Co-parent: Daniel Moreno, who shares custody of those three with Alicia and lives elsewhere.
 * - Teen: Lucas Moreno, own record, and which private parts each parent can see of it.
 */
import type { Bundle } from '../fhir/types'
import * as jordan from './patient'
import type { Appointment, ClinicalSummary, Medication, PatientInfo, Statement, Thread } from './patient'
import { bundleOf, lab, makeObs, okafor, resultsBundle } from './fhir-bundle'
import { LOINC } from '../fhir/types'

export type Section = 'home' | 'appointments' | 'messages' | 'care-team' | 'results' | 'medications' | 'billing' | 'record' | 'choices' | 'settings' | 'security' | 'helper' | 'asl' | 'glossary' | 'about'

export interface RecordData {
  patient: PatientInfo
  appointments: Appointment[]
  threads: Thread[]
  medications: Medication[]
  summary: ClinicalSummary
  statements: Statement[]
  bundle: Bundle
  /** The one thing the home screen leads with for this person. */
  /** The Home hero. Each point is one bullet; `about` names the record it concerns, whose photo sits beside it. */
  /** `visitId`: the title is about that visit's date, so it's replaced if the visit moves or is cancelled. */
  highlight: Highlight
  /** The same, worded for the patient, when a caregiver can open the record too. */
  own?: Highlight
}

/** `report` names the result the title is about, so it isn't shown to someone who can't see that result. */
export interface Highlight { title: string; visitId?: string; report?: string; points: HeroPoint[]; href: string; cta: string }

/** `noBooking` replaces the text while online booking is off; empty drops the point. */
export interface HeroPoint { text: string; about?: string; noBooking?: string; /** Words in the text that link to what they name. */ go?: { words: string; href: string }; /** Dropped if this visit moves or is cancelled. */ visitId?: string; /** Dropped if this account can't see this result on the record it's about. */ report?: string }

export interface Access {
  recordId: string
  relation: 'self' | 'caregiver' | 'parent'
  /** How the account holder describes this person, e.g. "Your mother". */
  label: string
  level: 'full' | 'limited'
  grantedBy?: string
  grantedOn?: string
  expires?: string
  /** Why access is limited, shown on every limited screen. */
  limitNote?: string
  /** Parts the patient chose not to share with this person. See choices.ts. */
  hidden?: Section[]
  /** Private parts a teen chose to share with this parent. See choices.ts. */
  shared?: Section[]
}

export interface Persona {
  id: 'single' | 'caregiver' | 'sharing' | 'parent' | 'coparent' | 'teen'
  title: string
  summary: string
  user: { id: string; name: string; username: string; phone: string }
  access: Access[]
}

/** Sections a limited (teen) proxy can always open. The rest stay between the teen and the care team, unless the teen shares them. */
export const LIMITED_SECTIONS: Section[] = ['home', 'appointments', 'care-team', 'billing', 'record', 'choices', 'settings', 'security', 'helper', 'asl', 'glossary', 'about']

export function canOpen(a: Access, s: Section): boolean {
  return (a.level === 'full' || LIMITED_SECTIONS.includes(s) || !!a.shared?.includes(s)) && !a.hidden?.includes(s)
}

const clinicAddr = 'Oakridge Family Medicine, suite 210'
const peds = 'Oakridge Pediatrics, suite 120'
const blank: ClinicalSummary = { conditions: [], allergies: [], immunizations: [], vitals: [], careGaps: [] }
const plan = (id: string) => ({ plan: 'Demo Health Plan PPO', memberId: `DHP-${id}` })

// ---------- Marcus Bell (caregiver) and Evelyn Bell (his mother) ----------

const marcus: RecordData = {
  patient: { id: 'marcus', name: 'Marcus Bell', preferred: 'Marcus', dob: '1979-11-02', mrn: 'OFM-3310-0917', phone: '(555) 010-0917', email: 'marcus.bell@example.com', address: '48 Sample Ct, Springfield, OH 45000', ...plan('51204-0917'), pcp: 'Dr. Amara Okafor', pcpId: 'okafor' },
  appointments: [
    { id: 'mb1', providerId: 'okafor', type: 'Annual physical', start: '2027-02-09T08:15', minutes: 45, mode: 'In person', status: 'Upcoming', location: clinicAddr },
  ],
  threads: [],
  medications: [],
  summary: { ...blank, immunizations: [{ name: 'Influenza', date: '2026-10-20' }], vitals: [{ label: 'Blood pressure', value: '122/78', unit: 'mmHg', date: '2026-02-11' }] },
  statements: [{ id: 'mbs1', date: '2026-02-11', service: 'Annual physical', charged: 240, insurancePaid: 198, adjustments: 42, youOwe: 0, status: 'Paid' }],
  bundle: bundleOf([]),
  highlight: { title: 'Your annual physical is on February 9', visitId: 'mb1', points: [{ text: 'Nothing needs you on your own record.', about: 'marcus' }, { text: "Evelyn's record has new results.", about: 'evelyn', report: 'ev-dr-cbc-tsh', go: { words: 'new results', href: '#results/ev-dr-cbc-tsh?for=evelyn' } }], href: '#appointments/mb1', cta: 'See appointments' },
}

const evRef = { reference: 'Patient/evelyn', display: 'Evelyn Bell' }
const ev = makeObs(evRef)
const evObs = [
  ev('ev-creat-2026-12', '2160-0', 'Creatinine', '2026-12-08', 1.18, 'mg/dL', { low: 0.5, high: 1.1 }, 'H'),
  ev('ev-egfr-2026-12', '98979-8', 'eGFR', '2026-12-08', 52, 'mL/min/{1.73_m2}', { low: 60 }, 'L'),
  ev('ev-k-2026-12', '2823-3', 'Potassium', '2026-12-08', 4.6, 'mmol/L', { low: 3.5, high: 5.1 }, 'N'),
  ev('ev-hgb-2026-12', '718-7', 'Hemoglobin', '2026-12-14', 11.4, 'g/dL', { low: 12.0, high: 15.5 }, 'L'),
  ev('ev-tsh-2026-12', '3016-3', 'TSH', '2026-12-14', 5.8, 'mIU/L', { low: 0.4, high: 4.5 }, 'H'),
]
const ref = (id: string) => ({ reference: `Observation/${id}` })
const evelyn: RecordData = {
  patient: { id: 'evelyn', name: 'Evelyn Bell', preferred: 'Evelyn', dob: '1948-05-21', mrn: 'OFM-1187-5502', phone: '(555) 010-5502', email: 'evelyn.bell@example.com', address: '312 Placeholder Rd, Springfield, OH 45000', ...plan('20871-5502'), pcp: 'Dr. Amara Okafor', pcpId: 'okafor' },
  appointments: [
    { id: 'eb1', providerId: 'okafor', type: 'Blood pressure and thyroid check', start: '2027-01-12T10:30', minutes: 30, mode: 'In person', status: 'Upcoming', location: clinicAddr, note: 'Bring all medicine bottles, including vitamins.' },
    { id: 'eb2', providerId: 'okafor', type: 'Medicare annual wellness visit', start: '2026-12-08T09:00', minutes: 45, mode: 'In person', status: 'Completed', location: clinicAddr },
  ],
  threads: [
    {
      id: 'et1', providerId: 'nurse', subject: 'Taking levothyroxine with breakfast', unread: true,
      messages: [
        { id: 'em1', from: 'patient', by: 'Marcus Bell', at: '2026-12-15T08:40', body: 'Mom has been taking her thyroid pill with breakfast. Is that okay, or should it be earlier?' },
        { id: 'em2', from: 'nurse', at: '2026-12-15T14:05', body: 'It works best on an empty stomach, about 30 to 60 minutes before breakfast. Dr. Okafor will talk it over with you both on January 12.' },
      ],
    },
  ],
  medications: [
    { id: 'erx1', name: 'Amlodipine', dose: '5 mg tablet', directions: 'Take 1 tablet by mouth every morning', prescriber: 'Dr. Amara Okafor', refillsLeft: 3, lastFilled: '2026-11-30', forCondition: 'High blood pressure' },
    { id: 'erx2', name: 'Levothyroxine', dose: '50 mcg tablet', directions: 'Take 1 tablet by mouth before breakfast', prescriber: 'Dr. Amara Okafor', refillsLeft: 1, lastFilled: '2026-11-18', forCondition: 'Underactive thyroid' },
    { id: 'erx3', name: 'Alendronate', dose: '70 mg tablet', directions: 'Take 1 tablet once a week with a full glass of water', prescriber: 'Dr. Amara Okafor', refillsLeft: 0, lastFilled: '2026-09-22', forCondition: 'Bone thinning' },
  ],
  summary: {
    conditions: ['High blood pressure', 'Underactive thyroid', 'Bone thinning (osteoporosis)'],
    allergies: [{ name: 'Sulfa drugs', reaction: 'Rash', severity: 'Moderate' }],
    immunizations: [{ name: 'Influenza, high dose', date: '2026-10-06' }, { name: 'Shingles (RZV), dose 2', date: '2025-04-14' }, { name: 'Pneumococcal (PCV20)', date: '2023-09-30' }],
    vitals: [{ label: 'Blood pressure', value: '138/84', unit: 'mmHg', date: '2026-12-08' }, { label: 'Weight', value: '142', unit: 'lb', date: '2026-12-08' }, { label: 'Pulse', value: '68', unit: 'bpm', date: '2026-12-08' }],
    careGaps: [{ label: 'Bone density scan', due: 'Due by March 2027' }],
  },
  statements: [{ id: 'ebs1', date: '2026-12-08', service: 'Medicare annual wellness visit and labs', charged: 268, insurancePaid: 243, adjustments: 0, youOwe: 25, status: 'Due' }],
  bundle: bundleOf([
    {
      resourceType: 'DiagnosticReport', id: 'ev-dr-cbc-tsh', status: 'final',
      code: { text: 'Blood count and thyroid' },
      subject: evRef, effectiveDateTime: '2026-12-14T08:00:00-05:00', issued: '2026-12-14T16:20:00-05:00',
      performer: [lab], result: ['ev-hgb-2026-12', 'ev-tsh-2026-12'].map(ref),
    },
    {
      resourceType: 'DiagnosticReport', id: 'ev-dr-kidney', status: 'final',
      code: { coding: [{ system: LOINC, code: '24362-6', display: 'Kidney function panel' }], text: 'Kidney function panel' },
      subject: evRef, effectiveDateTime: '2026-12-08T09:20:00-05:00', issued: '2026-12-08T15:00:00-05:00',
      performer: [lab], resultsInterpreter: [okafor], result: ['ev-creat-2026-12', 'ev-egfr-2026-12', 'ev-k-2026-12'].map(ref),
      conclusion: 'Kidney function is a little lower than last year, which is common at this age. We will recheck in three months and keep the same blood pressure medicine.',
    },
    ...evObs,
  ]),
  own: { title: 'You have new results that Dr. Okafor hasn\'t reviewed yet', report: 'ev-dr-cbc-tsh', points: [{ text: 'Your blood count and thyroid results came back on December 14.' }, { text: 'You choose what your son Marcus can see. Look under Your choices.', go: { words: 'Your choices', href: '#choices' } }], href: '#results/ev-dr-cbc-tsh', cta: 'See results' },
  highlight: { title: 'Evelyn has new results that Dr. Okafor hasn\'t reviewed yet', report: 'ev-dr-cbc-tsh', points: [{ text: 'Her blood count and thyroid results came back on December 14.', about: 'evelyn' }, { text: 'Each one has a plain-language note, and you can book a follow-up from there.', noBooking: 'Each one has a plain-language note.' }], href: '#results/ev-dr-cbc-tsh', cta: 'See results' },
}

// ---------- Alicia Moreno (parent) and her children ----------

const alicia: RecordData = {
  patient: { id: 'alicia', name: 'Alicia Moreno', preferred: 'Alicia', dob: '1986-02-17', mrn: 'OFM-4402-7731', phone: '(555) 010-7731', email: 'alicia.moreno@example.com', address: '77 Demo Lane, Springfield, OH 45000', ...plan('66190-7731'), pcp: 'Dr. Amara Okafor', pcpId: 'okafor' },
  appointments: [{ id: 'am1', providerId: 'okafor', type: 'Annual physical', start: '2026-08-19T13:00', minutes: 45, mode: 'In person', status: 'Completed', location: clinicAddr }],
  threads: [],
  medications: [],
  summary: { ...blank, immunizations: [{ name: 'Influenza', date: '2026-10-02' }, { name: 'Tdap', date: '2020-01-09' }], vitals: [{ label: 'Blood pressure', value: '116/74', unit: 'mmHg', date: '2026-08-19' }, { label: 'Pulse', value: '66', unit: 'bpm', date: '2026-08-19' }] },
  statements: [],
  bundle: bundleOf([]),
  highlight: { title: 'Nothing is due on your own record', points: [{ text: "Sofia's school asthma plan is due January 6.", about: 'sofia', go: { words: 'school asthma plan', href: '#messages/st1?for=sofia' } }], href: '#appointments', cta: 'See your visits' },
}

// Shares custody of Sofia, Mateo and Lucas with Alicia. Neither sees the other's own record or contact details.
const daniel: RecordData = {
  patient: { id: 'daniel', name: 'Daniel Moreno', preferred: 'Daniel', dob: '1984-07-23', mrn: 'OFM-4402-3168', phone: '(555) 010-3168', email: 'daniel.moreno@example.com', address: '907 Sample Mill Rd, Springfield, OH 45000', ...plan('70415-3168'), pcp: 'Dr. Amara Okafor', pcpId: 'okafor' },
  appointments: [
    { id: 'dm1', providerId: 'okafor', type: 'Annual physical', start: '2027-02-23T08:15', minutes: 45, mode: 'In person', status: 'Upcoming', location: clinicAddr },
  ],
  threads: [],
  medications: [],
  summary: { ...blank, immunizations: [{ name: 'Influenza', date: '2026-10-09' }, { name: 'Tdap', date: '2020-01-09' }] },
  statements: [],
  bundle: bundleOf([]),
  highlight: { title: 'Your annual physical is on February 23', visitId: 'dm1', points: [{ text: "Sofia's school asthma plan is due January 6.", about: 'sofia', go: { words: 'school asthma plan', href: '#messages/st1?for=sofia' } }], href: '#appointments/dm1', cta: 'See appointments' },
}

const kidAddr = alicia.patient.address
const sfRef = { reference: 'Patient/sofia', display: 'Sofia Moreno' }
const sf = makeObs(sfRef)
const sofia: RecordData = {
  patient: { id: 'sofia', name: 'Sofia Moreno', preferred: 'Sofia', dob: '2017-06-03', mrn: 'OFM-6620-1043', phone: alicia.patient.phone, email: alicia.patient.email, address: kidAddr, ...plan('66190-1043'), pcp: 'Dr. Nina Shah', pcpId: 'shah' },
  appointments: [
    { id: 'sm1', providerId: 'shah', type: 'Asthma check-in', start: '2027-01-04T15:30', minutes: 20, mode: 'Video visit', status: 'Upcoming', location: 'Video link opens 15 minutes before', note: 'Have her inhaler and spacer handy so Dr. Shah can check the technique.' },
    { id: 'sm2', providerId: 'shah', type: 'Well-child visit', start: '2026-06-10T09:00', minutes: 30, mode: 'In person', status: 'Completed', location: peds },
  ],
  threads: [
    {
      id: 'st1', providerId: 'shah', subject: 'School asthma action plan', unread: true,
      messages: [
        { id: 'sm1m', from: 'patient', by: 'Alicia Moreno', at: '2026-12-16T07:55', body: 'The school nurse needs an updated asthma action plan for Sofia before classes start on January 6. Can you fill it in?' },
        { id: 'sm2m', from: 'shah', at: '2026-12-16T12:30', body: 'Yes. I will complete it after her check-in on January 4 and post it here the same day.' },
      ],
    },
  ],
  medications: [
    { id: 'srx1', name: 'Albuterol inhaler', dose: '90 mcg per puff', directions: '2 puffs with spacer every 4 hours as needed for wheezing', prescriber: 'Dr. Nina Shah', refillsLeft: 2, lastFilled: '2026-09-01', forCondition: 'Asthma' },
    { id: 'srx2', name: 'Epinephrine auto-injector', dose: '0.15 mg', directions: 'Use right away for a severe allergic reaction, then call 911', prescriber: 'Dr. Nina Shah', refillsLeft: 1, lastFilled: '2026-08-15', forCondition: 'Peanut allergy' },
  ],
  summary: {
    conditions: ['Mild persistent asthma'],
    allergies: [{ name: 'Peanuts', reaction: 'Hives and swelling', severity: 'Severe' }],
    immunizations: [{ name: 'Influenza', date: '2026-10-12' }, { name: 'MMR, dose 2', date: '2021-06-14' }, { name: 'Varicella, dose 2', date: '2021-06-14' }],
    vitals: [{ label: 'Height', value: '52', unit: 'in', date: '2026-06-10' }, { label: 'Weight', value: '61', unit: 'lb', date: '2026-06-10' }],
    careGaps: [{ label: 'School asthma action plan', due: 'Due before January 6' }],
  },
  statements: [
    { id: 'sms2', date: '2026-10-12', service: 'Spacer and mask for an inhaler', charged: 42, insurancePaid: 24, adjustments: 0, youOwe: 18, status: 'Due', billTo: 'usr-daniel' },
    { id: 'sms1', date: '2026-06-10', service: 'Well-child visit', charged: 210, insurancePaid: 210, adjustments: 0, youOwe: 0, status: 'Paid', billTo: 'usr-alicia' },
  ],
  bundle: bundleOf([
    {
      resourceType: 'DiagnosticReport', id: 'sf-dr-cbc', status: 'final',
      code: { coding: [{ system: LOINC, code: '718-7', display: 'Hemoglobin check' }], text: 'Hemoglobin check' },
      subject: sfRef, effectiveDateTime: '2026-06-10T09:30:00-05:00', issued: '2026-06-10T14:00:00-05:00',
      performer: [lab], resultsInterpreter: [{ reference: 'Practitioner/shah', display: 'Dr. Nina Shah' }], result: [ref('sf-hgb-2026-06')],
      conclusion: 'Normal for her age. No iron supplement needed.',
    },
    sf('sf-hgb-2026-06', '718-7', 'Hemoglobin', '2026-06-10', 12.6, 'g/dL', { low: 11.5, high: 15.5 }, 'N'),
  ]),
  highlight: { title: "Sofia's school asthma plan is due January 6", points: [{ text: 'Dr. Shah will fill it in after the video check-in on January 4 and post it in Messages.', about: 'sofia', visitId: 'sm1' }], href: '#messages/st1', cta: 'Open the message' },
}

const mateo: RecordData = {
  patient: { id: 'mateo', name: 'Mateo Moreno', preferred: 'Mateo', dob: '2020-09-12', mrn: 'OFM-6620-2281', phone: alicia.patient.phone, email: alicia.patient.email, address: kidAddr, ...plan('66190-2281'), pcp: 'Dr. Nina Shah', pcpId: 'shah' },
  appointments: [
    { id: 'mm1', providerId: 'shah', type: 'Ear check', start: '2026-11-20T16:00', minutes: 15, mode: 'In person', status: 'Completed', location: peds },
  ],
  threads: [],
  medications: [],
  summary: { ...blank, immunizations: [{ name: 'Influenza', date: '2026-10-12' }, { name: 'DTaP, dose 5', date: '2024-09-16' }, { name: 'MMR, dose 2', date: '2024-09-16' }], vitals: [{ label: 'Height', value: '45', unit: 'in', date: '2026-11-20' }, { label: 'Weight', value: '44', unit: 'lb', date: '2026-11-20' }], careGaps: [{ label: 'Well-child visit', due: 'Due by March 2027' }] },
  statements: [{ id: 'mms1', date: '2026-11-20', service: 'Sick visit, ear check', charged: 145, insurancePaid: 115, adjustments: 0, youOwe: 30, status: 'Due', billTo: 'usr-alicia' }],
  bundle: bundleOf([]),
  highlight: { title: "Mateo's flu shot is up to date", points: [{ text: 'His next well-child visit is due by March.', about: 'mateo' }, { text: 'You can book it now.', noBooking: '' }], href: '#appointments/new', cta: 'Book a visit' },
}

const lcRef = { reference: 'Patient/lucas', display: 'Lucas Moreno' }
const lucas: RecordData = {
  patient: { id: 'lucas', name: 'Lucas Moreno', preferred: 'Lucas', dob: '2011-04-28', mrn: 'OFM-6620-0389', phone: '(555) 010-0389', email: 'lucas.moreno@example.com', address: kidAddr, ...plan('66190-0389'), pcp: 'Dr. Nina Shah', pcpId: 'shah' },
  appointments: [
    { id: 'lm1', providerId: 'shah', type: 'Sports physical', start: '2027-01-13T10:40', minutes: 30, mode: 'In person', status: 'Upcoming', location: peds, note: 'Bring the school athletic form.' },
    { id: 'lm0', providerId: 'shah', type: 'Sick visit', start: '2026-05-01T15:40', minutes: 15, mode: 'In person', status: 'Completed', location: peds },
  ],
  // Private: Alicia sees these only if Lucas shares them.
  threads: [
    {
      id: 'lt1', providerId: 'shah', subject: 'Talking to you alone at my physical', unread: true,
      messages: [
        { id: 'lm1m', from: 'patient', by: 'Lucas Moreno', at: '2026-12-15T16:20', body: "I get really nervous before games and I'm not sleeping well. Can I talk to you about it at my physical, without my mom in the room?" },
        { id: 'lm2m', from: 'shah', at: '2026-12-16T10:05', body: 'Yes. Part of every teen visit is just you and me, so you won\'t have to ask in front of anyone. If it gets harder before January 13, write to me here and we will find an earlier time. If you ever feel unsafe, call or text 988, day or night.' },
      ],
    },
  ],
  medications: [
    { id: 'lrx1', name: 'Adapalene gel', dose: '0.3%', directions: 'Put a thin layer on clean, dry skin at bedtime', prescriber: 'Dr. Nina Shah', refillsLeft: 2, lastFilled: '2026-11-10', forCondition: 'Acne' },
  ],
  summary: { ...blank, conditions: ['Acne'], immunizations: [{ name: 'Influenza', date: '2026-10-12' }, { name: 'HPV, dose 2', date: '2025-11-03' }, { name: 'MenACWY', date: '2023-05-08' }, { name: 'Tdap', date: '2023-05-08' }], vitals: [{ label: 'Blood pressure', value: '112/68', unit: 'mmHg', date: '2026-05-01' }, { label: 'Pulse', value: '64', unit: 'bpm', date: '2026-05-01' }] },
  statements: [{ id: 'lms1', date: '2026-05-01', service: 'Sick visit', charged: 145, insurancePaid: 145, adjustments: 0, youOwe: 0, status: 'Paid', billTo: 'usr-alicia' }],
  bundle: bundleOf([
    {
      resourceType: 'DiagnosticReport', id: 'lc-dr-hgb', status: 'final',
      code: { coding: [{ system: LOINC, code: '718-7', display: 'Hemoglobin check' }], text: 'Hemoglobin check' },
      subject: lcRef, effectiveDateTime: '2026-05-01T16:10:00-05:00', issued: '2026-05-01T18:00:00-05:00',
      performer: [lab], resultsInterpreter: [{ reference: 'Practitioner/shah', display: 'Dr. Nina Shah' }], result: [ref('lc-hgb-2026-05')],
      conclusion: 'Normal. Being tired was from the virus, not from low iron.',
    },
    makeObs(lcRef)('lc-hgb-2026-05', '718-7', 'Hemoglobin', '2026-05-01', 14.2, 'g/dL', { low: 13.0, high: 16.0 }, 'N'),
  ]),
  highlight: { title: "Lucas's sports physical is on January 13", visitId: 'lm1', points: [{ text: 'Bring the school athletic form.', about: 'lucas' }, { text: "Some parts of a teen's record stay private between the teen and the care team." }], href: '#appointments/lm1', cta: 'See appointments' },
  own: { title: 'Your sports physical is on January 13', visitId: 'lm1', points: [{ text: 'Bring the school athletic form.' }, { text: 'Dr. Shah answered your private message.', go: { words: 'private message', href: '#messages/lt1' } }, { text: 'You choose which parent can see your messages, results and medicines. Look under Your choices.', go: { words: 'Your choices', href: '#choices/sharing' } }], href: '#appointments/lm1', cta: 'See appointments' },
}

// Alicia is also legal guardian of her niece, who shares Sofia's name.
// The record switcher tells the two apart by photo and date of birth.
const sofiaC: RecordData = {
  patient: { id: 'sofia-c', name: 'Sofia Moreno', preferred: 'Sofia', dob: '2022-02-10', mrn: 'OFM-6620-3357', phone: alicia.patient.phone, email: alicia.patient.email, address: kidAddr, ...plan('66190-3357'), pcp: 'Dr. Nina Shah', pcpId: 'shah' },
  appointments: [
    { id: 'sc1', providerId: 'shah', type: 'New-patient visit', start: '2025-11-14T09:30', minutes: 45, mode: 'In person', status: 'Completed', location: peds },
    { id: 'sc2', providerId: 'shah', type: 'Well-child visit', start: '2027-02-17T09:00', minutes: 30, mode: 'In person', status: 'Upcoming', location: peds },
  ],
  threads: [],
  medications: [],
  summary: { ...blank, allergies: [{ name: 'Amoxicillin', reaction: 'Rash', severity: 'Mild' }], immunizations: [{ name: 'Influenza', date: '2026-10-12' }, { name: 'DTaP, dose 4', date: '2023-05-22' }], careGaps: [{ label: 'Kindergarten shots (DTaP, polio, MMR, varicella)', due: 'Due before August 2027' }] },
  statements: [],
  bundle: bundleOf([]),
  highlight: { title: 'Sofia (age 4) has a well-child visit on February 17', visitId: 'sc2', points: [{ text: "This is your niece's record, not your daughter's.", about: 'sofia-c' }, { text: 'Check the photo and date of birth at the top before you act.' }], href: '#appointments/sc2', cta: 'See appointments' },
}

const jordanData: RecordData = {
  patient: jordan.patient, appointments: jordan.appointments, threads: jordan.threads, medications: jordan.medications,
  summary: jordan.record, statements: jordan.statements, bundle: resultsBundle,
  highlight: { title: 'Your A1c is down to 6.6%', points: [{ text: "That's your lowest result in a year.", about: 'jordan' }, { text: 'Dr. Okafor left you a note about it.' }], href: '#messages/t1', cta: 'Read the note' },
}

export const records: Record<string, RecordData> = { jordan: jordanData, marcus, evelyn, alicia, daniel, sofia, mateo, lucas, 'sofia-c': sofiaC }

const teenNote = 'Lucas is 15. Under the clinic\'s teen privacy policy, parents can see visits, bills and immunizations. Messages, results and medications stay between Lucas and the care team, unless Lucas shares them.'

/** In the order the sign-in page shows them, with each family together. */
export const personas: Persona[] = [
  {
    id: 'single', title: 'Single patient', summary: 'Jordan manages their own care: diabetes follow-ups, results and refills.',
    user: { id: 'usr-jordan', name: 'Jordan Rivera', username: 'jrivera.demo', phone: jordan.patient.phone },
    access: [{ recordId: 'jordan', relation: 'self', label: 'You', level: 'full' }],
  },
  {
    id: 'caregiver', title: 'Caregiver for a parent', summary: 'Marcus helps his mother Evelyn with appointments, results and medicines.',
    user: { id: 'usr-marcus', name: 'Marcus Bell', username: 'mbell.demo', phone: marcus.patient.phone },
    access: [
      { recordId: 'marcus', relation: 'self', label: 'You', level: 'full' },
      { recordId: 'evelyn', relation: 'caregiver', label: 'Your mother', level: 'full', grantedBy: 'Evelyn Bell', grantedOn: '2026-03-02', expires: '2027-03-02' },
    ],
  },
  {
    id: 'sharing', title: 'Patient who shares access', summary: 'Evelyn chooses which parts of her record her son Marcus can see.',
    user: { id: 'usr-evelyn', name: 'Evelyn Bell', username: 'ebell.demo', phone: evelyn.patient.phone },
    access: [{ recordId: 'evelyn', relation: 'self', label: 'You', level: 'full' }],
  },
  {
    id: 'parent', title: 'Parent of three', summary: 'Alicia manages care for Sofia (9), Mateo (6) and Lucas (15), whose record is partly private, and for her niece, also named Sofia (4).',
    user: { id: 'usr-alicia', name: 'Alicia Moreno', username: 'amoreno.demo', phone: alicia.patient.phone },
    access: [
      { recordId: 'alicia', relation: 'self', label: 'You', level: 'full' },
      { recordId: 'sofia', relation: 'parent', label: 'Daughter, 9', level: 'full', grantedBy: 'Parent or guardian', grantedOn: '2017-06-03', expires: '2030-06-03' },
      { recordId: 'mateo', relation: 'parent', label: 'Son, 6', level: 'full', grantedBy: 'Parent or guardian', grantedOn: '2020-09-12', expires: '2033-09-12' },
      { recordId: 'lucas', relation: 'parent', label: 'Son, 15', level: 'limited', grantedBy: 'Parent or guardian', grantedOn: '2011-04-28', expires: '2029-04-28', limitNote: teenNote },
      { recordId: 'sofia-c', relation: 'parent', label: 'Niece, 4, legal guardian', level: 'full', grantedBy: 'Guardianship papers on file', grantedOn: '2025-11-14', expires: '2040-02-10' },
    ],
  },
  {
    id: 'coparent', title: 'Parent with joint custody', summary: 'Daniel shares custody of Sofia (9), Mateo (6) and Lucas (15) with Alicia. Both see the children, but not each other\'s details.',
    user: { id: 'usr-daniel', name: 'Daniel Moreno', username: 'dmoreno.demo', phone: daniel.patient.phone },
    access: [
      { recordId: 'daniel', relation: 'self', label: 'You', level: 'full' },
      { recordId: 'sofia', relation: 'parent', label: 'Daughter, 9', level: 'full', grantedBy: 'Parent or guardian', grantedOn: '2017-06-03', expires: '2030-06-03' },
      { recordId: 'mateo', relation: 'parent', label: 'Son, 6', level: 'full', grantedBy: 'Parent or guardian', grantedOn: '2020-09-12', expires: '2033-09-12' },
      { recordId: 'lucas', relation: 'parent', label: 'Son, 15', level: 'limited', grantedBy: 'Parent or guardian', grantedOn: '2011-04-28', expires: '2029-04-28', limitNote: teenNote },
    ],
  },
  {
    id: 'teen', title: 'Teen with private records', summary: 'Lucas (15) decides what each of his parents, Alicia and Daniel, can see of his messages, results and medicines.',
    user: { id: 'usr-lucas', name: 'Lucas Moreno', username: 'lmoreno.demo', phone: lucas.patient.phone },
    access: [{ recordId: 'lucas', relation: 'self', label: 'You', level: 'full' }],
  },
]

export const personaById = (id: string) => personas.find(p => p.id === id)!
