/**
 * Stand-ins for the photo a clinic takes at a patient's first (new-patient)
 * visit. These are simple illustrations drawn from a few settings, never
 * photos of real people.
 */
export interface Photo {
  skin: string
  hair: string
  style: 'short' | 'long' | 'curly' | 'bun' | 'buzz' | 'pigtails'
  shirt: string
  bg: string
  glasses?: boolean
  /** Date of the new-patient visit when the photo was taken. */
  takenOn: string
}

export const photos: Record<string, Photo> = {
  jordan: { skin: '#c68642', hair: '#2b1b12', style: 'short', shirt: '#2f6f8f', bg: '#d8eef0', takenOn: '2023-01-19' },
  marcus: { skin: '#8d5524', hair: '#1c1310', style: 'buzz', shirt: '#4a5a8a', bg: '#e4e8f4', takenOn: '2019-06-04' },
  evelyn: { skin: '#e8b98f', hair: '#d9d6d0', style: 'bun', shirt: '#8a4a6a', bg: '#f3e4ec', glasses: true, takenOn: '2019-03-02' },
  alicia: { skin: '#d9a066', hair: '#3b2416', style: 'long', shirt: '#2f7d5a', bg: '#e2f2ea', takenOn: '2016-08-30' },
  sofia: { skin: '#d9a066', hair: '#3b2416', style: 'pigtails', shirt: '#c05a3c', bg: '#f8e6de', takenOn: '2017-06-10' },
  mateo: { skin: '#d9a066', hair: '#24160d', style: 'curly', shirt: '#3c6fc0', bg: '#e2ebf8', takenOn: '2020-09-19' },
  lucas: { skin: '#c99260', hair: '#24160d', style: 'short', shirt: '#4b4b4b', bg: '#ececec', takenOn: '2011-05-05' },
  'sofia-c': { skin: '#f0c9a0', hair: '#8a5a2b', style: 'curly', shirt: '#7a5ab0', bg: '#ece4f6', takenOn: '2025-11-14' },
}
