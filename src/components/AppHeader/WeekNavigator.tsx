import { useEffect, useRef, useState } from 'react'
import { ChevronDownIcon } from '../../icons/Icons'

export interface WeekOption {
  value: number
  /** e.g. "Week 3" */
  label: string
  /** Small status caption shown next to the week in the menu and, for the active week, on the trigger — e.g. "CURRENT", "LOCKED", "UPCOMING". */
  statusLabel?: string
}

export interface WeekNavigatorProps {
  weeks?: WeekOption[]
  activeWeek?: number
  onWeekChange?: (week: number) => void
  /** Renders a bare, non-interactive label instead of a dropdown — for phases with no navigable week list yet (e.g. "Preseason"). */
  staticLabel?: string
}

/**
 * Week switcher, in the same dropdown format as `LeagueSwitcher` — a trigger
 * showing the active week (+ its status) that opens a menu of every week in
 * `weeks` to jump straight to, rather than stepping one at a time.
 */
export function WeekNavigator({ weeks, activeWeek, onWeekChange, staticLabel }: WeekNavigatorProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const active = weeks?.find((w) => w.value === activeWeek) ?? null

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (staticLabel) {
    return (
      <div className="gds-week-switcher-root">
        <div className="gds-week-switcher gds-week-switcher--static">
          <span className="gds-week-switcher__text">
            <span className="gds-week-switcher__week">{staticLabel}</span>
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="gds-week-switcher-root" ref={rootRef}>
      <button type="button" className="gds-week-switcher" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="gds-week-switcher__text">
          <span className="gds-week-switcher__week">{active?.label ?? 'Select a week'}</span>
          {active?.statusLabel ? <span className="gds-week-switcher__status">{active.statusLabel}</span> : null}
        </span>
        <ChevronDownIcon size={16} className="gds-week-switcher__chevron" />
      </button>
      {open && weeks && weeks.length > 0 ? (
        <div className="gds-dropdown__menu gds-week-switcher__menu" role="menu">
          {weeks.map((w) => (
            <button
              key={w.value}
              type="button"
              role="menuitem"
              className={`gds-dropdown__item gds-week-switcher__item${w.value === activeWeek ? ' gds-dropdown__item--selected' : ''}`}
              onClick={() => {
                onWeekChange?.(w.value)
                setOpen(false)
              }}
            >
              <span className="gds-week-switcher__item-week">{w.label}</span>
              {w.statusLabel ? <span className="gds-week-switcher__item-status">{w.statusLabel}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
