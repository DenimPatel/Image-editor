import { useId } from 'react'
import styles from './controls.module.css'

/** `#rgb`/`#rrggbb` (any case) → lowercase `#rrggbb`; anything else passes through. */
function normalizeHex(value: string): string {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())
  if (!match) return value
  const digits = match[1].toLowerCase()
  return digits.length === 3 ? `#${[...digits].map((d) => d + d).join('')}` : `#${digits}`
}

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  const hex = value === 'transparent' ? null : normalizeHex(value)
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="color"
        className={styles.colorInput}
        style={{ backgroundColor: hex ?? 'transparent' }}
        value={value === 'transparent' ? '#ffffff' : value}
        aria-valuetext={hex ?? 'transparent'}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className={styles.colorHex}>{hex ?? 'transparent'}</span>
    </div>
  )
}
