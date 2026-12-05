/** Weather condition text in the selected language (falls back to the server's English text). */
export function conditionLabel(t, code, fallback) {
  return code === null || code === undefined ? fallback : t(`weather.code.${code}`, undefined, fallback);
}

/** Extra explanation shown under the "weather unavailable" message. */
export function weatherErrorDetail(err, t, district) {
  if (err?.code === 'WEATHER_LOCATION_NOT_FOUND') return t('weather.locationNotFound', { district: district || '' });
  if (err?.code === 'LOCATION_MISSING') return t('weather.locationMissing');
  return '';
}
