import { realpath, stat } from "node:fs/promises"
import { homedir } from "node:os"
import path from "node:path"

import {
  configuredProjectMemoryRoot,
  projectMemoryReferencePrompt,
} from "../../shared/project-memory.mjs"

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
  const root = await configuredProjectMemoryRoot()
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
      output.system.push(projectMemoryReferencePrompt(root))
    },
  }
}
