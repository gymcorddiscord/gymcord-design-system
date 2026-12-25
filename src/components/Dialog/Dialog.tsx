import { useEffect, type ReactNode } from 'react'
import { CloseIcon } from '../../icons/Icons'

export interface DialogProps {
  open: boolean
  onClose?: () => void
  title?: string
  /** Accessible name when the dialog has no visible `title` (e.g. its heading lives in `children` instead). Falls back to `title` if omitted. */
  ariaLabel?: string
  children?: ReactNode
  /** Footer slot — typically Cancel/Submit buttons, right-aligned. */
  actions?: ReactNode
  /** `lg` widens the panel (640px vs. the default 420px) for content-heavy dialogs like a multi-step wizard — the body also scrolls internally past ~70% of the viewport height instead of overflowing the page. Default `md`. */
  size?: 'md' | 'lg'
}

/**
 * Gymcord's dialog — a centered modal panel on a dimmed backdrop, closing on
 * backdrop click, Escape, or the close button (shown whenever `onClose` is
 * given). Generic content + title + actions slots; the feedback flow's
 * "report a bug" box is built from this rather than one-off modal markup.
 */
export function Dialog({ open, onClose, title, ariaLabel, children, actions, size = 'md' }: DialogProps) {
  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="gds-dialog-backdrop" onClick={onClose}>
      <div
        className={`gds-dialog${size === 'lg' ? ' gds-dialog--lg' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel ?? title}
        onClick={(e) => e.stopPropagation()}
      >
        {title || onClose ? (
          <div className="gds-dialog__head">
            {title ? <h3 className="gds-dialog__title">{title}</h3> : <span />}
            {onClose ? (
              <button type="button" className="gds-dialog__close" aria-label="Close" onClick={onClose}>
                <CloseIcon size={16} />
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="gds-dialog__body">{children}</div>
        {actions ? <div className="gds-dialog__actions">{actions}</div> : null}
      </div>
    </div>
  )
}
