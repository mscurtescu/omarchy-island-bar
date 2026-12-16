const assert = require("assert")
const fs = require("fs")
const path = require("path")

const root = path.resolve(__dirname, "..")

let passed = 0
function test(name, fn) {
  fn()
  passed++
  console.log("ok - " + name)
}

function readManifest() {
  return JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"))
}

test("manifest declares a valid namespaced bar plugin", () => {
  const manifest = readManifest()
  assert.strictEqual(manifest.schemaVersion, 1)
  assert.match(manifest.id, /^[a-z0-9][a-z0-9._-]*$/)
  assert.ok(manifest.id.includes("."))
  assert.ok(!manifest.id.startsWith("omarchy."))
  assert.ok(manifest.name && manifest.name.trim())
  assert.ok(manifest.author && manifest.author.trim())
  assert.ok(manifest.license && manifest.license.trim())
  assert.ok(manifest.description && manifest.description.trim())
  assert.match(manifest.version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/)
  assert.deepStrictEqual(manifest.kinds, ["bar"])
})

test("manifest entry point is a regular QML file", () => {
  const manifest = readManifest()
  assert.strictEqual(manifest.entryPoints.bar, "Bar.qml")
  const target = path.join(root, manifest.entryPoints.bar)
  assert.ok(fs.lstatSync(target).isFile())
  assert.ok(!fs.lstatSync(target).isSymbolicLink())
})

test("publish surface has README, license, and root preview", () => {
  const manifest = readManifest()
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8")
  assert.ok(readme.includes("omarchy plugin add"))
  assert.ok(readme.includes("omarchy plugin remove " + manifest.id))
  assert.ok(readme.includes("Plugin id: `" + manifest.id + "`"))
  assert.ok(fs.existsSync(path.join(root, "LICENSE")))
  const previews = ["preview.png", "preview.jpg", "preview.jpeg", "preview.webp", "preview.avif", "preview.gif"]
    .filter(name => fs.existsSync(path.join(root, name)))
  assert.ok(previews.length >= 1)
  assert.ok(fs.existsSync(path.join(root, "preview.png")))
})

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git") continue
    const full = path.join(dir, entry.name)
    assert.ok(!entry.isSymbolicLink(), "symlink inside plugin tree: " + path.relative(root, full))
    if (entry.isDirectory()) walk(full)
  }
}

test("plugin tree contains no symlinks", () => {
  walk(root)
})

console.log("\n" + passed + " tests passed")
