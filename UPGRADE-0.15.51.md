# pstack 0.15.51 text port

## Provenance

This DSH port carries upstream `cursor/plugins`, `pstack/`, at `aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`, version 0.15.51.

The previous shipped content was upstream 0.15.0 at `71ed0d1076fec562c1b74ee353121a8d00f75382`, as recorded in `UPGRADE-0.15.md`. That commit is the comparison base for this port.

## Method

Every file present in both the base and 0.15.51 was merged three ways (port, base, upstream) per file:

- 50 files merged cleanly and were written as merged.
- 43 files conflicted. Each hunk kept the port side when the upstream side carried a Cursor-only call-layer field (`Task`, `subagent_type`, `model`, `environment: "cloud"`, `~/.cursor/rules`, `TodoWrite`, `AskQuestion`), and took upstream otherwise. Contaminated files got a second pass by hand: `poteto-mode`, `poteto-help`, `how`, `interrogate`, `swarm`, `autopilot-full`, `shipping`, `agents/poteto-agent.md`.
- Files upstream deleted are deleted here too: `why`, `reflect`, `interrogate`, `how`, and `architect` reference directories, the `orchestrate` playbook, and the retired `check-plan.mjs` / `scripts/orch/` tooling.
- 13 skills new in 0.15.51 are added: `no-prose`, `reframe`, `sharpen`, `statechart`, `poteto-help`, `correct`, `ketchup`, `ketchup-video`, `in-your-own-words`, `benchmark-checklist`, `create-formal-verification-skill`, `maintain-formal-verification-skill`, `principle-explain-the-number`. `poteto-mode/worker.md` and its `scripts/` (including `watch-pr`) come with them.
- `statechart` ships as upstream does, scripts and test corpus included.

## DSH choices kept

- `pstack_spawn` still receives role keys, never Cursor slugs or `Task` fields. Routes and effort stay in `$DSH_HOME/pstack-dsh.json`.
- All `principle-*` skills stay model-invocable, and `how`, `why`, `unslop`, and `typescript-best-practices` stay model-invocable. Upstream's `disable-model-invocation: true` on those was not carried, matching the previous port.
- `setup-pstack` remains the port's own text: routing lives on the DSH Settings page, not in a rules file.
- Long-running work uses `create_goal`. `cursor-team-kit` control skills, `/loop`, `/create-skill`, and `make-bot-ui` are not shipped; guidance points at the real surface (browser, CLI, repo checks).
- `poteto-agent` delegates are told the plugin's bundled skills path under `$DSH_HOME/profiles/*/node_modules/pstack-dsh/`, not `~/.cursor/plugins/`.

## Not resynced

- `docs/guide/*` still carries the 0.15.0 wording. The guide is prose about using the skills, not skill content.
- The README skill table is unchanged; counts were updated.
- `make-bot-ui` remains excluded, as before.

## Verification

- `tests/skills-static.spec.ts` owns the tree invariants, and each was mutation-tested (a broken skill name, and a stale HARNESS count, both fail it): every `skills/*/SKILL.md` parses, names are kebab-case and match their directory, names are unique, every relative markdown link resolves, `agents/` holds exactly the two briefs, and `HARNESS.md` / `README.md` state the counts the tree actually has.
- `tests/static-call-sites.spec.ts` keeps the Cursor/Grok call-layer scan. Its one DSH-peer assertion now skips in a bare checkout instead of failing the file at import.
- `node --test tests/{skills-static,static-call-sites,upgrade-skills,poteto-defaults,composition}.spec.ts`: 16 pass, 1 skipped, 0 fail.
- The remaining suites (`activation`, `catalog`, `settings-*`, `spawn`, `peer-range`, `overlay`) need the `@deepseek-ai/dsh-*` peer packages and were not run in this checkout.
- This is a text port. It does not prove live skill behavior, model routing, or lower task cost.
