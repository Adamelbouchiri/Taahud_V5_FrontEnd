import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  UserCircle,
  UploadCloud,
  LogOut,
  X,
  Sparkles,
  TrendingUp,
  MessageCircle,
  Bell,
  ShieldCheck,
  Handshake,
  Building2,
  Target,
  Landmark,
  Briefcase,
  ShoppingBag,
  CreditCard,
  Wallet,
  FileEdit,
  Percent,
  Radar,
  Layers,
  ChevronDown,
} from 'lucide-react';
import Logo from '../Logo';
import { useUser } from '../../contexts/UserContext';
import { ARENAS, canViewArena, canPostAnyArena } from '../../config/projectConstants';
import { canUseRasd } from '../../config/rasdConstants';
import useArenaAddons from '../../hooks/useArenaAddons';
import useBrokerInbox from '../../hooks/useBrokerInbox';
import useRasdEnrollment from '../../hooks/useRasdEnrollment';
import { useTranslation } from '../../i18n/LanguageContext';
import rasdLogo from '../../assets/products/rasd.png';

/* ============================================================
 *  Sidebar
 *  ----------------------------------------------------------------
 *  - Above the `lg` breakpoint (1024px): always visible, static
 *    in the flex row.
 *  - Below `lg`: hidden by default, slides in from the right when
 *    `open` is true. Backdrop closes it on click.
 *
 *  The mobile-only transform is applied via a CSS class scoped
 *  inside a media query — NOT inline — so the desktop view
 *  isn't accidentally hidden by an inline transform.
 * ============================================================ */

const ALL_TYPES = [
  'individual',
  'entrepreneur',
  'engineering',
  'supplier',
  'developer',
  'broker',
];

const NAV_ITEMS = [
  {
    to: '/dashboard',
    labelKey: 'dashboard.sidebar.items.home',
    icon: Home,
    accountTypes: ALL_TYPES,
    end: true,
  },
  // The broker workspace. Brokers-only, and RequireBroker still gates
  // the route itself: a broker whose approval was revoked keeps the
  // link but lands on /broker/status.
  {
    to: '/broker/opportunities',
    labelKey: 'broker.nav.opportunities',
    icon: Handshake,
    accountTypes: ['broker'],
  },
  // The drafts a broker prepares for owners. Same gate as the
  // opportunities link — the workspace is brokers-only.
  {
    to: '/broker/drafts',
    labelKey: 'broker.nav.drafts',
    icon: FileEdit,
    accountTypes: ['broker'],
  },
  {
    to: '/dashboard/applications',
    labelKey: 'dashboard.sidebar.items.applications',
    icon: Briefcase,
    // Suppliers don't have a project flow in V5; hide it for them.
    accountTypes: ['individual', 'entrepreneur', 'engineering', 'developer'],
  },
  // Drafts a broker prepared and handed over. Listed permanently for
  // every account type that can own a project, even when empty: a link
  // that appears only once a broker happens to have acted is a door
  // nobody learns exists, and the page says so plainly when there's
  // nothing in it. The unread count rides along via NAV_BADGES below.
  {
    to: '/dashboard/drafts',
    labelKey: 'broker.owner.drafts.nav',
    icon: FileEdit,
    accountTypes: ['individual', 'entrepreneur', 'engineering', 'developer'],
  },
  // Escrow wallet. Only the account types that can be awarded a
  // project (i.e. can bid) ever earn into one — individuals post work
  // and suppliers have no project flow, so neither would see anything
  // but an empty page.
  {
    to: '/dashboard/wallet',
    labelKey: 'dashboard.sidebar.items.wallet',
    icon: Wallet,
    accountTypes: ['entrepreneur', 'engineering', 'developer'],
  },
  {
    to: '/dashboard/profile',
    labelKey: 'dashboard.sidebar.items.profile',
    icon: UserCircle,
    accountTypes: ALL_TYPES,
  },
  // Individuals are on the free tier; no plans to browse.
  {
    to: '/subscribe',
    labelKey: 'subscribe.nav',
    icon: CreditCard,
    accountTypes: ['entrepreneur', 'engineering', 'supplier', 'developer'],
  },
];

/* رصد — the market-intelligence add-on. Its own group rather than
   three more entries in the main nav: it's a separate product with a
   separate subscription, and grouping it says so.

   Visible to every account type the module is SOLD to (canUseRasd —
   individuals are excluded and the /rasd routes bounce them too),
   including those who haven't bought it yet: entitlement is resolved
   backend-side against the ACCOUNT OWNER's subscription, so no check
   here would be right for a seat on someone else's account, and
   hiding the link until purchase hides the add-on from the people
   it's for. The pages render the gate's own message. */
const RASD_ITEMS = [
  { to: '/rasd', labelKey: 'rasd.nav.overview', icon: Radar, end: true },
  { to: '/rasd/projects', labelKey: 'rasd.nav.projects', icon: Layers },
  { to: '/rasd/companies', labelKey: 'rasd.nav.companies', icon: Building2 },
];

// localStorage key for which sidebar sections the user has folded.
const NAV_COLLAPSED_KEY = 'taahud.sidebar.collapsed';

const SOON_ITEMS = [
  // Store sits at the top of the Soon group because it's the
  // most cross-cutting upcoming feature. Hidden from individuals
  // and developers — the upcoming marketplace targets contractors,
  // engineering offices, and suppliers; individuals/developers
  // have no procurement workflow that needs it.
  {
    to: '/store',
    labelKey: 'nav.store',
    icon: ShoppingBag,
    accountTypes: ['entrepreneur', 'engineering', 'supplier'],
  },
  {
    to: '/dashboard/ai-analysis',
    labelKey: 'dashboard.sidebar.items.ai',
    icon: Sparkles,
    accountTypes: ALL_TYPES,
  },
  {
    to: '/dashboard/analytics',
    labelKey: 'dashboard.sidebar.items.analytics',
    icon: TrendingUp,
    accountTypes: ALL_TYPES,
  },
  {
    to: '/dashboard/messages',
    labelKey: 'dashboard.sidebar.items.messages',
    icon: MessageCircle,
    accountTypes: ALL_TYPES,
  },
  {
    to: '/dashboard/notifications',
    labelKey: 'dashboard.sidebar.items.notifications',
    icon: Bell,
    accountTypes: ALL_TYPES,
  },
];

// Per-arena icon, from the V5 icon spec PDF. Falls back to the colored
// dot if an arena has no icon defined.
const ARENA_ICONS = {
  public: Building2,
  private: ShieldCheck,
  solidarity: Handshake,
  arena: Target,
  isnad: Landmark,
};

/* Which sidebar group each arena sits in:
     products  المنتجات — sold as its own product (next to رصد)
     arenas    الساحات  — the add-on arena
     projects  المشاريع — the listings that come with a plan
   The public (نمو) arena has no sidebar link — the private arena,
   branded مشاريع تعاهد, is the plan's listing. */
const ARENA_GROUPS = {
  solidarity: 'products',
  isnad: 'arenas',
  private: 'projects',
  arena: 'projects',
};

// Sidebar-only labels where the arena's short dictionary label isn't
// descriptive enough on its own.
const ARENA_LABEL_KEYS = {
  arena: 'dashboard.sidebar.arenaDev',
};

export default function Sidebar({ open, onClose }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const { user, loading, logout, isAdmin } = useUser();
  const accountType = user?.account_type;
  // إسناد and التضامن are paywalled — only show their sidebar links to
  // users who own the matching add-on. Ownership is resolved from the
  // user's active subscriptions (see useArenaAddons) and fed into
  // canViewArena via the per-arena addonCode.
  const { addons, loading: addonsLoading } = useArenaAddons();
  /* Owner-side broker queues (a handed-over draft, a proposed
     commission rate). Skipped for brokers, who are the other end of
     both flows. Drives the count pill on the permanent drafts link and
     the appearance of the fee-decisions link. */
  const { counts: brokerInbox } = useBrokerInbox({
    enabled: Boolean(accountType) && accountType !== 'broker',
  });

  /* The nav is only safe to draw once BOTH the account type and the
     add-on entitlements have resolved. On a hard refresh both start
     empty, and rendering optimistically in the meantime flashed links
     the account isn't allowed to open (a supplier seeing the projects
     inbox, a broker seeing the escrow wallet) before they were
     filtered away a tick later. Nothing renders from a guess now —
     the nav is replaced by a skeleton of the same shape until the
     real answer arrives. */
  const navReady = !loading && !addonsLoading && Boolean(accountType);
  /* Kept separate from navReady so a FAILED /me (which resolves with
     user === null) doesn't shimmer forever. While either request is
     in flight we show the skeleton; once both have settled without an
     account type we render an empty nav and let RequireAuth deal with
     the session. Either way no link is drawn from a guess. */
  const navLoading = loading || addonsLoading;

  /* Counts painted onto permanent links. Zero means no pill at all —
     see the `item.badge > 0` guard where the links render. */
  const NAV_BADGES = {
    '/dashboard/drafts': brokerInbox.drafts,
  };

  // Filter items by role. Empty until navReady so a partially-known
  // user can never widen the menu.
  const items = navReady
    ? NAV_ITEMS.filter((it) => it.accountTypes.includes(accountType)).map((it) =>
        NAV_BADGES[it.to] ? { ...it, badge: NAV_BADGES[it.to] } : it
      )
    : [];

  // Partnership offers live only in the solidarity arena, which is
  // paywalled — surface the "My partnerships" link only to users who
  // own the solidarity_addon. Slotted right after "Applications" so
  // the two marketplace inboxes sit together.
  // navReady guard matters: without it, an add-on response arriving
  // before the user response would splice this into the empty list
  // and render it as the only link in the nav.
  if (navReady && addons?.solidarity_addon) {
    const at = items.findIndex((it) => it.to === '/dashboard/applications');
    const partnershipsItem = {
      to: '/dashboard/partnerships',
      labelKey: 'dashboard.sidebar.items.partnerships',
      icon: Handshake,
    };
    items.splice(at >= 0 ? at + 1 : items.length, 0, partnershipsItem);
  }

  /* Fee decisions stay a pure inbox item — it appears when a broker
     proposes a rate and disappears once decided. Unlike the drafts
     link there's nothing to look at between times: an empty
     fee-decisions page can't be acted on, and every route into it
     comes from the broker, never from the owner going looking. */
  if (navReady && brokerInbox.fees > 0) {
    items.push({
      to: '/dashboard/fee-decisions',
      labelKey: 'broker.owner.fees.nav',
      icon: Percent,
      badge: brokerInbox.fees,
    });
  }

  const soonItems = navReady
    ? SOON_ITEMS.filter((it) => it.accountTypes.includes(accountType))
    : [];

  /* رصد is for businesses looking for work. Individuals post a
     project and leave — they're on the free tier and can't subscribe
     to the add-on, so the whole group is hidden from them rather
     than shown as an upsell they can't act on. canUseRasd is the
     same check RequireRasdAccount runs on the routes. */
  const showRasd = navReady && canUseRasd(accountType);

  // "+ مشروع جديد" CTA — hidden when the account type isn't allowed
  // to post in any arena (engineering offices, suppliers, financiers).
  // Per screenshot 2026-05-12 153348:
  //   individual    → posts in الخاصة (عهد)
  //   entrepreneur  → posts in التضامن
  //   developer     → posts in أرينا and إسناد
  //   engineering   → no posting privileges
  //   supplier      → no posting privileges
  // canPostAnyArena() drives this so the matrix stays in one place.
  // Gated on !loading so the button doesn't flash for ineligible
  // accounts (canPostAnyArena returns true while accountType is
  // still resolving — we wait for the real answer).
  const showCreateCta = navReady && canPostAnyArena(accountType);

  // Suppliers don't get the projects flow in V5 — hide the "+
  // مشروع جديد" CTA. They CAN still browse arenas they're allowed
  // to view (public / نمو), so the sidebar arena links handle their
  // visibility individually via canViewArena.
  const isSupplier = accountType === 'supplier';

  // Arena browse links, gated by the V5 viewableBy matrix
  // (screenshot: تظهر لمن). Hidden during user load to avoid
  // a flash of links the user can't access. إسناد further requires
  // the paid upgrade — see canViewArena.
  const arenaLinks = navReady
    ? ARENAS.filter((a) => canViewArena(a.value, accountType, addons))
    : [];
  // Split into the sidebar's three groups — see ARENA_GROUPS.
  const productArenas = arenaLinks.filter((a) => ARENA_GROUPS[a.value] === 'products');
  const arenaGroup = arenaLinks.filter((a) => ARENA_GROUPS[a.value] === 'arenas');
  const projectArenas = arenaLinks.filter((a) => ARENA_GROUPS[a.value] === 'projects');

  // The «مفعّل» pill on رصد. A display hint only — /rasd is gated
  // backend-side (see useRasdEnrollment).
  const { enrolled: rasdEnrolled } = useRasdEnrollment();
  const inRasd = pathname === '/rasd' || pathname.startsWith('/rasd/');
  /* رصد's pages sit in a collapsible list: open by default while
     inside /rasd (and re-opened on entering it), toggled freely by
     the chevron row from anywhere else. */
  const [rasdOpen, setRasdOpen] = useState(inRasd);
  useEffect(() => {
    if (inRasd) setRasdOpen(true);
  }, [inRasd]);

  /* Every section folds from its heading. All start open; what the
     user collapses is remembered per browser (a convenience only —
     storage may be unavailable). Navigating into a page re-opens the
     section that holds it, so the current link is never hidden. */
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(NAV_COLLAPSED_KEY)) || {};
    } catch {
      return {};
    }
  });
  const saveCollapsed = (next) => {
    try {
      localStorage.setItem(NAV_COLLAPSED_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    return next;
  };
  const toggleGroup = (id) =>
    setCollapsed((prev) => saveCollapsed({ ...prev, [id]: !prev[id] }));
  const isGroupOpen = (id) => !collapsed[id];

  const matches = (to, end) => (end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`));
  const arenaActive = (list) => list.some((a) => matches(`/projects/${a.value}`));
  const activeGroup = !navReady
    ? null
    : items.some((it) => matches(it.to, it.end))
      ? 'navigation'
      : arenaActive(productArenas)
        ? 'products'
        : arenaActive(arenaGroup)
          ? 'arenas'
          : arenaActive(projectArenas)
            ? 'projects'
            : soonItems.some((it) => matches(it.to))
              ? 'soon'
              : null;
  useEffect(() => {
    if (activeGroup) {
      setCollapsed((prev) =>
        prev[activeGroup] ? saveCollapsed({ ...prev, [activeGroup]: false }) : prev
      );
    }
  }, [pathname, activeGroup]);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate('/login');
    }
  };

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 lg:hidden"
          style={{
            background: 'rgba(15,17,41,0.45)',
            backdropFilter: 'blur(2px)',
          }}
        />
      )}

      <aside
        className={`taahud-sidebar ${open ? 'is-open' : ''}`}
      >
        <div className="h-full flex flex-col">
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 h-[96px] flex-shrink-0"
            style={{ borderBottom: '1px solid #efece4' }}
          >
            <button
              onClick={() => {
                navigate('/');
                onClose?.();
              }}
              className="bg-transparent border-0 p-0 cursor-pointer"
              aria-label={t('nav.backHome')}
            >
              <Logo height={68} />
            </button>

            {/* Mobile close */}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('nav.closeMenu')}
              className="lg:hidden flex items-center justify-center"
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-ink-soft)',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Primary CTA */}
          {showCreateCta && (
            <div
              className="px-4 py-5"
              style={{ borderBottom: '1px solid #efece4' }}
            >
              <button
                onClick={() => {
                  navigate('/projects/new');
                  onClose?.();
                }}
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-[10px] text-white font-semibold transition-all"
                style={{
                  fontSize: 13.5,
                  background: '#136d4a',
                  border: '1px solid #136d4a',
                  cursor: 'pointer',
                  boxShadow: '0 6px 14px rgba(19,109,74,0.22)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#0d5538';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#136d4a';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <UploadCloud size={15} strokeWidth={2.2} />
                {t('dashboard.sidebar.newProject')}
              </button>
            </div>
          )}

          {/* Nav links */}
          <nav className="flex-1 overflow-y-auto px-3 py-5">
            {/* Admin shortcut — pinned at the top of the nav so
                staff can flip back into the admin console with one
                click. Only rendered for users whose persisted roles
                snapshot contains admin or super-admin. The banner
                style (vs. a regular nav link) is intentional: this
                is a context switch, not just another sub-page. */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  navigate('/admin');
                  onClose?.();
                }}
                className="w-full text-start flex items-center gap-2.5 mb-4"
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  background: 'rgba(44,47,124,0.08)',
                  border: '1px solid rgba(44,47,124,0.22)',
                  color: 'var(--accent-primary)',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: 'inherit',
                  transition: 'background 0.18s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(44,47,124,0.14)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(44,47,124,0.08)')}
              >
                <ShieldCheck size={16} strokeWidth={2} />
                <span className="flex-1 truncate">
                  {t('admin.sidebar.items.overview')}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    padding: '2px 6px',
                    borderRadius: 999,
                    background: 'var(--accent-primary)',
                    color: 'white',
                  }}
                >
                  {t('admin.role.admin')}
                </span>
              </button>
            )}

            {/* Placeholder while the account type / add-ons resolve.
                Same rhythm as the real list so the sidebar doesn't
                jump when the links land. */}
            {navLoading && (
              <div className="px-3 flex flex-col gap-2" aria-hidden="true">
                <div
                  className="shimmer"
                  style={{ height: 9, width: 72, borderRadius: 5, marginBottom: 6 }}
                />
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="shimmer"
                    style={{ height: 34, width: '100%', borderRadius: 10 }}
                  />
                ))}
              </div>
            )}

            {navReady && items.length > 0 && (
              <NavGroup
                id="navigation"
                first
                title={t('dashboard.sidebar.navigation')}
                open={isGroupOpen('navigation')}
                onToggle={toggleGroup}
              >
              {items.map((item) => (
                <li key={item.to} className="list-none">
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `nav-link${isActive ? ' nav-link-active' : ''}`
                    }
                  >
                    <item.icon size={17} strokeWidth={1.75} />
                    <span className="flex-1 truncate">{t(item.labelKey)}</span>
                    {item.badge > 0 && (
                      <span className="nav-badge">{item.badge}</span>
                    )}
                  </NavLink>
                </li>
              ))}
              </NavGroup>
            )}

            {/* رصد — on its own right under the main links, outside any
                section. A collapsible row; its overview / projects /
                companies links fold under it. */}
            {showRasd && (
              <ul className="m-0 p-0 mt-2 flex flex-col gap-0.5">
                <li className="list-none">
                  <button
                    type="button"
                    onClick={() => setRasdOpen((v) => !v)}
                    aria-expanded={rasdOpen}
                    aria-controls="nav-rasd-list"
                    className={`nav-link w-full text-start${inRasd ? ' nav-link-active' : ''}`}
                  >
                    <img src={rasdLogo} alt="" className="nav-logo" />
                    <span className="flex-1 truncate">{t('dashboard.sidebar.rasd')}</span>
                    {rasdEnrolled && (
                      <span className="active-pill">{t('dashboard.sidebar.active')}</span>
                    )}
                    <ChevronDown
                      size={15}
                      strokeWidth={2}
                      className={`nav-chevron${rasdOpen ? ' is-open' : ''}`}
                    />
                  </button>
                  {rasdOpen && (
                    <ul id="nav-rasd-list" className="m-0 p-0 mt-0.5 flex flex-col gap-0.5">
                      {RASD_ITEMS.map((item) => (
                        <li key={item.to} className="list-none">
                          <NavLink
                            to={item.to}
                            end={item.end}
                            onClick={onClose}
                            className={({ isActive }) =>
                              `nav-link nav-sublink${isActive ? ' nav-sublink-active' : ''}`
                            }
                          >
                            <item.icon size={15} strokeWidth={1.75} />
                            <span className="flex-1 truncate">{t(item.labelKey)}</span>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              </ul>
            )}

            {/* المنتجات — التضامن and other products sold on their own
                subscription (رصد sits alone under the main links). */}
            {productArenas.length > 0 && (
              <NavGroup
                id="products"
                title={t('dashboard.sidebar.products')}
                open={isGroupOpen('products')}
                onToggle={toggleGroup}
              >
                  {productArenas.map((a) => (
                    <ArenaLink key={a.value} arena={a} t={t} onClose={onClose} />
                  ))}
              </NavGroup>
            )}

            {/* الساحات — ساحة إسناد, the add-on arena for large and
                financed projects. */}
            {arenaGroup.length > 0 && (
              <NavGroup
                id="arenas"
                title={t('dashboard.sidebar.arenas')}
                open={isGroupOpen('arenas')}
                onToggle={toggleGroup}
              >
                  {arenaGroup.map((a) => (
                    <ArenaLink key={a.value} arena={a} t={t} onClose={onClose} />
                  ))}
              </NavGroup>
            )}

            {/* المشاريع — the project listings that come with a plan
                (تعاهد، أرينا), each per the V5 viewableBy matrix. */}
            {projectArenas.length > 0 && (
              <NavGroup
                id="projects"
                title={t('dashboard.sidebar.projects')}
                open={isGroupOpen('projects')}
                onToggle={toggleGroup}
              >
                  {projectArenas.map((a) => (
                    <ArenaLink key={a.value} arena={a} t={t} onClose={onClose} />
                  ))}
              </NavGroup>
            )}

            {/* Coming-soon group. Pages exist (each shows a friendly
                placeholder) but the feature itself is not live yet. */}
            {soonItems.length > 0 && (
              <NavGroup
                id="soon"
                title={t('dashboard.sidebar.soon')}
                open={isGroupOpen('soon')}
                onToggle={toggleGroup}
              >
                  {soonItems.map((item) => (
                    <li key={item.to} className="list-none">
                      <NavLink
                        to={item.to}
                        onClick={onClose}
                        // Pass `from` state so off-dashboard pages
                        // (currently just /store) know to send the
                        // user back here via navigate(-1) instead
                        // of falling through to /.
                        state={
                          item.to.startsWith('/dashboard')
                            ? undefined
                            : { from: '/dashboard' }
                        }
                        className={({ isActive }) =>
                          `nav-link${isActive ? ' nav-link-active' : ''}`
                        }
                      >
                        <item.icon size={17} strokeWidth={1.75} />
                        <span className="flex-1 truncate">{t(item.labelKey)}</span>
                        <span className="soon-pill">{t('dashboard.sidebar.soon')}</span>
                      </NavLink>
                    </li>
                  ))}
              </NavGroup>
            )}
          </nav>

          {/* Footer / logout */}
          <div
            className="px-3 py-4 flex-shrink-0"
            style={{ borderTop: '1px solid var(--border-soft)' }}
          >
            <button
              onClick={handleLogout}
              className="nav-link w-full text-start"
              style={{ color: 'var(--accent-danger)' }}
            >
              <LogOut size={17} strokeWidth={1.75} />
              <span>{t('dashboard.sidebar.logout')}</span>
            </button>
            <div
              className="px-3 pt-3 mt-2 flex flex-wrap gap-x-3 gap-y-1"
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                borderTop: '1px dashed var(--border-default)',
              }}
            >
              {[
                { key: 'terms', to: '/terms' },
                { key: 'privacy', to: '/privacy' },
                { key: 'refund', to: '/refund-policy' },
                { key: 'cookies', to: '/cookies-policy' },
              ].map((l) => (
                <button
                  key={l.key}
                  type="button"
                  onClick={() => {
                    navigate(l.to);
                    onClose?.();
                  }}
                  className="bg-transparent border-0 p-0 cursor-pointer"
                  style={{
                    fontSize: 11,
                    color: 'var(--text-muted)',
                    fontFamily: 'inherit',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                >
                  {t(`legal.nav.${l.key}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Component-scoped styles. Two important pieces:
            1. Below lg: the sidebar is fixed-positioned and slides
               in/out via translateX. Default position is off-screen.
            2. At lg and above: it's a normal static element in the
               flex layout — no transform, no fixed positioning.
            Putting the transform in a media query (instead of an
            inline style) lets the desktop rule actually apply. */}
        <style>{`
          .taahud-sidebar {
            width: 268px;
            background: var(--bg-surface);
            border-inline-end: 1px solid var(--border-default);
            display: flex;
            flex-direction: column;
          }

          @media (max-width: 1023px) {
            .taahud-sidebar {
              position: fixed;
              top: 0;
              bottom: 0;
              inset-inline-start: 0;
              z-index: 50;
              transform: translateX(100%);
              transition: transform 0.25s ease;
            }
            .taahud-sidebar.is-open {
              transform: translateX(0);
            }
          }

          @media (min-width: 1024px) {
            .taahud-sidebar {
              position: fixed;
              top: 0;
              bottom: 0;
              inset-inline-start: 0;
              z-index: 30;
            }
          }

          .nav-link {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 10px 14px;
            border-radius: 10px;
            font-size: 13.5px;
            font-weight: 500;
            color: var(--text-ink-soft);
            background: transparent;
            border: none;
            cursor: pointer;
            transition: all 0.15s ease;
            text-decoration: none;
            font-family: inherit;
          }
          .nav-link:hover {
            background: var(--bg-canvas);
            color: var(--accent-primary);
          }
          .nav-link-active {
            background: rgba(44,47,124,0.08);
            color: var(--accent-primary);
            font-weight: 600;
          }
          .nav-link-active:hover {
            background: rgba(44,47,124,0.10);
          }

          /* Unread-style count on an inbox link (broker drafts, fee
             decisions). Uses the brand accent rather than a danger
             red — these are things to do, not problems. */
          .nav-badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 20px;
            height: 20px;
            padding: 0 6px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            color: #ffffff;
            background: var(--accent-primary);
            flex-shrink: 0;
          }

          /* Group heading — the gold small-caps label over each
             section (التنقّل، المنتجات، الساحات، المشاريع، قريباً). */
          .nav-group {
            display: flex;
            align-items: center;
            gap: 6px;
            width: 100%;
            padding: 4px 12px;
            margin: 20px 0 4px;
            font-size: 12px;
            font-weight: 700;
            font-family: inherit;
            text-align: start;
            color: #b08a3e;
            background: transparent;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            transition: background 0.15s ease;
          }
          .nav-group:hover {
            background: var(--bg-canvas);
          }
          .nav-group .nav-chevron {
            color: #b08a3e;
          }
          .nav-group-first {
            margin-top: 0;
          }

          /* Product logo in place of an icon (رصد). */
          .nav-logo {
            width: 26px;
            height: 18px;
            object-fit: contain;
            flex-shrink: 0;
          }

          /* Disclosure chevron on a collapsible nav row (رصد). */
          .nav-chevron {
            flex-shrink: 0;
            color: var(--text-muted);
            transition: transform 0.18s ease;
          }
          .nav-chevron.is-open {
            transform: rotate(180deg);
          }

          /* رصد's pages, in its collapsible list. */
          .nav-sublink {
            padding: 7px 14px;
            padding-inline-start: 40px;
            font-size: 12.5px;
          }
          .nav-sublink-active {
            color: var(--accent-primary);
            font-weight: 600;
          }

          /* «مفعّل» — the user holds this product. */
          .active-pill {
            display: inline-flex;
            align-items: center;
            padding: 2px 9px;
            border-radius: 999px;
            font-size: 10.5px;
            font-weight: 700;
            color: #8a6a1f;
            background: rgba(184,134,42,0.14);
            flex-shrink: 0;
          }

          .soon-pill {
            display: inline-flex;
            align-items: center;
            padding: 2px 7px;
            border-radius: 999px;
            font-size: 9.5px;
            font-weight: 700;
            letter-spacing: 0.04em;
            color: #b8862a;
            background: rgba(184,134,42,0.12);
            border: 1px solid rgba(184,134,42,0.22);
            flex-shrink: 0;
          }
        `}</style>
      </aside>
    </>
  );
}

/* One collapsible sidebar section: the gold heading is the toggle,
   the links fold beneath it. */
function NavGroup({ id, title, first, open, onToggle, children }) {
  const listId = `nav-group-${id}`;
  return (
    <>
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={open}
        aria-controls={listId}
        className={`nav-group${first ? ' nav-group-first' : ''}`}
      >
        <span className="flex-1 truncate">{title}</span>
        <ChevronDown
          size={14}
          strokeWidth={2.2}
          className={`nav-chevron${open ? ' is-open' : ''}`}
        />
      </button>
      {open && (
        <ul id={listId} className="m-0 p-0 flex flex-col gap-0.5">
          {children}
        </ul>
      )}
    </>
  );
}

/* One arena's browse link. Icons take the link's own ink color, like
   every other nav link. */
function ArenaLink({ arena, t, onClose }) {
  const ArenaIcon = ARENA_ICONS[arena.value];
  return (
    <li className="list-none">
      <NavLink
        to={`/projects/${arena.value}`}
        onClick={onClose}
        className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}
      >
        {ArenaIcon ? (
          <ArenaIcon size={17} strokeWidth={1.75} style={{ flexShrink: 0 }} />
        ) : (
          <span
            className="rounded-full flex-shrink-0"
            style={{
              width: 9,
              height: 9,
              background: arena.color,
              marginInlineStart: 4,
              marginInlineEnd: 4,
            }}
          />
        )}
        <span className="flex-1 truncate">
          {t(ARENA_LABEL_KEYS[arena.value] || `arena.${arena.value}.label`)}
        </span>
      </NavLink>
    </li>
  );
}
