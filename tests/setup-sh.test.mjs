import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const repository = fileURLToPath(new URL("../", import.meta.url))
const bash = spawnSync("bash", ["--version"], { encoding: "utf8" })
const missingBash = bash.error?.code === "ENOENT"
if (!missingBash) {
  assert.ifError(bash.error)
  assert.equal(bash.status, 0, bash.stderr)
}

// Only temp fixtures are deployed. Windows Node renders text for WSL without
// reading Linux paths itself; hook argv are verified by a POSIX executable.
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
export NODE_OPTIONS='' NODE_PATH=''
mkdir -p "$HOME"
source "$setup"
repository="$root"
root="$temporary/source 'checkout'"
memory="$temporary/memory & notes"
protected="$temporary/protected"
mcp="$temporary/aseprite source"
executable="$temporary/Aseprite 'executable'"
opencode_target="$HOME/.config/opencode"
codex_target="$HOME/.codex"
mkdir -p "$root/shared" "$root/agents/skills" "$root/opencode/agents" \
    "$root/opencode/plugins" "$root/codex/agents" "$root/codex/hooks" "$memory" "$protected" "$mcp"
printf protected > "$protected/sentinel"
printf memory > "$memory/sentinel"
printf mcp > "$mcp/sentinel"
printf executable > "$executable"
printf helper > "$root/shared/project-memory.mjs"
printf skill > "$root/agents/skills/SKILL.md"
printf '{}' > "$root/agents/.skill-lock.json"
printf 'ignored/\n' > "$root/agents/.gitignore"
printf unrelated > "$root/agents/unowned.txt"
cp "$repository/opencode/"{opencode.json,cli.json} "$root/opencode/"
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
run_reuse() { printf '\n\n\n' | run_setup "$@"; }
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
printf '%s' "$memory" > "$harness_target/project-memory-root"
printf '%s' "$mcp" > "$harness_target/aseprite-mcp-root"
printf '%s' "$executable" > "$harness_target/aseprite-executable"
assert_protected() {
    [ "$(cat "$protected/sentinel")" = protected ]
    [ "$(cat "$memory/sentinel")" = memory ]
    [ "$(cat "$mcp/sentinel")" = mcp ]
    [ "$(cat "$executable")" = executable ]
    [ "$(cat "$root/agents/skills/SKILL.md")" = skill ]
    [ "$(cat "$root/agents/unowned.txt")" = unrelated ]
}
`

function scenario(name, body, target = "opencode") {
  test(name, { skip: missingBash ? "Bash executable is absent" : false }, () => {
    const quote = (value) => `'${value.replaceAll("'", "'\\''")}'`
    const setup = path.join(repository, target, "setup.sh")
    const result = spawnSync("bash", ["-s"], {
      input: `setup=${quote(setup)}\nnode_executable=${quote(process.execPath)}\ntarget=${quote(target)}\n${fixture}\n${body}`,
      encoding: "utf8", timeout: 60_000, cwd: repository,
    })
    assert.ifError(result.error)
    assert.equal(result.status, 0, `Scenario failed\n${result.stdout}\n${result.stderr}`)
  })
}

for (const target of ["opencode", "codex"]) {
  for (const state of ["file", "directory", "live-link", "broken-link"]) {
    scenario(`${target}: owned ${state} replacement and rerun preserve unrelated data`, String.raw`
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
run_reuse 2> "$temporary/first-prompts"
if [ "$target" = opencode ]; then
    generated=("$opencode_target/opencode.json" "$opencode_target/cli.json")
else
    generated=("$codex_target/config.toml" "$codex_target/hooks.json")
fi
for i in 0 1; do cp "${"${generated[$i]}"}" "$temporary/snapshot-$i"; done
run_reuse 2> "$temporary/second-prompts"
for i in 0 1; do cmp "${"${generated[$i]}"}" "$temporary/snapshot-$i"; [ ! -L "${"${generated[$i]}"}" ]; done
cmp "$temporary/first-prompts" "$temporary/second-prompts"
grep -F 'Project-memory root directory' "$temporary/second-prompts"
grep -F 'Aseprite MCP directory' "$temporary/second-prompts"
grep -F 'Aseprite executable' "$temporary/second-prompts"
[ "$(cat "$temporary/installers")" = "$(printf '%s\n%s' "$target" "$target")" ]
assert_protected
for destination in "$opencode_target" "$codex_target" "$agents_target" "$harness_target"; do
    [ "$(cat "$destination/auth.json")" = auth ]
    [ "$(cat "$destination/sessions/one")" = session ]
    [ "$(cat "$destination/local.txt")" = unrelated ]
    [ "$(cat "$destination/old.pre-agent-harness-20000101/sentinel")" = backup ]
    for marker in .opencode-config-managed .agent-harness-config-managed .agent-harness-hooks-managed; do [ "$(cat "$destination/$marker")" = marker ]; done
done
if [ "$target" = opencode ]; then
    for asset in AGENTS.md agents plugins; do [ "$(readlink "$opencode_target/$asset")" = "$root/opencode/$asset" ]; done
    [ ! -e "$opencode_target/opencode.jsonc" ] && [ ! -L "$opencode_target/opencode.jsonc" ]
    "$node_bin/node" --input-type=module - "$(cat "$opencode_target/opencode.json")" <<'JS'
import assert from 'node:assert/strict';
const config = JSON.parse(process.argv[2]);
assert.equal(config.mcp.servers.aseprite.cwd, '{file:../agent-harness/aseprite-mcp-root}');
assert.equal(config.mcp.servers.aseprite.disabled, true);
assert.equal(config.permission['aseprite_*'], 'deny');
assert.equal(config.mcp.servers['godot-ai'].disabled, true);
assert.equal(config.permission['godot-ai_*'], 'deny');
JS
else
    for asset in AGENTS.md agents hooks; do [ "$(readlink "$codex_target/$asset")" = "$root/codex/$asset" ]; done
    grep -F "writable_roots = [\"$memory\"]" "$codex_target/config.toml"
    grep -F "ASEPRITE_MCP_ROOT = $(toml_string "$mcp")" "$codex_target/config.toml"
    grep -F "ASEPRITE_PATH = $(toml_string "$executable")" "$codex_target/config.toml"
fi
for asset in skills .skill-lock.json .gitignore; do [ "$(readlink "$agents_target/$asset")" = "$root/agents/$asset" ]; done
[ "$(readlink "$harness_target/project-memory.mjs")" = "$root/shared/project-memory.mjs" ]
[ "$(cat "$harness_target/project-memory-root")" = "$memory" ]
[ ! -e "$agents_target/unowned.txt" ]
[ "$(find "$HOME" -name '*pre-agent-harness*' | wc -l)" -eq 4 ]
[ -z "$(find "$HOME" -name '.agent-harness.??????')" ]
`.replace("STATE", state), target)
  }

  scenario(`${target}: honors machine homes and leaves the other harness alone`, String.raw`
export XDG_CONFIG_HOME="$HOME/custom config" CODEX_HOME="$HOME/\$(touch SHOULD_NOT_EXIST) 'codex'"
mkdir -p "$XDG_CONFIG_HOME/opencode" "$CODEX_HOME"
printf untouched > "$XDG_CONFIG_HOME/opencode/AGENTS.md"
printf untouched > "$CODEX_HOME/config.toml"
printf '%s\n%s\n%s\n' "$memory" "$mcp" "$executable" | run_setup
[ "$(cat "$temporary/installers")" = "$target" ]
[ "$(cat "$XDG_CONFIG_HOME/agent-harness/project-memory-root")" = "$memory" ]
if [ "$target" = opencode ]; then
    [ -f "$XDG_CONFIG_HOME/opencode/opencode.json" ] && [ "$(cat "$CODEX_HOME/config.toml")" = untouched ]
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
`, target)

  scenario(`${target}: ignores invalid unselected templates, paths and prerequisites`, String.raw`
if [ "$target" = opencode ]; then
    rm -rf "$root/codex"
    export CODEX_HOME="$temporary/invalid-codex-home"
    printf invalid > "$CODEX_HOME"
    node() { printf 'Unselected Node was invoked\n' >&2; return 1; }
    export -f node
else
    rm -rf "$root/opencode"
    rmdir "$opencode_target"
    printf invalid > "$opencode_target"
fi
run_reuse
[ "$(cat "$temporary/installers")" = "$target" ]
[ "$(cat "$harness_target/project-memory-root")" = "$memory" ]
[ -L "$agents_target/skills" ]
if [ "$target" = opencode ]; then [ "$(cat "$CODEX_HOME")" = invalid ]; else [ "$(cat "$opencode_target")" = invalid ]; fi
assert_protected
`, target)

  scenario(`${target}: memory is required and valid stored paths can be changed`, String.raw`
rm "$harness_target/project-memory-root"
new_memory="$temporary/new memory"
new_mcp="$temporary/new mcp"
new_executable="$temporary/new executable"
mkdir "$new_memory" "$new_mcp"
printf executable > "$new_executable"
printf '\nrelative\n%s\n%s\n%s\n' "$new_memory" "$new_mcp" "$new_executable" | run_setup
[ "$(cat "$harness_target/project-memory-root")" = "$new_memory" ]
[ "$(cat "$harness_target/aseprite-mcp-root")" = "$new_mcp" ]
[ "$(cat "$harness_target/aseprite-executable")" = "$new_executable" ]
printf '%s\n%s\n%s\n' "$memory" "$mcp" "$executable" | run_setup
[ "$(cat "$harness_target/project-memory-root")" = "$memory" ]
[ "$(cat "$harness_target/aseprite-mcp-root")" = "$mcp" ]
[ "$(cat "$harness_target/aseprite-executable")" = "$executable" ]
assert_protected
`, target)

  for (const choice of ["absent", "skip-directory", "skip-executable", "missing-executable"]) {
    scenario(`${target}: optional Aseprite ${choice} omits the entire integration`, String.raw`
case CHOICE in
    absent) rm "$harness_target/"{aseprite-mcp-root,aseprite-executable}; inputs=$'\n\n' ;;
    missing-executable) rm "$harness_target/aseprite-executable"; inputs=$'\n\n\n' ;;
    skip-directory) inputs=$'\nskip\n' ;;
    skip-executable) inputs=$'\n\nskip\n' ;;
esac
printf '%s' "$inputs" | run_setup
if [ "$target" = opencode ]; then
    "$node_bin/node" --input-type=module - "$(cat "$opencode_target/opencode.json")" <<'JS'
import assert from 'node:assert/strict';
const config = JSON.parse(process.argv[2]);
assert.equal(config.mcp.servers.aseprite, undefined);
assert.equal(config.mcp.servers['godot-ai'].disabled, true);
assert.equal(config.agent.build.permission.task.godot, 'allow');
JS
else
    ! grep -F '[mcp_servers.aseprite' "$codex_target/config.toml"
    grep -F '[mcp_servers."godot-ai"]' "$codex_target/config.toml"
fi
if [ CHOICE != absent ]; then [ "$(cat "$harness_target/aseprite-mcp-root")" = "$mcp" ]; fi
case CHOICE in skip-*) [ "$(cat "$harness_target/aseprite-executable")" = "$executable" ] ;; esac
printf '%s' "$inputs" | run_setup
assert_protected
`.replaceAll("CHOICE", choice), target)
  }

  scenario(`${target}: rejects every argument before installation`, String.raw`
for argument in --help --target --project-memory-root unexpected; do
    if bash "$setup" "$argument" < /dev/null 2> "$temporary/error"; then exit 1; fi
    grep -F 'takes no arguments' "$temporary/error"
done
[ ! -e "$temporary/installers" ]
[ ! -e "$agents_target/skills" ]
`, target)

  scenario(`${target}: invalid stored paths prompt, and valid paths still require input`, String.raw`
for format in '%s\n' '%s\0'; do
    printf "$format" "$memory" > "$harness_target/project-memory-root"
    printf '%s\n\n\n' "$memory" | run_setup
done
rm "$harness_target/project-memory-root"
ln -s "$protected" "$harness_target/project-memory-root"
printf '%s\n\n\n' "$memory" | run_setup
if run_setup < /dev/null 2> "$temporary/error"; then exit 1; fi
grep -F 'No input available' "$temporary/error"
[ ! -L "$harness_target/project-memory-root" ]
[ "$(cat "$harness_target/project-memory-root")" = "$memory" ]
assert_protected
`, target)
}

scenario("POSIX hooks pin the selected nvm path until Codex setup is rerun", String.raw`
export CODEX_HOME="$HOME/codex 'hooks'"
run_reuse
original="$(hook_command "$CODEX_HOME")"
export EXPECTED_HOOK="$CODEX_HOME/hooks/project-memory-session-start.mjs"
bash -c "$original"
[ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$node_bin/node" "$EXPECTED_HOOK")" ]
mkdir -p "$root/project/node_modules/.bin"
printf '#!/bin/sh\nexit 99\n' > "$root/project/node_modules/.bin/node"
chmod +x "$root/project/node_modules/.bin/node"
export PATH="$root/project/node_modules/.bin:$PATH"
cd "$root/project"
bash -c "$original"
[ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$node_bin/node" "$EXPECTED_HOOK")" ]
new_bin="$temporary/nvm/v2 'selected'/bin"
mkdir -p "$new_bin"
ln -s "$temporary/node-executor" "$new_bin/node"
export PATH="$new_bin:$PATH"
bash -c "$original"
[ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$node_bin/node" "$EXPECTED_HOOK")" ]
run_reuse
updated="$(hook_command "$CODEX_HOME")"
[ "$updated" != "$original" ]
bash -c "$updated"
[ "$(cat "$temporary/hook-argv")" = "$(printf '%s\n' "$new_bin/node" "$EXPECTED_HOOK")" ]
assert_protected
`, "codex")

const rejections = {
  "missing memory": 'printf "%s" "$temporary/missing" > "$harness_target/project-memory-root"',
  "linked memory": 'ln -s "$memory" "$temporary/alias"; printf "%s" "$temporary/alias" > "$harness_target/project-memory-root"',
  "noncanonical memory": 'printf "%s" "$memory/../memory & notes" > "$harness_target/project-memory-root"',
  "trailing whitespace memory": 'mkdir "$temporary/memory "; printf "%s" "$temporary/memory " > "$harness_target/project-memory-root"',
  "Node function": 'node() { return 1; }; export -f node',
  "Node alias": String.raw`printf 'shopt -s expand_aliases\nalias node="false"\n' > "$temporary/bash-env"; export BASH_ENV="$temporary/bash-env"`,
  "relative Node executable": 'export PATH="${node_bin#"$temporary/"}:$PATH"',
  "renderer failure": 'export NODE_RENDER_FAILURE=1',
}
for (const [name, change] of Object.entries(rejections)) {
  scenario(`Codex rejects ${name} before deployment writes`, `
printf untouched > "$codex_target/AGENTS.md"
${change}
if run_reuse 2> "$temporary/error"; then exit 1; fi
[ -s "$temporary/error" ]
${name === "renderer failure" ? 'grep -F "Mock renderer failed" "$temporary/error"' : ""}
[ "$(cat "$codex_target/AGENTS.md")" = untouched ]
[ ! -e "$agents_target/skills" ]
[ "$(cat "$protected/sentinel")" = protected ]
`, "codex")
}

scenario("ordinary text writes replace owned entries without following links or staging files", String.raw`
mktemp() { fail 'Ordinary writes must not stage temporary files'; }
mv() { fail 'Ordinary writes must not rename staging files'; }
mkdir -p "$HOME/writer"
for state in file directory live-file-link live-directory-link broken-link; do
    config="$HOME/writer/$state"
    case "$state" in
        file) printf old > "$config" ;;
        directory) mkdir -p "$config/nested"; ln -s "$protected" "$config/nested/external" ;;
        live-file-link) ln -s "$protected/sentinel" "$config" ;;
        live-directory-link) ln -s "$protected" "$config" ;;
        broken-link) ln -s "$temporary/missing" "$config" ;;
    esac
    write_text "$config" 'generated Ω'
    [ "$(cat "$config")" = 'generated Ω' ]
    [ ! -L "$config" ] && [ -f "$config" ]
    assert_protected
done
write_text "$HOME/writer/new/parent/config.txt" 'exact text'
cmp "$HOME/writer/new/parent/config.txt" <(printf '%s' 'exact text')
[ -z "$(find "$HOME" -name '.agent-harness.??????')" ]
`)

scenario("ordinary text writes report I/O failures", String.raw`
printf 'not a directory' > "$HOME/parent-file"
if bash -c 'source "$setup"; write_text "$HOME/parent-file/config.txt" new' 2> "$temporary/error"; then exit 1; fi
[ -s "$temporary/error" ]
[ "$(cat "$HOME/parent-file")" = 'not a directory' ]
`)

scenario("CLI keybind merge preserves preferences and is repeatable", String.raw`
printf '%s' '{ "theme": { "name": "tokyonight", "mode": "dark" }, "keybinds": { "app.exit": "ctrl+d", "agent.cycle": "f8" } }' > "$opencode_target/cli.json"
run_reuse
run_reuse
[ ! -L "$opencode_target/cli.json" ]
"$node_bin/node" --input-type=module - "$(cat "$opencode_target/cli.json")" <<'JS'
import assert from 'node:assert/strict';
const config = JSON.parse(process.argv[2]);
assert.deepEqual(config.theme, { name: 'tokyonight', mode: 'dark' });
assert.equal(config.keybinds['app.exit'], 'ctrl+d');
assert.deepEqual(config.keybinds['agent.cycle'], ['tab', 'shift+tab']);
assert.equal(config.$schema, 'https://opencode.ai/v2/cli.json');
JS
`)

scenario("malformed CLI preferences stop setup before deployment writes", String.raw`
for text in invalid '[]' null '{ "keybinds": false }' '{ "keybinds": null }'; do
    printf '%s' "$text" > "$opencode_target/cli.json"
    if run_reuse 2> "$temporary/error"; then exit 1; fi
    [ "$(cat "$opencode_target/cli.json")" = "$text" ]
    [ ! -e "$agents_target/skills" ]
done
`)

for (const target of ["opencode", "codex"]) {
  scenario(`${target}: existing commands are reused without invocation or download`, String.raw`
opencode() { fail 'Setup must not invoke the installed harness'; }
codex() { fail 'Setup must not invoke the installed harness'; }
curl() { fail 'Unexpected download'; }
"install_${target}_if_missing"
"install_${target}_if_missing"
`, target)
}

for (const target of ["opencode", "codex"]) {
  scenario(`${target}: official installer is used once, and off-PATH binaries are reused`, String.raw`
if [ "$target" = opencode ]; then
    binary="$HOME/.opencode/bin/opencode"
    url=https://opencode.ai/v2/install
else
    export CODEX_INSTALL_DIR="$HOME/custom bin"
    binary="$CODEX_INSTALL_DIR/codex"
    url=https://chatgpt.com/codex/install.sh
fi
tools="$temporary/install-tools"
mkdir "$tools"
for tool in bash sh mkdir chmod rm cat; do ln -s "$(command -v "$tool")" "$tools/$tool"; done
export PATH="$tools"
command -v "$target" >/dev/null 2>&1 && exit 1
export binary url
curl() {
    [ "$1" = -fsSL ] && [ "$2" = "$url" ]
    printf download >> "$temporary/downloads"
    mkdir -p "${"${binary%/*}"}"
    printf '#!/bin/sh\nprintf invoked > "$temporary/harness-invoked"\nexit 99\n' > "$binary"
    chmod +x "$binary"
}
"install_${target}_if_missing"
[ "$(command -v "$target")" = "$binary" ]
export PATH="${"${PATH#*:}"}"
"install_${target}_if_missing"
[ "$(cat "$temporary/downloads")" = download ]
[ ! -e "$temporary/harness-invoked" ]
`, target)
}

for (const target of ["opencode", "codex"]) {
  scenario(`${target} then the other harness: shared deployment and optional MCP isolation`, String.raw`
first="$setup"
other=codex
if [ "$target" = codex ]; then other=opencode; fi
run_reuse
if [ "$target" = opencode ]; then config="$opencode_target/opencode.json"; else config="$codex_target/config.toml"; fi
cp "$config" "$temporary/first-config"
setup="$repository/$other/setup.sh"
export setup
printf '\nskip\n' | run_setup
cmp "$config" "$temporary/first-config"
[ "$(cat "$harness_target/aseprite-mcp-root")" = "$mcp" ]
[ "$(cat "$harness_target/aseprite-executable")" = "$executable" ]
setup="$first"
export setup
run_reuse
cmp "$config" "$temporary/first-config"
[ "$(cat "$temporary/installers")" = "$(printf '%s\n%s\n%s' "$target" "$other" "$target")" ]
[ -L "$opencode_target/AGENTS.md" ] && [ -L "$codex_target/AGENTS.md" ]
assert_protected
`, target)
}
