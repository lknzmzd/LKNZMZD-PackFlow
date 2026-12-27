import { useState, useEffect } from 'preact/hooks'
import {
  useApp,
  Icon,
  Tool,
  Button,
  Menu,
  Action,
  Field,
  Cube,
  Check,
  Empty,
  rawLength,
  Status,
} from './ui.jsx'
import { count, colors, id, unitSize, num } from './packing.mjs'
import { Preview, Results } from './preview.jsx'
export function Items() {
  const { db, t, open, apply, notify, size, weight, highlight, focus } = useApp()
  const total = count(db.items)
  const update = (p, d) =>
    apply({ ...db, items: db.items.map((x) => (x === p ? { ...x, qty: p.qty + d } : x)) })
  const remove = (p) => {
    apply({ ...db, items: db.items.filter((x) => x !== p) })
    highlight('')
  }
  return (
    <section class="card items panel">
      <div class="sectionHead">
        <div class="inline">
          <h2>{t('Items to pack|Artikel')}</h2>
          <span class="count">{total}</span>
        </div>
        <Button i="Upload" cls="quiet" small onClick={() => open({ kind: 'import' })}>
          {t('Import|Importieren')}
        </Button>
      </div>
      <div class="itemlist">
        {db.items.map((p) => (
          <div key={p.id} class="row">
            <button
              class={'itemLabel ' + (focus === p.id ? 'focused' : '')}
              onClick={() => open({ kind: 'item', p })}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') highlight(p.id)
              }}
              onPointerLeave={() => highlight('')}
              title={t('Edit item|Artikel bearbeiten') + ' · ' + weight(p.g)}
            >
              <Cube index={p.color} />
              <span>
                <b>{p.name}</b>
                <small>{size(p)}</small>
              </span>
            </button>
            <div class="stepper">
              <Tool
                label={'Decrease |Weniger '}
                title={t('Decrease|Weniger') + ' ' + p.name}
                aria-label={t('Decrease|Weniger') + ' ' + p.name}
                i="Minus"
                size={14}
                onClick={() => update(p, -1)}
                disabled={p.qty === 1}
              />
              <button type="button" onClick={() => open({ kind: 'item', p })}>
                {p.qty}
              </button>
              <Tool
                label="Increase|Mehr"
                title={t('Increase|Mehr') + ' ' + p.name}
                aria-label={t('Increase|Mehr') + ' ' + p.name}
                i="Plus"
                size={14}
                onClick={() => update(p, 1)}
                disabled={total >= 250}
              />
            </div>
            <Menu
              title="Item actions|Artikelaktionen"
              button={<Icon name="EllipsisVertical" size={18} />}
              cls="plain"
            >
              <Action i="Pencil" fn={() => open({ kind: 'item', p })}>
                {t('Edit|Bearbeiten')}
              </Action>
              <Action
                i="Copy"
                disabled={total + p.qty > 250 || db.items.length >= 80}
                fn={() =>
                  apply({
                    ...db,
                    items: [
                      ...db.items,
                      {
                        ...p,
                        id: id(),
                        name: (p.name + ' (2)').slice(0, 75),
                        color: (p.color + 1) % colors.length,
                      },
                    ],
                  })
                }
              >
                {t('Duplicate|Duplizieren')}
              </Action>
              <Action
                i="Trash2"
                fn={() => {
                  if (confirm(t('Remove this item type from the plan?|Artikelart aus dem Plan entfernen?')))
                    remove(p)
                }}
              >
                {t('Remove|Entfernen')}
              </Action>
            </Menu>
          </div>
        ))}
        {!total && (
          <p class="muted">
            {t(
              'Enter product dimensions or import an order from CSV.|Artikelmaße eingeben oder CSV importieren.',
            )}
          </p>
        )}
      </div>
      <Button
        i="Plus"
        cls="addItem"
        disabled={total >= 250 || db.items.length >= 80}
        onClick={() => open({ kind: 'item' })}
      >
        {t('Add item|Artikel hinzufügen')}
      </Button>
    </section>
  )
}
function Pad() {
  const { db, apply, t, notify } = useApp(),
    s = db.settings,
    raw = rawLength(s.pad, s)
  const [value, set] = useState(raw)
  useEffect(() => set(raw), [raw, s.unit])
  const done = () => {
    try {
      const p = num(value, unitSize[s.unit], 5000)
      if (p !== s.pad && !apply({ ...db, settings: { ...s, pad: p } })) {
        set(raw)
        return
      }
      set(rawLength(p, s))
    } catch {
      set(raw)
      notify('Use 0–50 cm of padding.|0 bis 50 cm Polsterung wählen.')
    }
  }
  return (
    <Field
      label="Padding per side|Polsterung je Seite"
      unit={s.unit}
      value={value}
      inputMode="decimal"
      onChange={set}
      onBlur={done}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
    />
  )
}
function Rules() {
  const { db, t, open, apply, plan, size } = useApp(),
    s = db.settings
  const set = (part) => apply({ ...db, settings: { ...s, ...part } })
  const options = [
    ['auto', t('Auto-select box|Automatisch')],
    ...db.boxes.filter((b) => b.active).map((b) => [b.id, b.name + ' · ' + size(b)]),
  ]
  return (
    <section class="card panel rules">
      <div class="sectionHead">
        <h2>{t('Box settings|Kartoneinstellungen')}</h2>
        <Tool
          i="SlidersHorizontal"
          label="Advanced settings|Erweiterte Einstellungen"
          onClick={() => open({ kind: 'settings' })}
        />
      </div>
      <Field
        label="Shipping box|Versandkarton"
        value={s.select}
        options={options}
        icon="Package"
        onChange={(v) => set({ select: v })}
      />
      <div class="grid2">
        <Pad />
        <Field
          label="Optimize for|Optimieren nach"
          value={s.objective}
          onChange={(v) => set({ objective: v })}
          options={[
            ['size', t('Best fit|Passform')],
            ['price', t('Lowest cost|Kosten')],
          ]}
        />
      </div>
      <div class="checks">
        <Check label="Allow rotation|Drehen" value={s.rotate} onChange={(v) => set({ rotate: v })} />
        <Check label="Split into boxes|Aufteilen" value={s.split} onChange={(v) => set({ split: v })} />
      </div>
      <Button
        primary
        cls="optimize"
        i="Sparkles"
        disabled={!db.items.length}
        onClick={() => open({ kind: 'optimize' })}
      >
        {t('Optimize packing|Packung optimieren')}
      </Button>
    </section>
  )
}
export function Table() {
  const {
    t,
    db,
    plan,
    p,
    index,
    choose,
    step,
    jump,
    options,
    n,
    weight,
    money,
    size,
    len,
    open,
    apply,
    highlight,
  } = useApp()
  const [tab, set] = useState('items')
  const names = new Map(db.items.map((x) => [x.id, x.name]))
  const s = db.settings
  const headers =
    tab === 'items'
      ? ['#', 'Item|Artikel', 'Packed size|Packmaß', 'Position (X, Y, Z)', 'Weight|Gewicht']
      : tab === 'boxes'
        ? [
            '#',
            'Box|Karton',
            'Inside size|Innenmaße',
            'Items|Artikel',
            'Space used|Auslastung',
            'Gross|Brutto',
            'Est. cost|Kosten',
          ]
        : [
            'Box|Karton',
            'Inside size|Innenmaße',
            'Boxes|Kartons',
            'Packed|Verpackt',
            'Space used|Auslastung',
            'Est. cost|Kosten',
            '',
          ]
  return (
    <section class="card records">
      <div class="tabs">
        {[
          ['items', 'Packing list|Packliste'],
          ['boxes', 'Parcels|Pakete'],
          ['compare', 'Box comparison|Kartonvergleich'],
        ].map(([key, title]) => (
          <button type="button" class={tab === key ? 'on' : ''} onClick={() => set(key)}>
            {t(title)}
          </button>
        ))}
        <Tool label="Calculation details|Berechnung" i="Info" onClick={() => open({ kind: 'costs' })} />
      </div>
      {tab === 'items' && plan.parcels.length > 1 && (
        <div class="subBar">
          {t('Selected box|Kartonauswahl')} · {index + 1} / {plan.parcels.length}
          <Tool
            i="ChevronLeft"
            label="Previous box|Vorheriger Karton"
            disabled={!index}
            onClick={() => choose(index - 1)}
          />
          <Tool
            i="ChevronRight"
            label="Next box|Nächster Karton"
            disabled={index >= plan.parcels.length - 1}
            onClick={() => choose(index + 1)}
          />
        </div>
      )}
      <div class="tableScroll">
        <table>
          <thead>
            <tr>
              {headers.map((k) => (
                <th>{t(k)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tab === 'items' &&
              p?.placed.map((x, j) => (
                <tr
                  class={step === j + 1 ? 'active' : ''}
                  onClick={() => {
                    jump(step === j + 1 ? Infinity : j + 1)
                  }}
                  onMouseEnter={() => highlight(x.id)}
                  onMouseLeave={() => highlight('')}
                >
                  <td>{j + 1}</td>
                  <td>
                    <button class="nameLink">
                      <i style={{ background: colors[x.color] }} />
                      {names.get(x.id)}
                    </button>
                  </td>
                  <td>{size(x)}</td>
                  <td>
                    {[x.x, x.y, x.z].map(len).join(' · ')} {s.unit}
                  </td>
                  <td>{weight(x.g)}</td>
                </tr>
              ))}
            {tab === 'boxes' &&
              plan.parcels.map((x, i) => (
                <tr
                  class={index === i ? 'active' : ''}
                  onClick={() => {
                    choose(i)
                    set('items')
                  }}
                >
                  <td>{i + 1}</td>
                  <td>
                    <button class="nameLink">{x.box.name}</button>
                  </td>
                  <td>{size(x.box)}</td>
                  <td>{x.placed.length}</td>
                  <td>{n((x.used / x.capacity) * 100, 1)}%</td>
                  <td>{weight(x.gross)}</td>
                  <td>{money(x.cost)}</td>
                </tr>
              ))}
            {tab === 'compare' &&
              options.map((o) => {
                const b = db.boxes.find((v) => v.id === o.id)
                return (
                  <tr>
                    <td>
                      <b>{b.name}</b>
                    </td>
                    <td>{size(b)}</td>
                    <td>{o.parcels.length}</td>
                    <td>
                      {o.packed} / {count(db.items)}
                    </td>
                    <td>{n(o.fill, 1)}%</td>
                    <td>{o.left.length ? '—' : money(o.cost)}</td>
                    <td>
                      <Button
                        small
                        disabled={!o.packed || s.select === b.id}
                        onClick={() => apply({ ...db, settings: { ...s, select: b.id } })}
                      >
                        {t(s.select === b.id ? 'Selected|Gewählt' : 'Use box|Auswählen')}
                      </Button>
                    </td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>
      {!p && tab !== 'compare' && <Empty>{t('Nothing packed yet.|Noch nichts verpackt.')}</Empty>}
      {p && tab === 'items' && (
        <p class="tableNote">
          {t(
            'Positions are measured from the inside back-left bottom corner. Dimensions follow the packed orientation.|Position ab hinterer linker Innenecke unten. Maße entsprechen der Packlage.',
          )}
        </p>
      )}
    </section>
  )
}
export function Planner() {
  const { t, db, plan, open } = useApp()
  return (
    <>
      <div class="workspace">
        <aside>
          <Items />
          <Rules />
        </aside>
        <div class="visual">
          <Preview />
          <Results />
        </div>
      </div>
      {plan.left.length > 0 && (
        <div class="warning">
          <Icon name="CircleAlert" />
          <div>
            <b>
              {plan.left.length}{' '}
              {t(
                'unpacked. Check size, weight and rotation limits.|nicht verpackt. Maße, Gewicht und Drehregeln prüfen.',
              )}
            </b>
            <p>
              {db.items
                .filter((i) => plan.left.some((p) => i.id === p.id))
                .map((i) => i.name + ' × ' + plan.left.filter((p) => p.id === i.id).length)
                .join(', ')}
            </p>
            <small>{t('Totals cover packed items only.|Summen gelten nur für verpackte Artikel.')}</small>
          </div>
          <Button small onClick={() => open({ kind: 'settings' })}>
            {t('Settings|Einstellungen')}
          </Button>
        </div>
      )}
      <Table />
    </>
  )
}
