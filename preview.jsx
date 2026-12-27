import { useEffect, useRef, useState, useLayoutEffect } from 'preact/hooks'
import { useApp, Icon, Tool, Button, Empty, Status, Field } from './ui.jsx'
import { initial, camera, render } from './scene.mjs'
import { count, colors } from './packing.mjs'
export function Preview() {
  const {
    t,
    lang,
    db,
    plan,
    p,
    index,
    choose,
    step,
    jump,
    focus,
    highlight,
    size,
    weight,
    n,
    money,
    open,
    expanded,
    expand,
  } = useApp()
  const s = db.settings,
    canvas = useRef(),
    drag = useRef(null)
  const [cam, update] = useState(initial),
    [playing, play] = useState(false)
  const limit = p?.placed.length || 0,
    shown = Math.min(step, limit),
    current = shown >= 1 ? p.placed[shown - 1] : null
  const product = current && db.items.find((x) => x.id === current.id)
  useLayoutEffect(() => {
    const cv = canvas.current
    if (!cv || !p) return
    let valid = true
    const draw = () => {
      if (valid) render(cv, p, { cam, focus, step: shown, unit: s.unit, lang })
    }
    const ob = new ResizeObserver(draw)
    ob.observe(cv)
    draw()
    document.fonts.ready.then(draw)
    return () => {
      valid = false
      ob.disconnect()
    }
  }, [p, cam, shown, focus, s.unit, lang])
  useEffect(() => {
    play(false)
  }, [p])
  useEffect(() => {
    if (!playing) return
    const token = setTimeout(() => {
      if (shown < limit) jump(shown + 1)
      else play(false)
    }, 850)
    return () => clearTimeout(token)
  }, [playing, shown, limit])
  useEffect(() => {
    if (!expanded) return
    const esc = (e) => {
      if (e.key === 'Escape') expand(false)
    }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [expanded])
  function move(e) {
    const a = drag.current
    if (!a || e.pointerId !== a.id) return
    update((o) => ({
      ...o,
      view: '3D',
      az: a.az + (e.clientX - a.x) * 0.46,
      el: Math.max(4, Math.min(86, a.el + (e.clientY - a.y) * 0.4)),
    }))
  }
  function start(e) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ...cam }
  }
  const zoom = (d) => update((o) => ({ ...o, zoom: Math.min(2.4, Math.max(0.5, o.zoom + d)) }))
  const reset = () => {
    update(initial)
    highlight('')
    play(false)
    jump(Infinity)
  }
  const keyboard = (e) => {
    const delta = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 7], ArrowDown: [0, -7] }[e.key]
    if (delta) {
      e.preventDefault()
      update({
        ...cam,
        view: '3D',
        az: cam.az + delta[0],
        el: Math.min(86, Math.max(4, cam.el + delta[1])),
      })
    } else if (e.key === '+') zoom(0.12)
    else if (e.key === '-') zoom(-0.12)
    else if (e.key === 'Home') reset()
  }
  const views = [
    ['3D', '3D'],
    ['Top', 'Top|Oben'],
    ['Front', 'Front|Vorne'],
  ]
  const total = count(db.items)
  const header = (
    <div class="previewHead">
      <div class="inline">
        <h2>{t('Packing preview|Packvorschau')}</h2>
        {total > 0 && (
          <Status
            bad={!!plan.left.length}
            n={
              plan.left.length
                ? plan.packed + ' / ' + total + ' ' + t('packed|verpackt')
                : t('All items fit|Alles passt')
            }
          />
        )}
      </div>
      <div class="inline">
        <div class="segment">
          {views.map(([key, label]) => (
            <button
              type="button"
              class={cam.view === key ? 'on' : ''}
              aria-pressed={cam.view === key}
              onClick={() =>
                update({ ...camera(key), wire: cam.wire, measure: cam.measure, explode: cam.explode })
              }
            >
              {key === '3D' && <Icon name="Box" size={16} />}
              {t(label)}
            </button>
          ))}
        </div>
        <Tool
          i={expanded ? 'Minimize2' : 'Maximize2'}
          label={expanded ? 'Exit full screen|Vollbild beenden' : 'Full screen|Vollbild'}
          onClick={() => expand(!expanded)}
        />
      </div>
    </div>
  )
  const startPlay = () => {
    if (!playing && shown >= limit) jump(1)
    play(!playing)
  }
  return (
    <section class={'card preview ' + (expanded ? 'expanded' : '')}>
      {header}
      {p ? (
        <>
          <div class="stage">
            <canvas
              ref={canvas}
              onPointerDown={start}
              onPointerMove={move}
              onLostPointerCapture={() => (drag.current = null)}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={keyboard}
              tabIndex={0}
              role="img"
              aria-label={t(
                'Interactive packing diagram. Drag or use arrow keys to rotate.|Interaktiver Packplan. Ziehen oder Pfeiltasten zum Drehen.',
              )}
            />
            <div class="boxBadge">
              {plan.parcels.length > 1 ? (
                <Field
                  aria-label={t('Select box|Karton auswählen')}
                  options={plan.parcels.map((v, i) => [
                    i,
                    t('Box |Karton ') + (i + 1) + ' / ' + plan.parcels.length + ' · ' + v.box.name,
                  ])}
                  value={index}
                  onChange={(v) => choose(+v)}
                />
              ) : (
                <>
                  <Icon name="Package" size={16} />
                  <span>{p.box.name}</span>
                </>
              )}
            </div>
            <div class="viewTools float">
              <Tool
                i="Ruler"
                label="Dimensions|Maße"
                aria-pressed={cam.measure}
                onClick={() => update({ ...cam, measure: !cam.measure })}
              />
              <Tool
                i="Cuboid"
                label="Box outline|Kartonumriss"
                aria-pressed={cam.wire}
                onClick={() => update({ ...cam, wire: !cam.wire })}
              />
              <Tool
                i="Layers"
                label="Separate items|Artikel auseinanderziehen"
                aria-pressed={cam.explode}
                onClick={() => update({ ...cam, explode: !cam.explode })}
              />
            </div>
            <div class="zoom float">
              <Tool
                i="Minus"
                label="Zoom out|Verkleinern"
                disabled={cam.zoom <= 0.5}
                onClick={() => zoom(-0.15)}
              />
              <button type="button" class="zoomText" onClick={() => update({ ...cam, zoom: 1 })}>
                {Math.round(cam.zoom * 100)}%
              </button>
              <Tool
                i="Plus"
                label="Zoom in|Vergrößern"
                disabled={cam.zoom >= 2.4}
                onClick={() => zoom(0.15)}
              />
              <span class="divider" />
              <Tool i="RotateCcw" label="Reset view|Ansicht zurücksetzen" onClick={reset} />
            </div>
            <div class="dragTip">
              <Icon name="MousePointer2" size={15} />
              {t('Drag to rotate|Zum Drehen ziehen')}
            </div>
          </div>
          <div class="steps">
            <Tool
              i={playing ? 'Pause' : 'Play'}
              label={playing ? 'Pause' : 'Play packing steps|Packschritte abspielen'}
              cls="play"
              onClick={startPlay}
            />
            <span>{t('Packing steps|Packschritte')}</span>
            <input
              type="range"
              min="0"
              max={limit}
              value={shown}
              aria-label={t('Packing step|Packschritt')}
              style={{
                background:
                  'linear-gradient(to right,#fb641e ' +
                  (100 * shown) / limit +
                  '%,#e6e9ed ' +
                  (100 * shown) / limit +
                  '%)',
              }}
              onInput={(e) => {
                play(false)
                jump(+e.currentTarget.value)
              }}
            />
            <strong>
              {shown} / {limit}
            </strong>
            <div class="inline">
              <Tool
                i="ChevronLeft"
                label="Previous step|Vorheriger Schritt"
                disabled={!shown}
                onClick={() => {
                  play(false)
                  jump(shown - 1)
                }}
              />
              <Tool
                i="ChevronRight"
                label="Next step|Nächster Schritt"
                disabled={shown >= limit}
                onClick={() => {
                  play(false)
                  jump(shown + 1)
                }}
              />
            </div>
          </div>
          {(shown < limit || playing) && (
            <div class="stepName">
              {product ? (
                <>
                  <i style={{ backgroundColor: colors[product.color] }} />
                  {product.name} · {size(current)}
                </>
              ) : (
                t('Start with an empty box.|Mit leerem Karton beginnen.')
              )}
            </div>
          )}
        </>
      ) : (
        <div class="stage noCanvas">
          <Empty>
            {total
              ? t(
                  'No items fit. Try a larger box or adjust the rules.|Kein Artikel passt. Größeren Karton oder andere Regeln wählen.',
                )
              : t('Add an item to see how it fits.|Artikel für die Vorschau hinzufügen.')}
            <Button
              small
              i={total ? 'Package' : 'Plus'}
              onClick={() => open({ kind: total ? 'settings' : 'item' })}
            >
              {t(total ? 'Packing settings|Packregeln' : 'Add item|Artikel hinzufügen')}
            </Button>
          </Empty>
        </div>
      )}
    </section>
  )
}
export function Results() {
  const { t, plan, weight, money, n, open, db } = useApp()
  const options = [
    ['ChartPie', 'Space used|Auslastung', n(plan.fill, 1) + '%'],
    ['Weight', 'Total weight|Bruttogewicht', weight(plan.gross)],
    ['Scale', 'Billable weight|Abrechnungsgewicht', weight(plan.bill)],
    ['Wallet', 'Est. cost|Geschätzte Kosten', money(plan.cost)],
  ]
  return (
    <section class="card metrics">
      {options.map(([i, s, v], k) => (
        <button type="button" onClick={() => open({ kind: 'costs' })} class={'metric metric' + k}>
          <span>
            <Icon name={i} size={17} />
            {t(s)}
          </span>
          <strong>{v}</strong>
          {!k && (
            <span class="progress">
              <i style={{ width: plan.fill + '%' }} />
            </span>
          )}
        </button>
      ))}
    </section>
  )
}
