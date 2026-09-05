import { homedir } from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"

function configBase() {
  return path.resolve(process.env.XDG_CONFIG_HOME || path.join(homedir(), ".config"))
}

async function sharedFunctions() {
  try {
    const module = await import(
      pathToFileURL(path.join(configBase(), "agent-harness", "project-memory.mjs")).href
    )
    if (
      typeof module.configuredProjectMemoryRoot === "function" &&
      typeof module.projectMemoryReferencePrompt === "function"
    ) {
      return {
        root: module.configuredProjectMemoryRoot,
        prompt: module.projectMemoryReferencePrompt,
      }
    }
  } catch {
    // Missing or invalid managed helpers disable project memory for this session.
  }
  return undefined
}

const shared = await sharedFunctions()
const root = await shared?.root()
if (shared && root) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "SessionStart",
        additionalContext: shared.prompt(root),
      },
    }),
  )
}
