import { describe, expect, it } from 'vitest'
import { AuditLog } from './audit'
import { codesMatch, newCode } from './mfa'
import { maskEmail, maskTail } from './mask'
import { checkAttachment, cleanText, validateMessage } from './sanitize'

describe('audit hash chain', () => {
  it('links entries and verifies an untouched log', async () => {
    const log = new AuditLog()
    await log.record('pt', 'SIGN_IN_STARTED', 'session')
    await log.record('pt', 'VIEW', 'results')
    await log.record('pt', 'PHI_REVEAL', 'medical record number')
    const e = log.list()
    expect(e).toHaveLength(3)
    expect(e[1].prevHash).toBe(e[0].hash)
    expect(await AuditLog.verify(e)).toBeNull()
  })

  it('keeps order when many writes arrive at once', async () => {
    const log = new AuditLog()
    await Promise.all(Array.from({ length: 20 }, (_, i) => log.record('pt', 'VIEW', `page-${i}`)))
    expect(log.list().map(e => e.seq)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    expect(await AuditLog.verify(log.list())).toBeNull()
  })

  it('finds an edited entry', async () => {
    const log = new AuditLog()
    for (const r of ['a', 'b', 'c', 'd']) await log.record('pt', 'VIEW', r)
    const copy = log.list().map(e => ({ ...e }))
    copy[1].resource = 'tampered'
    expect(await AuditLog.verify(copy)).toBe(2)
  })

  it('finds a deleted entry', async () => {
    const log = new AuditLog()
    for (const r of ['a', 'b', 'c']) await log.record('pt', 'VIEW', r)
    const copy = log.list().filter(e => e.seq !== 2)
    expect(await AuditLog.verify(copy)).toBe(3)
  })
})

describe('second factor', () => {
  it('makes 6-digit codes', () => {
    for (let i = 0; i < 50; i++) expect(newCode()).toMatch(/^\d{6}$/)
  })
  it('compares codes exactly', () => {
    expect(codesMatch('123456', '123456')).toBe(true)
    expect(codesMatch('123456', '123457')).toBe(false)
    expect(codesMatch('12345', '123456')).toBe(false)
  })
})

describe('masking', () => {
  it('shows only the last characters and keeps separators', () => {
    expect(maskTail('OFM-2048-4821')).toBe('•••-••••-4821')
    expect(maskTail('(555) 010-4821')).toBe('(•••) •••-4821')
  })
  it('masks the local part of an email', () => {
    expect(maskEmail('jordan@example.com')).toBe('j•••••@example.com')
  })
})

describe('input hygiene', () => {
  it('strips control and direction-override characters', () => {
    expect(cleanText('hi\u0000 there\u202E')).toBe('hi there')
  })
  it('caps length', () => {
    expect(cleanText('x'.repeat(5000))).toHaveLength(2000)
  })
  it('leaves markup as plain text for React to escape', () => {
    expect(cleanText('<img src=x onerror=alert(1)>')).toBe('<img src=x onerror=alert(1)>')
  })
  it('validates a message', () => {
    expect(validateMessage({ to: '', subject: 'a', body: 'short' })).toHaveLength(3)
    expect(validateMessage({ to: 'okafor', subject: 'Refill', body: 'Can I get a refill please?' })).toEqual([])
  })
  it('allows only listed attachment types and sizes', () => {
    expect(checkAttachment('labs.pdf', 'application/pdf', 1000)).toBeNull()
    expect(checkAttachment('labs.pdf.exe', 'application/octet-stream', 1000)).toMatch(/Only PDF/)
    expect(checkAttachment('photo.png', 'application/pdf', 1000)).toMatch(/Only PDF/)
    expect(checkAttachment('scan.pdf', 'application/pdf', 6 * 1024 * 1024)).toMatch(/5 MB/)
    expect(checkAttachment('empty.pdf', 'application/pdf', 0)).toMatch(/empty/)
  })
})
