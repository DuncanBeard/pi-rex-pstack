# Release guide

Publishing is not set up for this fork: it has no release workflow, no npm trusted publisher and no npm package, so a version bump on `main` publishes nothing. This guide keeps the local release gates, the version steps and the release history.

## Current state: 1.1.0

The `1.1.0` release syncs the cursor/plugins pin to `bf0c7cd` (pstack
`0.15.42`): sharpen and teach tip text, statechart mermaid and SANY-error
fixes on the pack `tla-ts` runner, and inventory updates for Cursor's
one-file how/why collapse (pack how/why stay on the frozen mimir primary).

The `1.0.0` release is a major version. The `pi-herdr-agents` peer is
`>=3.10.0`; `/setup-pstack` saves through the host's own approval dialog;
`/setup-pstack init` and `pstack_apply_task_models` are removed; and Matt
Pocock's skills ship beside pstack's, in folders by upstream (the README's
switching section covers the upgrade from 0.6.0). The 1.0.0 version commit
put hand-written notes above the generated commit list in `CHANGELOG.md`;
`auto-changelog` regenerates the whole file, so a later regeneration must keep
them.

The `0.6.0` release made `statechart` check models with the pack's `tla-ts`
dependency instead of Java.

The `0.5.0` release synced the cursor/plugins pin to `1ba91fc` (pstack
`0.15.36`), shipped optional `statechart` (runtime scripts only) and shipped
`in-your-own-words`, `ketchup` and `sharpen`. `ketchup-video` stays flagged.

The `0.4.0` release synced the cursor/plugins pin to `190d287` (pstack
`0.15.29`) and shipped `create-formal-verification-skill` and
`maintain-formal-verification-skill`.

The `0.3.2` release synced the cursor/plugins pin to `f713f14` (PR #22):
fence-aware `check-plan`, verification readiness, and four principle
restatements.

The `0.3.1` release fixes `/poteto-mode` crashing on Pi 1.2.0 when an
extension starts a run with `pi.sendMessage(..., { triggerTurn: true })`, as
realtime voice does. Pi 1.2.0 fires `before_agent_start` for those runs with no
`prompt`.

The `0.3.0` release added `/setup-pstack init [preferences]` and routed
`/subagents-init` drafts through pstack's exact-payload approval flow. The
`/setup-pstack` rewrite (#35) removed both: pi-herdr-agents 3.10.0's writer
now approves every write itself (ADR-0002), so pstack has no init flow,
writer gate or apply tool, and the peer range is `>=3.10.0` (below). Loading
pstack on an older host adds no protection: `/setup-pstack` refuses to start
there, and the older host's own writer and `/subagents-init` are unchanged.

### Peer dependencies and `.npmrc`

The peers are `"pi-herdr-agents": ">=3.10.0"` (the release that ships
category thinking and the writer's approval dialog),
`"@earendil-works/pi-ai": "^1.0.3"` and
`"@earendil-works/pi-coding-agent": "^1.0.3"`. The repository
`.npmrc` keeps `legacy-peer-deps=true`, so `npm install` and `npm ci` here never
auto-install peers. Host checks run against pi-rex-agents pinned by commit
(`311e5fa`) as the `pi-herdr-agents` devDependency, or a checkout selected
through `PI_REX_AGENTS_HOST`; the pinned Pi dev dependency supplies the
runtime. That devDependency is a Git dependency, which npm 12 refuses by
default, so `.npmrc` also sets `allow-git=root`. `.npmrc` is not packed, so it does not affect consumers. Pi users
still install and enable pi-rex-agents themselves; a peer declaration does not
activate an extension.

## Release gates

Release from a clean local `main` branch after these pass:

```bash
npm ci
npm run check        # typecheck, lint, format:check, unit/contract tests
npm pack --dry-run
```

The setup, RPC setup and combined-host checks run against the `pi-herdr-agents` devDependency. The optional checks skip when their variables are unset and no sibling pi-rex-agents checkout exists: roles coexistence (`PI_HERDR_ROLES_PACK`), W1 file provenance and schema pins (`PI_REX_AGENTS_SOURCE`), and the upstream skill source-hash reproduction and scope inventory (`PSTACK_MIMIR_SOURCE`, `PSTACK_CURSOR_SOURCE`, `PSTACK_MATTPOCOCK_SOURCE`). A run without them proves only the self-contained checks. Run the full set before a release (see [Development](README.md#development)).

## Package contents

For every release, confirm the package preview (126 files for 0.1.0) includes `package.json`, `README.md`, `CHANGELOG.md`, `RELEASING.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `docs/compatibility.md`, `docs/provenance.md`, the `pi-extension/pstack/` modules (`index.ts`, `mode.ts`, `resources.ts`, `setup.ts`), and every shipped skill directory under `skills/` that the README inventory lists (including `poteto-mode`, `setup-pstack` and the comment-sicko bare delegate prompt under `skills/pstack/no-comments/references/`). Confirm it ships no named roles (no `agents/` or `roles/` directory) and contains no `docs/research/`, `docs/skill-inventory.json`, tests or fixtures, `.github/`, sessions, `.pi/` or local configuration.

## Version a release

Choose the semantic version increment:

- `patch`: compatible bug fixes, such as `0.1.0` to `0.1.1`
- `minor`: compatible features, such as `0.1.0` to `0.2.0`
- `major`: breaking changes, such as `0.1.0` to `1.0.0`

Create the version commit without a local tag:

```bash
npm version patch --no-git-tag-version
git add package.json package-lock.json CHANGELOG.md
git commit -m "chore: release v$(node -p \"require('./package.json').version\")"
```

The `npm version` hook regenerates `CHANGELOG.md` with `auto-changelog`. Use `npm run changelog` to regenerate it without changing the version. Replace `patch` with `minor` or `major` when appropriate.
