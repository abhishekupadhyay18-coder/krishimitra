import AppShell from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import { useWeather } from '../hooks/useWeather.js';
import { conditionLabel, weatherErrorDetail } from '../utils/weatherText.js';
import { btnSecondary, card, errorBox } from '../ui.js';

const show = (v, unit = '') => (v === null || v === undefined ? '—' : `${v}${unit}`);

export default function WeatherPage() {
  const { user } = useAuth();
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const { status, data, error, reload } = useWeather();
  const detail = weatherErrorDetail(error, t, user?.district);

  return (
    <AppShell title={t('nav.weather')}>
      <div className="space-y-6">
        {status === 'loading' && <p className="text-ink-soft">{t('common.loading')}</p>}

        {status === 'error' && (
          <div className="space-y-3">
            <p role="alert" className={errorBox}>{tError(error, 'error.WEATHER_UNAVAILABLE')}</p>
            {detail && <p>{detail}</p>}
            <button type="button" onClick={reload} className={btnSecondary}>{t('common.tryAgain')}</button>
          </div>
        )}

        {status === 'ready' && (
          <>
            <section className={card} aria-label={t('weather.title')}>
              <p className="text-sm text-ink-soft">{data.location.name}, {data.location.state}</p>
              <p className="mt-1 text-4xl font-bold">{Math.round(data.current.temperatureC)}°C</p>
              <p className="text-lg">{conditionLabel(t, data.current.weatherCode, data.current.condition)}</p>
              <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <dt className="text-sm text-ink-soft">{t('weather.humidity')}</dt>
                  <dd className="font-medium">{show(data.current.humidityPercent, '%')}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-soft">{t('weather.rainfall')}</dt>
                  <dd className="font-medium">{show(data.current.precipitationMm, ' mm')}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-soft">{t('weather.wind')}</dt>
                  <dd className="font-medium">{show(data.current.windSpeedKmh, ' km/h')}</dd>
                </div>
              </dl>
            </section>

            <section className={card} aria-labelledby="forecast-title">
              <h2 id="forecast-title" className="mb-3 text-lg font-semibold">{t('weather.forecast')}</h2>
              <ul className="divide-y divide-line">
                {data.daily.map((d) => (
                  <li key={d.date} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="font-semibold">{fmt.date(d.date)} · {conditionLabel(t, d.weatherCode, d.condition)}</p>
                    <p>
                      {show(d.tempMinC)}–{show(d.tempMaxC, '°C')} · {t('weather.rain')} {show(d.precipitationMm, ' mm')}
                      {d.precipitationProbabilityPercent !== null && ` (${t('weather.chance', { percent: d.precipitationProbabilityPercent })})`}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <p className="text-sm text-ink-soft">
              {t('weather.updated', { time: fmt.dateTime(data.fetchedAt) })} ·{' '}
              <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">
                {t('weather.attribution')}
              </a>
            </p>
          </>
        )}
      </div>
    </AppShell>
  );
}
