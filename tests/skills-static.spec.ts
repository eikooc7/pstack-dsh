import assert from 'node:assert/strict'
import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseSkillMarkdown } from '../src/frontmatter.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SKILLS = join(ROOT, 'skills')
const AGENTS = join(ROOT, 'agents')

async function walk(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...await walk(path))
    else out.push(path)
  }
  return out
}

async function skillDirs(): Promise<string[]> {
  const entries = await readdir(SKILLS, { withFileTypes: true })
  return entries.filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
}

async function parseAll() {
  const parsed: { dir: string; name: string; description: string; content: string; file: string }[] = []
  for (const dir of await skillDirs()) {
    const file = join(SKILLS, dir, 'SKILL.md')
    const text = await readFile(file, 'utf8')
    const result = parseSkillMarkdown(text, dir)
    assert.ok(result, `${dir}: frontmatter must parse (name kebab-case, description present)`)
    parsed.push({ dir, file, name: result.frontmatter.name, description: result.frontmatter.description, content: result.content })
  }
  return parsed
}

describe('skill tree invariants', () => {
  it('gives every skill directory a parseable SKILL.md whose name matches the directory', async () => {
    for (const skill of await parseAll()) {
      assert.equal(skill.name, skill.dir, `skills/${skill.dir}: frontmatter name must match its directory`)
      assert.ok(skill.description.trim().length > 0, `skills/${skill.dir}: description must not be empty`)
    }
  })

  it('keeps skill names unique', async () => {
    const names = (await parseAll()).map(skill => skill.name)
    assert.deepEqual(names, [...new Set(names)].sort(), 'skill names must be unique')
  })

  it('resolves every relative markdown link inside a skill', async () => {
    const broken: string[] = []
    for (const file of await walk(SKILLS)) {
      if (!file.endsWith('.md')) continue
      const text = await readFile(file, 'utf8')
      const rel = file.slice(ROOT.length + 1).replaceAll('\\', '/')
      for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
        const href = match[1]!
        if (/^(https?:|#|mailto:)/.test(href)) continue
        const target = resolve(dirname(file), href.split('#')[0]!)
        try {
          await stat(target)
        } catch {
          broken.push(`${rel}: ${href}`)
        }
      }
    }
    assert.deepEqual(broken, [])
  })

  it('resolves every backticked reference/playbook path against its skill root', async () => {
    const dangling: string[] = []
    for (const file of await walk(SKILLS)) {
      if (!file.endsWith('.md')) continue
      const rel = file.slice(SKILLS.length + 1).replaceAll('\\', '/')
      const skillRoot = join(SKILLS, rel.split('/')[0]!)
      const text = await readFile(file, 'utf8')
      for (const match of text.matchAll(/`((?:references|playbooks|scripts)\/[^`\s<]+)`/g)) {
        const target = join(skillRoot, match[1]!)
        try {
          await stat(target)
        } catch {
          dangling.push(`${rel}: ${match[1]}`)
        }
      }
    }
    assert.deepEqual(dangling, [])
  })

  it('keeps agent briefs in agents/', async () => {
    const files = (await readdir(AGENTS)).filter(name => name.endsWith('.md')).sort()
    assert.deepEqual(files, ['comment-sicko.md', 'poteto-agent.md'])
    for (const file of files) {
      const text = await readFile(join(AGENTS, file), 'utf8')
      assert.ok(text.startsWith('---'), `agents/${file}: frontmatter required`)
      assert.match(text, /^name: /m)
    }
  })

  it('keeps the documented counts equal to the tree', async () => {
    const skills = await skillDirs()
    const principles = skills.filter(name => name.startsWith('principle-'))
    const playbooks = (await readdir(join(SKILLS, 'poteto-mode', 'playbooks'))).filter(name => name.endsWith('.md'))

    assert.equal(principles.length, 24, 'principle-* skills')
    assert.equal(playbooks.length, 22, 'poteto-mode playbooks')

    const harness = await readFile(join(ROOT, 'HARNESS.md'), 'utf8')
    assert.match(
      harness,
      new RegExp(`${playbooks.length} playbooks and ${principles.length} principles`),
      'HARNESS.md must state the current playbook and principle counts',
    )
    const readme = await readFile(join(ROOT, 'README.md'), 'utf8')
    assert.match(
      readme,
      new RegExp(`The ${playbooks.length} playbooks and ${principles.length} principles`),
      'README.md must state the current playbook and principle counts',
    )
  })

  it('does not keep Cursor/Grok call-layer fields in agent-facing text', async () => {
    const forbidden: { id: string; re: RegExp; allow: string[] }[] = [
      { id: 'AskQuestion', re: /AskQuestion/, allow: ['skills/setup-pstack/references/spawn.md'] },
      { id: 'TodoWrite', re: /TodoWrite/, allow: [] },
      { id: 'pstack-models.mdc', re: /pstack-models\.mdc/, allow: [] },
      { id: '~/.cursor path', re: /~\/\.cursor/, allow: ['skills/setup-pstack/SKILL.md', 'skills/reflect/SKILL.md'] },
      { id: 'subagent_type assignment', re: /subagent_type\s*[:=]/, allow: ['skills/setup-pstack/references/spawn.md'] },
      { id: 'environment cloud', re: /environment:\s*"cloud"/, allow: [] },
      { id: 'cursor-team-kit', re: /cursor-team-kit/, allow: ['skills/poteto-help/SKILL.md'] },
    ]
    const hits: string[] = []
    const files = [...await walk(SKILLS), ...await walk(AGENTS)].filter(file => file.endsWith('.md'))
    for (const file of files) {
      const rel = file.slice(ROOT.length + 1).replaceAll('\\', '/')
      const text = await readFile(file, 'utf8')
      for (const rule of forbidden) {
        if (rule.allow.includes(rel)) continue
        if (rule.re.test(text)) hits.push(`${rel}: ${rule.id}`)
      }
    }
    assert.deepEqual(hits, [])
  })
})
