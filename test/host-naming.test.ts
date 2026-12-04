import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { packedFiles } from "./helpers/pack.ts";
import { PACK_ROOT } from "./helpers/rpc.ts";

/** A `herdr` mention a shipped line may keep; `file: "*"` covers every file. */
type Allowed = { file: string; pattern: RegExp; reason: string };

const HISTORY_FILES = ["CHANGELOG.md"];

const ALLOWED: Allowed[] = [
	{
		file: "*",
		pattern:
			/[Ff]orked from (?:\[pi-herdr-pstack\]\(https:\/\/github\.com\/giuseppecrj\/pi-herdr-pstack\)|pi-herdr-pstack) 1\.1\.0 \(`b6dfcbc`\)/,
		reason: "rule 1: the fork point is history",
	},
	{
		file: "*",
		pattern: /herdr-agents\/config\.json/,
		reason: "rule 3: the config path pi-rex-agents keeps",
	},
	{
		file: "pi-extension/pstack/setup.ts",
		pattern: /"herdr-agents", "config\.json"/,
		reason: "rule 3: the same config path, joined",
	},
	{
		file: "*",
		pattern: /`pi-herdr-agents`|"pi-herdr-agents"/,
		reason:
			"rule 3: the npm package name pi-rex-agents keeps, as an identifier",
	},
	{
		file: "*",
		pattern: /pi-rex-agents (?:keeps|replaces) pi-herdr-agents\b/,
		reason: "rule 3: says once that pi-rex-agents keeps that name and path",
	},
	{
		file: "*",
		pattern: /pi-herdr-roles|PI_HERDR_ROLES_PACK/,
		reason: "rule 3: the role pack keeps its name",
	},
	{
		file: "*",
		pattern:
			/older than pi-herdr-agents 3\.10\.0|based on pi-herdr-agents 3\.12\.1/,
		reason: "rule 4: the older-host refusal and pi-rex-agents' base release",
	},
	{
		file: "README.md",
		pattern: /^pi remove npm:pi-herdr-(?:agents|pstack)$/,
		reason: "rule 5: the upgrade removes the packages pi-rex-* replace",
	},
	{
		file: "*",
		pattern:
			/inside the Herdr multiplexer, it runs them in Herdr|in Rex or Herdr|start Pi inside Herdr for parallel worktree writers|a Pi session started inside Herdr/,
		reason: "rule 6: Herdr the terminal multiplexer, beside Rex",
	},
	{
		file: "docs/compatibility.md",
		pattern: /real-Herdr/,
		reason: "rule 6: past gates that ran in the Herdr multiplexer",
	},
	{
		file: "docs/compatibility.md",
		pattern:
			/pi-herdr-agents(?: `|@| )(?:>=)?(?:\d+\.\d+\.\d+|[0-9a-f]{7,40})|`PI_HERDR_AGENTS_(?:SOURCE|HOST)`|`package:pi-herdr-pstack`/,
		reason:
			"history: the host releases and commits past runs tested, the variables they set, and Wave 1's observed package name",
	},
	{
		file: "RELEASING.md",
		pattern: /pi-herdr-agents 3\.10\.0's writer/,
		reason: "history: the 0.3.0 release notes",
	},
	{
		file: "docs/provenance.md",
		pattern:
			/pi-herdr-agents'? (?:`(?:agents\/poteto\.md|LICENSE|examples\/role-pack\/extension\.ts|[0-9a-f]{40})`|launch commit)|github\.com\/giuseppecrj\/pi-herdr-pstack\/blob\/96910f5/,
		reason:
			"history: the pi-herdr-agents files and commits this pack took, and pi-herdr-pstack's historical plan",
	},
	{
		file: "THIRD_PARTY_NOTICES.md",
		pattern:
			/^## pi-herdr-agents$|\[pi-herdr-agents\]\(https:\/\/github\.com\/giuseppecrj\/pi-herdr-agents\)|^pi-herdr-agents is distributed under the MIT License|\[0xRichardH\/pi-herdr-subagents\]\(https:\/\/github\.com\/0xRichardH\/pi-herdr-subagents\)/,
		reason:
			"history: the license notice for LICENSE, taken from pi-herdr-agents",
	},
];

/**
 * Each line of `text` that still mentions herdr once every allowed mention for
 * `file` is deleted, so an allowed identifier cannot carry a stray name.
 */
function strayLines(
	file: string,
	text: string,
	used = new Set<Allowed>(),
): string[] {
	const entries = ALLOWED.filter((entry) => [file, "*"].includes(entry.file));
	return text.split("\n").flatMap((line, index) => {
		if (!/herdr/i.test(line)) return [];
		let rest = line;
		for (const entry of entries) {
			const pattern = new RegExp(entry.pattern.source, "g");
			if (pattern.test(rest)) used.add(entry);
			rest = rest.replace(pattern, "");
		}
		return /herdr/i.test(rest) ? [`${file}:${index + 1}: ${line}`] : [];
	});
}

describe("shipped files name the host pi-rex-agents and the pack pi-rex-pstack", () => {
	const files = packedFiles();

	it("mentions herdr only where the allowlist says why", () => {
		const used = new Set<Allowed>();
		const stray = files
			.filter((file) => !HISTORY_FILES.includes(file))
			.flatMap((file) =>
				strayLines(file, readFileSync(join(PACK_ROOT, file), "utf8"), used),
			);
		assert.deepEqual(stray, []);
		assert.deepEqual(
			ALLOWED.filter((entry) => !used.has(entry)).map(({ reason }) => reason),
			[],
			"every allowlist entry still matches a shipped line",
		);
		for (const entry of ALLOWED)
			assert.ok(entry.file === "*" || files.includes(entry.file), entry.file);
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
});
