/* ============================================================
 *  RASD (رصد) CONSTANTS — the market-intelligence add-on.
 *  ----------------------------------------------------------------
 *  Mirrors RASD_API_1.md §5. The `value` strings are the BE enum
 *  values — they're what filters send and what responses key on.
 *  Never translate a value, only its label.
 *
 *  Every RASD response ships an Arabic `*_label` beside each value.
 *  We still translate from the VALUE through our own dictionaries:
 *  the platform ships four languages and RASD sends one. The API
 *  label is the fallback when we have no key (and the only source
 *  for free-form text like a city name or an open role's `note`).
 *
 *  This is the opposite direction from the mapping the doc warns
 *  about — we never derive a value from a label, so an edited
 *  Arabic label can't drift a filter.
 * ============================================================ */

/* ---------- Stage — roughly chronological ----------
   Ordered as the project moves, not alphabetically, so a filter
   dropdown and a pipeline view both read correctly. `tendering`
   and `awarded` are the two that matter commercially. */
export const RASD_STAGES = [
  'detected',
  'announced',
  'planning',
  'design',
  'tendering',
  'awarded',
  'under_construction',
  'on_hold',
  'completed',
  'unknown',
];

export const RASD_STAGE_TONE = {
  detected: 'muted',
  announced: 'default',
  planning: 'default',
  design: 'default',
  tendering: 'primary',
  awarded: 'success',
  under_construction: 'primary',
  on_hold: 'warning',
  completed: 'muted',
  unknown: 'muted',
};

/* ---------- Sector ---------- */
export const RASD_SECTORS = [
  'residential',
  'commercial',
  'hospitality',
  'healthcare',
  'education',
  'infrastructure',
  'industrial',
  'mixed_use',
  'other',
];

/* ---------- Party role ----------
   Used three ways: the `parties` on a project (who is already in),
   its `open_roles` (where you can get in), and the `role` filter on
   the company directory.

   `auditor` (v1.2) is the statutory auditor — 680 party rows, second
   only to owner and consultant, and never a buyer for a contractor or
   a supplier. It stays in the directory filter for whoever looks for
   one specifically, but a project's roster folds it away behind
   «show all parties» (RASD_COLLAPSED_ROLES). */
export const RASD_PARTY_ROLES = [
  'owner',
  'developer',
  'main_contractor',
  'subcontractor',
  'consultant',
  'engineering_office',
  'supplier',
  'auditor',
  'other',
];

export const RASD_COLLAPSED_ROLES = ['auditor'];

/* ---------- Company category ----------
   Only three of these were populated before v1.2; all seven are now.
   `unclassified` is mostly audit firms awaiting a later pass — it's
   rendered as «unclassified», never hidden. */
export const RASD_COMPANY_CATEGORIES = [
  'owner_client',
  'developer',
  'general_contractor',
  'specialist_contractor',
  'consultant',
  'materials_supplier',
  'unclassified',
];

/* ---------- Confidence ----------
   `needs_verification` is the default for every collected record, so
   most rows carry it. It means "not yet confirmed", NOT "probably
   wrong" — hence a neutral tone rather than a warning.

   `medium` is the exception worth surfacing: in today's dataset it
   marks exactly the rows whose open roles were INFERRED, and it
   travels with the disclaimer in `notes`. See OpenRolesPanel. */
export const RASD_CONFIDENCE = ['high', 'medium', 'needs_verification'];

export const RASD_CONFIDENCE_TONE = {
  high: 'success',
  medium: 'warning',
  needs_verification: 'default',
};

/* ---------- Contact role category ----------
   `role_category` on a company's contacts (v1.2). May be null — the
   source doesn't classify everyone — and a null row is shown as
   «unclassified», never dropped. */
export const RASD_CONTACT_ROLES = [
  'decision_maker',
  'procurement',
  'business_dev',
  'project_lead',
  'other',
];

/* ---------- Company size (admin, v1.4) ----------
   Headcount bands. The values start with digits, so they're keys in
   the dictionary as strings — `rasd.size.201_500`, never a number. */
export const RASD_COMPANY_SIZES = ['under_50', '51_200', '201_500', 'over_500'];

/* ---------- Record status (admin) ---------- */
export const RASD_RECORD_STATUSES = ['published', 'draft'];

/* ---------- Approved cities (admin writes) ----------
   Mirrors config('rasd.cities') on the BE. Writes and the admin
   `city` filter are validated against exactly this list (422 «المدينة
   المحددة ليست من القائمة المعتمدة.» otherwise), so the admin forms
   offer it as a closed select. The subscriber pages keep deriving
   their city filter from /rasd/summary instead — see useRasdSummary. */
export const RASD_CITIES = [
  'الرياض', 'جدة', 'الدمام', 'الخبر', 'الظهران', 'مكة المكرمة', 'المدينة المنورة',
  'الطائف', 'تبوك', 'أبها', 'جيزان', 'نجران', 'حائل', 'بريدة', 'الجبيل', 'ينبع',
  'الأحساء', 'القطيف', 'نيوم', 'أخرى', 'الدرعية', 'أملج', 'ضباء',
  'خميس مشيط', 'ضمد', 'الوجه', 'صامطة', 'صبيا', 'الخرج',
  'الباحة', 'رابغ', 'سكاكا', 'بلجرشي', 'صفوى', 'الخفجي',
  'مدينة الملك عبدالله الاقتصادية', 'السودة', 'مدينة مسك', 'عنيزة', 'البيضاء',
];

/* ---------- Sort ---------- */
export const RASD_SORTS = ['recent', 'value_desc', 'value_asc'];

/* The BE validates per_page as 1–50. 20 is its default; we ask for
   15 to match the rhythm of the other list pages in the app. */
export const RASD_PER_PAGE = 15;

/* ============================================================
 *  Who the module is for.
 *  ----------------------------------------------------------------
 *  RASD is sold to businesses looking for work: contractors,
 *  engineering offices, suppliers, developers, brokers. Individuals
 *  are on the free tier, post one project of their own and have
 *  nothing to do with a market feed — so the module is hidden from
 *  them entirely rather than shown as an upsell they can't take.
 *
 *  This is a PRESENTATION rule, not a security boundary. The real
 *  entitlement is the `rasd.access` middleware, which resolves the
 *  ACCOUNT OWNER's subscription backend-side. Both the sidebar group
 *  and the /rasd routes read this one function so the two can't
 *  drift into a visible-but-unreachable (or worse, the reverse) pair.
 * ============================================================ */
/* How the platform names رصد in the two places that say whether a
   user already has it: the feature snapshot (/me/features) and the
   plans catalog. Both are read by useRasdEnrollment, which only ever
   decides which BUTTON to draw — the gate itself is backend-side.

   رصد is sold as TWO plans, both granting the same `rasd_access`
   feature and differing only in price and prerequisite:
     rasd_addon           standalone            11,999 / 12 months
     rasd_addon_bundled   on top of a base plan  6,999 / 12 months
   Either one means enrolled, so both are matched. */
export const RASD_FEATURE_CODE = 'rasd_access';
export const RASD_PLAN_CODES = ['rasd_addon', 'rasd_addon_bundled'];

export function isRasdPlan(code) {
  return RASD_PLAN_CODES.includes(code);
}

/* ============================================================
 *  Selling رصد — by conversation, not by checkout.
 *  ----------------------------------------------------------------
 *  رصد isn't bought with a card yet. Every "get رصد" affordance in
 *  the app therefore lands on the same place: the رصد section on the
 *  landing page, whose form puts the lead in front of a human.
 *
 *  Two consequences, and both are the point of this constant:
 *
 *    1. ONE destination. The dashboard banner, the broker workspace,
 *       the 403 screen and the two plan cards all route here, so
 *       switching them to a real checkout later is one edit.
 *    2. When the backend returns a رصد plan it checks out like any
 *       add-on, with "register interest" (this route) beside the
 *       subscribe button. When it doesn't, only this route is offered.
 *       The price always comes from the backend.
 *
 *  The landing page scrolls to `#rasd` on mount and on hash change,
 *  so this works from anywhere in the app.
 * ============================================================ */
export const RASD_CTA_ROUTE = '/#rasd';

export const RASD_ACCOUNT_TYPES = [
  'entrepreneur',
  'engineering',
  'supplier',
  'developer',
  'broker',
];

export function canUseRasd(accountType) {
  return RASD_ACCOUNT_TYPES.includes(accountType);
}

/* ============================================================
 *  Render rules — the ones RASD_API_1.md §7 spells out, kept here
 *  so no page re-derives them (and none of them quietly drifts).
 * ============================================================ */

/**
 * A project mirrored in from Taahud's own arena rather than collected
 * from the market. Internal projects must NEVER show a contact
 * section or a reveal affordance, whatever else is on screen.
 */
export function isInternalProject(project) {
  return project?.is_internal === true;
}

/**
 * The contact block renders for collected projects only. Since v1.6 a
 * project's `contacts` gathers the people at the companies holding a
 * role on it (each row adds `company` / `role` / `role_label`). Shown
 * even when empty — no decision-makers on file is information too.
 */
export function showContactSection(record) {
  return !isInternalProject(record);
}

/**
 * Which of three states one contact channel is in — RASD v1.2 §3–5.
 *
 *   'none'      no number / address exists  → «no direct number», no reveal
 *   'masked'    exists, reveal is locked     → phone_masked + reveal button
 *   'revealed'  exists, reveal is open       → the full value
 *
 * Keyed on `has_phone` / `has_email` for existence and on the
 * payload's `contacts_locked` for reveal (v1.6 — it now reflects the
 * real reveal state on both the project and the company profile),
 * NEVER on whether `phone` is present. `has_*: false` means «we don't
 * have it»; `locked` means «we have it, you haven't opened it» —
 * different message, different action. The value-presence check is
 * a fallback only: an unlocked row with a null value still masks.
 *
 * @param {object} contact
 * @param {'phone'|'email'} kind
 * @param {boolean} [locked]  the payload's `contacts_locked`
 */
export function contactChannel(contact, kind, locked = false) {
  if (!contact?.[`has_${kind}`]) return 'none';
  if (locked) return 'masked';
  return contact[kind] ? 'revealed' : 'masked';
}

/**
 * Whole months from today until a `YYYY-MM-DD` date — negative once
 * it has passed, null when there's no date. `expected_end_at` is the
 * strongest timing signal in the data: eighteen months out a project
 * is still buying, two months out it isn't.
 */
export function monthsUntil(date) {
  if (!date) return null;
  const end = new Date(`${date}T00:00:00`);
  if (Number.isNaN(end.getTime())) return null;
  const now = new Date();
  let months = (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth());
  if (end.getDate() < now.getDate()) months -= 1;
  return months;
}

/* A project with fewer months than this left on its schedule is past
   most of its procurement — the badge drops from «still buying» green
   to a caution tone. */
export const RASD_LATE_STAGE_MONTHS = 6;

/**
 * Whether to draw a progress bar — RASD v1.3. `progress_percent` is an
 * integer 0–100 or null, but 303 «not started» projects carry one
 * (mostly 0), and an empty bar beside «لم يبدأ» is noise. So: only
 * under construction, and only when the number is known. null means
 * UNKNOWN, never zero — no bar rather than a fake empty one.
 */
export function showProgress(project) {
  return (
    project?.stage === 'under_construction' &&
    Number.isFinite(project?.progress_percent)
  );
}

/** progress_percent clamped to 0–100 for drawing. */
export function progressValue(project) {
  return Math.min(100, Math.max(0, Math.round(project?.progress_percent ?? 0)));
}

/**
 * The build phase a percentage roughly corresponds to (RASD v1.3, "why
 * it deserves a prominent place"): 10–30 structure, 40–60 MEP, 70–90
 * finishing, 95+ too late for most supply. The doc's bands have gaps,
 * so each cut sits midway between them. This is what tells a finishing
 * supplier "call now" from "too early".
 */
export function progressPhase(percent) {
  if (percent >= 95) return 'closing';
  if (percent >= 65) return 'finishing';
  if (percent >= 35) return 'mep';
  return 'structure';
}

/**
 * Open roles are the reason someone pays for RASD. Everything that
 * treats a project as an "opportunity" keys off this.
 */
export function hasOpenRoles(project) {
  return (project?.open_roles?.length ?? 0) > 0;
}

/**
 * `note` preserves what the collector actually typed; `role_label`
 * is the enum's normalization of it. Often they differ usefully
 * (مقاول من الباطن / مقاول أنظمة MEP) and often they're identical —
 * rendering both then reads «مقاول رئيسي — مقاول رئيسي».
 *
 * Compares against the API's own Arabic label rather than our
 * translated one: the collector typed Arabic, so that's the only
 * comparison where "identical" means identical.
 */
export function showRoleNote(openRole) {
  const note = (openRole?.note || '').trim();
  if (!note) return false;
  return note !== (openRole?.role_label || '').trim();
}

/* Stages where a project is still live work — the company profile's
   «active» tab and the quick preview's active-projects count. */
export const RASD_ACTIVE_STAGES = [
  'announced',
  'planning',
  'design',
  'tendering',
  'awarded',
  'under_construction',
];

/* The project lifecycle stepper, in order. `detected` sits on the
   first step; `on_hold` and `unknown` are off the path entirely. */
export const RASD_LIFECYCLE = [
  'announced',
  'planning',
  'design',
  'tendering',
  'awarded',
  'under_construction',
  'completed',
];

/* The four stakeholders a project header leads with. A consultant is
   recorded as either `consultant` or `engineering_office`. */
export const RASD_KEY_PARTIES = [
  { key: 'owner', roles: ['owner'] },
  { key: 'developer', roles: ['developer'] },
  { key: 'consultant', roles: ['consultant', 'engineering_office'] },
  { key: 'mainContractor', roles: ['main_contractor'] },
];

/** First party holding any of `roles`, or null. */
export function partyFor(parties, roles) {
  return (parties || []).find((p) => roles.includes(p.role) && p.company) || null;
}

/**
 * Share of the expected schedule already elapsed, 0–100 — null unless
 * both `expected_start_at` and `expected_end_at` are known.
 */
export function scheduleElapsed(project) {
  const s = project?.expected_start_at ? new Date(`${project.expected_start_at}T00:00:00`) : null;
  const e = project?.expected_end_at ? new Date(`${project.expected_end_at}T00:00:00`) : null;
  if (!s || !e || Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) return null;
  const pct = ((Date.now() - s.getTime()) / (e.getTime() - s.getTime())) * 100;
  return Math.round(Math.min(100, Math.max(0, pct)));
}

/**
 * The value column is empty across the whole dataset today
 * (`estimated_value` null on every project). Hide the value tile
 * rather than render a confident zero — and don't promote a value
 * range to a primary filter while this returns false.
 */
export function hasValueData(totals) {
  return Number(totals?.estimated_value_total || 0) > 0;
}
