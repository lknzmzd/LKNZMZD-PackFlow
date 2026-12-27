import { colors, round, unitSize } from './packing.mjs'
const pi = Math.PI
const bound = (v, a, b) => Math.max(a, Math.min(v, b))
export const initial = { az: 33, el: 28, zoom: 1, view: '3D', wire: true, measure: true, explode: false }
export function camera(view) {
  return {
    ...initial,
    ...(view === 'Top' ? { el: 90, az: 0 } : view === 'Front' ? { el: 0, az: 0 } : {}),
    view,
  }
}
function tone(hex, v) {
  const n = parseInt(hex.slice(1), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((x) => Math.round(x + (v > 0 ? 255 - x : x) * v))
  return 'rgb(' + c.join(',') + ')'
}
function behind(a, b, axis) {
  let neg = false,
    pos = false
  for (const [k, d, v] of [
    ['x', 'l', axis[0]],
    ['y', 'w', axis[1]],
    ['z', 'h', axis[2]],
  ]) {
    if (a[k] + a[d] <= b[k]) {
      if (v >= 0) neg = true
      else pos = true
    }
    if (b[k] + b[d] <= a[k]) {
      if (v >= 0) pos = true
      else neg = true
    }
  }
  return neg && !pos
}
function ordered(items, axis) {
  const depth = (o) => axis[0] * (o.x + o.l / 2) + axis[1] * (o.y + o.w / 2) + axis[2] * (o.z + o.h / 2)
  const list = items.slice().sort((a, b) => depth(a) - depth(b)),
    seen = new Set(),
    out = []
  function add(p) {
    if (seen.has(p)) return
    seen.add(p)
    for (const q of list) if (!seen.has(q) && behind(q, p, axis)) add(q)
    out.push(p)
  }
  list.forEach(add)
  return out
}
export function render(canvas, parcel, opts = {}) {
  const ctx = canvas.getContext('2d')
  const {
    width: W = canvas.clientWidth,
    height: H = canvas.clientHeight,
    ratio = Math.min(2.5, globalThis.devicePixelRatio || 1),
    cam = initial,
    unit = 'cm',
    step = Infinity,
    focus = '',
    paper = false,
    lang = 'en',
  } = opts
  if (!W || !H) return
  const w = Math.round(W * ratio),
    h = Math.round(H * ratio)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, W, H)
  if (paper) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, W, H)
  }
  if (!parcel) return
  const { box: b } = parcel
  const { l: L, w: D, h: T } = b,
    az = (cam.az * pi) / 180,
    el = (cam.el * pi) / 180
  const c = Math.cos(az),
    s = Math.sin(az),
    e = Math.sin(el),
    f = Math.cos(el)
  const project = (x, y, z) => [x * c - y * s, (x * s + y * c) * e - z * f]
  const corners = (x, y, z, l, w, h) => [
    [x, y, z],
    [x + l, y, z],
    [x + l, y + w, z],
    [x, y + w, z],
    [x, y, z + h],
    [x + l, y, z + h],
    [x + l, y + w, z + h],
    [x, y + w, z + h],
  ]
  const box = corners(0, 0, 0, L, D, T)
  const pts = box.map((a) => project(...a))
  const rx = pts.map((p) => p[0]),
    ry = pts.map((p) => p[1])
  const minX = Math.min(...rx),
    maxX = Math.max(...rx),
    minY = Math.min(...ry),
    maxY = Math.max(...ry)
  const narrow = W < 475,
    flat = cam.view !== '3D',
    labels = cam.measure && !cam.explode,
    measureSpace = labels ? (narrow ? 40 : 54) : 0
  const scale =
    Math.min(
      (W - (narrow ? 28 : 58) - measureSpace * 1.6) / (maxX - minX || 1),
      (H - (narrow ? 56 : 42) - measureSpace) / (maxY - minY || 1),
    ) * cam.zoom
  const cx = W * 0.5 - ((maxX + minX) * scale) / 2 + (flat && labels ? 10 : 0),
    cy = H * 0.5 - ((maxY + minY) * scale) / 2 - measureSpace * 0.32
  const P = (...a) => {
    const [x, y] = project(...a)
    return [cx + scale * x, cy + scale * y]
  }
  const B = box.map((q) => P(...q))
  function poly(p, fill, stroke, width = 1, closed = true) {
    ctx.beginPath()
    ctx.moveTo(...p[0])
    for (const q of p.slice(1)) ctx.lineTo(...q)
    if (closed) ctx.closePath()
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke()
    }
  }
  const ln = (a, b, color, width = 1) => poly([a, b], null, color, width, false)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const frontX = s >= 0 ? [1, 2, 6, 5] : [0, 3, 7, 4],
    frontY = c >= 0 ? [3, 2, 6, 7] : [0, 1, 5, 4]
  const rearX = s >= 0 ? [0, 3, 7, 4] : [1, 2, 6, 5],
    rearY = c >= 0 ? [0, 1, 5, 4] : [3, 2, 6, 7]
  const face = (v, ids) => ids.map((i) => v[i])
  const floor = B.slice(0, 4)
  const iso = cam.view === '3D',
    showShell = cam.wire && !cam.explode
  if (iso || cam.view === 'Top') {
    ctx.save()
    ctx.shadowColor = 'rgba(25,41,70,.23)'
    ctx.shadowOffsetY = 10 * ratio
    ctx.shadowOffsetX = 1 * ratio
    ctx.shadowBlur = 20 * ratio
    poly(floor, showShell ? '#dce4ef' : '#eff3f8')
    ctx.restore()
  }
  if (showShell) {
    poly(floor, 'rgba(151,168,190,.18)', '#8c9aad', 1.25)
    for (const n of [rearX, rearY]) poly(face(B, n), 'rgba(142,168,205,.16)', '#8391a5', 1.2)
  }
  const items = parcel.placed.slice(0, step)
  function draw(item) {
    const { x, y, z, l, w, h, color } = item
    const a = colors[color],
      gap = Math.min(0.025 * Math.min(l, w, h), 1.35 / scale)
    const inset = cam.explode ? 0.075 : 0
    const borderX = gap + l * inset,
      borderY = gap + w * inset,
      borderZ = gap + h * inset
    const px = x + borderX,
      py = y + borderY,
      pz = z + borderZ,
      dx = l - 2 * borderX,
      dy = w - 2 * borderY,
      dz = h - 2 * borderZ
    const v = corners(px, py, pz, dx, dy, dz).map((q) => P(...q))
    function surface(ids, light, dark) {
      const p = face(v, ids)
      const g = ctx.createLinearGradient(...p[3], ...p[1])
      g.addColorStop(0, tone(a, light))
      g.addColorStop(1, tone(a, dark))
      poly(p, g, tone(a, dark - 0.095), 0.96)
      if (scale * Math.min(l, w, h) > 8) {
        ctx.save()
        ctx.clip()
        ctx.lineJoin = 'round'
        ctx.strokeStyle = 'rgba(255,255,255,.38)'
        ctx.lineWidth = 2.35
        ctx.stroke()
        ctx.restore()
      }
    }
    const top = [4, 5, 6, 7]
    if (Math.abs(s * f) > 0.0001) surface(frontX, -0.15, -0.3)
    if (Math.abs(c * f) > 0.0001) surface(frontY, 0.035, -0.105)
    if (e > 0.001) surface(top, 0.365, 0.13)
    // A subtle strip of packing tape follows the longer edge of every item.
    function at(x, y, z) {
      return P(px + x * dx, py + y * dy, pz + z * dz)
    }
    if (Math.min(dx, dy, dz) * scale > 27) {
      const along = dx >= dy
      const point = (u, v, t) => (along ? at(u, v, t) : at(v, u, t))
      const end = (along ? s : c) >= 0 ? 1 : 0
      const start = 0.438,
        stop = 0.562
      if (e > 0.001) {
        poly(
          [point(0, start, 1), point(1, start, 1), point(1, stop, 1), point(0, stop, 1)],
          'rgba(255,255,255,.20)',
        )
        ln(point(0, 0.5, 1), point(1, 0.5, 1), 'rgba(46,45,77,.18)', 0.85)
      }
      if (Math.abs((along ? s : c) * f) > 0.001)
        poly(
          [point(end, start, 1), point(end, stop, 1), point(end, stop, 0.76), point(end, start, 0.76)],
          'rgba(255,255,255,.18)',
        )
    }
    if (focus === item.id) {
      for (const i of [frontX, frontY, top]) poly(face(v, i), null, '#273648', 1.7)
    }
  }
  for (const p of ordered(items, [s * f, c * f, e])) {
    ctx.globalAlpha = focus && p.id !== focus ? 0.25 : 1
    draw(p)
  }
  ctx.globalAlpha = 1
  if (showShell) {
    for (const n of [frontY, frontX]) {
      const points = face(B, n)
      poly(points, 'rgba(208,225,249,.077)', '#6f819a', 1.32)
      if (iso) {
        ln(points[0], points[1], 'rgba(60,77,104,.45)', 2)
      }
    }
    const rim = B.slice(4)
    poly(rim, null, 'rgba(255,255,255,.8)', 3)
    poly(rim, null, '#65758c', 1.3)
    if (iso) {
      for (const j of [0, 1, 2, 3]) {
        ctx.beginPath()
        ctx.arc(...B[j + 4], 2.55, 0, pi * 2)
        ctx.fillStyle = '#fff'
        ctx.fill()
        ctx.strokeStyle = '#64748b'
        ctx.lineWidth = 1.35
        ctx.stroke()
      }
    }
  }
  if (!labels) return
  const lengthLabel = (v) =>
    round(v / unitSize[unit], unit === 'in' ? 3 : unit === 'cm' ? 2 : 1).toLocaleString(
      lang === 'de' ? 'de-DE' : 'en-US',
    ) +
    ' ' +
    unit
  function dim(A, C, label, distance, dir) {
    const dx = C[0] - A[0],
      dy = C[1] - A[1],
      d = Math.hypot(dx, dy)
    if (d < 32) return
    const u = dx / d,
      v = dy / d,
      n = [-v * dir, u * dir],
      off = (p, m) => [p[0] + n[0] * m, p[1] + n[1] * m]
    const a = off(A, distance),
      b = off(C, distance)
    const gray = '#8592a5'
    for (const k of [A, C]) ln(off(k, 5), off(k, distance + 4), '#a2adba', 0.93)
    ln(a, b, gray, 0.94)
    for (const k of [a, b]) ln(off(k, -3.3), off(k, 3.3), '#64758a', 1.14)
    ctx.save()
    ctx.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    const angle = Math.atan2(dy, dx)
    ctx.rotate(Math.abs(angle) > pi / 2 ? angle - Math.sign(angle) * pi : angle)
    const size = narrow ? 11.8 : 13.6
    ctx.font = '550 ' + size + 'px Inter, Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const tw = ctx.measureText(label).width + 14
    ctx.fillStyle = paper ? '#fff' : '#f8fafd'
    ctx.beginPath()
    ctx.roundRect(-tw / 2, -size * 0.8, tw, size * 1.6, 4)
    ctx.fill()
    ctx.fillStyle = '#485971'
    ctx.fillText(label, 0, 0.7)
    ctx.restore()
  }
  const offset = narrow ? 18 : 25
  if (iso) {
    const i = rx.indexOf(maxX)
    dim(B[i], B[i + 4], lengthLabel(T), offset, 1)
    if (Math.abs(s) > 0.1) dim(B[frontX[0]], B[frontX[1]], lengthLabel(D), offset, s >= 0 ? -1 : 1)
    if (Math.abs(c) > 0.1) dim(B[frontY[0]], B[frontY[1]], lengthLabel(L), offset, c >= 0 ? 1 : -1)
  } else {
    dim(B[3], B[2], lengthLabel(L), offset, 1)
    if (cam.view === 'Top') dim(B[0], B[3], lengthLabel(D), offset, 1)
    else dim(B[3], B[7], lengthLabel(T), offset, -1)
  }
}
