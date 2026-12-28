/** The two built pages: patients never download admin code, and the admin app never carries patient records. */
import { expect, it } from 'vitest'
import { build } from 'vite'
import type { OutputChunk, RollupOutput } from 'rollup'

it('keeps admin code out of the portal and patient records out of the admin app', async () => {
  const { output } = await build({ logLevel: 'silent', build: { write: false } }) as RollupOutput
  const chunks = output.filter((o): o is OutputChunk => o.type === 'chunk')
  const all = (entry: string) => {
    const seen = new Set<string>()
    const add = (f: string) => { if (seen.has(f)) return; seen.add(f); const c = chunks.find(x => x.fileName === f)!; [...c.imports, ...c.dynamicImports].forEach(add) }
    add(chunks.find(c => c.isEntry && c.name === entry)!.fileName)
    return [...seen].map(f => chunks.find(c => c.fileName === f)!)
  }
  const portal = all('portal'), admin = all('admin')
  const code = (c: OutputChunk[]) => c.map(x => x.code).join('\n')
  const files = (c: OutputChunk[]) => c.flatMap(x => x.moduleIds)
  expect(files(portal).filter(f => f.includes('/src/admin/'))).toEqual([])
  expect(files(admin).filter(f => /\/src\/(data|fhir|i18n|views|assistant)\//.test(f))).toEqual([])
  expect(code(portal)).toContain('Jordan Rivera')
  expect(code(admin)).toContain('Robin Castellano')
  expect(code(portal)).not.toMatch(/Robin Castellano|Dana Whitfield|ppd\.config\.history/)
  expect(code(admin)).not.toMatch(/Jordan Rivera|Evelyn|Alicia Moreno|OFM-\d/)
}, 60_000)
