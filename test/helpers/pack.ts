import { execFileSync } from "node:child_process";
import { PACK_ROOT } from "./rpc.ts";

type Pack = { files: Array<{ path: string }> };

/**
 * The paths `npm pack --dry-run` would ship. npm 12 prints an object keyed by
 * package name; earlier npm prints an array.
 */
export function packedFiles(): string[] {
	const output = JSON.parse(
		execFileSync("npm", ["pack", "--dry-run", "--json"], {
			cwd: PACK_ROOT,
			encoding: "utf8",
		}),
	) as Pack[] | Record<string, Pack>;
	const [pack] = Array.isArray(output) ? output : Object.values(output);
	return pack.files.map(({ path }) => path);
}
