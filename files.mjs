import Papa from 'papaparse'
import {
  check,
  round,
  unitSize,
  weightSize,
  dims,
  colors,
  id,
  modes,
  quantity,
  dimension,
  num,
  validate,
  count,
  tr,
} from './packing.mjs'

export function formatting(settings, lang) {
  const { unit, mass, currency } = settings,
    locale = lang === 'de' ? 'de-DE' : 'en-US'
  const n = (v, d = 2) => v.toLocaleString(locale, { maximumFractionDigits: d })
  const dollars = new Intl.NumberFormat(locale, { style: 'currency', currency })
  const len = (v) => n(v / unitSize[unit], unit === 'in' ? 3 : unit === 'cm' ? 2 : 1)
  const size = (o, ending = true) => dims.map((k) => len(o[k])).join(' × ') + (ending ? ' ' + unit : '')
  const weight = (v) => n(v / weightSize[mass], v < 100 ? 3 : 2) + ' ' + mass
  return { n, len, size, weight, money: (v) => dollars.format(v / 100), t: (s) => tr(s, lang) }
}
export function csv(rows) {
  const cleaned = rows.map((row) =>
    row.map((x) => (typeof x === 'string' && /^[\s]*[=+@\-＝＋＠－]/.test(x) ? "'" + x : x)),
  )
  return '\ufeff' + Papa.unparse(cleaned, { quotes: true })
}
const columns = [
  'name',
  'length',
  'width',
  'height',
  'unit',
  'weight',
  'weight_unit',
  'quantity',
  'orientation',
  'no_stack',
]
export function itemFile(plan) {
  const { unit, mass } = plan.settings
  return csv([
    columns,
    ...plan.items.map((x) => [
      x.name,
      ...dims.map((k) => round(x[k] / unitSize[unit], 5)),
      unit,
      round(x.g / weightSize[mass], 6),
      mass,
      x.qty,
      x.mode,
      x.top ? 'yes' : 'no',
    ]),
  ])
}
export function importFile(raw, state) {
  check(raw.length < 1500000, 'Maximum CSV size is 1.5 MB.|Maximale CSV-Größe 1,5 MB.')
  const parsed = Papa.parse(raw.replace(/^\ufeff/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (k) => k.trim().toLowerCase(),
    transform: (x) => x.trim(),
  })
  const keys = parsed.meta.fields || []
  check(
    parsed.data.length &&
      parsed.data.length <= 80 &&
      !parsed.errors.length &&
      !parsed.meta.renamedHeaders &&
      ['name', 'length', 'width', 'height', 'quantity'].every((k) => keys.includes(k)),
    'Check the CSV headers, commas and number of rows. Use the template.|Spalten, Trennzeichen und Zeilenanzahl prüfen. CSV-Vorlage verwenden.',
  )
  const items = parsed.data.map((r, j) => {
    try {
      const u = r.unit || state.settings.unit,
        m = r.weight_unit || state.settings.mass,
        flag = (r.no_stack || 'no').toLowerCase()
      check(
        Object.hasOwn(unitSize, u) &&
          Object.hasOwn(weightSize, m) &&
          modes.includes(r.orientation || 'auto') &&
          ['yes', 'no', 'true', 'false', '1', '0'].includes(flag) &&
          r.name.length &&
          r.name.length <= 75,
      )
      return {
        id: id(),
        name: r.name,
        l: dimension(r.length, u),
        w: dimension(r.width, u),
        h: dimension(r.height, u),
        g: num(r.weight || '0', weightSize[m], 500000),
        qty: quantity(r.quantity),
        color: j % colors.length,
        mode: r.orientation || 'auto',
        top: ['1', 'true', 'yes'].includes(flag),
      }
    } catch {
      throw Error(
        'Invalid item on row ' +
          (j + 2) +
          '. Check size, units and flags.|Ungültiger Artikel in Zeile ' +
          (j + 2) +
          '. Maße, Einheiten und Angaben prüfen.',
      )
    }
  })
  validate({ ...state, items })
  return items
}
export function placementFile(state, plan) {
  const names = new Map(state.items.map((x) => [x.id, x.name])),
    u = state.settings.unit
  const format = (v) => round(v / unitSize[u], 4)
  const head = [
    'parcel',
    'box',
    'step',
    'item',
    'instance',
    'x',
    'y',
    'z',
    'length',
    'width',
    'height',
    'unit',
    'weight_g',
    'no_stack',
  ]
  return csv([
    head,
    ...plan.parcels.flatMap((p, i) =>
      p.placed.map((x, j) => [
        i + 1,
        p.box.name,
        j + 1,
        names.get(x.id),
        x.instance,
        ...['x', 'y', 'z', ...dims].map((k) => format(x[k])),
        u,
        x.g,
        x.top ? 'yes' : 'no',
      ]),
    ),
    ...plan.left.map((p) => [
      'UNPACKED',
      '',
      '',
      p.name,
      p.instance,
      '',
      '',
      '',
      ...dims.map((k) => format(p[k])),
      u,
      p.g,
      p.top ? 'yes' : 'no',
    ]),
  ])
}
export function parcelFile(state, plan) {
  const rows = plan.parcels.map((p, i) => [
    i + 1,
    p.box.name,
    ...p.outer.map((n) => n / 100),
    round(p.gross / 1000, 3),
    1,
    round(p.bill / 1000, 3),
    (p.cost / 100).toFixed(2),
    state.settings.currency,
  ])
  return csv([
    [
      'parcel',
      'name',
      'length_cm',
      'width_cm',
      'height_cm',
      'weight_kg',
      'quantity',
      'billable_kg',
      'estimated_cost',
      'currency',
    ],
    ...rows,
  ])
}
export function download(name, body, type = 'text/csv;charset=utf-8') {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([body], { type }))
  link.download = 'PackFlow-' + name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
export function validBackup(o) {
  check(
    o?.schema === 1 && Array.isArray(o.saved) && o.saved.length <= 60,
    'Choose a PackFlow v1 backup.|PackFlow-v1-Sicherung auswählen.',
  )
  validate(o.plan)
  const ids = new Set()
  for (const x of o.saved) {
    check(
      typeof x.id === 'string' &&
        /^[\w-]{1,60}$/.test(x.id) &&
        !ids.has(x.id) &&
        Number.isSafeInteger(x.time) &&
        x.time >= 0 &&
        x.time < 9e12,
    )
    ids.add(x.id)
    validate(x.plan)
  }
  return o
}
export const storageKey = 'packflow.local.v1'
export const write = (db, old) => {
  const latest = localStorage.getItem(storageKey)
  check(
    latest === old,
    'A different tab changed this plan. Reload before editing.|Ein anderer Tab hat den Plan geändert. Vor dem Bearbeiten neu laden.',
  )
  const next = JSON.stringify(validBackup(db))
  localStorage.setItem(storageKey, next)
  return next
}
