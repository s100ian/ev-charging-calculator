import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const git = (...args: string[]): string =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

/**
 * Resolves the app version as MAJOR.MINOR.PATCH, where MAJOR.MINOR come from
 * package.json and PATCH is the number of commits on the first-parent line of
 * HEAD since the commit that last changed the "version" line in package.json.
 *
 * Bump major/minor by editing package.json (set patch to 0); the patch number
 * then counts up automatically with every merge.
 *
 * Falls back to the plain package.json version when git history is missing
 * (no git, or a shallow clone).
 */
export const resolveAppVersion = (): string => {
  const pkgPath = resolve(import.meta.dirname, "..", "package.json");
  const { version } = JSON.parse(readFileSync(pkgPath, "utf8")) as { version: string };
  const [major, minor] = version.split(".");

  try {
    if (git("rev-parse", "--is-shallow-repository") === "true") {
      return version;
    }
    const base = git("log", "-1", "--format=%H", "-G", "\"version\":", "--", "package.json");
    if (!base) {
      return version;
    }
    const patch = git("rev-list", "--count", "--first-parent", `${base}..HEAD`);
    return `${major}.${minor}.${patch}`;
  } catch {
    return version;
  }
};

// Allow `node scripts/app-version.ts` to print the version (used by CI for tagging).
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  console.log(resolveAppVersion());
}
