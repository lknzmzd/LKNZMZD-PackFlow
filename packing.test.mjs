import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  fresh,
  solve,
  validate,
  dimension,
  charge,
  quantity,
  orientations,
  rates,
  volume,
  count,
} from './packing.mjs'
import {
  csv,
  itemFile,
  importFile,
  parcelFile,
  placementFile,
  validBackup,
  write,
  formatting,
} from './files.mjs'
function batch(product = {}, box = {}, settings = {}) {
  const b = fresh()
  b.settings = { ...b.settings, pad: 0, ...settings }
  b.items = [
    { ...b.items[0], id: 'product', qty: 1, l: 1000, w: 1000, h: 1000, g: 100, mode: 'fixed', ...product },
  ]
  b.boxes = [{ ...b.boxes[0], l: 1000, w: 1000, h: 1000, g: 25, wall: 0, max: 500, cost: 10, ...box }]
  return b
}
const result = (s) => solve(s).plan
test('example shipment including wall thickness, tare and rounded weight', () => {
  const d = fresh(),
    p = result(d)
  assert.equal(p.id, 'l')
  assert.deepEqual([p.packed, p.left.length, p.cost, p.gross, p.bill], [6, 0, 145, 3720, 10500])
  assert.deepEqual(p.parcels[0].outer, [5080, 3680, 2680])
  assert.ok(Math.abs(p.fill - 73.5641) < 0.0001)
  assert.equal(solve(d).options.length, 6)
})
test('new empty plans have no phantom parcels or NaN totals', () => {
  const p = result(fresh('en', false))
  assert.deepEqual([p.fill, p.packed, p.cost, p.parcels.length], [0, 0, 0, 0])
})
test('converts measurements to integer resolution and parses decimal commas', () => {
  assert.equal(dimension(1, 'in'), dimension('25,4', 'mm'))
  assert.equal(dimension('0.01', 'cm'), 1)
  assert.equal(charge('8,25'), 825)
  for (const x of [-1, 0, '1e4', 'NaN', 501]) assert.throws(() => dimension(x, 'cm'))
  for (const x of ['', '3.5', 251, '-7']) assert.throws(() => quantity(x))
  assert.throws(() => charge('1.234'))
})
test('rotation permutations deduplicate cubes and honor upright and global locks', () => {
  const i = { l: 500, w: 800, h: 1000, mode: 'auto' }
  assert.equal(orientations(i).length, 6)
  assert.equal(orientations({ ...i, mode: 'flat' }).length, 2)
  assert.equal(orientations(i, false).length, 1)
  assert.equal(orientations({ ...i, l: 1000, w: 1000 }).length, 1)
  const b = batch(i, { l: 1000, w: 800, h: 500 })
  assert.equal(result(b).packed, 1)
  b.settings.rotate = false
  assert.equal(result(b).packed, 0)
  b.settings.rotate = true
  b.items[0].mode = 'flat'
  assert.equal(result(b).packed, 0)
})
test('a snug fit needs room for padding on all six sides', () => {
  for (const dim of ['l', 'w', 'h']) {
    const b = batch({}, { l: 1200, w: 1200, h: 1200 }, { pad: 100 })
    assert.equal(result(b).packed, 1)
    b.boxes[0][dim]--
    assert.equal(result(b).packed, 0)
  }
})
test('quantity splits at gross limit including an empty carton', () => {
  const b = batch({ qty: 5 }, { l: 5000, max: 225 })
  assert.deepEqual(
    result(b).parcels.map((x) => x.gross),
    [225, 225, 125],
  )
  b.settings.split = false
  assert.equal(result(b).left.length, 3)
  b.boxes[0].max = 124
  assert.equal(result(b).parcels.length, 0)
})
test('non-stackable surfaces cannot support any other piece', () => {
  const b = batch({ qty: 3, top: true }, { h: 3000 })
  assert.equal(result(b).parcels.length, 3)
  b.items[0].top = false
  assert.deepEqual(
    result(b).parcels[0].placed.map((p) => p.z),
    [0, 1000, 2000],
  )
})
test('chooses by price or parcel count, with explicit carton override', () => {
  const b = batch({ qty: 2 })
  b.boxes.push({ ...b.boxes[0], l: 2000, id: 'large', cost: 50 })
  assert.equal(result(b).id, 'large')
  b.settings.objective = 'price'
  assert.equal(result(b).cost, 20)
  b.settings.base = 40
  assert.equal(result(b).cost, 90)
  b.settings.select = 'xs'
  assert.equal(result(b).cost, 100)
  b.boxes[0].active = false
  assert.throws(() => result(b))
  b.settings.select = 'auto'
  assert.equal(solve(b).options.length, 1)
})
test('a mixed batch can save space after the larger carton is filled', () => {
  const b = batch({ l: 2000 })
  b.boxes.push({ ...b.boxes[0], id: 'large', l: 2000, cost: 13 })
  b.items.push({ ...b.items[0], id: 'small', l: 1000 })
  const p = result(b)
  assert.deepEqual(
    p.parcels.map((x) => x.box.id),
    ['large', 'xs'],
  )
  assert.equal(p.cost, 23)
})
test('rating uses larger mass and rounds per parcel', () => {
  const d = batch(
    {},
    { l: 5000, w: 3000, h: 2000, g: 100, max: 10000, cost: 85 },
    { base: 300, perKg: 200 },
  )
  const b = d.boxes[0]
  const p = rates(b, 3900, d.settings)
  assert.deepEqual([p.dim, p.bill, p.shipping, p.cost], [6000, 6000, 1500, 1585])
  assert.equal(rates(b, 5901, d.settings).bill, 6500)
})
test('rejects invalid IDs, inactive libraries, extreme inputs and broken backups', () => {
  for (const f of [
    (d) => (d.items[0].qty = 250),
    (d) => (d.items[1].id = d.boxes[0].id),
    (d) => d.boxes.forEach((x) => (x.active = false)),
    (d) => (d.items[0].l = NaN),
    (d) => (d.settings.divisor = 0),
    (d) => (d.name = 'a\nb'),
    (d) => (d.settings.currency = 'INVALID'),
  ]) {
    const b = fresh()
    f(b)
    assert.throws(() => validate(b))
  }
  const a = { schema: 1, plan: fresh(), saved: [] }
  assert.equal(validBackup(a), a)
  assert.throws(() => validBackup({ ...a, schema: 2 }))
  assert.throws(() => validBackup({ ...a, saved: [{ id: 'p', time: 4, plan: {} }] }))
})
test('provided CSV loads and round trips in inches and pounds', () => {
  const d = fresh()
  d.items = importFile(readFileSync('PackFlow-example.csv', 'utf8'), d)
  assert.equal(result(d).bill, 10500)
  d.settings.unit = 'in'
  d.settings.mass = 'lb'
  d.items[0].name = 'München, "large"'
  d.items[1].top = true
  const strip = ({ id, ...x }) => x
  assert.deepEqual(importFile(itemFile(d), d).map(strip), d.items.map(strip))
})
test('malformed spreadsheets fail with no silent row loss', () => {
  for (const v of [
    '',
    'a,b\n1,2',
    'name,length,width,height,quantity\ntest,1,-1,1,1',
    'name,length,width,height,quantity\ntest,1,1,1,0',
    'name,length,width,height,quantity,unit\ntest,1,1,1,1,ft',
  ])
    assert.throws(() => importFile(v, fresh()))
  assert.ok(csv([['  =1+1']]).includes("'  ="))
})
test('position CSV identifies leftovers and parcel CSV uses outside cm', () => {
  const d = batch({ qty: 2 }, { wall: 30 }, { split: false })
  assert.match(placementFile(d, result(d)), /UNPACKED/)
  assert.match(parcelFile(d, result(d)), /"10.6","10.6","10.6"/)
})
test('two browser tabs cannot silently overwrite a previously updated draft', () => {
  const db = { schema: 1, plan: fresh(), saved: [] }
  let raw = null
  globalThis.localStorage = {
    getItem: () => raw,
    setItem: (k, v) => {
      raw = v
    },
  }
  try {
    const first = write(db, null)
    assert.throws(() => write(db, null))
    assert.equal(write(db, first), first)
  } finally {
    delete globalThis.localStorage
  }
})
test('German formatting and sample titles', () => {
  const d = fresh('de'),
    f = formatting(d.settings, 'de')
  assert.equal(d.items[0].name, 'Kopfhörer')
  assert.equal(f.len(1050), '10,5')
  assert.ok(f.money(100).includes('€'))
})
function verifyGeometry(s, p) {
  const { pad, rotate, split } = s.settings
  const available = new Set(
    s.items.flatMap((x) => Array.from({ length: x.qty }, (_, i) => x.id + '#' + (i + 1))),
  )
  const take = (x) => assert.ok(available.delete(x.id + '#' + x.instance))
  p.left.forEach(take)
  assert.equal(p.packed + p.left.length, count(s.items))
  if (!split) assert.ok(p.parcels.length <= 1)
  for (const { box, placed, gross, used } of p.parcels) {
    assert.ok(box.active && gross <= box.max)
    assert.equal(box.g + placed.reduce((a, x) => a + x.g, 0), gross)
    assert.equal(
      placed.reduce((a, x) => a + volume(x), 0),
      used,
    )
    const axes = [
      ['x', 'l'],
      ['y', 'w'],
      ['z', 'h'],
    ]
    placed.forEach((v, i) => {
      take(v)
      const prev = placed.slice(0, i)
      assert.ok(
        orientations(
          s.items.find((x) => x.id === v.id),
          rotate,
        ).some(([l, w, h]) => l === v.l && w === v.w && h === v.h),
      )
      for (const [a, d] of axes) assert.ok(v[a] >= pad && v[a] + v[d] <= box[d] - pad)
      for (const w of prev) assert.ok(axes.some(([a, d]) => v[a] + v[d] <= w[a] || w[a] + w[d] <= v[a]))
      assert.ok(
        v.z === pad ||
          prev.some(
            (w) =>
              !w.top &&
              w.z + w.h === v.z &&
              w.x <= v.x &&
              w.y <= v.y &&
              w.x + w.l >= v.x + v.l &&
              w.y + w.w >= v.y + v.w,
          ),
      )
    })
  }
  assert.equal(available.size, 0)
}
test('250 repeated pieces retain unique placement indices and a correct partial box', () => {
  const d = batch({ qty: 250 }, { l: 3000 })
  const p = result(d)
  verifyGeometry(d, p)
  assert.equal(p.parcels.length, 84)
  assert.equal(p.parcels.at(-1).placed.length, 1)
})
test('48 reproducible mixed orders check every carton choice for overlap, support and completeness', () => {
  let seed = 127
  const rnd = (n) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed % n
  }
  for (let i = 0; i < 48; i++) {
    const a = fresh()
    Object.assign(a.settings, {
      split: i % 3 !== 0,
      pad: rnd(250),
      objective: i % 2 ? 'price' : 'size',
      rotate: i % 4 !== 0,
    })
    a.items = Array.from({ length: 2 + rnd(6) }, (_, j) => ({
      ...a.items[0],
      id: 'p' + j,
      l: 10 + rnd(4900),
      w: 10 + rnd(3000),
      h: 10 + rnd(3000),
      g: 1 + rnd(9500),
      qty: 1 + rnd(5),
      top: rnd(4) === 1,
      mode: ['auto', 'flat', 'fixed'][rnd(3)],
    }))
    const { plan, options } = solve(a)
    for (const p of [plan, ...options]) verifyGeometry(a, p)
  }
})
