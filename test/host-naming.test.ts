import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { packedFiles } from "./helpers/pack.ts";
import { PACK_ROOT } from "./helpers/rpc.ts";

/**
 * A `herdr` mention shipped lines may keep in the listed files; `"*"` is for an
 * identifier that can appear in any file.
 */
type Allowed = { files: "*" | string[]; pattern: RegExp; reason: string };

const HISTORY_FILES = ["CHANGELOG.md"];

const README = "README.md";
const COMPATIBILITY = "docs/compatibility.md";
const SETUP = "pi-extension/pstack/setup.ts";
const POTETO_HELP = "skills/merged/poteto-help/SKILL.md";

const ALLOWED: Allowed[] = [
	{
		files: [README, "docs/provenance.md"],
		pattern:
			/[Ff]orked from (?:\[pi-herdr-pstack\]\(https:\/\/github\.com\/giuseppecrj\/pi-herdr-pstack\)|pi-herdr-pstack) 1\.1\.0 \(`b6dfcbc`\)/,
		reason: "rule 1: the fork point is history",
	},
	{
		files: "*",
		pattern: /herdr-agents\/config\.json/,
		reason: "rule 3: the config path pi-rex-agents keeps",
	},
	{
		files: [SETUP],
		pattern: /"herdr-agents", "config\.json"/,
		reason: "rule 3: the same config path, joined",
	},
	{
		files: ["package.json", README, "RELEASING.md", COMPATIBILITY],
		pattern: /`pi-herdr-agents`|"pi-herdr-agents"/,
		reason:
			"rule 3: the npm package name pi-rex-agents keeps, as an identifier",
	},
	{
		files: [README, COMPATIBILITY, SETUP, POTETO_HELP],
		pattern: /pi-rex-agents (?:keeps|replaces) pi-herdr-agents\b/,
		reason: "rule 3: says once that pi-rex-agents keeps that name and path",
	},
	{
		files: [README, "RELEASING.md", COMPATIBILITY],
		pattern: /(?<![\w-])pi-herdr-roles(?![\w-])|\bPI_HERDR_ROLES_PACK\b/,
		reason: "rule 3: the role pack keeps its name",
	},
	{
		files: [README, COMPATIBILITY, SETUP],
		pattern:
			/older than pi-herdr-agents 3\.10\.0|pi-herdr-agents 3\.10\.0 or later|based on pi-herdr-agents 3\.12\.1/,
		reason:
			"rule 4: the older-host refusal, the hosts whose writer takes thinking, and pi-rex-agents' base release",
	},
	{
		files: [README],
		pattern:
			/^pi remove npm:pi-herdr-(?:agents|pstack)$|^## Switching from pi-herdr-pstack$|saved under pi-herdr-pstack|^- Coming from pi-herdr-pstack 0\.6\.0:/,
		reason: "rule 5: switching from the packages pi-rex-* replace",
	},
	{
		files: [README, COMPATIBILITY],
		pattern: /inside the Herdr multiplexer, it runs them in Herdr/,
		reason: "rule 6: Herdr the terminal multiplexer, beside Rex",
	},
	{
		files: [
			README,
			"skills/pstack/poteto-mode/references/fan-out.md",
			"skills/pstack/poteto-mode/playbooks/worktree-cleanup.md",
		],
		pattern:
			/start Pi inside Herdr for parallel worktree writers|a Pi session started inside Herdr/,
		reason: "rule 6: Herdr the multiplexer, where managed worktrees work",
	},
	{
		files: [COMPATIBILITY],
		pattern: /real-Herdr|in Rex or Herdr/,
		reason: "rule 6: gates that ran, or would run, in the Herdr multiplexer",
	},
	{
		files: [COMPATIBILITY],
		pattern:
			/pi-herdr-agents(?: `|@| )(?:>=)?(?:\d+\.\d+\.\d+|[0-9a-f]{7,40})|`PI_HERDR_AGENTS_(?:SOURCE|HOST)`|`package:pi-herdr-pstack`/,
		reason:
			"history: the host releases and commits past runs tested, the variables they set, and Wave 1's observed package name",
	},
	{
		files: ["RELEASING.md"],
		pattern: /pi-herdr-agents 3\.10\.0's writer/,
		reason: "history: the 0.3.0 release notes",
	},
	{
		files: ["docs/provenance.md"],
		pattern:
			/pi-herdr-agents'? (?:`(?:agents\/poteto\.md|LICENSE|examples\/role-pack\/extension\.ts|[0-9a-f]{40})`|launch commit)|github\.com\/giuseppecrj\/pi-herdr-pstack\/blob\/96910f5/,
		reason:
			"history: the pi-herdr-agents files and commits this pack took, and pi-herdr-pstack's historical plan",
	},
	{
		files: ["THIRD_PARTY_NOTICES.md"],
		pattern:
			/^## pi-herdr-agents$|\[pi-herdr-agents\]\(https:\/\/github\.com\/giuseppecrj\/pi-herdr-agents\)|^pi-herdr-agents is distributed under the MIT License|\[0xRichardH\/pi-herdr-subagents\]\(https:\/\/github\.com\/0xRichardH\/pi-herdr-subagents\)/,
		reason:
			"history: the license notice for LICENSE, taken from pi-herdr-agents",
	},
];

/** One use of an entry: in a listed file, or anywhere for `"*"`. */
const use = (entry: Allowed, file: string) =>
	`${entry.reason} (${entry.files === "*" ? "*" : file})`;

/**
 * Each line of `text` that still mentions herdr once every allowed mention for
 * `file` is deleted, so an allowed identifier cannot carry a stray name.
 */
function strayLines(
	file: string,
	text: string,
	used = new Set<string>(),
): string[] {
	const entries = ALLOWED.filter(
		({ files }) => files === "*" || files.includes(file),
	);
	return text.split("\n").flatMap((line, index) => {
		if (!/herdr/i.test(line)) return [];
		let rest = line;
		for (const entry of entries) {
			const pattern = new RegExp(entry.pattern.source, "g");
			if (pattern.test(rest)) used.add(use(entry, file));
			rest = rest.replace(pattern, "");
		}
		return /herdr/i.test(rest) ? [`${file}:${index + 1}: ${line}`] : [];
	});
}

describe("shipped files name the host pi-rex-agents and the pack pi-rex-pstack", () => {
	const files = packedFiles();

	it("mentions herdr only where the allowlist says why", () => {
		const used = new Set<string>();
		const stray = files
			.filter((file) => !HISTORY_FILES.includes(file))
			.flatMap((file) =>
				strayLines(file, readFileSync(join(PACK_ROOT, file), "utf8"), used),
			);
		assert.deepEqual(stray, []);
		assert.deepEqual(
			ALLOWED.flatMap((entry) =>
				entry.files === "*"
					? [use(entry, "*")]
					: entry.files.map((file) => use(entry, file)),
			).filter((key) => !used.has(key)),
			[],
			"every allowlist entry still matches a shipped line in each file it lists",
		);
		for (const file of HISTORY_FILES) assert.ok(files.includes(file), file);
	});

	it("flags a stray name, even on a line that also holds an allowed one", () => {
		assert.deepEqual(strayLines("README.md", "Install `pi-herdr-agents`."), []);
		assert.equal(
			strayLines("README.md", "pi-herdr-agents is the host").length,
			1,
		);
		assert.equal(
			strayLines("README.md", "`pi-herdr-agents`, from pi-herdr-pstack").length,
			1,
		);
		assert.equal(
			strayLines("skills/x/SKILL.md", "`~/.herdr/worktrees/<repo>`").length,
			1,
		);
	});

	it("keeps the package and role pack names out of skills, and only whole names pass", () => {
		const skill = "skills/pstack/poteto-mode/SKILL.md";
		assert.equal(
			strayLines(skill, "Use `pi-herdr-agents` to run a child in Rex.").length,
			1,
		);
		assert.equal(
			strayLines(skill, "Install pi-herdr-roles-preview instead.").length,
			1,
		);
		assert.equal(
			strayLines(README, "Install pi-herdr-roles-preview instead.").length,
			1,
		);
		assert.deepEqual(strayLines(README, "Install pi-herdr-roles instead."), []);
	});
});
