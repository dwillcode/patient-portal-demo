/**
 * What the patient takes home from each past visit, by visit id: a plain
 * summary, next steps and the doctor's own note. Made up, like all the data.
 *
 * The summary is translated (data-es.ts). The note isn't: it stays in the
 * doctor's words, with hard terms marked by the glossary.
 *
 * `hidden` stands for a teen's private visit. The text isn't here at all, so
 * a parent's browser never receives it.
 */
export type StepLink =
  | { go: 'visit'; id: string; providerId: string }
  | { go: 'book' | 'message'; providerId: string }
  | { go: 'results'; id: string }
  | { go: 'medications' }
  | { go: 'record' }
export interface Summary {
  why: string
  decided: string[]
  steps: { text: string; to?: StepLink }[]
  /** Signs that mean the patient should call. */
  watch?: string
  /** The same in a few short, simple sentences, for someone who turns on easy-read notes. */
  easy: string[]
  note: [part: 'History' | 'Exam' | 'Assessment' | 'Plan', text: string][]
}

export const summaries: Record<string, Summary> = {
  a3: {
    why: 'A yearly physical and a check on type 2 diabetes.',
    decided: [
      'Blood pressure was 128/82. Keep taking lisinopril every morning.',
      'A1c was 6.9%, just under the goal of 7%. The metformin dose stays the same for now.',
      'You had the flu and COVID-19 vaccines.',
    ],
    steps: [
      { text: 'Get a diabetic eye exam. Send us a message if you need a referral.', to: { go: 'message', providerId: 'okafor' } },
      { text: 'Repeat the A1c test in December.', to: { go: 'results', id: 'dr-a1c-2026-12' } },
      { text: 'Come back in January to talk about the metformin dose and have a urine test for kidney health.', to: { go: 'visit', id: 'a1', providerId: 'okafor' } },
      { text: 'Keep up the evening walks.' },
    ],
    easy: [
      'Your blood pressure was close to the goal. Take lisinopril every morning.',
      'Your blood sugar was good. Keep taking the same metformin.',
      'You had two shots: flu and COVID-19.',
      'Next: get an eye exam, and come back in January.',
    ],
    note: [
      ['History', 'Here for annual physical. Type 2 diabetes since 2023, hypertension and high cholesterol. Walks most evenings. No chest pain, low blood sugar or numbness in the feet.'],
      ['Exam', 'Blood pressure 128/82 mmHg, pulse 72, weight 196 lb. Heart and lungs normal. Monofilament test shows normal feeling in both feet.'],
      ['Assessment', 'Type 2 diabetes, improving. A1c 6.9%, goal under 7%. Kidney function normal. Hypertension, close to goal. High cholesterol, on atorvastatin.'],
      ['Plan', 'Continue metformin, lisinopril and atorvastatin. Influenza and COVID-19 vaccines given. Eye exam due. Repeat A1c in December. Follow up in January with urine albumin.'],
    ],
  },
  a4: {
    why: 'A first visit with a diabetes specialist, to see whether the treatment plan is working.',
    decided: [
      'A1c came down from 7.4% to 7.1%, so the plan is working.',
      'No new medicine is needed. Keep taking metformin with dinner.',
      'We set a goal together: an A1c under 7%.',
    ],
    steps: [
      { text: 'Walk for 20 to 30 minutes after dinner on most days.' },
      { text: 'Take both metformin tablets with dinner.', to: { go: 'medications' } },
      { text: 'Have a video check-in this winter.', to: { go: 'visit', id: 'a2', providerId: 'park' } },
    ],
    easy: [
      'Your blood sugar is getting better.',
      'You do not need a new medicine.',
      'Take metformin with dinner.',
      'Next: walk after dinner, and have a video visit this winter.',
    ],
    note: [
      ['History', 'Referred for type 2 diabetes, diagnosed 2023. Takes metformin as directed, with no stomach upset. No episodes of hypoglycemia.'],
      ['Exam', 'Looks well. Thyroid normal in size. Normal pulses in both feet.'],
      ['Assessment', 'Type 2 diabetes, improving on metformin alone. A1c 7.1%, down from 7.4% in April.'],
      ['Plan', 'Continue metformin 1,000 mg with dinner. Goal A1c under 7%. Discussed walking after meals. Return in about six months, by video if stable.'],
    ],
  },
  eb2: {
    why: 'A yearly Medicare wellness visit.',
    decided: [
      'Blood pressure was 138/84. Keep taking amlodipine every morning.',
      'Kidney function is a little lower than last year. We will test it again in three months.',
      'We ordered a blood count and a thyroid test.',
    ],
    steps: [
      { text: 'Have the blood count and thyroid test within a week.', to: { go: 'results', id: 'ev-dr-cbc-tsh' } },
      { text: 'Ask for an alendronate refill. None are left.', to: { go: 'medications' } },
      { text: 'Come back in January to check blood pressure and thyroid.', to: { go: 'visit', id: 'eb1', providerId: 'okafor' } },
      { text: 'Have a bone density scan by March. Send us a message to set it up.', to: { go: 'message', providerId: 'okafor' } },
    ],
    watch: 'Call us about dizziness, a fall, or new swelling in the legs.',
    easy: [
      'Keep taking amlodipine every morning for blood pressure.',
      'The kidneys work a little less well than last year. We will check them again.',
      'Next: have two blood tests, and come back in January.',
      'A bone scan is also needed by March.',
    ],
    note: [
      ['History', 'Medicare annual wellness visit, here with son. Hypertension, hypothyroidism and osteoporosis. More tired than usual this fall. No falls in the past year.'],
      ['Exam', 'Blood pressure 138/84 mmHg, pulse 68, weight 142 lb. Heart regular, lungs clear. No swelling in the legs. Steady when walking.'],
      ['Assessment', 'Creatinine 1.18 mg/dL, slightly up from last year. Potassium normal. Fatigue, cause not yet clear. Hypertension, fair control.'],
      ['Plan', 'Continue amlodipine, levothyroxine and alendronate. Blood count and TSH for fatigue. Repeat kidney tests in three months. Bone density scan by March. Follow up in January.'],
    ],
  },
  am1: {
    why: 'A yearly physical.',
    decided: ['Everything we checked was normal.', 'No medicines are needed.'],
    steps: [
      { text: 'Get a flu shot in the fall.', to: { go: 'record' } },
      { text: 'Book the next yearly physical for August.', to: { go: 'book', providerId: 'okafor' } },
    ],
    easy: [
      'You are healthy.',
      'You do not need any medicine.',
      'Next: get a flu shot, and come back in August.',
    ],
    note: [
      ['History', 'Here for annual physical. No concerns today. Sleeps about six hours a night. Does not smoke.'],
      ['Exam', 'Blood pressure 116/74 mmHg, pulse 66. Heart, lungs and abdomen normal.'],
      ['Assessment', 'Healthy adult.'],
      ['Plan', 'Influenza vaccine in the fall. Discussed sleep. Return in one year.'],
    ],
  },
  sm2: {
    why: 'A yearly check-up, and a look at how the asthma is doing.',
    decided: [
      'Height and weight are on track: 52 inches and 61 pounds.',
      'Hemoglobin was normal, so no iron supplement is needed.',
      'The albuterol inhaler stays the same. Use it with the spacer.',
    ],
    steps: [
      { text: 'Keep the inhaler and the epinephrine auto-injector close by, at school too.', to: { go: 'medications' } },
      { text: 'Bring the school asthma form to us before winter classes start.', to: { go: 'message', providerId: 'shah' } },
      { text: 'Have an asthma check-in this winter.', to: { go: 'visit', id: 'sm1', providerId: 'shah' } },
    ],
    watch: 'Call us if the inhaler is needed more than two days a week. Call 911 if breathing is hard work or the inhaler does not help.',
    easy: [
      'Height and weight are good.',
      'The asthma inhaler stays the same. Use it with the spacer.',
      'Next: keep the inhaler and the allergy pen close, at school too.',
      'Bring us the school asthma form, and come back this winter.',
    ],
    note: [
      ['History', 'Well-child visit, age 9. Mild persistent asthma. Coughs when running in cold air. Peanut allergy, no reactions this year. Doing well in school.'],
      ['Exam', 'Height 52 inches, weight 61 lb. Lungs clear, no wheezing. Uses the spacer well.'],
      ['Assessment', 'Healthy 9-year-old. Mild persistent asthma, stable. Severe peanut allergy. Hemoglobin 12.6 g/dL, normal.'],
      ['Plan', 'Continue albuterol with spacer as needed. Epinephrine auto-injector at home and at school. Update the school asthma action plan. Asthma check in winter.'],
    ],
  },
  mm1: {
    why: 'Ear pain after a cold.',
    decided: [
      'There is some fluid behind the right eardrum, but no infection.',
      'No antibiotic is needed. The fluid usually clears up by itself.',
    ],
    steps: [
      { text: 'Give plenty of fluids and rest.' },
      { text: 'Book a yearly check-up by March. We will look at the ear again then.', to: { go: 'book', providerId: 'shah' } },
    ],
    watch: 'Call us about a fever, worse pain, fluid coming out of the ear, or trouble hearing after three months.',
    easy: [
      'There is fluid behind the right ear. It is not infected.',
      'No medicine is needed for it. It usually goes away by itself.',
      'Next: rest, drink plenty, and come back by March.',
    ],
    note: [
      ['History', 'Age 6. Right ear pain for two days after a cold. No fever. Eating and drinking normally.'],
      ['Exam', 'Weight 44 lb. Right middle ear effusion, eardrum not red or bulging. Left ear normal. Lungs clear.'],
      ['Assessment', 'Right middle ear effusion after a viral cold. No sign of infection.'],
      ['Plan', 'No antibiotic. Watchful waiting. Return for fever, worse pain or drainage. Check the ear at the next well-child visit.'],
    ],
  },
  sc1: {
    why: 'A first visit with a new doctor.',
    decided: [
      'Growth and development are on track.',
      'We added an amoxicillin allergy to the record. It caused a rash.',
    ],
    steps: [
      { text: 'Tell every doctor, dentist and pharmacist about the amoxicillin allergy.', to: { go: 'record' } },
      { text: 'Have a yearly check-up this winter.', to: { go: 'visit', id: 'sc2', providerId: 'shah' } },
      { text: 'Get the kindergarten shots before August 2027.' },
    ],
    easy: [
      'Growth is good.',
      'Amoxicillin caused a rash. Do not give this medicine.',
      'Next: tell every doctor, dentist and pharmacist about the allergy.',
      'Come back this winter. The school shots are due before August 2027.',
    ],
    note: [
      ['History', 'Age 3, new to the practice, here with legal guardian. Rash with amoxicillin last year. No other health problems.'],
      ['Exam', 'Growth on track. Heart, lungs and ears normal. Speaks in full sentences.'],
      ['Assessment', 'Healthy 3-year-old. Amoxicillin allergy, mild.'],
      ['Plan', 'Allergy added to the chart. Earlier vaccine records reviewed. Kindergarten vaccines before August 2027.'],
    ],
  },
  // Private: opens only for Lucas, never for a parent. See wholeCare in choices.ts.
  lm0: {
    why: 'A sore throat, and feeling tired for a week.',
    decided: [
      'The strep test was negative. This is a virus, so antibiotics would not help.',
      'A blood test for low iron was normal.',
      'You have acne on your face. We started a gel to use at bedtime.',
    ],
    steps: [
      { text: 'Rest, and drink plenty of water until your throat feels better.' },
      { text: 'Use the gel every night. It can take 8 to 12 weeks to work.', to: { go: 'medications' } },
      { text: 'Come back for a sports physical before the season.', to: { go: 'visit', id: 'lm1', providerId: 'shah' } },
    ],
    watch: 'You have trouble breathing or swallowing, or a fever for more than 3 days.',
    easy: [
      'Your sore throat is from a virus. It will go away by itself.',
      'Your blood test was normal.',
      'Next: use the skin gel every night, and come back for a sports physical.',
    ],
    note: [
      ['History', 'Sore throat and fatigue for 7 days. No cough or rash. Time alone with the patient at this visit, as at every teen visit. Asked about treatment for acne.'],
      ['Exam', 'Blood pressure 112/68, pulse 64. Throat red, no exudate. No swollen glands. Mild acne on the forehead and cheeks.'],
      ['Assessment', 'Viral pharyngitis, rapid strep negative. Hemoglobin 14.2, normal. Mild acne.'],
      ['Plan', 'Supportive care. Adapalene 0.3% gel nightly. Sports physical before the season.'],
    ],
  },
}
