// Weather Overview Card
// One clean card for a home weather station: conditions, 5-day forecast and the station's readings.
const WOC_VERSION = "1.0.0";
console.info(`%c WEATHER-OVERVIEW-CARD %c v${WOC_VERSION} `,
  "background:#1f2933;color:#8cc2e8;font-weight:700", "background:#8cc2e8;color:#1f2933");

// ---------- condition artwork (flat, original) ----------
const WOC_SUN = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f5b82e"/>` +
  [0, 45, 90, 135, 180, 225, 270, 315].map(a => {
    const t = a * Math.PI / 180, r1 = r + 4, r2 = r + 8;
    return `<line x1="${(cx + Math.cos(t) * r1).toFixed(1)}" y1="${(cy + Math.sin(t) * r1).toFixed(1)}" x2="${(cx + Math.cos(t) * r2).toFixed(1)}" y2="${(cy + Math.sin(t) * r2).toFixed(1)}" stroke="#f5b82e" stroke-width="3" stroke-linecap="round"/>`;
  }).join("");
const WOC_MOON = (cx, cy, r) => `<path d="M${cx + r * 0.35} ${cy - r} a${r} ${r} 0 1 0 ${r * 0.65} ${r * 1.55} a${r * 0.8} ${r * 0.8} 0 0 1 -${r * 0.65} -${r * 1.55}z" fill="#c9d3e3"/>`;
const WOC_CLOUD = (x, y, s, dark) => `<g transform="translate(${x},${y}) scale(${s})">
  <path d="M8 40h40a13 13 0 0 0 0-26 18 18 0 0 0-34-3 14 14 0 0 0-6 29z" fill="${dark ? "#b8c2cd" : "#eef1f5"}"/>
  <path d="M8 40h40a13 13 0 0 0 1-26c-2 10-14 16-41 26z" fill="${dark ? "#a3aeba" : "#dde3ea"}"/></g>`;
const WOC_RAIN = (x, y, n) => Array.from({ length: n }, (_, i) =>
  `<line x1="${x + i * 10}" y1="${y}" x2="${x + i * 10 - 4}" y2="${y + 10}" stroke="#5aa7d8" stroke-width="2.6" stroke-linecap="round"/>`).join("");
const WOC_BOLT = (x, y) => `<path d="M${x} ${y} l-7 13 h6 l-4 11 l12 -15 h-6 l4 -9z" fill="#f5b82e"/>`;

function wocArt(cond, night, size) {
  const sky = night ? WOC_MOON(34, 30, 15) : WOC_SUN(34, 30, 15);
  let body;
  switch (cond) {
    case "sunny": body = WOC_SUN(46, 37, 18); break;
    case "clear-night": body = WOC_MOON(46, 37, 18); break;
    case "partlycloudy": body = sky + WOC_CLOUD(28, 26, 1); break;
    case "cloudy": body = WOC_CLOUD(10, 14, 0.9, true) + WOC_CLOUD(28, 26, 1); break;
    case "fog": body = WOC_CLOUD(20, 12, 1) + [52, 60, 68].map(y => `<line x1="16" y1="${y}" x2="76" y2="${y}" stroke="#c3cad2" stroke-width="3.5" stroke-linecap="round"/>`).join(""); break;
    case "rainy": body = WOC_CLOUD(20, 10, 1, true) + WOC_RAIN(38, 56, 3); break;
    case "pouring": body = WOC_CLOUD(20, 10, 1, true) + WOC_RAIN(32, 54, 5); break;
    case "lightning": case "lightning-rainy": body = WOC_CLOUD(20, 10, 1, true) + WOC_BOLT(52, 52) + (cond === "lightning-rainy" ? WOC_RAIN(32, 56, 2) : ""); break;
    case "snowy": case "snowy-rainy": body = WOC_CLOUD(20, 10, 1) + [36, 50, 64].map(x => `<circle cx="${x}" cy="62" r="3" fill="#a9c7e6"/>`).join(""); break;
    case "windy": case "windy-variant": body = [30, 44, 58].map((y, i) => `<path d="M14 ${y} h${44 - i * 8} a7 7 0 1 0 -7 -7" fill="none" stroke="#b8c2cd" stroke-width="4" stroke-linecap="round"/>`).join(""); break;
    case "hail": body = WOC_CLOUD(20, 10, 1, true) + [38, 52, 66].map(x => `<circle cx="${x}" cy="62" r="3.5" fill="#c9d3e3"/>`).join(""); break;
    default: body = sky + WOC_CLOUD(28, 26, 1);
  }
  return `<svg viewBox="0 0 92 78" width="${size}" height="${Math.round(size * 78 / 92)}">${body}</svg>`;
}
const WOC_LABEL = {
  "clear-night": "Clear", cloudy: "Cloudy", exceptional: "Unusual", fog: "Fog", hail: "Hail",
  lightning: "Storms", "lightning-rainy": "Storms", partlycloudy: "Partly cloudy", pouring: "Heavy rain",
  rainy: "Rain", snowy: "Snow", "snowy-rainy": "Sleet", sunny: "Sunny", windy: "Windy", "windy-variant": "Windy",
};
const WOC_DIRS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

class WeatherOverviewCard extends HTMLElement {
  setConfig(config) {
    if (!config.weather && !config.outdoor_temp) throw new Error("Set a weather entity or an outdoor temperature sensor");
    this._config = { title: "Weather", show_time: true, ...config };
    this._built = false;
    this._key = null;
    if (this._hass) this.hass = this._hass;
  }
  getCardSize() { return 7; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }

  connectedCallback() {
    this._tick = setInterval(() => this._renderClock(), 30000);
    if (this._hass && !this._unsub) this._subscribe();
  }
  disconnectedCallback() {
    clearInterval(this._tick);
    if (this._unsub) { this._unsub.then(u => u && u()).catch(() => {}); this._unsub = null; }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._built) this._build();
    if (!this._unsub && this.isConnected) this._subscribe();
    const c = this._config;
    const ids = [c.weather, c.outdoor_temp, c.outdoor_humidity, c.feels_like, c.indoor_temp, c.indoor_humidity, c.uv,
      c.solar, c.wind_speed, c.wind_bearing, c.wind_gust, c.rain, c.pressure, "sun.sun"].filter(Boolean);
    const key = ids.map(id => hass.states[id] ? hass.states[id].state : "-").join("|");
    if (key !== this._key) { this._key = key; this._render(); }
    if (c.pressure && Date.now() - (this._trendAt || 0) > 15 * 60000) this._fetchTrend();
  }

  _subscribe() {
    const c = this._config;
    if (!c.weather || !this._hass.connection) return;
    this._unsub = this._hass.connection.subscribeMessage(
      (ev) => { this._forecast = ev.forecast || []; this._renderForecast(); this._renderHero(); },
      { type: "weather/subscribe_forecast", forecast_type: "daily", entity_id: c.weather });
    this._unsub.catch(() => { this._unsub = null; });
  }

  async _fetchTrend() {
    this._trendAt = Date.now();
    const id = this._config.pressure;
    try {
      const r = await this._hass.callWS({
        type: "recorder/statistics_during_period",
        start_time: new Date(Date.now() - 3 * 3600000).toISOString(),
        statistic_ids: [id], period: "5minute", types: ["mean"],
      });
      const rows = (r[id] || []).filter(p => typeof p.mean === "number");
      if (rows.length > 3) {
        const d = rows[rows.length - 1].mean - rows[0].mean;
        this._trend = d > 1 ? "rising" : d < -1 ? "falling" : "steady";
      }
    } catch (e) { /* trend is optional */ }
    this._renderTiles();
  }

  // ---------- helpers ----------
  _st(id) { return id ? this._hass.states[id] : undefined; }
  _num(id) { const s = this._st(id); const v = s ? parseFloat(s.state) : NaN; return isFinite(v) ? v : null; }
  _unit(id, fb = "") { const s = this._st(id); return (s && s.attributes.unit_of_measurement) || fb; }
  _w() { return this._st(this._config.weather); }
  _night() { const s = this._st("sun.sun"); return s ? s.state === "below_horizon" : false; }
  _more(id) {
    if (!id) return;
    const ev = new Event("hass-more-info", { bubbles: true, composed: true });
    ev.detail = { entityId: id }; this.dispatchEvent(ev);
  }
  _fmt(v, d = 1) { return v === null || v === undefined ? "—" : (Math.round(v * 10 ** d) / 10 ** d).toFixed(d); }

  // ---------- build ----------
  _build() {
    const css = `
:host { display:block; }
ha-card { display:block; container-type:inline-size; padding:14px 16px 16px; }
.head { display:flex; justify-content:space-between; align-items:baseline; }
.t { font-size:16px; color:var(--primary-text-color, #212121); }
.when { font-size:12px; color:var(--secondary-text-color, #727272); }
.hero { display:flex; align-items:center; gap:12px; margin:8px 0 10px; cursor:pointer; }
.temp { font-size:52px; font-weight:300; line-height:1; color:var(--primary-text-color, #212121); }
.temp sup { font-size:20px; vertical-align:top; margin-left:2px; color:var(--secondary-text-color, #727272); }
.meta { font-size:13px; color:var(--secondary-text-color, #727272); line-height:1.5; }
.fc { display:grid; grid-template-columns:repeat(5, 1fr); gap:4px; margin:2px 0 12px; }
.fc .d { display:flex; flex-direction:column; align-items:center; gap:3px; font-size:12px; color:var(--secondary-text-color, #727272); }
.fc .hi { font-size:14px; color:var(--primary-text-color, #212121); }
.fc .bar { width:6px; height:44px; border-radius:3px; background:rgba(127,127,127,.12); position:relative; }
.fc .bar i { position:absolute; left:0; right:0; border-radius:3px; background:linear-gradient(#f5a623, #8cc2e8); }
.grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; }
.tile { background:rgba(127,127,127,.1); border-radius:14px; padding:10px 12px; cursor:pointer; min-width:0; }
.tile .k { font-size:12px; color:var(--secondary-text-color, #727272); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.tile .v { font-size:20px; line-height:1.2; color:var(--primary-text-color, #212121); white-space:nowrap; }
.tile .v small { font-size:12px; color:var(--secondary-text-color, #727272); margin-left:2px; }
.tile { position:relative; }
.tile > div { min-width:0; }
.tile.wind svg { position:absolute; top:8px; right:8px; width:30px; height:30px; }
@container (max-width: 380px) {
  .temp { font-size:42px; } .hero svg { width:74px; height:63px; }
  .grid { gap:6px; } .tile { padding:8px 10px; } .tile .v { font-size:17px; }
  .tile.wind svg { width:22px; height:22px; top:6px; right:6px; }
  .gust { display:none; }
}
`;
    const root = this.shadowRoot || this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${css}</style>
<ha-card>
  <div class="head"><span class="t" id="title"></span><span class="when" id="when"></span></div>
  <div class="hero" id="hero"></div>
  <div class="fc" id="fc"></div>
  <div class="grid" id="grid"></div>
</ha-card>`;
    this._root = root;
    root.getElementById("hero").addEventListener("click", () => this._more(this._config.weather || this._config.outdoor_temp));
    this._built = true;
  }

  _render() {
    if (!this._built) return;
    this._root.getElementById("title").textContent = this._config.title;
    this._renderClock();
    this._renderHero();
    this._renderForecast();
    this._renderTiles();
  }

  _renderClock() {
    const el = this._root && this._root.getElementById("when");
    if (!el) return;
    if (!this._config.show_time) { el.textContent = ""; return; }
    const now = new Date();
    const lang = (this._hass && this._hass.locale && this._hass.locale.language) || "en-AU";
    const day = now.toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" });
    const h = now.getHours(), m = String(now.getMinutes()).padStart(2, "0");
    el.textContent = `${day} · ${h % 12 || 12}:${m}${h < 12 ? "am" : "pm"}`;
  }

  _renderHero() {
    if (!this._root) return;
    const c = this._config, w = this._w();
    const cond = w ? w.state : "partlycloudy";
    const temp = this._num(c.outdoor_temp) ?? (w ? w.attributes.temperature : null);
    const feels = this._num(c.feels_like);
    const hum = this._num(c.outdoor_humidity) ?? (w ? w.attributes.humidity : null);
    const today = (this._forecast || [])[0];
    const parts1 = [WOC_LABEL[cond] || cond];
    if (feels !== null) parts1.push(`feels ${Math.round(feels)}°`);
    const parts2 = [];
    if (today && typeof today.temperature === "number") parts2.push(`H ${Math.round(today.temperature)}°`);
    if (today && typeof today.templow === "number") parts2.push(`L ${Math.round(today.templow)}°`);
    if (hum !== null) parts2.push(`humidity ${Math.round(hum)}%`);
    this._root.getElementById("hero").innerHTML = `${wocArt(cond, this._night(), 92)}
      <div><div class="temp">${this._fmt(temp)}<sup>°C</sup></div>
      <div class="meta">${parts1.join(" · ")}${parts2.length ? "<br>" + parts2.join(" · ") : ""}</div></div>`;
  }

  _renderForecast() {
    if (!this._root) return;
    const el = this._root.getElementById("fc");
    const days = (this._forecast || []).slice(0, 5);
    if (!days.length) { el.style.display = "none"; return; }
    el.style.display = "";
    const lo = Math.min(...days.map(d => d.templow ?? d.temperature));
    const hi = Math.max(...days.map(d => d.temperature));
    const span = Math.max(1, hi - lo);
    const lang = (this._hass.locale && this._hass.locale.language) || "en-AU";
    el.innerHTML = days.map(d => {
      const name = new Date(d.datetime).toLocaleDateString(lang, { weekday: "short" });
      const top = ((hi - d.temperature) / span) * 100;
      const bot = (((d.templow ?? d.temperature) - lo) / span) * 100;
      return `<div class="d">${name}${wocArt(d.condition, false, 30)}<span class="hi">${Math.round(d.temperature)}°</span>
        <div class="bar"><i style="top:${top.toFixed(0)}%;bottom:${bot.toFixed(0)}%"></i></div>${d.templow !== undefined ? Math.round(d.templow) + "°" : ""}</div>`;
    }).join("");
  }

  _renderTiles() {
    if (!this._root) return;
    const c = this._config, g = this._root.getElementById("grid");
    const tiles = [];
    const tile = (key, ent, k, v, unit, sub, extraCls = "", extra = "") =>
      tiles.push(`<div class="tile ${extraCls}" data-e="${ent || ""}"><div><div class="k">${k}</div><div class="v">${v}${unit ? `<small>${unit}</small>` : ""}</div><div class="k">${sub || "&nbsp;"}</div></div>${extra}</div>`);

    if (c.indoor_temp) {
      const h = this._num(c.indoor_humidity);
      tile("indoor", c.indoor_temp, "Indoor", this._fmt(this._num(c.indoor_temp)), "°C", h !== null ? `${Math.round(h)}% RH` : "");
    }
    if (c.uv) {
      const u = this._num(c.uv);
      const lvl = u === null ? "" : u < 3 ? "Low" : u < 6 ? "Moderate" : u < 8 ? "High" : u < 11 ? "Very high" : "Extreme";
      tile("uv", c.uv, "UV", u === null ? "—" : Math.round(u), "", lvl);
    }
    if (c.solar) tile("solar", c.solar, "Light", this._fmt(this._num(c.solar), 0), this._unit(c.solar, "W/m²"), "");
    if (c.wind_speed) {
      const sp = this._num(c.wind_speed), b = this._num(c.wind_bearing), gust = this._num(c.wind_gust);
      // the arrow points the way the wind is blowing (from its bearing, plus 180°)
      const comp = b === null ? "" : `<svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="none" stroke="var(--divider-color, #c9ced4)" stroke-width="1.5"/>
        <text x="17" y="8" font-size="6" text-anchor="middle" fill="var(--secondary-text-color, #8d96a0)">N</text>
        <g transform="rotate(${(b + 180) % 360} 17 17)"><path d="M17 6 L21 16 L17 14 L13 16 Z" fill="var(--primary-text-color, #5f6770)" opacity=".75"/></g></svg>`;
      const sub = (b !== null ? WOC_DIRS[Math.round(b / 22.5) % 16] : "") + (gust !== null ? `<span class="gust">${b !== null ? " · " : ""}gust ${this._fmt(gust)}</span>` : "");
      tile("wind", c.wind_speed, "Wind", this._fmt(sp), this._unit(c.wind_speed, "km/h"), sub, "wind", comp);
    }
    if (c.rain) tile("rain", c.rain, "Rain", this._fmt(this._num(c.rain)), this._unit(c.rain, "mm"), "today");
    if (c.pressure) tile("pressure", c.pressure, "Pressure", this._fmt(this._num(c.pressure), 0), this._unit(c.pressure, "hPa"), this._trend || "");
    g.innerHTML = tiles.join("");
    g.querySelectorAll(".tile").forEach(t => t.addEventListener("click", () => this._more(t.dataset.e)));
  }

  static getConfigElement() { return document.createElement("weather-overview-card-editor"); }
  static getStubConfig(hass) {
    const ids = Object.keys((hass && hass.states) || {});
    const sensors = ids.filter(id => id.startsWith("sensor."));
    const dc = (id) => hass.states[id].attributes.device_class;
    const find = (pred) => sensors.find(pred);
    const out = { title: "Weather" };
    const w = ids.find(id => id.startsWith("weather."));
    if (w) out.weather = w;
    const t = find(id => dc(id) === "temperature" && /outdoor|outside/.test(id)); if (t) out.outdoor_temp = t;
    const h = find(id => dc(id) === "humidity" && !/indoor/.test(id)); if (h) out.outdoor_humidity = h;
    const f = find(id => /feels_like|apparent/.test(id)); if (f) out.feels_like = f;
    const it = find(id => dc(id) === "temperature" && /indoor/.test(id)); if (it) out.indoor_temp = it;
    const ih = find(id => dc(id) === "humidity" && /indoor/.test(id)); if (ih) out.indoor_humidity = ih;
    const uv = find(id => /uv_index|_uv$/.test(id)); if (uv) out.uv = uv;
    const so = find(id => /solar_radiation|irradiance/.test(id)); if (so) out.solar = so;
    const ws = find(id => /wind_speed/.test(id)); if (ws) out.wind_speed = ws;
    const wb = find(id => /wind_direction|wind_bearing/.test(id)); if (wb) out.wind_bearing = wb;
    const wg = find(id => /wind_gust$/.test(id)); if (wg) out.wind_gust = wg;
    const r = find(id => /daily_rain|rain_today/.test(id)); if (r) out.rain = r;
    const p = find(id => dc(id) === "atmospheric_pressure" || dc(id) === "pressure"); if (p) out.pressure = p;
    return out;
  }
}

// ---------- visual editor ----------
const WOC_SCHEMA = [
  { name: "title", selector: { text: {} } },
  { name: "show_time", selector: { boolean: {} } },
  { name: "weather", selector: { entity: { domain: "weather" } } },
  { name: "outside", type: "expandable", flatten: true, title: "Outside", schema: [
    { name: "outdoor_temp", selector: { entity: { domain: "sensor" } } },
    { name: "outdoor_humidity", selector: { entity: { domain: "sensor" } } },
    { name: "feels_like", selector: { entity: { domain: "sensor" } } },
  ] },
  { name: "tiles", type: "expandable", flatten: true, title: "Tiles", schema: [
    { name: "indoor_temp", selector: { entity: { domain: "sensor" } } },
    { name: "indoor_humidity", selector: { entity: { domain: "sensor" } } },
    { name: "uv", selector: { entity: { domain: "sensor" } } },
    { name: "solar", selector: { entity: { domain: "sensor" } } },
    { name: "wind_speed", selector: { entity: { domain: "sensor" } } },
    { name: "wind_bearing", selector: { entity: { domain: "sensor" } } },
    { name: "wind_gust", selector: { entity: { domain: "sensor" } } },
    { name: "rain", selector: { entity: { domain: "sensor" } } },
    { name: "pressure", selector: { entity: { domain: "sensor" } } },
  ] },
];
const WOC_LABELS = {
  title: "Title", show_time: "Show date and time", weather: "Weather entity (conditions and forecast)",
  outdoor_temp: "Outdoor temperature", outdoor_humidity: "Outdoor humidity", feels_like: "Feels-like temperature",
  indoor_temp: "Indoor temperature", indoor_humidity: "Indoor humidity", uv: "UV index", solar: "Solar radiation or light",
  wind_speed: "Wind speed", wind_bearing: "Wind direction (degrees)", wind_gust: "Wind gust", rain: "Rain today",
  pressure: "Pressure",
};

class WeatherOverviewCardEditor extends HTMLElement {
  setConfig(config) {
    const norm = JSON.stringify({ ...config, type: undefined });
    if (norm === this._norm) return;          // HA echoes our own change back: skip rebuild to keep focus
    this._norm = norm;
    this._config = { ...config };
    this._render();
  }
  set hass(hass) { this._hass = hass; if (this._form) this._form.hass = hass; }
  _render() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => WOC_LABELS[s.name] || s.name;
      this._form.addEventListener("value-changed", (e) => {
        const v = { ...e.detail.value, ...(e.detail.value.outside || {}), ...(e.detail.value.tiles || {}) };
        delete v.outside; delete v.tiles;
        const out = { ...this._config, ...v };
        Object.keys(out).forEach(k => { if (out[k] === "" || out[k] === undefined || out[k] === null) delete out[k]; });
        out.type = this._config.type || "custom:weather-overview-card";
        this._config = out;
        this._norm = JSON.stringify({ ...out, type: undefined });
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: out }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = WOC_SCHEMA;
    this._form.data = { show_time: true, ...this._config };
  }
}

if (!customElements.get("weather-overview-card")) customElements.define("weather-overview-card", WeatherOverviewCard);
if (!customElements.get("weather-overview-card-editor")) customElements.define("weather-overview-card-editor", WeatherOverviewCardEditor);
window.customCards = window.customCards || [];
if (!window.customCards.find(c => c.type === "weather-overview-card")) {
  window.customCards.push({
    type: "weather-overview-card",
    name: "Weather Overview Card",
    description: "One clean card for a home weather station: conditions, 5-day forecast and station readings.",
    preview: true,
    documentationURL: "https://github.com/mycrouch/weather-overview-card",
  });
}
