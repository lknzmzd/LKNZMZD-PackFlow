import { useState, useMemo } from 'preact/hooks'
import {
  useApp,
  Icon,
  Tool,
  Button,
  Modal,
  Field,
  Check,
  ErrorBox,
  bind,
  Cube,
  rawLength,
  rawWeight,
  useTask,
  Status,
} from './ui.jsx'
import {
  num,
  quantity,
  charge,
  dimension,
  id,
  colors,
  check,
  dims,
  currencies,
  unitSize,
  weightSize,
  validate,
  solve,
  count,
  round,
} from './packing.mjs'
import { importFile } from './files.mjs'
export function Footer({ label, disabled }) {
  const { t, close } = useApp()
  return (
    <div class="modalFoot">
      <Button onClick={close}>{t('Cancel|Abbrechen')}</Button>
      <Button primary type="submit" disabled={disabled}>
        {t(label)}
      </Button>
    </div>
  )
}
export function Editor({ p, box = false }) {
  const { t, db, close, apply } = useApp(),
    s = db.settings
  const [o, set] = useState(() => {
    const x =
      p ||
      (box
        ? {
            id: id(),
            name: '',
            l: 3000,
            w: 2000,
            h: 1500,
            g: 200,
            max: 10000,
            wall: 40,
            cost: 100,
            active: true,
          }
        : {
            id: id(),
            name: '',
            l: 0,
            w: 0,
            h: 0,
            g: 0,
            qty: 1,
            top: false,
            mode: 'auto',
            color: db.items.length % colors.length,
          })
    const r = { ...x, g: rawWeight(x.g, s) }
    for (const k of dims) r[k] = x[k] ? rawLength(x[k], s) : ''
    if (box)
      Object.assign(r, {
        max: rawWeight(x.max, s),
        cost: (x.cost / 100).toFixed(2),
        wall: rawLength(x.wall, s),
      })
    return r
  })
  const b = (k) => bind(o, set, k),
    { err, run } = useTask()
  const submit = (e) => {
    e.preventDefault()
    run(() => {
      const x = { ...o, name: o.name.trim(), g: num(o.g, weightSize[s.mass], 500000) }
      for (const k of dims) x[k] = dimension(o[k], s.unit)
      if (box)
        Object.assign(x, {
          wall: num(o.wall, unitSize[s.unit], 500),
          cost: charge(o.cost),
          max: num(o.max, weightSize[s.mass], 500000, 1),
        })
      else x.qty = quantity(o.qty)
      const key = box ? 'boxes' : 'items'
      const next = { ...db, [key]: p ? db[key].map((v) => (v.id === p.id ? x : v)) : [...db[key], x] }
      if (box && !x.active && s.select === x.id) next.settings = { ...s, select: 'auto' }
      validate(next)
      if (apply(next)) close()
    })
  }
  const label = box
    ? p
      ? 'Edit box|Karton bearbeiten'
      : 'Add box|Karton anlegen'
    : p
      ? 'Edit item|Artikel bearbeiten'
      : 'Add item|Artikel hinzufügen'
  return (
    <Modal title={label}>
      <form class="stack" onSubmit={submit}>
        <Field
          autoFocus
          label={box ? 'Box name|Kartonname' : 'Item name|Artikelname'}
          maxLength={75}
          placeholder={t(
            box ? 'e.g. Mailer M|z. B. Versandkarton M' : 'e.g. Coffee mug|z. B. Kaffeebecher',
          )}
          {...b('name')}
        />
        <div>
          <h3>{t(box ? 'Inside dimensions|Innenmaße' : 'Item dimensions|Artikelmaße')}</h3>
          <div class="grid3">
            {dims.map((k, i) => (
              <Field
                key={k}
                label={['Length|Länge', 'Width|Breite', 'Height|Höhe'][i]}
                unit={s.unit}
                inputMode="decimal"
                {...b(k)}
              />
            ))}
          </div>
        </div>
        <div class="grid2">
          <Field
            label={box ? 'Empty weight|Leergewicht' : 'Weight per item|Gewicht je Stück'}
            inputMode="decimal"
            unit={s.mass}
            {...b('g')}
          />
          {box ? (
            <Field
              label="Max gross weight|Max. Bruttogewicht"
              unit={s.mass}
              inputMode="decimal"
              {...b('max')}
            />
          ) : (
            <Field label="Quantity|Stückzahl" inputMode="numeric" {...b('qty')} />
          )}
        </div>
        {box ? (
          <>
            <div class="grid2">
              <Field label="Wall thickness|Wandstärke" inputMode="decimal" unit={s.unit} {...b('wall')} />
              <Field
                label="Price per box|Preis pro Karton"
                unit={s.currency}
                inputMode="decimal"
                {...b('cost')}
              />
            </div>
            <Check label="Include in box selection|Bei Auswahl berücksichtigen" {...b('active')} />
            <p class="muted">
              {t(
                'Wall thickness increases the outside measurements for shipping estimates. Gross weight includes the box.|Die Wandstärke vergrößert die Außenmaße für den Versand. Das Bruttogewicht enthält den Karton.',
              )}
            </p>
          </>
        ) : (
          <>
            <Field
              label="Orientation|Ausrichtung"
              options={[
                ['auto', t('All six orientations|Alle sechs Ausrichtungen')],
                ['flat', t('Keep upright · turn on base|Aufrecht · auf der Grundfläche drehen')],
                ['fixed', t('Fixed · no rotation|Fest · nicht drehen')],
              ]}
              {...b('mode')}
            />
            <Check label="Do not stack other items on top|Nichts darauf stapeln" {...b('top')} />
            <div class="swatches">
              <b>{t('Color|Farbe')}</b>
              {colors.map((c, i) => (
                <button
                  type="button"
                  aria-label={t(
                    [
                      'Blue|Blau',
                      'Orange',
                      'Purple|Violett',
                      'Teal|Türkis',
                      'Red|Rot',
                      'Sky|Hellblau',
                      'Pink|Rosa',
                      'Green|Grün',
                    ][i],
                  )}
                  aria-pressed={i === o.color}
                  style={{ backgroundColor: c }}
                  onClick={() => set({ ...o, color: i })}
                >
                  {i === o.color && <Icon name="Check" size={16} />}
                </button>
              ))}
            </div>
          </>
        )}
        <ErrorBox msg={err} />
        <Footer label={p ? 'Save changes|Speichern' : label} />
      </form>
    </Modal>
  )
}
export function Settings() {
  const { t, db, apply, close, lang, base } = useApp(),
    s = db.settings
  const [o, set] = useState({ ...s, base: (s.base / 100).toFixed(2), perKg: (s.perKg / 100).toFixed(2) })
  const { run, err } = useTask(),
    b = (k) => bind(o, set, k)
  const submit = (e) => {
    e.preventDefault()
    run(() => {
      const next = {
        ...db,
        settings: {
          ...o,
          increment: +o.increment,
          base: charge(o.base),
          perKg: charge(o.perKg),
          divisor: num(o.divisor, 1, 1e6, 1),
        },
      }
      check(
        /^\d+$/.test(String(o.divisor)),
        'Use a positive whole divisor.|Positiven ganzzahligen Divisor verwenden.',
      )
      validate(next)
      if (apply(next)) close()
    })
  }
  return (
    <Modal title="Packing settings|Packregeln">
      <form class="stack" onSubmit={submit}>
        <div class="grid2">
          <Field
            label="Length unit|Längeneinheit"
            options={[
              ['cm', 'cm'],
              ['mm', 'mm'],
              ['in', t('inches|Zoll')],
            ]}
            {...b('unit')}
          />
          <Field
            label="Weight unit|Gewichtseinheit"
            options={[
              ['kg', 'kg'],
              ['lb', 'lb'],
            ]}
            {...b('mass')}
          />
        </div>
        <div>
          <h3>{t('Dimensional weight|Volumengewicht')}</h3>
          <div class="grid2">
            <Field label="Divisor · cm³/kg" inputMode="numeric" {...b('divisor')} />
            <Field
              label="Round up to|Aufrunden auf"
              options={[
                [1, '1 g'],
                [100, '100 g'],
                [500, '500 g'],
                [1000, '1 kg'],
              ]}
              {...b('increment')}
            />
          </div>
        </div>
        <div>
          <h3>{t('Shipping estimate|Versandschätzung')}</h3>
          <Field label="Currency|Währung" options={currencies.map((k) => [k, k])} {...b('currency')} />
        </div>
        <div class="grid2">
          <Field
            label="Base per parcel|Basis pro Paket"
            unit={o.currency}
            inputMode="decimal"
            {...b('base')}
          />
          <Field label="Rate per kg|Preis je kg" unit={o.currency} inputMode="decimal" {...b('perKg')} />
        </div>
        <p class="muted">
          {t(
            'Use your carrier’s divisor and rates. These rates always use kilograms. With zero rates, estimated cost includes boxes only. Changing currency does not convert prices.|Divisor und Preise deines Versanddienstes eintragen. Grundlage ist immer kg. Bei null wird nur der Kartonpreis berechnet. Währungswechsel ohne Umrechnung.',
          )}
        </p>
        <ErrorBox msg={err} />
        <Footer label="Apply settings|Übernehmen" />
      </form>
    </Modal>
  )
}
export function Optimize() {
  const { t, db, apply, close, n, weight, money, size, plan } = useApp()
  const [goal, set] = useState(db.settings.objective)
  const [next, result] = useMemo(() => {
    const next = { ...db, settings: { ...db.settings, objective: goal, select: 'auto' } }
    return [next, solve(next).plan]
  }, [db, goal])
  const groups = new Map()
  for (const p of result.parcels) {
    const v = groups.get(p.box.id) || { p, n: 0 }
    v.n++
    groups.set(p.box.id, v)
  }
  const total = count(db.items)
  return (
    <Modal title="Optimize packing|Packung optimieren">
      <div class="stack">
        <Field
          label="Compare all enabled boxes|Alle aktiven Kartons vergleichen"
          value={goal}
          onChange={set}
          options={[
            ['size', t('Fewest boxes, then smallest volume|Wenigste Kartons, dann kleinstes Volumen')],
            ['price', t('Lowest estimated total cost|Niedrigste geschätzte Gesamtkosten')],
          ]}
        />
        <Status
          bad={!!result.left.length}
          n={result.packed + ' / ' + total + ' ' + t('items packed|Artikel verpackt')}
        />
        {[...groups.values()].map(({ p, n }) => (
          <div class="recommend">
            <Cube box />
            <div>
              <b>
                {n} × {p.box.name}
              </b>
              <p>{size(p.box)}</p>
            </div>
          </div>
        ))}
        {!!result.parcels.length && (
          <div class="summary">
            <Pair name="Space used|Auslastung" value={n(result.fill, 1) + '%'} />
            <Pair name="Gross weight|Bruttogewicht" value={weight(result.gross)} />
            <Pair name="Estimated cost|Kosten" value={money(result.cost)} />
          </div>
        )}
        {result.left.length > 0 ? (
          <p class="error">
            {t(
              'Some items do not fit. Try larger boxes or review the split, clearance and rotation rules.|Nicht alles passt. Größere Kartons oder andere Packregeln testen.',
            )}
          </p>
        ) : (
          <p class="muted">
            {t(
              'This is the best layout found with the current clearance, rotation and split rules. Check actual fit and protection before shipping.|Beste gefundene Lösung mit den aktuellen Regeln. Passform und Schutz vor dem Versand prüfen.',
            )}
          </p>
        )}
        <Button
          primary
          i="Check"
          disabled={!result.packed}
          onClick={() => {
            if (apply(next)) close()
          }}
        >
          {t('Use recommended plan|Empfehlung übernehmen')}
        </Button>
      </div>
    </Modal>
  )
}
function Pair({ name, value }) {
  const { t } = useApp()
  return (
    <div class="pair">
      <span>{t(name)}</span>
      <b>{value}</b>
    </div>
  )
}
export function Costs() {
  const { t, plan, p, index, n, money, weight, size, open, db } = useApp(),
    s = db.settings
  return (
    <Modal title="Packing summary|Packübersicht">
      <div class="stack">
        {p && (
          <div>
            <h3>{t('Box |Karton ') + (index + 1) + ' · ' + p.box.name}</h3>
            <Pair name="Inside size|Innenmaße" value={size(p.box)} />
            <Pair
              name="Outside size|Außenmaße"
              value={size({ l: p.outer[0], w: p.outer[1], h: p.outer[2] })}
            />
            <Pair name="Contents|Inhalt" value={weight(p.cargo)} />
            <Pair name="Empty box|Leerkarton" value={weight(p.box.g)} />
            <Pair name="Gross weight|Bruttogewicht" value={weight(p.gross)} />
            <Pair name="Dimensional weight|Volumengewicht" value={weight(p.dim)} />
            <Pair name="Billable weight|Abrechnungsgewicht" value={weight(p.bill)} />
          </div>
        )}
        <div class="summary">
          <Pair name="Boxes|Kartons" value={plan.parcels.length} />
          <Pair name="Packaging|Verpackung" value={money(plan.cost - plan.shipping)} />
          <Pair name="Shipping|Versand" value={money(plan.shipping)} />
          <Pair name="Total estimate|Gesamtkosten" value={money(plan.cost)} />
        </div>
        <p class="muted">
          {t(
            'Billable weight uses the greater of gross and outside volume in cm³ divided by the divisor, rounded up per parcel. Fill uses product volume divided by inside box volume. Unpacked units are excluded.|Abrechnungsgewicht ist das größere von Brutto- und Volumengewicht, je Paket aufgerundet. Füllgrad ist Warenvolumen durch Innenvolumen. Unverpackte Stücke sind ausgeschlossen.',
          )}
        </p>
        <p class="muted">
          {t(
            'A zero base and rate count packaging only. Check actual outside dimensions and final packed weight.|Bei Grundpreis und Tarif null zählen nur Kartonkosten. Außenmaße und Versandgewicht prüfen.',
          )}
        </p>
        <Button i="Settings" onClick={() => open({ kind: 'settings' })}>
          {t('Edit shipping rates|Versandtarife bearbeiten')}
        </Button>
      </div>
    </Modal>
  )
}
export function Import() {
  const { t, db, apply, close } = useApp(),
    [rows, set] = useState(null),
    [replace, mode] = useState(!db.items.length),
    { err, busy, run } = useTask()
  const choose = (e) => {
    const file = e.target.files[0]
    set(null)
    if (file)
      run(async () => {
        check(file.size <= 1500000, 'Maximum file size is 1.5 MB.|Maximale Dateigröße 1,5 MB.')
        set(importFile(await file.text(), db))
      })
  }
  return (
    <Modal title="Import items|Artikel importieren">
      <div class="stack">
        <p>
          {t(
            'Use a CSV with name, length, width, height and quantity. Optional fields specify unit, weight, weight unit, rotation and stacking.|CSV mit name, length, width, height und quantity verwenden. Einheiten, Gewicht und Packregeln sind optional.',
          )}
        </p>
        <a href="/PackFlow-example.csv" download>
          <Icon name="Download" size={16} /> {t('Download example CSV|Beispiel-CSV herunterladen')}
        </a>
        <input type="file" aria-label="CSV" accept=".csv,text/csv" disabled={busy} onChange={choose} />
        {rows && (
          <div class="summary">
            {rows.length} {t('item types|Artikelarten')} · {count(rows)} {t('units|Stück')}
            <p>
              {rows
                .slice(0, 3)
                .map((x) => x.name)
                .join(', ')}
            </p>
          </div>
        )}
        {!!db.items.length && (
          <Check
            label="Replace the items in this plan|Aktuelle Artikel ersetzen"
            value={replace}
            onChange={mode}
          />
        )}
        <ErrorBox msg={err} />
        <Button
          primary
          disabled={!rows || busy}
          onClick={() =>
            run(() => {
              const next = { ...db, items: replace ? rows : [...db.items, ...rows] }
              validate(next)
              if (apply(next)) close()
            })
          }
        >
          {t('Import items|Artikel importieren')}
        </Button>
      </div>
    </Modal>
  )
}
