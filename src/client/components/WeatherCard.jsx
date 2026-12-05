import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import { useWeather } from '../hooks/useWeather.js';
import { conditionLabel, weatherErrorDetail } from '../utils/weatherText.js';
import { card, linkText } from '../ui.js';

export default function WeatherCard() {
  const { user } = useAuth();
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const { status, data, error } = useWeather();

  return (
    <section className={card}>
      <h2 className="mb-3 text-lg font-semibold">{t('weather.title')}</h2>
      {status === 'loading' && <p className="text-ink-soft">{t('common.loading')}</p>}
      {status === 'error' && (
        <div>
          <p>{tError(error, 'error.WEATHER_UNAVAILABLE')}</p>
          <p className="text-sm text-ink-soft">{weatherErrorDetail(error, t, user?.district)}</p>
        </div>
      )}
      {status === 'ready' && (
        <div className="space-y-3">
          <p className="text-sm text-ink-soft">{data.location.name}, {data.location.state}</p>
          <p className="text-3xl font-bold">
            {Math.round(data.current.temperatureC)}°C{' '}
            <span className="text-lg font-medium">{conditionLabel(t, data.current.weatherCode, data.current.condition)}</span>
          </p>
          <p>{t('weather.humidity')}: {data.current.humidityPercent ?? '—'}%</p>
          <ul className="grid grid-cols-1 gap-2 text-sm min-[420px]:grid-cols-3">
            {data.daily.slice(1, 4).map((d) => (
              <li key={d.date} className="rounded-lg border border-line p-2">
                <p className="font-semibold">{fmt.date(d.date)}</p>
                <p>{conditionLabel(t, d.weatherCode, d.condition)}</p>
                <p>{d.tempMinC ?? '—'}–{d.tempMaxC ?? '—'}°C</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3">
        <Link to="/app/weather" className={linkText}>{t('weather.view')}</Link>
      </p>
    </section>
  );
}
