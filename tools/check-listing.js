#!/usr/bin/env node

const fs = require("fs")
const path = require("path")
const { execFileSync } = require("child_process")

const CATALOG_URL = process.env.ISLAND_BAR_CATALOG_URL || "https://plugins.omarchy.org/catalog.json"
const REGISTRY_URL = process.env.ISLAND_BAR_REGISTRY_URL || "https://raw.githubusercontent.com/omacom/omarchy-plugin-marketplace/main/registry.json"
const FETCH_TIMEOUT_MS = 30000

function evaluateListing({ catalog, registry, pluginId }) {
  const errors = []

  if (!catalog || !Array.isArray(catalog.plugins)) {
    errors.push({ code: "catalog-invalid", message: "Marketplace catalog has no plugins array" })
  }

  const plugin = Array.isArray(catalog?.plugins)
    ? catalog.plugins.find((entry) => entry && entry.id === pluginId)
    : undefined

  if (!plugin) {
    errors.push({ code: "not-listed", message: "Plugin ID is not present in the marketplace catalog" })
  }

  const retired = Array.isArray(registry?.retiredPluginIds)
    && registry.retiredPluginIds.includes(pluginId)
  if (retired) {
    errors.push({ code: "retired", message: "Plugin ID is listed in registry retiredPluginIds" })
  }

  if (!retired && registry && Array.isArray(registry.sources)) {
    const source = registry.sources.find((entry) =>
      entry?.plugins && typeof entry.plugins === "object"
      && Object.prototype.hasOwnProperty.call(entry.plugins, pluginId))
    if (!source) {
      errors.push({ code: "registry-missing", message: "Plugin ID is not present in registry sources" })
    }
  }

  if (plugin) {
    const compat = plugin.omarchyCompat
    if (!compat || compat.status !== "ready") {
      const status = compat?.status ?? "missing"
      errors.push({
        code: "compatibility-not-ready",
        message: "omarchyCompat.status is " + status + " (expected ready)",
      })
    }
    const issues = Array.isArray(compat?.issues) ? compat.issues.filter(Boolean) : []
    if (issues.length > 0) {
      errors.push({
        code: "compatibility-issues",
        message: "omarchyCompat.issues is non-empty: " + issues.join(", "),
      })
    }
    if (plugin.upstreamCheckStatus === "failed") {
      errors.push({
        code: "upstream-check-failed",
        message: "upstreamCheckStatus is failed",
      })
    }
  }

  return {
    ok: errors.length === 0,
    pluginId,
    plugin: plugin ?? null,
    retired,
    errors,
  }
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { "user-agent": "island-bar-listing-monitor" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!response.ok) {
    throw new Error(url + " returned HTTP " + response.status)
  }
  return response.json()
}

function readPluginId() {
  const manifestPath = path.resolve(__dirname, "..", "manifest.json")
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  if (!manifest.id) throw new Error("manifest.json has no id")
  return manifest.id
}

function notify(title, message) {
  try {
    execFileSync("notify-send", ["-u", "critical", title, message], { stdio: "ignore" })
  } catch {
    // Notification is best-effort (e.g. no desktop session).
  }
}

function formatResult(result) {
  const lines = ["Marketplace listing check: " + result.pluginId]
  if (result.plugin) {
    lines.push("- version: " + (result.plugin.version || "unknown"))
    lines.push("- compatibility: " + (result.plugin.omarchyCompat?.status || "missing"))
    lines.push("- upstream check: " + (result.plugin.upstreamCheckStatus || "unknown"))
  } else {
    lines.push("- listing: missing from catalog")
  }
  lines.push("- retired: " + (result.retired ? "yes" : "no"))
  for (const error of result.errors) {
    lines.push("ERROR [" + error.code + "]: " + error.message)
  }
  lines.push(result.ok ? "OK" : "FAILED (" + result.errors.length + " issue(s))")
  return lines.join("\n")
}

async function main(argv = process.argv.slice(2)) {
  const shouldNotify = argv.includes("--notify")
  let result
  try {
    const pluginId = readPluginId()
    const [catalog, registry] = await Promise.all([
      fetchJson(CATALOG_URL),
      fetchJson(REGISTRY_URL),
    ])
    result = evaluateListing({ catalog, registry, pluginId })
  } catch (error) {
    const message = "Monitor error: " + (error?.message || String(error))
    console.error(message)
    if (shouldNotify) notify("Island Bar listing monitor error", message)
    return 2
  }

  console.log(formatResult(result))
  if (!result.ok && shouldNotify) {
    notify(
      "Island Bar marketplace issue",
      result.errors.map((error) => error.message).join("; "),
    )
  }
  return result.ok ? 0 : 1
}

if (require.main === module) {
  main().then((code) => {
    process.exitCode = code
  })
}

module.exports = { evaluateListing, formatResult, main, CATALOG_URL, REGISTRY_URL }
