import { existsSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";

const ROOT = realpathSync(join(import.meta.dirname, ".."));

function run(command: string[]) {
  const { exitCode, stdout, stderr } = Bun.spawnSync(command, { cwd: ROOT, stderr: "pipe" });
  return { exitCode, output: `${stdout}${stderr}`.trim() };
}

function bun(command: "lint" | "fmt", flag: string, file: string) {
  return run([
    process.execPath,
    command,
    "--no-script",
    flag,
    "--no-error-on-unmatched-pattern",
    file,
  ]);
}

const event = (await Bun.stdin.json()) as { tool_input?: { file_path?: unknown } };
const edited = event.tool_input?.file_path;
if (typeof edited !== "string" || !existsSync(edited)) process.exit(0);

const file = realpathSync(edited);
const fromRoot = relative(ROOT, file);
if (fromRoot.startsWith("..") || isAbsolute(fromRoot)) process.exit(0);
if (run(["git", "check-ignore", "--quiet", "--", file]).exitCode === 0) process.exit(0);

const failures = [bun("lint", "--deny-warnings", file), bun("fmt", "--check", file)].filter(
  ({ exitCode }) => exitCode !== 0,
);

if (failures.length > 0) {
  console.error(failures.map(({ output }) => output).join("\n\n"));
  process.exit(2);
}
