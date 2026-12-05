import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AppShell from '../components/AppShell.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import * as adminApi from '../services/adminApi.js';
import { btnDanger, btnPrimary, btnSecondary, card, errorBox, fieldErrorCls, inputCls, labelCls, linkText } from '../ui.js';

function Row({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-2 border-t border-line py-2 first:border-t-0">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="col-span-2 break-words">{value || '—'}</dd>
    </div>
  );
}

export default function AdminReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const [farmer, setFarmer] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getFarmer(id)
      .then((res) => {
        if (active) setFarmer(res.data.farmer);
      })
      .catch((err) => {
        if (active) setLoadError(tError(err, 'error.loadFailed'));
      });
    return () => {
      active = false;
    };
  }, [id, tError]);

  const act = async (fn) => {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      await fn();
      navigate('/admin', { replace: true });
    } catch (err) {
      setActionError(tError(err));
      setBusy(false);
    }
  };

  const onReject = () => {
    if (reason.trim().length < 5) {
      setReasonError(t('v.reason'));
      return;
    }
    setReasonError('');
    act(() => adminApi.reject(id, reason.trim()));
  };

  return (
    <AppShell title={t('review.title')} subtitle={t('admin.subtitle')}>
      <p className="mb-4"><Link to="/admin" className={linkText}>{t('review.back')}</Link></p>
      {loadError && <p role="alert" className={errorBox}>{loadError}</p>}
      {!loadError && !farmer && <p className="text-ink-soft">{t('common.loading')}</p>}
      {farmer && (
        <div className="space-y-6">
          <section className={card} aria-labelledby="rv-personal">
            <h2 id="rv-personal" className="mb-2 text-lg font-semibold">{t('review.personal')}</h2>
            <dl>
              <Row label={t('field.name')} value={farmer.name} />
              <Row label={t('field.mobile')} value={farmer.mobile} />
              <Row label={t('field.email')} value={farmer.email} />
              <Row label={t('field.state')} value={farmer.state} />
              <Row label={t('field.district')} value={farmer.district} />
            </dl>
          </section>

          <section className={card} aria-labelledby="rv-land">
            <h2 id="rv-land" className="mb-2 text-lg font-semibold">{t('review.land')}</h2>
            <dl>
              <Row label={t('field.landSize')} value={farmer.landSize} />
              <Row label={t('field.village')} value={farmer.profile?.village} />
              <Row label={t('field.farmLocation')} value={farmer.profile?.farmLocation} />
              <Row label={t('field.soilType')} value={farmer.profile?.soilType} />
              <Row label={t('field.irrigation')} value={farmer.profile?.irrigationSource} />
              <Row label={t('field.currentCrop')} value={farmer.profile?.currentCrop} />
            </dl>
          </section>

          <section className={card} aria-labelledby="rv-status">
            <h2 id="rv-status" className="mb-2 text-lg font-semibold">
              {t('review.statusTitle', { status: t(`approval.${farmer.applicationState}`) })}
            </h2>
            {farmer.history.length === 0 ? (
              <p>{t('review.notSubmitted')}</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {farmer.history.map((h) => (
                  <li key={`${h.submittedAt}-${h.status}`}>
                    {fmt.dateTime(h.submittedAt)} — {t(`approval.${h.status}`)}
                    {h.reason ? ` (${h.reason})` : ''}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {actionError && <p role="alert" className={errorBox}>{actionError}</p>}

          {farmer.applicationState === 'PENDING' && (
            <section className={card}>
              {!showReject ? (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button type="button" disabled={busy} onClick={() => act(() => adminApi.approve(id))} className={btnPrimary}>
                    {busy ? t('common.pleaseWait') : t('review.approve')}
                  </button>
                  <button type="button" disabled={busy} onClick={() => setShowReject(true)} className={btnSecondary}>
                    {t('review.reject')}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="reject-reason" className={labelCls}>{t('review.reasonLabel')}</label>
                    <textarea
                      id="reject-reason"
                      rows={3}
                      maxLength={500}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      aria-invalid={reasonError ? 'true' : undefined}
                      aria-describedby={reasonError ? 'reject-reason-error' : undefined}
                      className={inputCls}
                    />
                    {reasonError && <p id="reject-reason-error" role="alert" className={fieldErrorCls}>{reasonError}</p>}
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button type="button" disabled={busy} onClick={onReject} className={btnDanger}>
                      {busy ? t('common.pleaseWait') : t('review.confirmReject')}
                    </button>
                    <button type="button" disabled={busy} onClick={() => setShowReject(false)} className={btnSecondary}>
                      {t('common.cancel')}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}
