const assert = require("assert")
const BarModel = require("../BarModel.js")

let passed = 0
function test(name, fn) {
  fn()
  passed++
  console.log("ok - " + name)
}

test("normalizePosition accepts the four edges", () => {
  for (const edge of ["top", "bottom", "left", "right"]) {
    assert.strictEqual(BarModel.normalizePosition(edge), edge)
  }
})

test("normalizePosition falls back to top", () => {
  assert.strictEqual(BarModel.normalizePosition(""), "top")
  assert.strictEqual(BarModel.normalizePosition("sideways"), "top")
  assert.strictEqual(BarModel.normalizePosition(null), "top")
  assert.strictEqual(BarModel.normalizePosition(" TOP "), "top")
})

test("entryId reads string and object entries", () => {
  assert.strictEqual(BarModel.entryId("omarchy.clock"), "omarchy.clock")
  assert.strictEqual(BarModel.entryId({ id: "omarchy.clock" }), "omarchy.clock")
  assert.strictEqual(BarModel.entryId({}), "")
  assert.strictEqual(BarModel.entryId(null), "")
})

test("entrySettings copies everything but id", () => {
  const settings = BarModel.entrySettings({ id: "omarchy.clock", format: "HH:mm", pill: false })
  assert.deepStrictEqual(settings, { format: "HH:mm", pill: false })
  assert.deepStrictEqual(BarModel.entrySettings("omarchy.clock"), {})
})

test("layoutWidgets keeps widget keys across layout changes", () => {
  const memo = {}
  const first = BarModel.layoutWidgets({ left: [{ id: "a" }], right: [{ id: "b", x: 1 }] }, memo)
  const second = BarModel.layoutWidgets({ left: [{ id: "a" }], center: [{ id: "c" }], right: [{ id: "b", x: 2 }] }, memo)
  assert.deepStrictEqual(second.sections.left, first.sections.left)
  assert.deepStrictEqual(second.sections.right, first.sections.right)
  assert.strictEqual(second.sections.center.length, 1)
})

test("sectionRows includes spacer rows at drop places", () => {
  const rows = BarModel.sectionRows(["k1", "k2"], [1], {})
  assert.deepStrictEqual(rows.map(row => row.kind), ["widget", "spacer", "widget"])
  assert.strictEqual(rows[1].place, 1)
})

test("pickPanelSlot prefers an opened copy, then the focused screen", () => {
  const candidates = [
    { slot: { visible: true, width: 10, height: 10 }, screenName: "DP-1", opened: false },
    { slot: { visible: true, width: 10, height: 10 }, screenName: "HDMI-1", opened: true },
    { slot: { visible: true, width: 10, height: 10 }, screenName: "DP-1", opened: true }
  ]
  assert.strictEqual(BarModel.pickPanelSlot(candidates, "DP-1"), candidates[2].slot)
  assert.strictEqual(BarModel.pickPanelSlot(candidates, ""), candidates[1].slot)
})

test("pickPanelSlot skips zero-size placeholders when a drawn slot exists", () => {
  const placeholder = { slot: { visible: true, width: 0, height: 0 }, screenName: "DP-1", opened: false }
  const drawn = { slot: { visible: true, width: 10, height: 10 }, screenName: "DP-1", opened: false }
  assert.strictEqual(BarModel.pickPanelSlot([placeholder, drawn], "DP-1"), drawn.slot)
})

test("nearestDropTarget picks closest edge and side", () => {
  const rows = [
    { slot: "a", x: 0, y: 0, width: 100, height: 10 },
    { slot: "b", x: 110, y: 0, width: 100, height: 10 }
  ]
  assert.deepStrictEqual(BarModel.nearestDropTarget(rows, { x: 5, y: 5 }, false), { slot: "a", after: false })
  assert.deepStrictEqual(BarModel.nearestDropTarget(rows, { x: 95, y: 5 }, false), { slot: "a", after: true })
  assert.deepStrictEqual(BarModel.nearestDropTarget(rows, { x: 115, y: 5 }, false), { slot: "b", after: false })
  assert.strictEqual(BarModel.nearestDropTarget([], { x: 0, y: 0 }, false), null)
})

test("expandPath expands ~ and $HOME", () => {
  assert.strictEqual(BarModel.expandPath("~/foo", "/home/fab"), "/home/fab/foo")
  assert.strictEqual(BarModel.expandPath("$HOME/foo", "/home/fab"), "/home/fab/foo")
  assert.strictEqual(BarModel.expandPath("/abs/foo", "/home/fab"), "/abs/foo")
  assert.strictEqual(BarModel.expandPath("", "/home/fab"), "")
})

test("customModuleType infers from entry shape", () => {
  assert.strictEqual(BarModel.customModuleType({ id: "w", source: "~/w.qml" }), "qml")
  assert.strictEqual(BarModel.customModuleType({ id: "w", exec: "date" }), "command")
  assert.strictEqual(BarModel.customModuleType({ id: "w", type: "qml" }), "qml")
  assert.strictEqual(BarModel.customModuleType({ id: "w" }), "")
})

test("customModuleSafeName blocks traversal and absolute paths", () => {
  assert.ok(BarModel.customModuleSafeName("my-widget"))
  assert.ok(!BarModel.customModuleSafeName("../etc/passwd"))
  assert.ok(!BarModel.customModuleSafeName("/etc/passwd"))
  assert.ok(!BarModel.customModuleSafeName(""))
})

console.log("\n" + passed + " tests passed")
