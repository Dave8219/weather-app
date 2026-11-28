import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  MapPin,
  Search,
  Sunrise,
  Sunset,
  Wind,
  Droplets,
  LocateFixed,
  LoaderCircle,
} from "lucide-react";

const WEATHER_CODES = {
  0: ["Clear sky", "sunny"],
  1: ["Mostly clear", "sunny"],
  2: ["Partly cloudy", "partly-cloudy"],
  3: ["Overcast", "cloudy"],
  45: ["Foggy", "fog"],
  48: ["Rime fog", "fog"],
  51: ["Light drizzle", "rain"],
  53: ["Drizzle", "rain"],
  55: ["Heavy drizzle", "rain"],
  56: ["Freezing drizzle", "rain"],
  57: ["Freezing drizzle", "rain"],
  61: ["Light rain", "rain"],
  63: ["Rain", "rain"],
  65: ["Heavy rain", "rain"],
  66: ["Freezing rain", "rain"],
  67: ["Freezing rain", "rain"],
  71: ["Light snow", "snow"],
  73: ["Snow", "snow"],
  75: ["Heavy snow", "snow"],
  77: ["Snow grains", "snow"],
  80: ["Rain showers", "rain"],
  81: ["Rain showers", "rain"],
  82: ["Heavy showers", "rain"],
  85: ["Snow showers", "snow"],
  86: ["Snow showers", "snow"],
  95: ["Thunderstorm", "storm"],
  96: ["Thunderstorm", "storm"],
  99: ["Thunderstorm", "storm"],
};

const weatherIcon = (kind, size = 25) => {
  const props = { size, strokeWidth: 1.65, "aria-hidden": true };
  if (kind === "sunny") return <SunIcon size={size} />;
  if (kind === "partly-cloudy") return <CloudSun {...props} />;
  if (kind === "rain") return <CloudRain {...props} />;
  if (kind === "storm") return <CloudLightning {...props} />;
  if (kind === "fog") return <CloudFog {...props} />;
  if (kind === "snow") return <CloudDrizzle {...props} />;
  return <Cloud {...props} />;
};

function SunIcon({ size = 25 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
    </svg>
  );
}

function getWeather(code) {
  return WEATHER_CODES[code] || ["Mostly cloudy", "cloudy"];
}

function formatHour(value) {
  const hour = Number(value.slice(11, 13));
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

function formatDay(value) {
  const localDate = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  return new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(localDate);
}

async function getWeatherForPlace(place) {
  const locations = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=en&format=json`,
  );
  if (!locations.ok) throw new Error("We couldn't find that place. Try another city.");
  const locationData = await locations.json();
  const location = locationData.results?.[0];
  if (!location) throw new Error("We couldn't find that place. Try another city.");
  return getWeatherForCoordinates(location.latitude, location.longitude, {
    name: location.name,
    region: location.admin1 || location.country,
    country: location.country,
  });
}

async function getWeatherForCoordinates(latitude, longitude, place) {
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=5`,
  );
  if (!response.ok) throw new Error("Weather is taking a moment. Please try again.");
  const data = await response.json();
  return { ...data, place };
}

function App() {
  const [weather, setWeather] = useState(null);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [units, setUnits] = useState("fahrenheit");
  const [currentPlace, setCurrentPlace] = useState(null);

  const loadPlace = async (place) => {
    setIsLoading(true);
    setError("");
    try {
      const result =
        typeof place === "string"
          ? await getWeatherForPlace(place)
          : await getWeatherForCoordinates(place.latitude, place.longitude, place);
      setWeather(result);
      setCurrentPlace(result.place);
      setQuery("");
    } catch (loadError) {
      setError(loadError.message || "Unable to load weather right now.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPlace("San Francisco");
  }, []);

  const current = weather?.current;
  const daily = weather?.daily;
  const hourly = weather?.hourly;
  const [condition, mood] = getWeather(current?.weather_code);
  const displayTemp = (value) => {
    if (value == null) return "--";
    return Math.round(units === "fahrenheit" ? value : ((value - 32) * 5) / 9);
  };
  const unitLabel = units === "fahrenheit" ? "°" : "°";
  const hourlyForecast = useMemo(
    () => {
      if (!hourly || !current) return [];
      const currentTime = new Date(current.time).getTime();
      const start = hourly.time.findIndex((time) => new Date(time).getTime() >= currentTime);
      return hourly.time.slice(Math.max(start, 0), Math.max(start, 0) + 8).map((time, index) => {
        const hourIndex = Math.max(start, 0) + index;
        return {
          time,
          temperature: hourly.temperature_2m[hourIndex],
          code: hourly.weather_code[hourIndex],
        };
      });
    },
    [hourly, current],
  );

  const submitSearch = (event) => {
    event.preventDefault();
    const place = query.trim();
    if (place) loadPlace(place);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError("Location access isn't available in this browser.");
      return;
    }
    setIsLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        loadPlace({
          latitude: coords.latitude,
          longitude: coords.longitude,
          name: "Your location",
          region: "Current location",
        }),
      () => {
        setIsLoading(false);
        setError("Location permission was unavailable. Search for a city instead.");
      },
      { timeout: 10000 },
    );
  };

  const toggleUnits = () =>
    setUnits((currentUnits) => (currentUnits === "fahrenheit" ? "celsius" : "fahrenheit"));

  const today = current?.time
    ? new Date(`${current.time.slice(0, 10)}T12:00:00Z`)
    : new Date();
  const todayName = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" }).format(today);
  const dateLabel = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", timeZone: "UTC" }).format(today);
  const windDescription = current?.wind_speed_10m == null
    ? "Waiting for wind data"
    : current.wind_speed_10m < 4
      ? "Calm conditions"
      : current.wind_speed_10m <= 10
        ? "A light breeze"
        : current.wind_speed_10m <= 20
          ? "A steady breeze"
          : "Breezy conditions";
  const humidityDescription = current?.relative_humidity_2m == null
    ? "Waiting for humidity"
    : current.relative_humidity_2m >= 75
      ? "Humid air"
      : current.relative_humidity_2m <= 35
        ? "Dry air"
        : "Comfortable air";
  const placeName = currentPlace?.name || "San Francisco";
  const placeRegion = [currentPlace?.region, currentPlace?.country]
    .filter((part, index, parts) => part && part !== parts[index - 1])
    .join(", ");

  return (
    <main className={`weather-app weather-${mood}`}>
      <section className="sky-panel" aria-label="Current weather">
        <div className="sky-texture" aria-hidden="true">
          <span className="sky-orb" />
          <span className="sky-cloud sky-cloud-one" />
          <span className="sky-cloud sky-cloud-two" />
          <span className="sky-rain" />
        </div>
        <header className="topbar">
          <a className="brand" href="#" aria-label="Skyline home">
            <span className="brand-mark"><SunIcon size={19} /></span>
            <span>skyline<span className="brand-period">.</span></span>
          </a>
          <form className="search-form" onSubmit={submitSearch}>
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="Search a city"
              placeholder="Search a city"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit" aria-label="Search">
              <span>Search</span><Search size={15} />
            </button>
          </form>
          <div className="top-actions">
            <button className="location-button" onClick={useMyLocation} aria-label="Use my location">
              <LocateFixed size={16} /><span>My location</span>
            </button>
            <button className="unit-toggle" onClick={toggleUnits} aria-label="Toggle temperature units">
              <span className={units === "fahrenheit" ? "selected" : ""}>°F</span>
              <span className="unit-divider" />
              <span className={units === "celsius" ? "selected" : ""}>°C</span>
            </button>
          </div>
        </header>

        <div className="current-weather">
          <div className="location-line">
            <MapPin size={15} />
            <span>{placeName}{placeRegion ? `, ${placeRegion}` : ""}</span>
          </div>
          <div className="date-line">{todayName}<span className="date-dot">·</span>{dateLabel}</div>
          <div className="temperature-wrap">
            <div className="temperature" aria-label={`${displayTemp(current?.temperature_2m)} degrees`}>
              {isLoading ? <span className="temperature-loading"><LoaderCircle size={42} /></span> : displayTemp(current?.temperature_2m)}
              {!isLoading && <span className="degree-mark">{unitLabel}</span>}
            </div>
            <div className="weather-description">
              <span className="condition-icon">{weatherIcon(mood, 30)}</span>
              <span>{isLoading ? "Finding your forecast" : condition}</span>
            </div>
          </div>
          <div className="temperature-range">
            <span><ArrowUp size={13} /> H:{displayTemp(daily?.temperature_2m_max?.[0])}°</span>
            <span><ArrowDown size={13} /> L:{displayTemp(daily?.temperature_2m_min?.[0])}°</span>
            {current?.apparent_temperature != null && (
              <span className="feels-like">Feels like {displayTemp(current.apparent_temperature)}°</span>
            )}
          </div>
        </div>
        <div className="sky-footer">
          <span>YOUR DAY, IN A LITTLE MORE COLOR</span>
          <div className="sky-footer-rule" />
          <span>LOCAL FORECAST <span className="footer-dot">●</span></span>
        </div>
      </section>

      <section className="forecast-panel" aria-label="Weather forecast">
        <div className="forecast-content">
          <div className="forecast-topline">
            <div>
              <p className="eyebrow">THE FORECAST</p>
              <h1>A little look ahead<span>.</span></h1>
            </div>
            {error && <p className="error-message" role="alert">{error}</p>}
          </div>

          <div className="forecast-grid">
            <section className="hourly-section">
              <div className="section-heading">
                <h2>The hours ahead</h2>
                <span>HOURLY</span>
              </div>
              <div className="hourly-list">
                {hourlyForecast.length ? hourlyForecast.map((hour, index) => {
                  const [hourCondition, hourMood] = getWeather(hour.code);
                  return (
                    <div className={`hour-item ${index === 0 ? "hour-now" : ""}`} key={hour.time}>
                      <span className="hour-time">{index === 0 ? "Now" : formatHour(hour.time)}</span>
                      <span className="hour-icon" title={hourCondition}>{weatherIcon(hourMood, 21)}</span>
                      <span className="hour-temp">{displayTemp(hour.temperature)}°</span>
                    </div>
                  );
                }) : <div className="forecast-placeholder">{isLoading ? "Loading the hourly forecast…" : "Search a city to see its forecast."}</div>}
              </div>
            </section>

            <aside className="details-section">
              <div className="section-heading">
                <h2>Right now</h2>
                <span>AT A GLANCE</span>
              </div>
              <div className="detail-cards">
                <div className="detail-card">
                  <span className="detail-label"><Wind size={15} /> WIND</span>
                  <strong>{current?.wind_speed_10m != null ? Math.round(current.wind_speed_10m) : "--"}<small> mph</small></strong>
                  <span className="detail-note">{windDescription}</span>
                </div>
                <div className="detail-card">
                  <span className="detail-label"><Droplets size={15} /> HUMIDITY</span>
                  <strong>{current?.relative_humidity_2m ?? "--"}<small>%</small></strong>
                  <span className="detail-note">{humidityDescription}</span>
                </div>
              </div>
              <div className="sun-times">
                <div>
                  <Sunrise size={18} />
                  <span><small>SUNRISE</small><strong>{daily?.sunrise?.[0] ? formatHour(daily.sunrise[0]) : "--"}</strong></span>
                </div>
                <div>
                  <Sunset size={18} />
                  <span><small>SUNSET</small><strong>{daily?.sunset?.[0] ? formatHour(daily.sunset[0]) : "--"}</strong></span>
                </div>
              </div>
            </aside>
          </div>

          <div className="week-forecast">
            <div className="section-heading">
              <h2>Coming up</h2>
              <span>5-DAY OUTLOOK</span>
            </div>
            <div className="week-list">
              {daily?.time?.slice(1).map((day, index) => {
                const [dayCondition, dayMood] = getWeather(daily.weather_code[index + 1]);
                return (
                  <div className="day-row" key={day}>
                    <span className="day-name">{index === 0 ? "Tomorrow" : formatDay(day)}</span>
                    <span className="day-icon" title={dayCondition}>{weatherIcon(dayMood, 20)}</span>
                    <span className="day-low">{displayTemp(daily.temperature_2m_min[index + 1])}°</span>
                    <span className="day-range"><i style={{ left: `${18 + index * 6}%`, width: `${40 + index * 3}%` }} /></span>
                    <span className="day-high">{displayTemp(daily.temperature_2m_max[index + 1])}°</span>
                  </div>
                );
              })}
              {!daily && <p className="week-placeholder">{isLoading ? "Loading your week…" : "Your forecast will appear here."}</p>}
            </div>
          </div>
          <footer className="app-footer">
            <span>Made for looking up.</span>
            <span>WEATHER DATA BY OPEN-METEO</span>
          </footer>
        </div>
      </section>
    </main>
  );
}

export default App;
