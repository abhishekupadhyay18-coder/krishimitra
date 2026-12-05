import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import * as aiApi from '../../services/aiApi.js';
import { prepareImage } from '../../utils/image.js';
import { btnPrimary, btnSecondary, card, errorBox, inputCls, labelCls, warnBox } from '../../ui.js';

function ListBlock({ title, items }) {
  if (!items?.length) return null;
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function ScanResult({ result, dosageRemoved }) {
  const { t } = useI18n();
  if (!result.isCropImage) {
    return <p role="status" className={warnBox}>{t('scan.notCrop')}</p>;
  }
  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-ink-soft">{t('scan.aiNote')}</p>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-ink-soft">{t('scan.crop')}</dt>
          <dd className="font-medium">{result.crop || t('scan.couldNotTell')}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">{t('scan.possibleIssue')}</dt>
          <dd className="font-medium">{result.possibleIssue || t('scan.couldNotTellPhoto')}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">{t('scan.confidence')}</dt>
          <dd className="font-medium">{t(`scan.${result.confidence}`)}</dd>
          <dd className="text-xs text-ink-soft">{t('scan.confidenceNote')}</dd>
        </div>
      </dl>
      <ListBlock title={t('scan.symptoms')} items={result.symptoms} />
      <ListBlock title={t('scan.observations')} items={result.observations} />
      <ListBlock title={t('scan.nextSteps')} items={result.recommendedNextSteps} />
      <ListBlock title={t('scan.warnings')} items={result.warningSigns} />
      {dosageRemoved && <p className="text-sm">{t('scan.dosageRemoved')}</p>}
      <p className="text-sm">{t('scan.expertHelp')}</p>
    </div>
  );
}

export default function CropScanPanel() {
  const { t, tError, language } = useI18n();
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [cropName, setCropName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scan, setScan] = useState(null);
  const inputRef = useRef(null);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const onPick = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setFile(picked);
    setPreviewUrl(URL.createObjectURL(picked));
    setScan(null);
    setError('');
  };

  const onScan = async () => {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    setScan(null);
    try {
      const blob = await prepareImage(file);
      const form = new FormData();
      form.append('image', blob, 'crop.jpg');
      form.append('language', language);
      if (cropName.trim()) form.append('cropName', cropName.trim());
      const res = await aiApi.cropScan(form);
      setScan({ result: res.data.result, dosageRemoved: res.data.dosageRemoved });
    } catch (err) {
      setError(tError(err, 'error.AI_UNAVAILABLE'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">{t('scan.privacy')}</p>

      <section className={`${card} space-y-4`}>
        <input ref={inputRef} type="file" accept="image/*" onChange={onPick} className="sr-only" tabIndex={-1} aria-hidden="true" />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={btnSecondary}>
          <Camera size={18} aria-hidden="true" />
          {file ? t('scan.chooseAnother') : t('scan.choose')}
        </button>

        {previewUrl && (
          <img src={previewUrl} alt={t('scan.preview')} className="max-h-72 w-full rounded-lg border border-line object-contain sm:w-auto" />
        )}

        <div>
          <label htmlFor="crop-name" className={labelCls}>{t('scan.cropName')}</label>
          <input id="crop-name" maxLength={50} value={cropName} onChange={(e) => setCropName(e.target.value)} className={inputCls} />
        </div>

        <button type="button" onClick={onScan} disabled={!file || busy} className={btnPrimary}>
          {busy ? t('scan.scanning') : t('scan.button')}
        </button>
      </section>

      {error && <p role="alert" className={errorBox}>{error}</p>}
      {scan && (
        <section className={card} aria-label={t('scan.resultTitle')}>
          <h2 className="mb-3 text-lg font-semibold">{t('scan.resultTitle')}</h2>
          <ScanResult result={scan.result} dosageRemoved={scan.dosageRemoved} />
        </section>
      )}
    </div>
  );
}
