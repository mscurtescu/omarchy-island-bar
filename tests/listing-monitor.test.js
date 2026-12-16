const assert = require("assert")
const { evaluateListing } = require("../tools/check-listing.js")

const pluginId = "io.github.mscurtescu.island-bar"

let passed = 0
function test(name, fn) {
  fn()
  passed++
  console.log("ok - " + name)
}

function healthyCatalog() {
  return {
    plugins: [
      {
        id: pluginId,
        version: "1.3.0",
        omarchyCompat: { status: "ready" },
        upstreamCheckStatus: "passed",
      },
    ],
  }
}

function healthyRegistry() {
  return {
    retiredPluginIds: ["some.other-plugin"],
    sources: [
      { repo: "https://github.com/mscurtescu/omarchy-island-bar", plugins: { [pluginId]: {} } },
    ],
  }
}

test("healthy listing passes", () => {
  const result = evaluateListing({ catalog: healthyCatalog(), registry: healthyRegistry(), pluginId })
  assert.strictEqual(result.ok, true)
  assert.deepStrictEqual(result.errors, [])
})

test("missing catalog entry fails", () => {
  const result = evaluateListing({ catalog: { plugins: [] }, registry: healthyRegistry(), pluginId })
  assert.strictEqual(result.ok, false)
  assert.ok(result.errors.some((error) => error.code === "not-listed"))
})

test("retired plugin ID fails", () => {
  const registry = healthyRegistry()
  registry.retiredPluginIds.push(pluginId)
  const result = evaluateListing({ catalog: healthyCatalog(), registry, pluginId })
  assert.strictEqual(result.retired, true)
  assert.ok(result.errors.some((error) => error.code === "retired"))
})

test("missing registry source fails", () => {
  const registry = healthyRegistry()
  registry.sources = []
  const result = evaluateListing({ catalog: healthyCatalog(), registry, pluginId })
  assert.ok(result.errors.some((error) => error.code === "registry-missing"))
})

test("compatibility needs fixes fails with status and issues", () => {
  const catalog = healthyCatalog()
  catalog.plugins[0].omarchyCompat = { status: "needs-fixes", issues: ["qt612-unqualified-color"] }
  const result = evaluateListing({ catalog, registry: healthyRegistry(), pluginId })
  assert.ok(result.errors.some((error) => error.code === "compatibility-not-ready"))
  assert.ok(result.errors.some((error) => error.code === "compatibility-issues"))
})

test("compatibility issues fail even when status is ready", () => {
  const catalog = healthyCatalog()
  catalog.plugins[0].omarchyCompat = { status: "ready", issues: ["legacy-bg-fg-color-key"] }
  const result = evaluateListing({ catalog, registry: healthyRegistry(), pluginId })
  assert.ok(result.errors.some((error) => error.code === "compatibility-issues"))
})

test("failed upstream check fails", () => {
  const catalog = healthyCatalog()
  catalog.plugins[0].upstreamCheckStatus = "failed"
  const result = evaluateListing({ catalog, registry: healthyRegistry(), pluginId })
  assert.ok(result.errors.some((error) => error.code === "upstream-check-failed"))
})

console.log("\n" + passed + " tests passed")
