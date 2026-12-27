import { createContext } from 'preact'
import { useContext, useRef, useEffect, useState } from 'preact/hooks'
import { colors, round, unitSize, weightSize } from './packing.mjs'
export const Context = createContext()
export const useApp = () => useContext(Context)
export const Icon = ({ name, size = 18 }) => (
  <svg width={size} height={size} class="icon" aria-hidden="true">
    <use href={'#i-' + name} />
  </svg>
)
export function Button({ i, children, cls = '', small = false, primary = false, ...props }) {
  return (
    <button
      type="button"
      class={'btn ' + (primary ? 'primary ' : '') + (small ? 'small ' : '') + cls}
      {...props}
    >
      {i && <Icon name={i} size={small ? 16 : 18} />}
      {children}
    </button>
  )
}
export function Tool({ i, label, cls = '', size = 18, ...props }) {
  const { t } = useApp()
  return (
    <button type="button" title={t(label)} aria-label={t(label)} class={'tool ' + cls} {...props}>
      <Icon name={i} size={size} />
    </button>
  )
}
export function Menu({ title, button, children, cls = '', left = false }) {
  const { t } = useApp(),
    ref = useRef(),
    [show, set] = useState(false)
  useEffect(() => {
    if (!show) return
    ref.current?.querySelector('.options')?.scrollIntoView({ block: 'nearest' })
    const outside = (e) => {
      if (!ref.current?.contains(e.target)) set(false)
    }
    const key = (e) => {
      if (e.key === 'Escape') set(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', key)
      document.removeEventListener('focusin', outside)
    }
  }, [show])
  return (
    <div ref={ref} class="menu">
      <button
        type="button"
        aria-label={t(title)}
        title={t(title)}
        aria-expanded={show}
        class={'btn ' + cls}
        onClick={() => set(!show)}
      >
        {button}
      </button>
      {show && (
        <div class={'options ' + (left ? 'left' : '')} onClick={() => set(false)}>
          {children}
        </div>
      )}
    </div>
  )
}
export function Action({ i, fn, children, selected = false, ...props }) {
  return (
    <button type="button" onClick={fn} class={selected ? 'on' : ''} {...props}>
      {i && <Icon name={i} size={17} />}
      {children}
      {selected && <Icon name="Check" size={16} />}
    </button>
  )
}
export function Modal({ title, children, wide = false }) {
  const ref = useRef(),
    { t, close, message } = useApp()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={t(title)}
      class={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div class="modalHead">
        <h2>{t(title)}</h2>
        <Tool label="Close|Schließen" i="X" onClick={close} />
      </div>
      <div class="modalBody">{children}</div>
      {message && (
        <div role="status" class="toast">
          {message}
        </div>
      )}
    </dialog>
  )
}
export function Field({
  label,
  value,
  onChange,
  options,
  icon,
  unit,
  type = 'text',
  optional = false,
  cls = '',
  ...attr
}) {
  const { t } = useApp(),
    input = {
      ...attr,
      required: !optional,
      value: value ?? '',
      onInput: (e) => onChange(e.currentTarget.value),
    }
  return (
    <label class={'field ' + cls}>
      {label && <span>{t(label)}</span>}
      <div class={'control ' + (unit ? 'withUnit ' : '') + (icon ? 'hasIcon' : '')}>
        {icon && <Icon name={icon} size={19} />}
        {options ? (
          <>
            <select {...input}>
              {options.map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
            <Icon name="ChevronDown" size={16} />
          </>
        ) : (
          <input type={type} {...input} />
        )}
        {unit && <b>{unit}</b>}
      </div>
    </label>
  )
}
export const bind = (o, set, k) => ({ value: o[k], onChange: (v) => set({ ...o, [k]: v }) })
export function Check({ label, value, onChange }) {
  const { t } = useApp()
  return (
    <label class="check">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span>{t(label)}</span>
    </label>
  )
}
export function ErrorBox({ msg }) {
  const { t } = useApp()
  return (
    msg && (
      <p role="alert" class="error">
        {t(msg)}
      </p>
    )
  )
}
export function useTask() {
  const [err, set] = useState(''),
    [busy, lock] = useState(false)
  async function run(fn) {
    if (busy) return
    set('')
    lock(true)
    try {
      await fn()
    } catch (e) {
      set(e.message || 'Something went wrong.|Fehler.')
    } finally {
      lock(false)
    }
  }
  return { err, busy, run }
}
export const rawLength = (v, s) => String(round(v / unitSize[s.unit], 5))
export const rawWeight = (v, s) => String(round(v / weightSize[s.mass], 6))
export function Cube({ index = 0, box = false }) {
  const hex = box ? '#e49545' : colors[index]
  return (
    <svg class="cube" viewBox="0 0 44 46" aria-hidden="true">
      <g fill={hex}>
        <path d="M22 1 42 11.6 22 22.8 2 11.6Z" />
        <path d="M1.3 13 21.3 24v21l-20-11Z" />
        <path d="M22.8 24 42.7 13v21L22.8 45Z" />
      </g>
      <path d="M22 1 42 11.6 22 22.8 2 11.6Z" fill="#fff" opacity=".27" />
      <path d="M22.8 24 42.7 13v21L22.8 45Z" fill="#0b1c39" opacity=".18" />
      <path d="M9.8 7.5 14.2 5.2 34.4 15.9V24l-4.6 2.5v-8Z" fill="#fff" opacity=".47" />
    </svg>
  )
}
export function Status({ n, bad = false }) {
  return (
    <span class={'status ' + (bad ? 'warn' : '')}>
      <Icon name={bad ? 'CircleAlert' : 'CircleCheck'} size={15} />
      {n}
    </span>
  )
}
export function Empty({ children }) {
  return (
    <div class="empty">
      <Icon name="PackageOpen" size={32} />
      {children}
    </div>
  )
}
