import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const setup = fileURLToPath(new URL("../setup.sh", import.meta.url))
const bash = spawnSync("bash", ["--version"], { encoding: "utf8" })
const missingBash = bash.error?.code === "ENOENT"
if (!missingBash) {
  assert.ifError(bash.error)
  assert.equal(bash.status, 0, bash.stderr)
}

// Only temp fixtures are deployed. Each invocation has normal errexit semantics;
// Windows Node can render text for WSL without reading Linux paths itself.
const fixture = String.raw`
set -euo pipefail
if command -v wslpath >/dev/null 2>&1; then
    setup="$(wslpath -u "$setup")"
    node_executable="$(wslpath -u "$node_executable")"
fi
bash -n "$setup"
temporary="$(mktemp -d "${"${TMPDIR:-/tmp}"}/setup-sh-test.XXXXXX")"
temporary="$(cd "$temporary" && pwd -P)"
trap 'rm -rf -- "$temporary"' EXIT
cd "$temporary"
export HOME="$temporary/home"
unset XDG_CONFIG_HOME CODEX_HOME
mkdir -p "$HOME"
source "$setup"
repository="$root"
root="$temporary/source 'checkout'"
memory="$temporary/memory & notes"
protected="$temporary/protected"
mkdir -p "$root/shared" "$root/agents/skills" "$root/opencode/agents" \
    "$root/opencode/plugins" "$root/codex/agents" "$root/codex/hooks" "$memory" "$protected"
printf protected > "$protected/sentinel"
printf memory > "$memory/sentinel"
printf helper > "$root/shared/project-memory.mjs"
printf skill > "$root/agents/skills/SKILL.md"
printf '{}' > "$root/agents/.skill-lock.json"
printf 'ignored/\n' > "$root/agents/.gitignore"
printf unrelated > "$root/agents/unowned.txt"
printf '{}' > "$root/opencode/opencode.json"
printf instructions > "$root/opencode/AGENTS.md"
printf instructions > "$root/codex/AGENTS.md"
printf hook > "$root/codex/hooks/project-memory-session-start.mjs"
cp "$repository/codex/"{config.toml,hooks.json} "$root/codex/"
node_bin="$temporary/nvm/v1 'selected'/bin"
mkdir -p "$node_bin"
cat > "$temporary/node-executor" <<'SH'
#!/bin/bash
set -euo pipefail
if [ "$1" = --input-type=module ]; then
    if [ "${"${NODE_RENDER_FAILURE:-}"}" = 1 ]; then
        printf 'Mock renderer failed\n' >&2
        exit 1
    fi
    exec "$node_executable" "$@"
fi
# WSL uses Windows Node only for text rendering; verify hook argv in POSIX instead.
[ "$#" -eq 1 ]
[ "$1" = "$EXPECTED_HOOK" ]
printf '%s\n' "$0" "$1" > "$temporary/hook-argv"
SH
chmod +x "$temporary/node-executor"
ln -s "$temporary/node-executor" "$node_bin/node"
export PATH="$node_bin:$PATH"
export setup root temporary node_executable
run_setup() {
    bash -c 'fixture_root="$root"; source "$setup"; root="$fixture_root"
        install_opencode_if_missing() { printf "opencode\n" >> "$temporary/installers"; }
        install_codex_if_missing() { printf "codex\n" >> "$temporary/installers"; }
        main "$@"' setup-test "$@"
}
hook_command() {
    "$node_bin/node" --input-type=module - "$(cat "$1/hooks.json")" <<'JS'
import assert from 'node:assert/strict';
const text = process.argv[2];
const hook = JSON.parse(text).hooks.SessionStart[0].hooks[0];
assert.equal(hook.commandWindows, undefined);
assert.ok(!text.includes('__AGENT_HARNESS_HOOK_COMMAND'));
console.log(hook.command);
JS
}
mkdir -p "$opencode_target" "$codex_target" "$agents_target" "$harness_target"
assert_protected() {
    [ "$(cat "$protected/sentinel")" = protected ]
    [ "$(cat "$memory/sentinel")" = memory ]
    [ "$(cat "$root/agents/skills/SKILL.md")" = skill ]
    [ "$(cat "$root/agents/unowned.txt")" = unrelated ]
}
`

function scenario(name, body) {
  test(name, { skip: missingBash ? "Bash executable is absent" : false }, () => {
    const quote = (value) => `'${value.replaceAll("'", "'\\''")}'`
    const result = spawnSync("bash", ["-s"], {
      input: `setup=${quote(setup)}\nnode_executable=${quote(process.execPath)}\n${fixture}\n${body}`,
      encoding: "utf8", timeout: 60_000, cwd: path.dirname(setup),
    })
    assert.ifError(result.error)
    assert.equal(result.status, 0, `Scenario failed\n${result.stdout}\n${result.stderr}`)
  })
}

for (const state of ["file", "directory", "live-link", "broken-link"]) {
  scenario(`owned ${state} replacement and rerun preserve unrelated data without backups`, String.raw`
for destination in "$opencode_target" "$codex_target" "$agents_target" "$harness_target"; do
    mkdir -p "$destination/sessions" "$destination/old.pre-agent-harness-20000101"
    printf auth > "$destination/auth.json"
    printf session > "$destination/sessions/one"
    printf backup > "$destination/old.pre-agent-harness-20000101/sentinel"
    printf unrelated > "$destination/local.txt"
    for marker in .opencode-config-managed .agent-harness-config-managed .agent-harness-hooks-managed; do printf marker > "$destination/$marker"; done
done
owned=("$opencode_target/"{opencode.json,opencode.jsonc,AGENTS.md,agents,plugins}
    "$codex_target/"{config.toml,hooks.json,AGENTS.md,agents,hooks}
    "$agents_target/"{skills,.skill-lock.json,.gitignore} "$harness_target/project-memory.mjs")
for entry in "${"${owned[@]}"}"; do
    case STATE in
        file) printf old > "$entry" ;;
        directory) mkdir -p "$entry/nested"; ln -s "$protected" "$entry/nested/external"; ln -s "$root" "$entry/checkout" ;;
        live-link) ln -s "$protected" "$entry" ;;
        broken-link) ln -s "$temporary/missing" "$entry" ;;
    esac
done
run_setup --project-memory-root "$memory"
run_setup < /dev/null
assert_protected
for destination in "$opencode_target" "$codex_target" "$agents_target" "$harness_target"; do
    [ "$(cat "$destination/auth.json")" = auth ]
    [ "$(cat "$destination/sessions/one")" = session ]
    [ "$(cat "$destination/local.txt")" = unrelated ]
    [ "$(cat "$destination/old.pre-agent-harness-20000101/sentinel")" = backup ]
    for marker in .opencode-config-managed .agent-harness-config-managed .agent-harness-hooks-managed; do [ "$(cat "$destination/$marker")" = marker ]; done
done
for asset in opencode.json AGENTS.md agents plugins; do [ "$(readlink "$opencode_target/$asset")" = "$root/opencode/$asset" ]; done
for asset in AGENTS.md agents hooks; do [ "$(readlink "$codex_target/$asset")" = "$root/codex/$asset" ]; done
for asset in skills .skill-lock.json .gitignore; do [ "$(readlink "$agents_target/$asset")" = "$root/agents/$asset" ]; done
[ "$(readlink "$harness_target/project-memory.mjs")" = "$root/shared/project-memory.mjs" ]
[ "$(cat "$harness_target/project-memory-root")" = "$memory" ]
[ ! -e "$agents_target/unowned.txt" ]
[ ! -e "$opencode_target/opencode.jsonc" ] && [ ! -L "$opencode_target/opencode.jsonc" ]
[ ! -L "$codex_target/config.toml" ] && [ ! -L "$codex_target/hooks.json" ]
grep -F "writable_roots = [\"$memory\"]" "$codex_target/config.toml"
[ "$(find "$HOME" -name '*pre-agent-harness*' | wc -l)" -eq 4 ]
[ -z "$(find "$HOME" -name '.agent-harness.??????')" ]
`.replace("STATE", state))
}

for (const target of ["opencode", "codex"]) {
  scenario(`--target ${target} honors machine homes and leaves the other host alone`, String.raw`
export XDG_CONFIG_HOME="$HOME/custom config" CODEX_HOME="$HOME/\$(touch SHOULD_NOT_EXIST) 'codex'"
mkdir -p "$XDG_CONFIG_HOME/opencode" "$CODEX_HOME"
printf untouched > "$XDG_CONFIG_HOME/opencode/AGENTS.md"
printf untouched > "$CODEX_HOME/config.toml"
run_setup --target TARGET --project-memory-root "$memory"
[ "$(cat "$temporary/installers")" = TARGET ]
[ "$(cat "$XDG_CONFIG_HOME/agent-harness/project-memory-root")" = "$memory" ]
if [ TARGET = opencode ]; then
    [ -L "$XDG_CONFIG_HOME/opencode/opencode.json" ] && [ "$(cat "$CODEX_HOME/config.toml")" = untouched ]
    [ ! -e "$CODEX_HOME/hooks.json" ]
else
    [ "$(cat "$XDG_CONFIG_HOME/opencode/AGENTS.md")" = untouched ]
    [ ! -e "$XDG_CONFIG_HOME/opencode/opencode.json" ]
    command="$(hook_command "$CODEX_HOME")"
    export EXPECTED_HOOK="$CODEX_HOME/hooks/project-memory-session-start.mjs"
    bash -c "$command"
    [ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$node_bin/node" "$EXPECTED_HOOK")" ]
    [ ! -e SHOULD_NOT_EXIST ]
fi
assert_protected
`.replaceAll("TARGET", target))
}

for (const target of ["opencode", "codex"]) {
  scenario(`--target ${target} ignores invalid unselected host config and prerequisites`, String.raw`
rm -rf "$root/OTHER"
if [ TARGET = opencode ]; then
    export CODEX_HOME="$temporary/invalid-codex-home"
    printf invalid > "$CODEX_HOME"
    # A function is not a usable Node executable, but OpenCode does not need Node.
    node() { printf 'Unselected Node was invoked\n' >&2; return 1; }
    export -f node
else
    rmdir "$opencode_target"
    printf invalid > "$opencode_target"
fi
run_setup --target TARGET --project-memory-root "$memory"
[ "$(cat "$temporary/installers")" = TARGET ]
[ "$(cat "$harness_target/project-memory-root")" = "$memory" ]
[ -L "$agents_target/skills" ]
if [ TARGET = opencode ]; then
    [ "$(cat "$CODEX_HOME")" = invalid ]
else
    [ "$(cat "$opencode_target")" = invalid ]
fi
assert_protected
`.replaceAll("TARGET", target).replace("OTHER", target === "opencode" ? "codex" : "opencode"))
}

scenario("POSIX hooks pin the selected nvm path until setup is rerun", String.raw`
export CODEX_HOME="$HOME/codex 'hooks'"
run_setup --target codex --project-memory-root "$memory"
original="$(hook_command "$CODEX_HOME")"
export EXPECTED_HOOK="$CODEX_HOME/hooks/project-memory-session-start.mjs"
# The selected path is a symlink; setup must not realpath it to node-executor.
bash -c "$original"
[ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$node_bin/node" "$EXPECTED_HOOK")" ]
mkdir -p "$root/project/node_modules/.bin"
printf '#!/bin/sh\nexit 99\n' > "$root/project/node_modules/.bin/node"
chmod +x "$root/project/node_modules/.bin/node"
export PATH="$root/project/node_modules/.bin:$PATH"
cd "$root/project"
bash -c "$original"
[ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$node_bin/node" "$EXPECTED_HOOK")" ]

# Switching nvm versions changes PATH, not the generated hook. Rerun setup to repin.
new_bin="$temporary/nvm/v2 'selected'/bin"
mkdir -p "$new_bin"
ln -s "$temporary/node-executor" "$new_bin/node"
export PATH="$new_bin:$PATH"
bash -c "$original"
[ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$node_bin/node" "$EXPECTED_HOOK")" ]
run_setup --target codex < /dev/null
updated="$(hook_command "$CODEX_HOME")"
[ "$updated" != "$original" ]
bash -c "$updated"
[ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$new_bin/node" "$EXPECTED_HOOK")" ]
assert_protected
`)

scenario("missing or invalid memory sidecars prompt and then reuse the path", String.raw`
printf '%s\n' relative "$memory" | run_setup --target opencode
for format in '%s\n' '%s\0'; do
    printf "$format" "$memory" > "$harness_target/project-memory-root"
    printf '%s\n' "$memory" | run_setup --target opencode
done
rm "$harness_target/project-memory-root"
ln -s "$protected" "$harness_target/project-memory-root"
printf '%s\n' "$memory" | run_setup --target opencode
run_setup --target opencode < /dev/null
[ ! -L "$harness_target/project-memory-root" ]
[ "$(cat "$harness_target/project-memory-root")" = "$memory" ]
assert_protected
`)

const rejections = {
  "missing memory": 'memory="$temporary/missing"',
  "linked memory": 'ln -s "$memory" "$temporary/alias"; memory="$temporary/alias"',
  "noncanonical memory": 'memory="$memory/../memory & notes"',
  "trailing whitespace memory": 'memory="$temporary/memory "; mkdir "$memory"',
  "invalid target": 'arguments=(--target invalid)',
  "missing option value": 'arguments=(--target)',
  "unknown option": 'arguments=(--unknown)',
  "Node function": 'node() { return 1; }; export -f node',
  "Node alias": String.raw`printf 'shopt -s expand_aliases\nalias node="false"\n' > "$temporary/bash-env"; export BASH_ENV="$temporary/bash-env"`,
  "relative Node executable": 'export PATH="${node_bin#"$temporary/"}:$PATH"',
  "renderer failure": 'export NODE_RENDER_FAILURE=1',
}
for (const [name, change] of Object.entries(rejections)) {
  scenario(`rejects ${name} before config writes`, `
printf untouched > "$opencode_target/AGENTS.md"
arguments=()
${change}
if run_setup --project-memory-root "$memory" "\${arguments[@]}" < /dev/null 2> "$temporary/error"; then exit 1; fi
[ -s "$temporary/error" ]
${name === "renderer failure" ? 'grep -Fx "Mock renderer failed" "$temporary/error"' : ""}
[ "$(cat "$opencode_target/AGENTS.md")" = untouched ]
[ ! -e "$harness_target/project-memory-root" ]
[ "$(cat "$protected/sentinel")" = protected ]
`)
}

for (const command of ["mktemp", "mv"]) {
  scenario(`atomic writes preserve old files and clean staging when ${command} fails`, String.raw`
printf old > "$codex_target/config.toml"
if bash -c 'source "$setup"
    COMMAND() { return 1; }
    atomic_write "$codex_target/config.toml" new'; then exit 1; fi
[ "$(cat "$codex_target/config.toml")" = old ]
[ -z "$(find "$HOME" -name '.agent-harness.??????')" ]
`.replace("COMMAND", command))
}
