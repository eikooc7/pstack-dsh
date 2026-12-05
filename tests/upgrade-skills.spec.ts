import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createSkillProvider } from '../src/skills-provider.ts'

const root = fileURLToPath(new URL('../skills', import.meta.url))

describe('upstream 0.15 DSH skill availability', () => {
  it('discovers both new principles and loads their content through the provider', async () => {
    const provider = createSkillProvider(root)
    const skills = await provider.list()
    for (const name of ['principle-attack-the-premise', 'principle-test-behavior-not-implementation', 'principle-explain-the-number']) {
      const listed = skills.find(skill => skill.name === name)
      assert.equal(listed?.invocation.modelInvocable, true, name)
      const loaded = await provider.get({ name })
      assert.equal(loaded?.name, name)
      assert.equal(loaded?.invocation.modelInvocable, true)
    }
    const attack = await provider.get({ name: 'principle-attack-the-premise' })
    assert.ok(attack?.content.includes('Attack the Premise'))
    const explain = await provider.get({ name: 'principle-explain-the-number' })
    assert.ok(explain?.content.includes('Explain the Number'))
  })

  it('keeps all principle and common workflow skills available to the model', async () => {
    const provider = createSkillProvider(root)
    const names = (await readdir(root)).filter(name => name.startsWith('principle-'))
    assert.equal(names.length, 24)
    for (const name of [...names, 'how', 'why', 'unslop', 'typescript-best-practices']) {
      const skill = await provider.get({ name })
      assert.equal(skill?.invocation.modelInvocable, true, name)
    }
    assert.equal(await provider.get({ name: 'make-bot-ui' }), undefined)
  })
})
