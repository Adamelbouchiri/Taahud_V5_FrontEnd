import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { admin } from '../../services';
import { useTranslation } from '../../i18n/LanguageContext';
import { Modal } from './AdminUI';

/* ============================================================
 *  RasdTrialGrantModal — POST /admin/rasd/trials (RASD v1.7)
 *  ----------------------------------------------------------------
 *  Full RASD access for N days, no subscription, no invoice. It ends
 *  on its own when trial_ends_at passes.
 *
 *  Things the admin must see before confirming:
 *    - a second grant RESETS to N days from today, it doesn't stack —
 *      so with a live trial the modal says what's being replaced and
 *      the confirm button reads «replace»;
 *    - granting lifts a RASD-account suspension.
 *
 *  422s are shown verbatim: the «member of another account» one names
 *  the alternative (grant it to that account's owner instead).
 * ============================================================ */

export const TRIAL_DEFAULT_DAYS = 7;
export const TRIAL_MAX_DAYS = 90;
const MIN_REASON = 10;

/** «8 December 2026» in the UI language, Gregorian, Latin digits. */
export function formatTrialDate(iso, lang) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(`${lang || 'ar'}-u-ca-gregory-nu-latn`, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function isTrialLive(trial) {
  return !!trial?.trial_ends_at && new Date(trial.trial_ends_at).getTime() > Date.now();
}

export default function RasdTrialGrantModal({ open, onClose, user, currentTrial, onGranted }) {
  const { t, lang } = useTranslation();
  const [days, setDays] = useState(String(TRIAL_DEFAULT_DAYS));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null); // { message, fields: [] }

  useEffect(() => {
    if (open) {
      setDays(String(TRIAL_DEFAULT_DAYS));
      setReason('');
      setError(null);
    }
  }, [open]);

  const daysNum = Number(days);
  const daysOk = Number.isInteger(daysNum) && daysNum >= 1 && daysNum <= TRIAL_MAX_DAYS;
  const reasonLen = reason.trim().length;
  const reasonOk = reasonLen >= MIN_REASON;
  const replacing = isTrialLive(currentTrial);

  const close = () => {
    if (!busy) onClose();
  };

  const submit = async () => {
    if (!daysOk || !reasonOk || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await admin.rasd.trials.grant({
        userId: user.id,
        days: daysNum,
        reason: reason.trim(),
      });
      onGranted(res?.data ?? null, res?.message);
    } catch (err) {
      // Field errors as the BE wrote them, minus the one already used
      // as the top-level message.
      const fields = Object.values(err?.data?.errors || {})
        .flat()
        .filter((m) => m && m !== err.message);
      setError({ message: err.message || t('admin.common.actionError'), fields });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t('admin.users.detail.rasdTrial.title')}
      footer={
        <>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: 'auto', padding: '10px 18px' }}
            onClick={close}
            disabled={busy}
          >
            {t('admin.common.cancel')}
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{ width: 'auto', padding: '10px 18px' }}
            onClick={submit}
            disabled={busy || !daysOk || !reasonOk}
          >
            {busy
              ? '…'
              : replacing
              ? t('admin.users.detail.rasdTrial.replace')
              : t('admin.users.detail.rasdTrial.confirm')}
          </button>
        </>
      }
    >
      <p
        className="m-0 mb-4"
        style={{ fontSize: 13.5, color: 'var(--text-ink-soft)', lineHeight: 1.7 }}
      >
        {t('admin.users.detail.rasdTrial.description')}
      </p>

      {replacing && (
        <div
          className="mb-4 p-3 rounded-[10px] flex gap-2"
          style={{
            background: 'rgba(184,134,42,0.10)',
            border: '1px solid rgba(184,134,42,0.25)',
            color: '#9a701f',
            fontSize: 13,
            lineHeight: 1.6,
          }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            {t('admin.users.detail.rasdTrial.replaceWarning', {
              date: formatTrialDate(currentTrial.trial_ends_at, lang),
              days: daysOk ? daysNum : TRIAL_DEFAULT_DAYS,
            })}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div>
          <label className="field-label">{t('admin.users.detail.rasdTrial.days')}</label>
          <input
            type="number"
            min={1}
            max={TRIAL_MAX_DAYS}
            step={1}
            inputMode="numeric"
            dir="ltr"
            className="field field-no-icon"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            disabled={busy}
          />
          <div
            className="field-hint"
            style={{ color: days && !daysOk ? 'var(--accent-danger)' : undefined }}
          >
            {t('admin.users.detail.rasdTrial.daysHint', { max: TRIAL_MAX_DAYS })}
          </div>
        </div>

        <div>
          <label className="field-label">{t('admin.common.reasonLabel')}</label>
          <textarea
            className="field"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('admin.users.detail.rasdTrial.reasonPlaceholder')}
            disabled={busy}
            style={{ padding: '12px 14px', resize: 'vertical' }}
          />
          <div
            className="field-hint flex justify-between"
            style={{ color: reasonLen > 0 && !reasonOk ? 'var(--accent-danger)' : undefined }}
          >
            <span>{t('admin.users.detail.rasdTrial.reasonHint', { min: MIN_REASON })}</span>
            <span dir="ltr">
              {reasonLen}/{MIN_REASON}
            </span>
          </div>
        </div>

        {error && (
          <div
            className="p-3 rounded-[10px]"
            style={{
              background: 'rgba(185,28,28,0.06)',
              border: '1px solid rgba(185,28,28,0.18)',
              color: 'var(--accent-danger)',
              fontSize: 13,
              lineHeight: 1.6,
            }}
          >
            <div>{error.message}</div>
            {error.fields.length > 0 && (
              <ul className="m-0 mt-1" style={{ paddingInlineStart: 18 }}>
                {error.fields.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
