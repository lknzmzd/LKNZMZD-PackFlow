import { render, initial } from './scene.mjs'
import { formatting, download } from './files.mjs'
import { count } from './packing.mjs'
export async function makeReport(state, plan, lang) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true })
  const { size, t, len, weight, n, money } = formatting(state.settings, lang)
  const names = new Map(state.items.map((x) => [x.id, x.name]))
  const black = '#152032',
    gray = '#5B6575',
    orange = '#d74b0b'
  const line = (y) => doc.setDrawColor('#dce2e9').line(36, y, 559, y)
  function text(str, x, y, pt = 10, c = black, bold = false, max = 510) {
    const value = String(str)
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(pt)
    doc.setTextColor(c)
    if (/[^\u0020-\u00ff€–—]/.test(value)) {
      const cv = document.createElement('canvas'),
        ctx = cv.getContext('2d')
      cv.width = Math.ceil(3 * max)
      cv.height = Math.ceil(pt * 5)
      ctx.scale(3, 3)
      ctx.fillStyle = c
      ctx.font = (bold ? '600 ' : '400 ') + pt + 'px Inter, sans-serif'
      ctx.fillText(value, 0, pt, max)
      doc.addImage(cv, 'PNG', x, y - pt, max, (pt * 5) / 3)
      return
    }
    let v = value
    if (doc.getTextWidth(v) > max) {
      while (v.length && doc.getTextWidth(v + '...') > max) v = v.slice(0, -1)
      v += '...'
    }
    doc.text(v, x, y)
  }
  let pg = 0
  function head(name) {
    if (pg++) doc.addPage()
    text('PackFlow', 36, 45, 19, orange, true)
    text('LKNZMZD', 484, 44, 10, gray, true)
    line(57)
    text(state.name || t('Packing plan|Packplan'), 36, 84, 17, black, true, 520)
    text(name, 36, 105, 11, gray, true)
    line(788)
    text(
      t(
        'Estimates only. Verify fit, protection, load limits and carrier terms before shipping.|Schätzwerte. Passform, Schutz, Belastbarkeit und Versandbedingungen prüfen.',
      ),
      36,
      808,
      8.5,
      gray,
      false,
      440,
    )
    text(String(pg), 538, 808, 10, gray, true)
  }
  const detail = (s, x, y) => {
    text(s[0], x, y, 9, gray, false, 125)
    text(s[1], x, y + 17, 12, black, true, 128)
  }
  const status =
    plan.packed +
    '/' +
    count(state.items) +
    ' ' +
    t('packed|verpackt') +
    '   ·   ' +
    plan.parcels.length +
    ' ' +
    t(plan.parcels.length === 1 ? 'box|Karton' : 'boxes|Kartons')
  if (plan.left.length) {
    const missing = state.items.filter((x) => plan.left.some((p) => p.id === x.id))
    for (let i = 0; i < missing.length; i += 22) {
      head(status)
      text(
        t('Incomplete plan — unpacked items|Unvollständiger Plan — nicht verpackt'),
        36,
        144,
        14,
        '#B2342A',
        true,
      )
      text(
        t(
          'Check the box size, clearance, orientation, gross limit and split option.|Kartonmaße, Polsterung, Drehung, Gewichtsgrenze und Aufteilung prüfen.',
        ),
        36,
        170,
        10,
        gray,
      )
      missing.slice(i, i + 22).forEach((m, j) => {
        const y = 205 + j * 25
        text(m.name, 36, y, 10, black, true, 240)
        text(size(m), 287, y)
        text(String(plan.left.filter((q) => q.id === m.id).length), 520, y)
        line(y + 9)
      })
    }
  }
  for (const [index, p] of plan.parcels.entries()) {
    const boxTitle = t('Box |Karton ') + (index + 1) + ' / ' + plan.parcels.length + '   ·   ' + p.box.name
    head(boxTitle)
    text(size(p.box) + '   ·   ' + status, 36, 126, 10, gray)
    if (plan.parcels.length <= 24) {
      const cv = document.createElement('canvas')
      render(cv, p, {
        width: 675,
        height: 408,
        ratio: 1.55,
        cam: initial,
        paper: true,
        unit: state.settings.unit,
        lang,
      })
      doc.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 78, 130, 440, 266)
    }
    let y = plan.parcels.length <= 24 ? 418 : 164
    ;[
      [t('Fill|Füllgrad'), n((100 * p.used) / p.capacity, 1) + '%'],
      [t('Gross|Brutto'), weight(p.gross)],
      [t('Billable|Abrechnung'), weight(p.bill)],
      [t('Estimate|Schätzung'), money(p.cost)],
    ].forEach((v, i) => detail(v, 36 + i * 133, y))
    y += 48
    function header() {
      text(t('Packing sequence|Packreihenfolge'), 36, y, 13, black, true)
      y += 17
      text(
        t(
          'Positions start at the inside back-left bottom corner. Dimensions are oriented.|Position ab hinterer linker Innenecke unten. Maße in Packlage.',
        ),
        36,
        y,
        9,
        gray,
      )
      y += 25
      ;[
        '#',
        t('Item|Artikel'),
        'X / Y / Z (' + state.settings.unit + ')',
        t('L × W × H|L × B × H'),
        t('Mass|Masse'),
      ].forEach((s, i) => text(s, [36, 62, 230, 359, 493][i], y, 9, gray, true))
      line(y + 7)
      y += 24
    }
    header()
    for (const [i, x] of p.placed.entries()) {
      if (y > 762) {
        head(boxTitle)
        y = 142
        header()
      }
      text(i + 1, 36, y, 9, gray)
      text(names.get(x.id), 62, y, 9, black, true, 161)
      text([x.x, x.y, x.z].map(len).join(' / '), 230, y, 9, black, false, 125)
      text(size(x, false), 359, y, 9, black, false, 128)
      text(weight(x.g), 493, y, 9, black, false, 68)
      line(y + 7)
      y += 22
    }
  }
  return doc.output('arraybuffer')
}
