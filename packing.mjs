// Coordinates use tenths of a millimeter. Weights are grams, prices are cents.
export const unitSize = { cm: 100, mm: 10, in: 254 }
export const weightSize = { kg: 1000, lb: 453.59237 }
export const tr = (s, l = 'en') => (l === 'de' ? s.split('|')[1] || s.split('|')[0] : s.split('|')[0])
export const id = () => crypto.randomUUID()
export const check = (v, m = 'Check the values and try again.|Bitte Werte prüfen.') => {
  if (!v) throw Error(m)
}
export const volume = (b) => b.l * b.w * b.h
export const count = (items) => items.reduce((a, b) => a + b.qty, 0)
export const colors = [
  '#508BEE',
  '#FFAF49',
  '#9B7CEE',
  '#36B69C',
  '#ED7374',
  '#47B5DB',
  '#D77CBA',
  '#84BA48',
]
export const dims = ['l', 'w', 'h']
export const modes = ['auto', 'flat', 'fixed']
export const currencies = [
  'USD',
  'EUR',
  'GBP',
  'AZN',
  'TRY',
  'PLN',
  'CAD',
  'AUD',
  'CHF',
  'INR',
  'SEK',
  'NOK',
  'AED',
  'BRL',
  'CNY',
  'DKK',
  'NZD',
  'SGD',
  'ZAR',
]
export const round = (n, p = 2) => Number(n.toFixed(p))
export const num = (v, d = 1, limit = 1e7, min = 0) => {
  const s = String(v ?? '')
    .trim()
    .replace(',', '.')
  check(
    /^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(s) && s.length <= 18,
    'Use a positive number or zero.|Positive Zahl oder null eingeben.',
  )
  const n = Number(s) * d
  check(
    n <= limit + 0.00001 && n >= min - 0.00001,
    'Value outside the allowed range.|Wert außerhalb des zulässigen Bereichs.',
  )
  return Math.round(n)
}
export function dimension(v, unit) {
  const n = num(v, unitSize[unit], 50000, 1)
  check(n >= 1 && n <= 50000)
  return n
}
export function quantity(v) {
  check(
    /^\d+$/.test(String(v)) && +v >= 1 && +v <= 250,
    'Use whole quantities from 1 to 250.|Ganze Stückzahl von 1 bis 250 verwenden.',
  )
  return +v
}
export function charge(v) {
  const s = String(v).replace(',', '.')
  check(
    /^\d{0,7}(\.\d{1,2})?$/.test(s) && s.length > 0,
    'Use up to two decimals for costs.|Kosten mit maximal zwei Nachkommastellen eingeben.',
  )
  return num(s, 100, 1e9)
}
export const defaults = (lang) => ({
  unit: 'cm',
  mass: 'kg',
  currency: lang === 'de' ? 'EUR' : 'USD',
  divisor: 5000,
  increment: 500,
  base: 0,
  perKg: 0,
  pad: 100,
  rotate: true,
  split: true,
  select: 'auto',
  objective: 'size',
})
export function library(lang = 'en') {
  return [
    ['xs', 'Mini', 22, 16, 10, 95, 3000, 42],
    ['s', 'Small|Klein', 30, 22, 16, 175, 5000, 65],
    ['m', 'Medium|Mittel', 40, 30, 22, 280, 10000, 95],
    ['l', 'Large|Groß', 50, 36, 26, 420, 15000, 145],
    ['xl', 'Extra large|Extra groß', 60, 40, 40, 650, 20000, 210],
    ['xxl', 'Jumbo', 80, 60, 45, 1100, 30000, 355],
  ].map(([key, name, l, w, h, g, max, cost]) => ({
    id: key,
    name: tr(name, lang) + ' (' + key.toUpperCase() + ')',
    l: l * 100,
    w: w * 100,
    h: h * 100,
    g,
    max,
    cost,
    wall: 40,
    active: true,
  }))
}
export function sample(lang = 'en') {
  return [
    ['Headphones|Kopfhörer', 26, 18, 12, 620, 2, 'flat'],
    ['Bluetooth speaker|Bluetooth-Lautsprecher', 22, 17, 21, 750, 2, 'flat'],
    ['Accessory kit|Zubehörset', 26, 16, 9, 280, 2, 'flat'],
  ].map(([name, l, w, h, g, qty, mode], i) => ({
    id: id(),
    name: tr(name, lang),
    l: 100 * l,
    w: 100 * w,
    h: 100 * h,
    g,
    qty,
    mode,
    top: false,
    color: i,
  }))
}
export function fresh(lang = 'en', example = true) {
  return {
    name: example ? tr('Sample shipment|Beispielsendung', lang) : '',
    items: example ? sample(lang) : [],
    boxes: library(lang),
    settings: defaults(lang),
  }
}
const bounded = (x, a, b) => Number.isInteger(x) && x >= a && x <= b
const title = (x) => typeof x === 'string' && x.length <= 75 && !/[\x00-\x1f]/.test(x)
export function validate(state) {
  const { items, boxes, settings: s } = state
  check(title(state.name) && Array.isArray(items) && Array.isArray(boxes) && s)
  check(
    items.length <= 80 && count(items) <= 250,
    'Limit of 80 item types and 250 units per plan.|Maximal 80 Artikelarten und 250 Stück je Plan.',
  )
  check(
    boxes.length >= 1 && boxes.length <= 30,
    'Keep between 1 and 30 box sizes.|Zwischen 1 und 30 Kartongrößen verwenden.',
  )
  const ids = new Set(['auto'])
  const part = (x) => {
    check(
      x &&
        typeof x.id === 'string' &&
        /^[a-zA-Z0-9_-]{1,60}$/.test(x.id) &&
        !ids.has(x.id) &&
        title(x.name) &&
        x.name.trim(),
      'Use a unique ID and nonempty name.|Eindeutige ID und Namen angeben.',
    )
    ids.add(x.id)
    check(
      dims.every((k) => bounded(x[k], 1, 50000)) && bounded(x.g, 0, 500000),
      'Each side must be positive and at most 5 m. Maximum weight is 500 kg.|Jede Seite muss positiv und höchstens 5 m lang sein. Höchstgewicht 500 kg.',
    )
  }
  for (const i of items) {
    part(i)
    check(
      bounded(i.qty, 1, 250) &&
        bounded(i.color, 0, colors.length - 1) &&
        modes.includes(i.mode) &&
        typeof i.top === 'boolean',
    )
  }
  for (const b of boxes) {
    part(b)
    check(
      typeof b.active === 'boolean' &&
        bounded(b.max, 1, 500000) &&
        b.max > b.g &&
        bounded(b.cost, 0, 1e9) &&
        bounded(b.wall, 0, 500),
      'Check box cost, wall thickness and gross limit. The limit must exceed empty weight.|Preis, Wandstärke und Bruttogrenze prüfen. Die Grenze muss über dem Leergewicht liegen.',
    )
  }
  check(
    boxes.some((b) => b.active && (s.select === 'auto' || s.select === b.id)),
    'Keep the selected box enabled or choose automatic selection.|Gewählten Karton aktiv lassen oder Automatik wählen.',
  )
  check(
    Object.hasOwn(unitSize, s.unit) &&
      Object.hasOwn(weightSize, s.mass) &&
      currencies.includes(s.currency) &&
      bounded(s.divisor, 1, 1000000) &&
      [1, 100, 500, 1000].includes(s.increment) &&
      bounded(s.pad, 0, 5000) &&
      bounded(s.base, 0, 1e9) &&
      bounded(s.perKg, 0, 1e9) &&
      typeof s.rotate === 'boolean' &&
      typeof s.split === 'boolean' &&
      ['size', 'price'].includes(s.objective),
  )
  return state
}
export function orientations(p, rotate = true) {
  const { l, w, h } = p,
    a = [[l, w, h]]
  if (rotate && p.mode !== 'fixed') {
    a.push([w, l, h])
    if (p.mode === 'auto') a.push([l, h, w], [w, h, l], [h, w, l], [h, l, w])
  }
  const seen = new Set()
  return a.filter((o) => {
    const k = o.join('/')
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
export function rates(b, cargo, s) {
  const gross = cargo + b.g
  const outer = dims.map((k) => b[k] + 2 * b.wall)
  const dim = outer.reduce((v, n) => v * n, 1) / (1000 * s.divisor)
  const bill = Math.ceil(Math.max(dim, gross) / s.increment) * s.increment
  const shipping = s.base + Math.round((bill * s.perKg) / 1000)
  return { gross, dim, bill, outer, shipping, cost: shipping + b.cost }
}
// Empty horizontal rectangles never overlap. A new upper shelf sits entirely
// on a single item. This deliberately excludes bridging two neighboring items.
function fill(input, b, s, variant) {
  const pad = s.pad,
    ceiling = b.h - pad
  const slots = [{ x: pad, y: pad, z: pad, l: b.l - pad * 2, w: b.w - pad * 2 }]
  const placed = [],
    rest = []
  // Until the next placement, identical pieces that failed will still fail.
  const blocked = new Set()
  let cargo = 0,
    used = 0
  for (const p of input) {
    if (blocked.has(p.id) || cargo + p.g + b.g > b.max) {
      rest.push(p)
      continue
    }
    let pick = null,
      best = null
    for (let j = 0; j < slots.length; j++) {
      const f = slots[j]
      for (const [l, w, h] of p.orients) {
        if (l > f.l || w > f.w || h + f.z > ceiling) continue
        const a = f.l - l,
          c = f.w - w
        const score =
          variant === 3
            ? [+(l !== p.l || w !== p.w), f.l * f.w - l * w, f.z, f.y, f.x]
            : variant === 0
              ? [f.z, f.y, f.x, +(l !== p.l || w !== p.w), h]
              : variant === 1
                ? [f.l * f.w - l * w, Math.min(a, c), f.z, h]
                : [f.z + h, Math.min(a, c), f.y, f.x]
        if (!best || less(score, best)) {
          best = score
          pick = { j, l, w, h }
        }
      }
    }
    if (!pick) {
      blocked.add(p.id)
      rest.push(p)
      continue
    }
    blocked.clear()
    const { j, l, w, h } = pick,
      f = slots.splice(j, 1)[0],
      { x, y, z } = f
    const entry = { id: p.id, instance: p.instance, l, w, h, x, y, z, g: p.g, color: p.color, top: p.top }
    placed.push(entry)
    cargo += p.g
    used += volume(entry)
    const a = f.l - l,
      c = f.w - w
    const vertical = variant === 0 || variant === 3 ? a >= c : variant === 1 ? a < c : a * w > l * c
    if (a > 0) slots.push({ x: x + l, y, z, l: a, w: vertical ? f.w : w })
    if (c > 0) slots.push({ x, y: y + w, z, l: vertical ? l : f.l, w: c })
    if (!p.top && z + h < ceiling) slots.push({ x, y, z: z + h, l, w })
  }
  return { box: b, placed, rest, cargo, used, capacity: volume(b), ...rates(b, cargo, s) }
}
const less = (a, b) => {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] < b[i]
  }
  return false
}
function bestFill(rows, b, s) {
  let best, score
  for (let i = 0; i < 4; i++) {
    const items = [...rows].sort(
      (a, b) =>
        Number(a.top) - Number(b.top) ||
        (i === 0 || i === 3 ? b.l * b.w - a.l * a.w : i === 1 ? volume(b) - volume(a) : b.g - a.g),
    )
    const v = fill(items, b, s, i),
      key = [-v.used, -v.placed.length, Math.max(0, ...v.placed.map((p) => p.z + p.h))]
    if (!best || less(key, score)) {
      best = v
      score = key
    }
    if (!v.rest.length) break
  }
  return best
}
function pack(rows, boxes, s) {
  let pending = rows,
    parcels = []
  do {
    let best, rank
    for (const b of boxes) {
      const v = bestFill(pending, b, s)
      if (!v.placed.length) continue
      const criteria =
        s.objective === 'price'
          ? [v.cost / v.used, v.capacity / v.used]
          : [v.capacity / v.used, v.cost / v.used]
      const key = [v.rest.length ? 1 : 0, ...criteria, -v.used, -v.placed.length]
      if (!best || less(key, rank)) {
        best = v
        rank = key
      }
    }
    if (!best) break
    const { rest, ...p } = best
    parcels.push(p)
    pending = rest
    // Repeat a full carton when only identical pieces remain in a single-size run.
    // Copy instance numbers so every occurrence remains individually traceable.
    const full = p.placed.length
    if (
      s.split &&
      boxes.length === 1 &&
      pending.length >= full &&
      rows.every((r) => r.id === p.placed[0].id)
    ) {
      while (pending.length >= full) {
        parcels.push({ ...p, placed: p.placed.map((x, i) => ({ ...x, instance: pending[i].instance })) })
        pending = pending.slice(full)
      }
    }
  } while (s.split && pending.length)
  const sum = (k) => parcels.reduce((a, b) => a + b[k], 0)
  const capacity = sum('capacity')
  return {
    parcels,
    left: pending,
    packed: rows.length - pending.length,
    capacity,
    fill: capacity ? (sum('used') / capacity) * 100 : 0,
    cost: sum('cost'),
    shipping: sum('shipping'),
    gross: sum('gross'),
    bill: sum('bill'),
    dim: sum('dim'),
  }
}
export function solve(state) {
  validate(state)
  const { items, boxes, settings: s } = state
  const rows = items.flatMap((p) =>
    Array.from({ length: p.qty }, (_, i) => ({
      ...p,
      instance: i + 1,
      orients: orientations(p, s.rotate),
    })),
  )
  const choices = boxes.filter((b) => b.active)
  const options = choices.map((b) => ({ id: b.id, ...pack(rows, [b], s) }))
  const rank = (p) => [
    p.left.length,
    ...(s.objective === 'price'
      ? [p.cost, p.parcels.length, p.capacity]
      : [p.parcels.length, p.capacity, p.cost]),
  ]
  let plan
  if (s.select === 'auto') {
    plan = options.reduce((a, b) => (less(rank(b), rank(a)) ? b : a))
    if (s.split && choices.length > 1 && (plan.parcels.length > 1 || plan.left.length)) {
      const mixed = pack(rows, choices, s)
      if (less(rank(mixed), rank(plan))) plan = mixed
    }
  } else plan = options.find((x) => x.id === s.select)
  return { plan, options }
}
