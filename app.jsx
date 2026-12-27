import { render } from 'preact'
import { useState, useEffect, useRef, useMemo } from 'preact/hooks'
import { Context, Icon, Button, Tool, Menu, Action, Modal } from './ui.jsx'
import { tr, validate, solve, fresh, count } from './packing.mjs'
import {
  storageKey,
  write,
  formatting,
  validBackup,
  download,
  itemFile,
  placementFile,
  parcelFile,
} from './files.mjs'
import { Editor, Settings, Optimize, Costs, Import } from './editors.jsx'
import { Planner } from './planner.jsx'
import { Library, Saved, Save, New, Backup } from './library.jsx'
const lang = document.documentElement.lang,
  t = (s) => tr(s, lang),
  base = lang === 'de' ? '/de/' : '/'
const nav = [
  ['planner', 'LayoutDashboard', 'Planner|Planer'],
  ['boxes', 'Boxes', 'Box library|Kartonbibliothek'],
  ['saved', 'FolderOpen', 'Saved plans|Gespeicherte Pläne'],
]
const route = () => nav.find(([id]) => location.hash === '#' + id)?.[0] || 'planner'
const go = (k) => (location.hash = k)
const start = () => {
  let db = { schema: 1, plan: fresh(lang), saved: [] }
  try {
    const raw = localStorage.getItem(storageKey)
    return { db: raw ? validBackup(JSON.parse(raw)) : db, raw }
  } catch {
    return { db, problem: true }
  }
}
function App() {
  const [first] = useState(start),
    [history, set] = useState(first.db),
    raw = useRef(first.raw)
  const { plan: db, saved } = history
  const { plan, options } = useMemo(() => solve(db), [db])
  const fmt = useMemo(() => formatting(db.settings, lang), [db.settings])
  const [page, show] = useState(route),
    [modal, open] = useState(null),
    [message, flash] = useState(''),
    timer = useRef(),
    [index, current] = useState(0),
    [step, jump] = useState(Infinity),
    [focus, highlight] = useState(''),
    [expanded, expand] = useState(false),
    [busy, wait] = useState(false)
  const p = plan.parcels[index],
    close = () => open(null)
  function notify(m) {
    flash(t(m))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => flash(''), 4200)
  }
  function choose(i) {
    current(i)
    jump(Infinity)
    highlight('')
  }
  function replace(d, list = saved, msg = '') {
    try {
      const next = { schema: 1, plan: validate(d), saved: list }
      if (first.problem) {
        validBackup(next)
        if (msg) msg = 'Session only|Nur für diese Sitzung'
      } else raw.current = write(next, raw.current)
      choose(0)
      set(next)
      if (msg) notify(msg)
      return true
    } catch (e) {
      notify(
        e.name === 'QuotaExceededError'
          ? 'Storage is full. Export a backup and free space.|Speicher voll. Sicherung herunterladen und Speicher freigeben.'
          : e.message,
      )
      return false
    }
  }
  const apply = (d) => replace(d, saved)
  useEffect(() => {
    const navigate = () => {
      show(route())
      close()
      expand(false)
      highlight('')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    if (!modal) highlight('')
  }, [modal])
  const exportData = async (kind) => {
    if (busy) return
    wait(true)
    try {
      if (kind === 'pdf') {
        const { makeReport } = await import('./report.mjs')
        download('plan.pdf', await makeReport(db, plan, lang), 'application/pdf')
      } else if (kind === 'image') {
        const { render: draw, initial } = await import('./scene.mjs')
        const cv = document.createElement('canvas')
        draw(cv, p, {
          width: 980,
          height: 700,
          ratio: 2,
          cam: initial,
          paper: true,
          unit: db.settings.unit,
          lang,
        })
        const data = await new Promise((r) => cv.toBlob(r))
        if (!data) throw Error('PNG')
        download('box-' + (index + 1) + '.png', data, 'image/png')
      } else if (kind === 'items') download('items.csv', itemFile(db))
      else if (kind === 'parcels') download('parcels.csv', parcelFile(db, plan))
      else download('positions.csv', placementFile(db, plan))
      notify('Export ready|Export fertig')
    } catch (e) {
      notify('Export failed. Try a smaller plan.|Export fehlgeschlagen. Kleineren Plan versuchen.')
    } finally {
      wait(false)
    }
  }
  const main = page === 'planner',
    boxes = page === 'boxes'
  function overlay() {
    switch (modal?.kind) {
      case 'item':
      case 'box':
        return <Editor p={modal.p} box={modal.kind === 'box'} />
      case 'new':
        return <New />
      case 'save':
        return <Save />
      case 'settings':
        return <Settings />
      case 'costs':
        return <Costs />
      case 'optimize':
        return <Optimize />
      case 'import':
        return <Import />
      case 'backup':
        return <Backup />
      case 'help':
        return (
          <Modal title="How to use PackFlow|So nutzt du PackFlow">
            <div class="stack">
              <p>
                {t(
                  'Select an item to edit its dimensions, weight or rotation. Use the controls beside it to change the quantity. The preview updates immediately.|Artikel auswählen, um Maße, Gewicht oder Ausrichtung zu ändern. Stückzahl anpassen. Die Vorschau wird sofort aktualisiert.',
                )}
              </p>
              <p>
                {t(
                  'Set the padding from each wall, then select Optimize packing to compare available cartons. Drag the model to rotate. Use the slider to pack one piece at a time.|Polsterung je Seite einstellen und Packung optimieren wählen. Zum Drehen ziehen. Der Regler zeigt die einzelnen Packschritte.',
                )}
              </p>
              <p>
                {t(
                  'PackFlow estimates rectangular fit. Check protection, stability, outer measurements and actual weight before shipping. The estimate excludes any packing material you have not entered.|PackFlow schätzt die Passform für Quader. Schutz, Stabilität, Außenmaße und Gewicht vor dem Versand prüfen. Nicht erfasstes Packmaterial ist nicht eingerechnet.',
                )}
              </p>
              <a href={base + 'help/'}>{t('Full guide|Anleitung')}</a>
              <Button onClick={() => open({ kind: 'backup' })}>
                {t('Backup & restore|Sicherung & Import')}
              </Button>
            </div>
          </Modal>
        )
    }
  }
  const ctx = {
    t,
    lang,
    base,
    message,
    db,
    plan,
    options,
    p,
    index,
    choose,
    step,
    jump,
    expanded,
    expand,
    focus,
    highlight,
    saved,
    open,
    close,
    apply,
    notify,
    replace,
    go,
    ...fmt,
  }
  return (
    <Context.Provider value={ctx}>
      <header>
        <div class="container bar">
          <a href="#planner" class="brand">
            <img src="/logo.svg" width="34" height="36" alt="" />
            PackFlow
          </a>
          <nav>
            {nav.map(([key, i, label]) => (
              <a
                href={'#' + key}
                class={page === key ? 'active' : ''}
                aria-current={page === key ? 'page' : undefined}
              >
                <Icon name={i} size={18} />
                {t(label)}
              </a>
            ))}
          </nav>
          <div class="rightTools">
            <Menu
              title="Language|Sprache"
              cls="lang"
              button={
                <>
                  <Icon name="Globe" size={17} />
                  {lang.toUpperCase()}
                  <Icon name="ChevronDown" size={14} />
                </>
              }
            >
              {['en', 'de'].map((k) => (
                <Action
                  selected={k === lang}
                  fn={() => {
                    if (k !== lang) location.href = (k === 'en' ? '/' : '/de/') + location.hash
                  }}
                >
                  {k === 'en' ? 'English' : 'Deutsch'}
                </Action>
              ))}
            </Menu>
            <span class="divider" />
            <Tool i="CircleHelp" label="Help|Hilfe" size={20} onClick={() => open({ kind: 'help' })} />
            <Tool
              i="Settings"
              label="Settings|Einstellungen"
              size={20}
              onClick={() => open({ kind: 'settings' })}
            />
          </div>
        </div>
      </header>
      <main class="container">
        {first.problem && (
          <div class="warning">
            {t(
              'Browser storage is unavailable or unreadable. Working in memory. Back up this session before leaving.|Browserspeicher nicht verfügbar oder unlesbar. Vor dem Verlassen Sicherung herunterladen.',
            )}
          </div>
        )}
        <div class="head">
          <div class="heading">
            <h1>
              {t(
                main
                  ? 'Packing planner|Packplaner'
                  : boxes
                    ? 'Box library|Kartonbibliothek'
                    : 'Saved plans|Gespeicherte Pläne',
              )}
            </h1>
            {main && (
              <button class="units" onClick={() => open({ kind: 'settings' })}>
                {db.settings.unit} / {db.settings.mass}
                <Icon name="ChevronDown" size={14} />
              </button>
            )}
          </div>
          <div class="actions">
            {main ? (
              <>
                <Button i="Plus" cls="new" onClick={() => open({ kind: 'new' })}>
                  {t('New plan|Neuer Plan')}
                </Button>
                <Button i="Bookmark" cls="save" onClick={() => open({ kind: 'save' })}>
                  {t('Save plan|Speichern')}
                </Button>
                <Menu
                  title={busy ? 'Exporting|Export läuft' : 'Export|Exportieren'}
                  cls="export"
                  button={
                    <>
                      <Icon name="Download" />
                      {busy ? '…' : t('Export|Exportieren')}
                      <Icon name="ChevronDown" size={15} />
                    </>
                  }
                >
                  <Action i="FileText" disabled={!db.items.length || busy} fn={() => exportData('pdf')}>
                    {t('Packing plan · PDF|Packplan · PDF')}
                  </Action>
                  <Action i="Image" disabled={!p || busy} fn={() => exportData('image')}>
                    {t('Current box · PNG|Aktueller Karton · PNG')}
                  </Action>
                  <Action i="List" disabled={!db.items.length} fn={() => exportData('items')}>
                    {t('Items · CSV|Artikel · CSV')}
                  </Action>
                  <Action i="Grid3X3" disabled={!db.items.length} fn={() => exportData('positions')}>
                    {t('Positions · CSV|Positionen · CSV')}
                  </Action>
                  <Action i="Boxes" disabled={!p} fn={() => exportData('parcels')}>
                    {t('Parcels · CSV|Pakete · CSV')}
                  </Action>
                  <hr />
                  <Action i="Database" fn={() => open({ kind: 'backup' })}>
                    {t('Backup & restore|Sicherung & Import')}
                  </Action>
                </Menu>
              </>
            ) : boxes ? (
              <Button
                primary
                i="Plus"
                disabled={db.boxes.length >= 30}
                onClick={() => open({ kind: 'box' })}
              >
                {t('Add box|Karton anlegen')}
              </Button>
            ) : (
              <Button i="Database" onClick={() => open({ kind: 'backup' })}>
                {t('Backup & restore|Sicherung & Import')}
              </Button>
            )}
          </div>
        </div>
        {main ? <Planner /> : boxes ? <Library /> : <Saved />}
        <footer>
          <span>LKNZMZD · PackFlow v1.0</span>
          <button onClick={() => open({ kind: 'backup' })}>
            <Icon name="HardDrive" size={15} />
            {t(first.problem ? 'Session only|Nur Sitzung' : 'Saved locally|Lokal gespeichert')}
          </button>
          <a href={base + 'box-size-calculator/'}>{t('Box size guide|Kartongrößen')}</a>
          <a href={base + 'help/'}>{t('Help|Hilfe')}</a>
          <a href={base + 'privacy/'}>{t('Privacy|Datenschutz')}</a>
        </footer>
      </main>
      {overlay()}
      {message && !modal && (
        <div role="status" class="toast">
          {message}
        </div>
      )}
    </Context.Provider>
  )
}
render(<App />, document.querySelector('#root'))
