import { useState } from 'preact/hooks'
import { useApp, Icon, Button, Tool, Modal, ErrorBox, Check, Field, Empty, Cube, useTask } from './ui.jsx'
import { validate, count, id, fresh, sample } from './packing.mjs'
import { Footer } from './editors.jsx'
import { validBackup, download } from './files.mjs'
export function Library() {
  const { db, t, apply, open, money, size, weight, go } = useApp()
  const s = db.settings
  const change = (b, remove = false) => {
    if (
      remove &&
      !confirm(
        t(
          'Remove this box size from the current library?|Kartongröße aus der aktuellen Bibliothek entfernen?',
        ),
      )
    )
      return
    const boxes = remove
      ? db.boxes.filter((x) => x !== b)
      : db.boxes.map((x) => (x === b ? { ...x, active: !x.active } : x))
    apply({ ...db, boxes, settings: s.select === b.id ? { ...s, select: 'auto' } : s })
  }
  return (
    <div class="stack">
      <p class="muted">
        {t(
          'Inside dimensions determine fit. Edit the gross weight limit, empty weight, wall thickness and cost to match your boxes.|Innenmaße bestimmen die Passform. Bruttogrenze, Leergewicht, Wandstärke und Preise anpassen.',
        )}
      </p>
      <div class="library">
        {db.boxes.map((b) => (
          <section class="card panel stack" key={b.id}>
            <div class="recommend">
              <Cube box />
              <div>
                <h2>{b.name}</h2>
                <p>{size(b)}</p>
              </div>
              <Tool
                i="Pencil"
                label="Edit box|Karton bearbeiten"
                onClick={() => open({ kind: 'box', p: b })}
              />
            </div>
            <div class="boxNums">
              <span>
                {t('Gross limit|Bruttogrenze')}
                <b>{weight(b.max)}</b>
              </span>
              <span>
                {t('Tare|Leergewicht')}
                <b>{weight(b.g)}</b>
              </span>
              <span>
                {t('Price|Preis')}
                <b>{money(b.cost)}</b>
              </span>
            </div>
            <div class="sectionHead">
              <Check label="Enabled|Aktiv" value={b.active} onChange={() => change(b)} />
              <div class="inline">
                <Tool
                  i="Trash2"
                  label="Remove|Entfernen"
                  disabled={db.boxes.length === 1}
                  onClick={() => change(b, true)}
                />
                <Button
                  small
                  disabled={!b.active}
                  onClick={() => {
                    if (apply({ ...db, settings: { ...s, select: b.id } })) go('planner')
                  }}
                >
                  {t(s.select === b.id ? 'Selected|Gewählt' : 'Use box|Auswählen')}
                </Button>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
export function Saved() {
  const { t, saved, format, replace, db, go, lang } = useApp(),
    [q, set] = useState('')
  const entries = saved.filter((x) => x.plan.name.toLowerCase().includes(q.toLowerCase()))
  const load = (x) => {
    if (
      !db.items.length ||
      confirm(
        t(
          'Open this copy with its box library and settings? It replaces the current draft.|Kopie mit Kartons und Einstellungen öffnen? Der aktuelle Entwurf wird ersetzt.',
        ),
      )
    ) {
      if (replace(x.plan, saved)) go('planner')
    }
  }
  const remove = (x) => {
    if (confirm(t('Delete this saved copy?|Diese gespeicherte Kopie löschen?')))
      replace(
        db,
        saved.filter((p) => p !== x),
      )
  }
  return (
    <div class="stack">
      <div class="savedBar">
        <p class="muted">
          {t(
            'Copies stay in this browser on this site. Each includes its own box library and settings.|Kopien bleiben in diesem Browser auf dieser Website. Jede enthält Kartons und Einstellungen.',
          )}
        </p>
        <Field
          type="search"
          aria-label={t('Search plans|Pläne suchen')}
          placeholder={t('Search plans|Pläne suchen')}
          value={q}
          onChange={set}
        />
      </div>
      <div class="card">
        {entries.map((x) => (
          <div class="savedRow" key={x.id}>
            <span class="folder">
              <Icon name="FolderOpen" size={21} />
            </span>
            <div>
              <h3>{x.plan.name}</h3>
              <small>
                {new Date(x.time).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-US', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}{' '}
                · {count(x.plan.items)} {t('items|Artikel')}
              </small>
            </div>
            <Button small onClick={() => load(x)}>
              {t('Open|Öffnen')}
            </Button>
            <Tool i="Trash2" label="Delete plan|Plan löschen" onClick={() => remove(x)} />
          </div>
        ))}
        {!entries.length && (
          <Empty>
            {t(
              q
                ? 'No matching plans.|Keine passenden Pläne.'
                : 'No saved plans yet.|Noch keine gespeicherten Pläne.',
            )}
            <Button small onClick={() => go('planner')}>
              {t('Open planner|Zum Planer')}
            </Button>
          </Empty>
        )}
      </div>
    </div>
  )
}
export function Save() {
  const { t, db, saved, replace, close } = useApp(),
    [v, set] = useState(db.name || t('Packing plan |Packplan ') + (saved.length + 1))
  const save = (e) => {
    e.preventDefault()
    const p = { ...db, name: v.trim() }
    if (replace(p, [{ id: id(), time: Date.now(), plan: p }, ...saved], t('Plan saved|Plan gespeichert')))
      close()
  }
  return (
    <Modal title="Save plan|Plan speichern">
      <form class="stack" onSubmit={save}>
        <Field autoFocus label="Plan name|Planname" value={v} maxLength={75} onChange={set} />
        <p class="muted">
          {t(
            'Save a copy of the current items, carton sizes and settings. Download a backup before switching browsers or domains.|Kopie der Artikel, Kartons und Einstellungen speichern. Vor Browser- oder Domainwechsel Sicherung herunterladen.',
          )}
        </p>
        {saved.length >= 60 && (
          <ErrorBox msg="Limit reached. Back up or remove older copies first.|Limit erreicht. Erst ältere Kopien sichern oder entfernen." />
        )}
        <Footer label="Save plan|Plan speichern" disabled={saved.length >= 60 || !v.trim()} />
      </form>
    </Modal>
  )
}
export function New() {
  const { t, db, close, apply, lang } = useApp()
  const create = (example) => {
    const next = example
      ? fresh(lang)
      : { ...db, items: [], name: '', settings: { ...db.settings, select: 'auto' } }
    if (apply(next)) close()
  }
  return (
    <Modal title="New plan|Neuer Plan">
      <div class="stack">
        <p>
          {t(
            'This replaces the current draft. Saved plans stay available. Start empty to keep your current box library and settings.|Der aktuelle Entwurf wird ersetzt. Gespeicherte Pläne bleiben erhalten. Ein leerer Plan übernimmt Kartons und Einstellungen.',
          )}
        </p>
        <Button i="Plus" primary onClick={() => create(false)}>
          {t('Start empty|Leer beginnen')}
        </Button>
        <Button i="Package" onClick={() => create(true)}>
          {t('Load sample and default boxes|Beispiel mit Standardkartons laden')}
        </Button>
      </div>
    </Modal>
  )
}
export function Backup() {
  const { t, db, saved, replace, close, go } = useApp(),
    { err, run, busy } = useTask(),
    [data, set] = useState(null)
  const backup = () =>
    download('backup.json', JSON.stringify({ schema: 1, plan: db, saved }), 'application/json')
  const choose = (e) => {
    const f = e.target.files[0]
    set(null)
    if (f)
      run(async () => {
        if (f.size > 8000000) throw Error('Maximum 8 MB')
        set(validBackup(JSON.parse(await f.text())))
      })
  }
  const restore = () => {
    if (
      confirm(
        t(
          'Replace the draft and all saved plans? A copy of current data will download first.|Entwurf und alle Pläne ersetzen? Aktuelle Daten werden vorher heruntergeladen.',
        ),
      )
    ) {
      backup()
      if (replace(data.plan, data.saved)) {
        close()
        go('planner')
      }
    }
  }
  return (
    <Modal title="Backup & restore|Sicherung & Import">
      <div class="stack">
        <p>
          {t(
            'Plans are stored only in this browser profile on this site. Clearing site data removes them. Keep backups private.|Pläne bleiben im Browserprofil auf dieser Website. Beim Löschen von Websitedaten gehen sie verloren. Sicherungen privat aufbewahren.',
          )}
        </p>
        <Button primary i="Download" onClick={backup}>
          {t('Download backup|Sicherung herunterladen')}
        </Button>
        <hr />
        <input type="file" aria-label="JSON" accept=".json" onChange={choose} disabled={busy} />
        {data && (
          <p>
            {data.saved.length}{' '}
            {t('saved plans plus the working draft|gespeicherte Pläne und aktueller Entwurf')}
          </p>
        )}
        <ErrorBox msg={err} />
        <Button disabled={!data || busy} i="Upload" onClick={restore}>
          {t('Restore backup|Sicherung wiederherstellen')}
        </Button>
      </div>
    </Modal>
  )
}
