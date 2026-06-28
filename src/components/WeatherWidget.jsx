import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Cloud, Sun, CloudRain, CloudSnow, Wind, Droplets, Thermometer } from "lucide-react";

const WEATHER_ICONS = {
  sunny: Sun, clear: Sun, cloudy: Cloud, overcast: Cloud,
  rain: CloudRain, drizzle: CloudRain, storm: CloudRain,
  snow: CloudSnow, wind: Wind,
};

export default function WeatherWidget() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [city, setCity] = useState("your area");

  useEffect(() => {
    const fetchWeather = async (lat, lon, locationLabel) => {
      if (locationLabel) setCity(locationLabel);
      try {
        const result = await base44.integrations.Core.InvokeLLM({
          prompt: `Get the current real-time weather for coordinates: latitude ${lat}, longitude ${lon}. Return the city name, current temperature in Fahrenheit, weather condition (e.g. Sunny, Partly Cloudy, Rainy), humidity percentage, wind speed in mph, and a short 1-line kitchen tip related to today's weather (e.g. hot day = keep prep cold, rainy day = expect higher dine-in traffic).`,
          add_context_from_internet: true,
          response_json_schema: {
            type: "object",
            properties: {
              city: { type: "string" },
              temp_f: { type: "number" },
              condition: { type: "string" },
              condition_key: { type: "string", enum: ["sunny", "clear", "cloudy", "overcast", "rain", "drizzle", "storm", "snow", "wind"] },
              humidity: { type: "number" },
              wind_mph: { type: "number" },
              kitchen_tip: { type: "string" }
            }
          }
        });
        setWeather(result);
        if (result.city) setCity(result.city);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeather(40.7128, -74.006, "New York") // fallback
      );
    } else {
      fetchWeather(40.7128, -74.006, "New York");
    }
  }, []);

  const Icon = weather ? (WEATHER_ICONS[weather.condition_key] || Cloud) : Cloud;

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl p-4 text-white animate-pulse">
        <div className="h-4 bg-white/20 rounded w-1/3 mb-2" />
        <div className="h-8 bg-white/20 rounded w-1/2" />
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl p-4 text-white">
        <p className="text-sm text-white/80">Weather unavailable</p>
        <p className="text-xs text-white/60 mt-1">Check your connection and refresh</p>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl p-4 text-white">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-white/70 font-medium uppercase tracking-wide">{city}</p>
          <div className="flex items-end gap-2 mt-1">
            <span className="text-4xl font-bold leading-none">{Math.round(weather.temp_f)}°</span>
            <span className="text-sm text-white/80 mb-1">F</span>
          </div>
          <p className="text-sm text-white/90 mt-1">{weather.condition}</p>
        </div>
        <Icon className="w-10 h-10 text-white/80 shrink-0" />
      </div>
      <div className="flex gap-4 mt-3 text-xs text-white/70">
        <span className="flex items-center gap-1"><Droplets className="w-3 h-3" />{weather.humidity}%</span>
        <span className="flex items-center gap-1"><Wind className="w-3 h-3" />{weather.wind_mph} mph</span>
      </div>
      {weather.kitchen_tip && (
        <p className="mt-3 text-xs text-white/80 italic border-t border-white/20 pt-2">
          🍳 {weather.kitchen_tip}
        </p>
      )}
    </div>
  );
}