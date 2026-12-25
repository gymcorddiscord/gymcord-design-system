import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Logo } from './Logo'
import { LeagueSwitcher, type LeagueOption } from './LeagueSwitcher'
import { WeekNavigator, type WeekOption } from './WeekNavigator'
import { ThemeToggle } from '../ThemeToggle/ThemeToggle'
import {
  PeopleIcon,
  PeopleFillIcon,
  TrophyIcon,
  TrophyFillIcon,
  SwapIcon,
  SwapFillIcon,
  AnalyticsIcon,
  AnalyticsFillIcon,
  UserCircleIcon,
  ClipboardTextIcon,
  ClipboardTextFillIcon,
  type IconProps
} from '../../icons/Icons'

export type AppHeaderTab = 'lineups' | 'leaderboard' | 'trades' | 'analytics' | 'draft' | 'gymnasts'
export type { LeagueOption, WeekOption }

type TabIcon = (props: IconProps) => JSX.Element

interface TabDef {
  value: AppHeaderTab
  label: string
  iconBold: TabIcon
  iconFill: TabIcon
}

// Every destination carries both icon weights — the nav bar swaps bold
// (unselected) for fill (selected) rather than recoloring one icon, matching
// Material 3's navigation bar convention for its active indicator.
const SEASON_TABS: TabDef[] = [
  { value: 'draft', label: 'Draft', iconBold: ClipboardTextIcon, iconFill: ClipboardTextFillIcon },
  { value: 'lineups', label: 'Lineups', iconBold: PeopleIcon, iconFill: PeopleFillIcon },
  { value: 'leaderboard', label: 'Leaderboard', iconBold: TrophyIcon, iconFill: TrophyFillIcon },
  { value: 'trades', label: 'Trades', iconBold: SwapIcon, iconFill: SwapFillIcon },
  { value: 'analytics', label: 'Analytics', iconBold: AnalyticsIcon, iconFill: AnalyticsFillIcon }
]

const PRESEASON_TABS: TabDef[] = [
  { value: 'draft', label: 'Draft', iconBold: ClipboardTextIcon, iconFill: ClipboardTextFillIcon },
  { value: 'gymnasts', label: 'Gymnasts', iconBold: PeopleIcon, iconFill: PeopleFillIcon }
]

export interface AppHeaderProps {
  /** Href the logo/wordmark links to (e.g. "#/home"). Omit to render the logo as inert (non-interactive). */
  logoHref?: string
  /** Every league/team the player is in — the header's `LeagueSwitcher` lets them switch. Not used in `phase="standard"`. */
  leagues?: LeagueOption[]
  /** `null` shows the switcher with a "Select a league" placeholder instead of a specific league. Omit (undefined) to hide the switcher entirely. */
  activeLeagueId?: string | null
  onLeagueChange?: (id: string) => void
  /** Every week in the season, in order — the week switcher's dropdown lets the player jump straight to any of them. Ignored during preseason (the switcher shows a static "Preseason" label instead). */
  weeks?: WeekOption[]
  activeWeek?: number
  onWeekChange?: (week: number) => void
  activeTab?: AppHeaderTab
  onTabChange?: (tab: AppHeaderTab) => void
  /** `preseason` swaps the week navigator to a non-advancing "Preseason" label and the nav
   * tabs to Draft/Gymnasts — before there are weeks or lineups to show. `standard` is a bare
   * header (logo + theme toggle only) for pages with no league/week/tab context. Default `season`. */
  phase?: 'season' | 'preseason' | 'standard'
  /** Drops the section tabs and week switcher, keeping logo + league switcher
   * + theme/account — for a page with no navigable week/section context of
   * its own (e.g. roster building). Renders as a plain in-flow header
   * instead of the fixed/pinned shell, since there's no nav bar below it
   * worth keeping pinned on scroll. Ignored when `phase="standard"` (already bare). */
  hideNav?: boolean
  /** Omit to hide the light/dark toggle (e.g. a host page that doesn't support theming yet). */
  theme?: 'light' | 'dark'
  onThemeToggle?: (theme: 'light' | 'dark') => void
  /** Fired when the signed-in user picks "Log out" from the account menu (opened by clicking the account icon). */
  onLogOut?: () => void
  /** Mounts the account menu already open — useful for demos; it still closes normally afterward. */
  accountMenuDefaultOpen?: boolean
}

/**
 * The Gymcord Fantasy app shell header: a primary bar (logo, league switcher,
 * week navigator, theme toggle, account menu) plus a Material 3-style
 * navigation bar underneath it for the primary section tabs. On scroll, the
 * primary bar hides and the nav bar stays pinned to the top of the viewport
 * — same idea as the tab strip on m3.material.io's own component pages.
 * Set `phase="preseason"` before the season has weeks or lineups to show
 * (draft period): the week navigator reads "Preseason" and cannot advance,
 * and the tabs switch to Draft/Gymnasts. Set `phase="standard"` for a bare
 * header (logo + theme toggle only, no nav bar, no scroll behavior) on pages
 * with no league/week/tab context.
 */
export function AppHeader({
  logoHref,
  leagues,
  activeLeagueId,
  onLeagueChange,
  weeks,
  activeWeek,
  onWeekChange,
  activeTab = 'lineups',
  onTabChange,
  phase = 'season',
  hideNav = false,
  theme,
  onThemeToggle,
  onLogOut,
  accountMenuDefaultOpen
}: AppHeaderProps) {
  const isPreseason = phase === 'preseason'
  const isStandard = phase === 'standard'
  const logo = logoHref ? (
    <a href={logoHref} className="gds-app-header__logo-link">
      <Logo />
    </a>
  ) : (
    <Logo />
  )
  const [accountMenuOpen, setAccountMenuOpen] = useState(Boolean(accountMenuDefaultOpen))
  const accountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!accountMenuOpen) return
    function onDocClick(e: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountMenuOpen(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setAccountMenuOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [accountMenuOpen])

  // ---- scroll-to-hide the primary bar, keeping the nav bar pinned ----
  // The shell is `position: fixed` (not `sticky`) and a plain in-flow spacer
  // reserves its expanded height — a sticky element whose own box height
  // animates would trip the browser's scroll-anchoring, which "corrects"
  // scrollY to compensate for the shrinking box above the viewport and
  // creates a collapse/expand feedback loop (visible as the bar jumping up
  // and down while scrolling). Fixed positioning takes the whole thing out
  // of document flow, so its internal height animation can never feed back
  // into scroll position. Only season/preseason phases have a nav bar worth
  // keeping pinned; standard stays a plain in-flow header.
  const hasNavBar = !isStandard && !hideNav
  const shellRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [spacerHeight, setSpacerHeight] = useState(0)

  // The collapse animation itself needs `overflow: hidden` on the primary
  // bar's wrapper — otherwise its content just keeps rendering past the
  // shrinking grid row instead of visually clipping. But that same
  // overflow:hidden also clips the LeagueSwitcher/account dropdown menus,
  // which are DOM descendants of this wrapper and need to render below its
  // bounds. Only clip while a collapse/expand transition is actually
  // running (COLLAPSE_MS, matched to the CSS transition duration) — in the
  // settled expanded state the wrapper goes back to overflow: visible so
  // those menus aren't cut off.
  const COLLAPSE_MS = 320
  const [clipOverflow, setClipOverflow] = useState(false)
  useEffect(() => {
    if (!hasNavBar) return
    setClipOverflow(true)
    if (!collapsed) {
      const t = setTimeout(() => setClipOverflow(false), COLLAPSE_MS + 20)
      return () => clearTimeout(t)
    }
  }, [collapsed, hasNavBar])

  useLayoutEffect(() => {
    if (!hasNavBar) return
    function measure() {
      if (!shellRef.current) return
      const wasCollapsed = primaryRef.current?.dataset.collapsed === 'true'
      if (primaryRef.current) primaryRef.current.dataset.collapsed = 'false'
      setSpacerHeight(shellRef.current.offsetHeight)
      if (primaryRef.current) primaryRef.current.dataset.collapsed = String(wasCollapsed)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasNavBar])

  useEffect(() => {
    if (!hasNavBar) return
    let lastY = window.scrollY
    let ticking = false
    const THRESHOLD = 48
    function onScroll() {
      const y = window.scrollY
      if (y <= THRESHOLD) setCollapsed(false)
      else if (y > lastY) setCollapsed(true)
      else if (y < lastY - 4) setCollapsed(false)
      lastY = y
      ticking = false
    }
    function handler() {
      if (!ticking) {
        requestAnimationFrame(onScroll)
        ticking = true
      }
    }
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [hasNavBar])

  if (isStandard) {
    return (
      <header className="gds-app-header">
        <div className="gds-app-header__row gds-app-header--standard">
          {logo}
          {theme ? <ThemeToggle theme={theme} onToggle={onThemeToggle} /> : null}
        </div>
      </header>
    )
  }

  const tabs = isPreseason ? PRESEASON_TABS : SEASON_TABS

  const primaryBar = (
    <div className="gds-app-header__row">
      {logo}
      {leagues && leagues.length > 0 && activeLeagueId !== undefined ? (
        <LeagueSwitcher leagues={leagues} activeLeagueId={activeLeagueId} onChange={onLeagueChange} />
      ) : null}
      {hideNav ? null : isPreseason ? (
        <WeekNavigator staticLabel="Preseason" />
      ) : (
        <WeekNavigator weeks={weeks} activeWeek={activeWeek} onWeekChange={onWeekChange} />
      )}
      <div className="gds-app-header__actions">
        {theme ? <ThemeToggle theme={theme} onToggle={onThemeToggle} /> : null}
        <div className="gds-dropdown" ref={accountRef}>
          <button
            type="button"
            className="gds-app-header__account"
            aria-label="Account"
            aria-expanded={accountMenuOpen}
            onClick={() => setAccountMenuOpen((o) => !o)}
          >
            <UserCircleIcon size={26} />
          </button>
          {accountMenuOpen ? (
            <div className="gds-dropdown__menu gds-app-header__account-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                className="gds-dropdown__item"
                onClick={() => {
                  setAccountMenuOpen(false)
                  onLogOut?.()
                }}
              >
                Log out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )

  const navBar = (
    <nav className="gds-m3-navbar" aria-label="Primary">
      <div className="gds-m3-navbar__row">
        {tabs.map((tab) => {
          const active = tab.value === activeTab
          const IconBold = tab.iconBold
          const IconFill = tab.iconFill
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={`gds-m3-tab${active ? ' gds-m3-tab--active' : ''}`}
              onClick={() => onTabChange?.(tab.value)}
            >
              <span className="gds-m3-tab__indicator" aria-hidden="true" />
              <span className="gds-m3-tab__icon" aria-hidden="true">
                <IconBold size={20} className="gds-m3-tab__icon-bold" />
                <IconFill size={20} className="gds-m3-tab__icon-fill" />
              </span>
              <span className="gds-m3-tab__label">{tab.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )

  if (!hasNavBar) {
    return <header className="gds-app-header">{primaryBar}</header>
  }

  return (
    <>
      <div className="gds-app-header-shell" ref={shellRef}>
        <div className="gds-app-header-shell__primary" ref={primaryRef} data-collapsed={collapsed}>
          <div className="gds-app-header-shell__primary-inner" data-clip={clipOverflow}>
            <header className="gds-app-header">{primaryBar}</header>
          </div>
        </div>
        {navBar}
      </div>
      <div className="gds-app-header-spacer" style={{ height: spacerHeight }} />
    </>
  )
}
