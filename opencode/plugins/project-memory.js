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

function isInside(parent, candidate) {
  const relative = path.relative(parent, candidate)
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative))
}

async function configuredMemoryRoot() {
  const config = configDirectory()
  let configured

  try {
    configured = (await readFile(path.join(config, "project-memory-root"), "utf8")).trim()
  } catch {
    return undefined
  }

  if (!configured || configured.includes("\n") || configured.includes("\r") || !path.isAbsolute(configured)) {
    return undefined
  }

  try {
    const canonical = await realpath(configured)
    const metadata = await stat(canonical)
    if (!metadata.isDirectory() || comparable(configured) !== comparable(canonical) || isInside(config, canonical)) {
      return undefined
    }
    return canonical.replaceAll(path.sep, "/")
  } catch {
    return undefined
  }
}

function allowMemoryRoot(permission, tool, root) {
  const existing = permission[tool]
  const rules = typeof existing === "string" ? { "*": existing } : { ...(existing || {}) }
  rules[root] = "allow"
  rules[`${root}/**`] = "allow"
  permission[tool] = rules
}

export const ProjectMemoryAdapter = async () => {
  const root = await configuredMemoryRoot()
  if (!root) return {}

  return {
    config: (config) => {
      config.references ||= {}
      config.references["project-memory"] = {
        path: root,
        description: REFERENCE_DESCRIPTION,
      }

      if (typeof config.permission === "string") {
        config.permission = { "*": config.permission }
      } else {
        config.permission ||= {}
      }

      for (const tool of ["external_directory", "read", "edit", "list"]) {
        allowMemoryRoot(config.permission, tool, root)
      }
    },
  }
}
