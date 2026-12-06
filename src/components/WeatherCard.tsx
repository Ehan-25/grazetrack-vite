import { useEffect, useState } from 'react';
import type { FarmProfile } from '@/lib/types';

type WeatherLocation = NonNullable<FarmProfile['location']>;

interface WeatherData {
  current: {
    temperature_2m: number;
    is_day: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    wind_speed_10m_max: number[];
    wind_direction_10m_dominant: number[];
    precipitation_probability_max: number[];
    precipitation_sum: number[];
  };
}

function isWeatherData(value: unknown): value is WeatherData {
  if (!value || typeof value !== 'object') return false;
  const weather = value as Partial<WeatherData>;
  const current = weather.current;
  const daily = weather.daily;
  if (!current || !daily) return false;

  const currentValues = [
    current.temperature_2m,
    current.is_day,
    current.weather_code,
    current.wind_speed_10m,
    current.wind_direction_10m,
  ];
  const dailyArrays = [
    daily.time,
    daily.weather_code,
    daily.temperature_2m_max,
    daily.temperature_2m_min,
    daily.wind_speed_10m_max,
    daily.wind_direction_10m_dominant,
    daily.precipitation_probability_max,
    daily.precipitation_sum,
  ];
  return currentValues.every((item) => typeof item === 'number' && Number.isFinite(item))
    && dailyArrays.every((items) => Array.isArray(items) && items.length >= 4)
    && daily.time.slice(0, 4).every((item) => typeof item === 'string')
    && dailyArrays.slice(1).every((items) => items.slice(0, 4).every((item) => typeof item === 'number' && Number.isFinite(item)));
}

function weatherDescription(code: number) {
  if (code === 0) return 'Clear sky';
  if (code === 1) return 'Mainly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code === 85 || code === 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorms';
  return 'Changeable';
}

function weatherSymbol(code: number, isDay = true) {
  if (code === 0) return isDay ? '☀' : '☾';
  if (code <= 2) return isDay ? '⛅' : '☁';
  if (code === 3 || code === 45 || code === 48) return '☁';
  if (code >= 71 && code <= 77 || code === 85 || code === 86) return '❄';
  if (code >= 95) return 'ϟ';
  if (code >= 51) return '☂';
  return '☁';
}

function windDirection(degrees: number) {
  return ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(degrees / 22.5) % 16];
}

function formatDay(date: string) {
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

export default function WeatherCard({ location, onSaveFarmLocation, onPickMap }: {
  location: WeatherLocation | null;
  onSaveFarmLocation: (location: WeatherLocation) => void;
  onPickMap: () => void;
}) {
  const [forecast, setForecast] = useState<{ locationKey: string; data: WeatherData } | null>(null);
  const [requestError, setRequestError] = useState<{ locationKey: string; message: string } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingLocationFor, setEditingLocationFor] = useState<string | null>(location ? null : 'new');
  const [latitude, setLatitude] = useState(location ? String(location.latitude) : '');
  const [longitude, setLongitude] = useState(location ? String(location.longitude) : '');
  const [locationError, setLocationError] = useState('');
  const locationLatitude = location?.latitude;
  const locationLongitude = location?.longitude;
  const locationKey = locationLatitude === undefined || locationLongitude === undefined
    ? null
    : `${locationLatitude},${locationLongitude}`;
  const editingLocation = locationKey === null
    ? editingLocationFor === 'new'
    : editingLocationFor === locationKey;
  const data = forecast?.locationKey === locationKey ? forecast.data : null;
  const error = requestError?.locationKey === locationKey ? requestError.message : '';
  const loading = locationKey !== null && !data && !error;

  function refreshForecast() {
    setForecast(null);
    setRequestError(null);
    setRefreshKey((key) => key + 1);
  }

  useEffect(() => {
    if (locationLatitude === undefined || locationLongitude === undefined || locationKey === null) return;

    const controller = new AbortController();
    let active = true;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10000);
    const params = new URLSearchParams({
      latitude: String(locationLatitude),
      longitude: String(locationLongitude),
      current: 'temperature_2m,is_day,weather_code,wind_speed_10m,wind_direction_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,wind_direction_10m_dominant,precipitation_probability_max,precipitation_sum',
      timezone: 'auto',
      forecast_days: '4',
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      precipitation_unit: 'mm',
    });

    fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Weather service is unavailable.');
        return response.json() as Promise<unknown>;
      })
      .then((weather) => {
        if (!isWeatherData(weather)) throw new Error('Weather service returned an invalid forecast.');
        if (active) setForecast({ locationKey, data: weather });
      })
      .catch((cause: unknown) => {
        if (!active || (cause instanceof Error && cause.name === 'AbortError' && !timedOut)) return;
        const message = timedOut
          ? 'The forecast request timed out. Check your connection and try again.'
          : 'Could not load the farm forecast. Check your connection and try again.';
        setRequestError({ locationKey, message });
      })
      .finally(() => {
        clearTimeout(timeout);
      });

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [locationLatitude, locationLongitude, locationKey, refreshKey]);

  function saveLocation() {
    setLocationError('');
    const lat = Number(latitude);
    const lon = Number(longitude);
    if (!latitude.trim() || !longitude.trim() || !Number.isFinite(lat) || lat < -90 || lat > 90) {
      setLocationError('Enter a latitude between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setLocationError('Enter a longitude between -180 and 180.');
      return;
    }
    onSaveFarmLocation({ latitude: lat, longitude: lon, accuracyM: 0, capturedAt: new Date().toISOString() });
    setEditingLocationFor(null);
  }

  function useMyLocation() {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Location is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition((position) => {
      onSaveFarmLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracyM: position.coords.accuracy,
        capturedAt: new Date().toISOString(),
      });
      setLatitude(String(position.coords.latitude));
      setLongitude(String(position.coords.longitude));
      setEditingLocationFor(null);
    }, () => setLocationError('Could not get your location. Check browser permissions and try again.'), { enableHighAccuracy: true, timeout: 12000 });
  }

  return (
    <section className="card weather-card" aria-label="Local weather forecast">
      <div className="weather-heading">
        <div>
          <div className="card-title">Farm weather</div>
          <div className="weather-location">{location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : 'Farm coordinates not set'}</div>
        </div>
        <div className="weather-heading-actions">
        {location && !editingLocation && (
          <button type="button" className="weather-refresh" onClick={refreshForecast} disabled={loading} aria-label="Refresh weather" title="Refresh weather">
            ↻
          </button>
        )}
        {location && !editingLocation && <button type="button" className="weather-location-edit" onClick={() => {
          setLatitude(String(location.latitude));
          setLongitude(String(location.longitude));
          setEditingLocationFor(locationKey);
        }}>Edit farm location</button>}
        </div>
      </div>

      {editingLocation || !location ? (
        <form className="weather-location-form" onSubmit={(event) => { event.preventDefault(); saveLocation(); }}>
          <p>Set the farm location for a local forecast.</p>
          <label>Latitude<input type="number" min="-90" max="90" step="any" value={latitude} onChange={(event) => setLatitude(event.target.value)} placeholder="e.g. -33.92" /></label>
          <label>Longitude<input type="number" min="-180" max="180" step="any" value={longitude} onChange={(event) => setLongitude(event.target.value)} placeholder="e.g. 18.42" /></label>
          {locationError && <p className="weather-location-error" role="alert">{locationError}</p>}
          <div><button className="weather-retry" type="submit">Save farm location</button><button className="weather-cancel-edit" type="button" onClick={useMyLocation}>Use my location</button><button className="weather-cancel-edit" type="button" onClick={onPickMap}>Tap the map</button>{location && <button className="weather-cancel-edit" type="button" onClick={() => setEditingLocationFor(null)}>Cancel</button>}</div>
        </form>
      ) : error ? (
        <div className="weather-error" role="alert">
          <strong>Forecast unavailable</strong>
          <span>{error}</span>
          <button type="button" className="weather-retry" onClick={refreshForecast}>Try again</button>
        </div>
      ) : loading && !data ? (
        <p className="weather-loading" role="status">Loading local forecast…</p>
      ) : location && data ? (
        <>
          <div className="weather-current">
            <span className="weather-current-symbol" aria-hidden="true">{weatherSymbol(data.current.weather_code, data.current.is_day === 1)}</span>
            <div className="weather-current-main">
              <strong>{Math.round(data.current.temperature_2m)}°</strong>
              <span>{weatherDescription(data.current.weather_code)}</span>
            </div>
            <div className="weather-current-wind">
              <span>Wind</span>
              <strong>{Math.round(data.current.wind_speed_10m)} km/h {windDirection(data.current.wind_direction_10m)}</strong>
            </div>
          </div>
          <div className="weather-forecast" aria-label="Three-day forecast">
            {data.daily.time.slice(1, 4).map((date, index) => {
              const dayIndex = index + 1;
              return (
                <div className="weather-day" key={date}>
                  <span className="weather-day-name">{formatDay(date)}</span>
                  <span className="weather-day-symbol" aria-hidden="true">{weatherSymbol(data.daily.weather_code[dayIndex])}</span>
                  <span className="weather-day-condition">{weatherDescription(data.daily.weather_code[dayIndex])}</span>
                  <strong className="weather-day-temp">{Math.round(data.daily.temperature_2m_max[dayIndex])}° <span>{Math.round(data.daily.temperature_2m_min[dayIndex])}°</span></strong>
                  <span className="weather-day-rain">{Math.round(data.daily.precipitation_probability_max[dayIndex])}% rain · {data.daily.precipitation_sum[dayIndex].toFixed(1)} mm</span>
                  <span className="weather-day-wind">{Math.round(data.daily.wind_speed_10m_max[dayIndex])} km/h {windDirection(data.daily.wind_direction_10m_dominant[dayIndex])}</span>
                </div>
              );
            })}
          </div>
        </>
      ) : null}
    </section>
  );
}