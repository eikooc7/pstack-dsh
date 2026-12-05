### Opening a PR

Invoked at the end of code-change playbooks when a PR is in scope.

**Worktree.** Work from a git worktree off trunk. Give each concurrent `pstack_spawn` writer its own worktree and an explicit path. Preserve unrelated work before moving to a fresh worktree. Do not reset a shared or dirty branch to repair a collision.

Title: `type(scope): subject`, naming a real symbol when one carries the change. Body: a one-minute briefing under 40 lines with these `##` headings in order, dropping empty ones: `## Why`, `## What changed`, `## Scope`, `## Tradeoffs` (only rejected alternatives a reviewer would otherwise ask about), `## Blast Radius`, `## Verification`.

Stack follow-ups by base branch. Open PRs ready, through the run's PR tool with `draft: false`. Without one, use `gh pr create` without `--draft`, or `origin pr create --status open` when Origin's CLI resolves the repository. Opening a PR does not start a babysit.
