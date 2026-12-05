import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createSkillProvider } from '../src/skills-provider.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SKILLS = join(ROOT, 'skills')

async function walkMd(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const name of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, name.name)
    if (name.isDirectory()) out.push(...await walkMd(path))
    else if (name.name.endsWith('.md')) out.push(path)
  }
  return out
}

describe('skill call sites', () => {
  it('does not invoke the retired how-critics role from skills', async () => {
    const hits: string[] = []
    for (const file of await walkMd(SKILLS)) {
      const text = await readFile(file, 'utf8')
      // Match JSON, YAML, and JavaScript role arguments while allowing retirement notes.
      if (/["']?role["']?\s*[:=]\s*["'`]?how-critics\b/.test(text)
        || /pstack_spawn[^\n]*\bhow-critics\b/.test(text)) {
        hits.push(file.slice(ROOT.length + 1))
      }
    }
    assert.deepEqual(hits, [])
  })

  it('registers poteto-mode as kebab-case', async () => {
    const provider = createSkillProvider(SKILLS)
    const listed = await provider.list()
    assert.ok(listed.some(skill => skill.name === 'poteto-mode'))
    assert.ok(!listed.some(skill => skill.name === 'Poteto Mode'))
    const loaded = await provider.get({ name: 'poteto-mode' })
    assert.ok(loaded)
    assert.match(loaded.content, /pstack_spawn/)
  })

  it('makes Arena artifact handoff authoritative in DSH', async () => {
    const arena = await readFile(join(SKILLS, 'arena', 'SKILL.md'), 'utf8')
    assert.match(arena, /only completion channel/)
    assert.match(arena, /Do not invoke `\/poteto-mode` from a candidate/)
    assert.match(arena, /`send_message` as optional/)
    assert.match(arena, /[Ii]nspect the assigned directory after settlement/)
  })

  it('exposes pstack_spawn without model or effort fields', async (t) => {
    const { spawnTool } = await import('../src/tools.ts').catch(() => ({ spawnTool: undefined }))
    if (spawnTool === undefined) {
      t.skip('src/tools.ts needs the DSH peer packages; run this assertion in a profile checkout')
      return
    }
    const tool = spawnTool({})
    const keys = Object.keys(tool.parameters)
    assert.deepEqual(keys.sort(), ['description', 'prompt', 'role', 'route_index', 'run_in_background'])
    assert.ok(!('model' in tool.parameters))
    assert.ok(!('reasoning_effort' in tool.parameters))
    assert.ok(!('thinking' in tool.parameters))
    assert.ok(!('isolation' in tool.parameters))
    assert.ok(!('subagent_type' in tool.parameters))
  })
})
