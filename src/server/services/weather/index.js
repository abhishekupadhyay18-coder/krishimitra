import { HttpError } from "../../utils/httpError.js";
import { openMeteoProvider } from "./openMeteo.provider.js";

const provider = openMeteoProvider; // swap here to use another provider
const UNAVAILABLE = "Weather information is currently unavailable.";

function makeCache(ttlMs) {
  const store = new Map();
  return {
    get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      if (entry.expires < Date.now()) {
        store.delete(key);
        return null;
      }
      return entry.value;
    },
    set(key, value) {
      if (store.size > 500) store.clear();
      store.set(key, { value, expires: Date.now() + ttlMs });
    },
  };
}

const geoCache = makeCache(24 * 60 * 60 * 1000);
const forecastCache = makeCache(15 * 60 * 1000);

/** @param {{state?: string|null, district?: string|null}} location taken from the database, never from the client */
export async function getWeatherFor({ state, district }) {
  if (!state || !district) {
    throw new HttpError(409, "LOCATION_MISSING", UNAVAILABLE, {
      detail: "Add your state and district in Profile to see weather.",
    });
  }
  try {
    const geoKey = `${state}|${district}`.toLowerCase();
    let place = geoCache.get(geoKey);
    if (!place) {
      place = await provider.geocode({ state, district });
      if (place) geoCache.set(geoKey, place);
    }
    if (!place) {
      throw new HttpError(503, "WEATHER_LOCATION_NOT_FOUND", UNAVAILABLE, {
        detail: `We could not find ${district} on the weather map.`,
      });
    }

    const forecastKey = `${place.latitude.toFixed(2)},${place.longitude.toFixed(2)}`;
    let forecast = forecastCache.get(forecastKey);
    if (!forecast) {
      forecast = await provider.forecast(place);
      forecastCache.set(forecastKey, forecast);
    }
    return {
      location: { name: place.name, state, district },
      provider: provider.name,
      attribution: provider.attribution,
      fetchedAt: forecast.fetchedAt,
      current: forecast.current,
      daily: forecast.daily,
    };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.error(
      "Weather provider failed:",
      String(err?.message ?? err).slice(0, 200),
    );
    throw new HttpError(503, "WEATHER_UNAVAILABLE", UNAVAILABLE);
  }
}
