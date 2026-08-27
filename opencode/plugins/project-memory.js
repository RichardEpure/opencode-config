import { readFile, realpath, stat } from "node:fs/promises"
import { homedir } from "node:os"
import path from "node:path"

const REFERENCE_DESCRIPTION =
  "Opt-in external project memory. Use only when the current project has matching Project.md metadata."

function configDirectory() {
  const base = process.env.XDG_CONFIG_HOME || path.join(homedir(), ".config")
  return path.resolve(base, "opencode")
}

function comparable(value) {
  const normalized = path.normalize(value)
  return process.platform === "win32" ? normalized.toLowerCase() : normalized
}

function samePath(left, right) {
  return comparable(left) === comparable(right)
}

function xml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}

function referencePrompt(root) {
  return [
    "Project references provide additional directories that can be accessed when relevant.",
    "<available_references>",
    "  <reference>",
    "    <name>project-memory</name>",
    `    <path>${xml(root)}</path>`,
    `    <description>${xml(REFERENCE_DESCRIPTION)}</description>`,
    "  </reference>",
    "</available_references>",
  ].join("\n")
}

async function installedSkillsRoots(skillsDirectory) {
  if (!path.isAbsolute(skillsDirectory)) return []

  try {
    const deployed = path.resolve(skillsDirectory)
    const canonical = await realpath(deployed)
    const [metadata, projectMemory, setupMemory] = await Promise.all([
      stat(canonical),
      stat(path.join(canonical, "project-memory", "SKILL.md")),
      stat(path.join(canonical, "setup-memory", "SKILL.md")),
    ])
    if (!metadata.isDirectory() || !projectMemory.isFile() || !setupMemory.isFile()) return []

    return [...new Set([deployed, canonical].map((value) => value.replaceAll(path.sep, "/")))]
  } catch {
    return []
  }
}

async function configuredMemoryRoot() {
  const config = configDirectory()
  let configured

  try {
    configured = await readFile(path.join(config, "project-memory-root"), "utf8")
  } catch {
    return undefined
  }

  if (!configured || configured !== configured.trim() || !path.isAbsolute(configured)) {
    return undefined
  }

  try {
    const canonical = await realpath(configured)
    const metadata = await stat(canonical)
    if (!metadata.isDirectory() || !samePath(configured, canonical)) {
      return undefined
    }
    return canonical.replaceAll(path.sep, "/")
  } catch {
    return undefined
  }
}

function allowPaths(permission, tool, patterns) {
  if (patterns.length === 0) return
  const existing = permission[tool]
  const existingRules = typeof existing === "string" ? { "*": existing } : { ...(existing || {}) }
  const rules = {}
  if (existingRules["*"] !== undefined) rules["*"] = existingRules["*"]
  for (const pattern of patterns) {
    rules[pattern] = "allow"
    rules[`${pattern}/**`] = "allow"
  }
  for (const [pattern, action] of Object.entries(existingRules)) {
    if (pattern !== "*") rules[pattern] = action
  }
  permission[tool] = rules
}

function permissionPatterns(root, worktree) {
  if (!worktree) return [root]
  // OpenCode evaluates read/edit targets relative to the current worktree.
  const relative = path.relative(worktree, root).replaceAll(path.sep, "/")
  return relative && relative !== root ? [root, relative] : [root]
}

export const ProjectMemoryAdapter = async ({ worktree } = {}) => {
  const root = await configuredMemoryRoot()
  if (!root) return {}
  const memoryPatterns = permissionPatterns(root, worktree)
  const skillsDirectory = path.join(homedir(), ".agents", "skills")
  const skillsRoots = await installedSkillsRoots(skillsDirectory)
  const skillsPatterns = [...new Set(skillsRoots.flatMap((skillsRoot) => permissionPatterns(skillsRoot, worktree)))]

  return {
    config: (config) => {
      if (typeof config.permission === "string") {
        config.permission = { "*": config.permission }
      } else {
        config.permission ||= {}
      }

      allowPaths(config.permission, "external_directory", [root, ...skillsRoots])
      for (const tool of ["read", "edit", "list"]) {
        allowPaths(config.permission, tool, memoryPatterns)
      }
      for (const tool of ["read", "glob", "grep", "list"]) {
        allowPaths(config.permission, tool, skillsPatterns)
      }
    },
    "experimental.chat.system.transform": async (_input, output) => {
      output.system.push(referencePrompt(root))
    },
  }
}
