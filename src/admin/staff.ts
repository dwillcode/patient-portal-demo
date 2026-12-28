/** Made-up staff for the demo. An editor drafts changes; an approver can also publish them. */
export interface Staff { id: string; name: string; role: 'Editor' | 'Approver'; can: string }
export const staff: Staff[] = [
  { id: 'dana', name: 'Dana Whitfield', role: 'Editor', can: 'Changes settings, previews them and sends them for approval.' },
  { id: 'robin', name: 'Robin Castellano', role: 'Approver', can: 'Does everything an editor does, and publishes changes to patients.' },
]
export const staffName = (id: string) => staff.find(s => s.id === id)?.name ?? 'Unknown'
