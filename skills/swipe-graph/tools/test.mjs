// Offline checks for the swipe graph's arithmetic (node tools/test.mjs): no network, no sign-in.
import assert from "node:assert/strict"
import * as core from "./core.mjs"

const DAY = 86_400_000
const now = Date.UTC(2026, 11, 1)
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

/** an account's posts: `hot` posts (the ones in `fmt`) get about 3x the views; the rest vary around the usual */
function account(handle, n, fmtOf) {
  return Array.from({ length: n }, (_, k) => {
    const fmt = fmtOf(k)
    const views = Math.round((fmt === "list" ? 30_000 : 10_000) * (0.7 + rand() * 0.6))
    return { id: `${handle}${k}`, platform: "tiktok", kind: "organic", url: `https://www.tiktok.com/@${handle}/video/${k}`, caption: `${fmt} ${k}`, cover: null, video: null, posted_at: now - (8 + k) * DAY, metrics: { views, likes: Math.round(views * 0.05), comments: 10, shares: 5, saves: 2 }, duration: 30, fmt }
  })
}

const g = core.newGraph("test niche", "organic", now)
const makers = ["alpha", "bravo", "charlie", "delta"]
const posts = new Map()
for (const [k, h] of makers.entries()) {
  const ps = account(h, 20, (i) => (i % 4 === 0 ? "list" : ["take", "story", "skit"][i % 3]))
  for (const p of ps) posts.set(`tiktok:${p.id}`, p.fmt)
  core.takeAccount(g, { platform: "tiktok", handle: h, name: h, followers: k < 2 ? 50_000 : 2_000_000, site: null, category: null, role: k ? "competitor" : "leader", posts: ps }, now)
}
// a dead handle is left out with its reason, never guessed at
core.takeAccount(g, { platform: "tiktok", handle: "ghost", name: "ghost", followers: null, site: null, category: null, posts: [] }, now)
assert.equal(g.brands.find((b) => b.handle === "ghost").flag, "no videos found: the handle may be wrong, private or gone")
assert.equal(g.items.length, 80)
core.chooseAxes(g)
assert.equal(g.lens, "general")

for (const i of g.items) core.applyReading(g, i.id, { format: posts.get(i.id), style: i.id.endsWith("1") ? "Talking head" : "screen", hook: "h", summary: "s" })
g.map = core.buildMap(g)
const list = g.map.by_row.find((l) => l.id === "list")
assert.equal(list.state, "working", "lists beat their accounts' middle post in all four accounts")
assert.equal(list.up, 20)
assert.ok(g.map.picks.some((p) => p.row === "list"), "a working format is picked")
assert.ok(["weak", "steady"].includes(g.map.by_row.find((l) => l.id === "take").state))

// a new label named by a reading is added, not refused
core.applyReading(g, g.items[0].id, { format: "Unboxing", style: "screen", hook: "", summary: "" })
assert.ok(g.axes[0].labels.some((l) => l.id === "unboxing"))

// luck: the sign test's numbers
assert.ok(core.atLeast(6, 6) <= core.ALPHA && core.atLeast(8, 9) <= core.ALPHA && core.atLeast(5, 6) > core.ALPHA)

// health says what's missing, in order
const h = core.health(g, now)
assert.equal(h.stage, "seeding")
assert.ok(h.next[0].startsWith("Widen"), h.next[0])

// one graph holds posts or ads, never both
assert.throws(() => core.takeAccount(g, { platform: "meta_ads", handle: "123456", name: "x", followers: null, site: null, category: null, posts: [] }, now), /graph of their own/)

const s = core.summary(g, now)
assert.match(s.rests_on, /from 4 accounts/)
assert.ok(s.left_out[0].startsWith("ghost"))
console.log("swipe-graph: all checks pass")
