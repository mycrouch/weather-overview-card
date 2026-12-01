# Weather Overview Card

A Home Assistant Lovelace card that brings a home weather station and its forecast into one clean card: current conditions with flat weather artwork, a 5-day forecast with temperature range bars, and a grid of the station's readings.

| Wide column | Narrow column |
| --- | --- |
| ![Weather Overview Card](images/weather.png) | ![Narrow](images/weather-narrow.png) |

## Features

- **Conditions at a glance.** A large outdoor temperature from your station (or the weather entity), the condition, feels-like, today's high and low, and humidity. The artwork switches to night versions after sunset.
- **5-day forecast.** Each day shows its high and low with a bar spanning the week's range, so warm and cool days stand out.
- **Station tiles.** Indoor temperature and humidity, UV with its level, light, wind with direction and a small compass, rain today, and pressure with a 3-hour trend (rising, falling or steady). Leave a sensor out and its tile disappears.
- **Follows your theme.** The card background, text and tiles use your theme colours.
- **Narrow-column layout.** On phones the temperature, artwork and tiles resize to stay readable.
- **Tap for detail.** Every tile opens its sensor's more-info dialog.
- **Visual editor.** No YAML needed. Adding the card picks a starting set of sensors from your instance.

## Installation

### HACS (custom repository)

1. HACS → three-dot menu → Custom repositories.
2. Add `https://github.com/mycrouch/weather-overview-card` with type **Dashboard**.
3. Download **Weather Overview Card**, then hard-refresh the browser.

### Manual

Copy `weather-overview-card.js` to `/config/www/`, then add `/local/weather-overview-card.js` as a JavaScript module under Settings → Dashboards → Resources.

## Configuration

Add the card from the card picker ("Weather Overview Card") and use the visual editor. YAML equivalent:

```yaml
type: custom:weather-overview-card
weather: weather.forecast_home
outdoor_temp: sensor.station_outdoor_temperature
outdoor_humidity: sensor.station_humidity
feels_like: sensor.station_feels_like_temperature
indoor_temp: sensor.station_indoor_temperature
indoor_humidity: sensor.station_indoor_humidity
uv: sensor.station_uv_index
solar: sensor.station_solar_radiation
wind_speed: sensor.station_wind_speed
wind_bearing: sensor.station_wind_direction
wind_gust: sensor.station_wind_gust
rain: sensor.station_daily_rain
pressure: sensor.station_relative_pressure
```

| Option | Default | Description |
| --- | --- | --- |
| `weather` | none | Weather entity, for the condition and the daily forecast. |
| `outdoor_temp` | weather entity | Outdoor temperature sensor. One of `weather` or `outdoor_temp` is required. |
| `outdoor_humidity` | weather entity | Outdoor humidity sensor. |
| `feels_like` | none | Feels-like or apparent temperature sensor. |
| `indoor_temp`, `indoor_humidity` | none | The Indoor tile. |
| `uv` | none | UV index, shown with its level (Low to Extreme). |
| `solar` | none | Solar radiation or light sensor. |
| `wind_speed`, `wind_bearing`, `wind_gust` | none | The Wind tile. The bearing is in degrees and drives the compass. |
| `rain` | none | Rain today. |
| `pressure` | none | Pressure, with its 3-hour trend from long-term statistics. |
| `title` | `Weather` | Card title. |
| `show_time` | `true` | Show the date and time in the header. |

## Notes

- The weather artwork is original inline SVG. No external images are loaded.
- The forecast uses Home Assistant's `weather.get_forecasts` subscription, so it works with any weather integration that provides a daily forecast.

## Related projects

| Project | What it is |
| --- | --- |
| [pro-v-weather-card](https://github.com/mycrouch/pro-v-weather-card) | Weather-station console card with a clock and moon phase |
| [weather-console-card](https://github.com/mycrouch/weather-console-card) | LCD-console-style weather station card |
| [house-energy-card](https://github.com/mycrouch/house-energy-card) | Isometric house view of solar, grid and home power |
| [alarm-mode-card](https://github.com/mycrouch/alarm-mode-card) | Alarm panel card with your own icons and labels per mode |

## Licence

MIT © Jason Crouch
