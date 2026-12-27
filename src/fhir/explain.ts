import { rangeText, type LabResult } from './results'

/**
 * Plain-language explanations, written for a patient reading results at home,
 * possibly before their doctor has seen them. Short sentences, everyday words,
 * no diagnosis. Returned as plain strings and rendered as text only.
 */
const WHAT_IT_MEASURES: Record<string, string> = {
  '4548-4': 'Your average blood sugar over the past 2 to 3 months.',
  '2093-3': "All the cholesterol in your blood, the 'good' and 'bad' kinds together.",
  '13457-7': "The 'bad' cholesterol that can build up in artery walls. Lower is better.",
  '2085-9': "The 'good' cholesterol that helps clear other cholesterol away. Higher is better.",
  '2571-8': 'A type of fat in your blood. It goes up with sugar, alcohol and recent meals.',
  '1558-6': 'Your blood sugar after not eating for at least 8 hours.',
  '2160-0': 'A waste product your kidneys filter out. It is one way to check how well your kidneys work.',
  '98979-8': 'An estimate of how well your kidneys filter your blood, worked out from your creatinine. Higher is better.',
  '2823-3': 'A mineral that helps your heart and muscles work. Some blood pressure medicines can change it.',
  '2951-2': "A mineral that keeps your body's water balance steady.",
}

/** Extra context for a specific test when it's out of range. */
const CONTEXT: Record<string, (r: LabResult) => string | undefined> = {
  '4548-4': r => r.flag === 'high'
    ? `The lab's range is for people without diabetes. Many people with diabetes aim for under 7% with their doctor, and ${r.value < 7 ? 'yours is under that' : 'yours is above that'}.`
    : undefined,
  '2571-8': r => r.flag === 'high'
    ? 'Eating within about 12 hours of the test can raise it, so your doctor will read it alongside your other numbers.'
    : undefined,
  '1558-6': r => r.flag === 'high'
    ? 'Your doctor will usually read this together with your A1c, which shows the longer-term picture.'
    : undefined,
}

export interface Explanation {
  status: string
  meaning: string
  comparison: string
  context?: string
  nextStep: string
}

export function explain(r: LabResult): Explanation {
  const where = r.flag === 'high' ? 'above' : r.flag === 'low' ? 'below' : 'within'
  const value = `${r.value}${r.unit ? ` ${r.unit}` : ''}`
  return {
    status: r.flag === 'high' ? 'Higher than the normal range'
      : r.flag === 'low' ? 'Lower than the normal range'
      : r.flag === 'normal' ? 'In the normal range' : 'No range to compare with',
    meaning: WHAT_IT_MEASURES[r.loinc] ?? 'Your care team can tell you what this test checks.',
    comparison: r.flag === 'unknown'
      ? `Your result is ${value}. The lab didn't give a normal range for this test.`
      : `Your result is ${value}, which is ${where} the lab's normal range of ${rangeText(r)}.`,
    context: CONTEXT[r.loinc]?.(r),
    nextStep: r.flag === 'normal'
      ? 'Nothing to do for this one unless your care team says otherwise.'
      : "A number outside the range isn't always a problem. If you'd like to go over it with your doctor, book a follow-up.",
  }
}
