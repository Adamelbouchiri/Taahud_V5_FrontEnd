import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Crown, ArrowRight, Headset, Wrench, Hourglass, Sparkles } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { RASD_CTA_ROUTE } from '../../config/rasdConstants';
import { classifyAccessDenial } from '../../services/rasd';

/* ============================================================
 *  RasdAccessNotice — the `rasd.access` middleware's refusal.
 *  ----------------------------------------------------------------
 *  Shown instead of the page whenever a RASD endpoint answers 403.
 *
 *  The BE's `message` is rendered VERBATIM and is never mapped onto
 *  copy of our own. Since v1.7 a RASD 403 has five causes, and the
 *  message decides the ACTION (classifyAccessDenial):
 *
 *    trial expired   → «اشترك في رصد» — one click from paying
 *    no RASD account → learn about the product
 *    not entitled    → contact support
 *    suspended       → contact support
 *    kill switch off → maintenance; nothing to click
 *
 *  Collapsing them into one CTA sends a suspended account to a
 *  checkout and an expired trial to support.
 *
 *  `message` may be null when the failure never reached the gate
 *  (offline, 500). The dictionary fallback covers that and only
 *  that — it is never used to paraphrase a message we DID receive.
 * ============================================================ */

const SUPPORT_ROUTE = '/contact';

const KINDS = {
  trial_expired: { icon: Hourglass, cta: 'subscribe', ctaIcon: Crown, to: RASD_CTA_ROUTE },
  no_account: { icon: Lock, cta: 'learnMore', ctaIcon: Sparkles, to: RASD_CTA_ROUTE },
  inactive: { icon: Lock, cta: 'support', ctaIcon: Headset, to: SUPPORT_ROUTE },
  suspended: { icon: Lock, cta: 'support', ctaIcon: Headset, to: SUPPORT_ROUTE },
  disabled: { icon: Wrench, cta: null, title: 'maintenanceTitle' },
  unknown: { icon: Lock, cta: 'cta', ctaIcon: Crown, to: RASD_CTA_ROUTE },
};

export default function RasdAccessNotice({ message, onBack }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const kind = KINDS[classifyAccessDenial(message)] || KINDS.unknown;
  const Icon = kind.icon;
  const CtaIcon = kind.ctaIcon;

  return (
    <div className="max-w-md mx-auto py-20 px-6 text-center animate-fade-up">
      <div
        className="mx-auto mb-6 flex items-center justify-center"
        style={{
          width: 72,
          height: 72,
          borderRadius: 18,
          background: 'rgba(44,47,124,0.08)',
          color: 'var(--accent-primary)',
        }}
      >
        <Icon size={30} strokeWidth={1.7} />
      </div>

      <h2
        className="font-display m-0 mb-3"
        style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-ink)' }}
      >
        {t(`rasd.access.${kind.title || 'title'}`)}
      </h2>

      {/* The backend's own words, untouched. */}
      <p
        className="m-0"
        style={{ fontSize: 14, lineHeight: 1.8, color: 'var(--text-muted)' }}
      >
        {message || t('rasd.access.unavailable')}
      </p>

      <div className="flex flex-col sm:flex-row gap-3 justify-center mt-7">
        {kind.cta && (
          <button
            type="button"
            onClick={() => navigate(kind.to)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] text-white font-semibold transition-all"
            style={{
              fontSize: 14,
              background: 'var(--accent-primary)',
              border: '1px solid var(--accent-primary)',
              cursor: 'pointer',
              boxShadow: '0 6px 14px rgba(44,47,124,0.22)',
            }}
          >
            <CtaIcon size={15} strokeWidth={2} />
            {t(`rasd.access.${kind.cta}`)}
          </button>
        )}
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="btn-secondary"
            style={{ width: 'auto' }}
          >
            <ArrowRight size={15} />
            {t('rasd.access.back')}
          </button>
        )}
      </div>
    </div>
  );
}
