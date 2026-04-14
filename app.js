const apiKey = "a4820575d05fea47c8f246d446f4942e";

/**
 * =========================
 * STATE
 * =========================
 */
const state = {
  forecast: [],
  loading: false,
};

/**
 * =========================
 * DOM CACHE
 * =========================
 */



const DOM = {
  searchBtn: document.querySelector(".search-btn"),
  searchInput: document.getElementById("searchInput"),

  main: document.getElementById("main"),
  notFound: document.getElementById("notFound"),

  cityName: document.getElementById("cityName"),
  cityDate: document.getElementById("cityDate"),
  mainTemp: document.getElementById("mainTemp"),
  feelsLike: document.getElementById("feelsLike"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  precip: document.getElementById("precip"),
  mainIcon: document.getElementById("mainIcon"),

  dailyRow: document.getElementById("dailyRow"),
  hourlyList: document.getElementById("hourlyList"),
  daySelect: document.getElementById("daySelect"),



  errorBox: document.getElementById("errorBox"),
  errorBtn: document.getElementById("errorBtn"),
};

/**
 * =========================
 * SKELETON CONTROLLER
 * =========================
 */
const Loading = {
  weather(on) {
    const sk = document.getElementById("weatherSkeleton");
    if (sk) sk.classList.toggle("hidden", !on);

    const content = document.querySelector(".weather-content");
    if (content) content.style.opacity = on ? "0.2" : "1";
  },

  stats(on) {
    document.querySelectorAll(".stat-skeleton") .forEach(el => el.classList.toggle("hidden", !on));
  },

  daily(on) {
    document.querySelectorAll(".day-skeleton").forEach(el => el.classList.toggle("hidden", !on));
  },

  hourly(on) {
    document.querySelectorAll(".hour-skeleton").forEach(el => el.classList.toggle("hidden", !on));
  },

  all(on) {
    this.weather(on);
    this.stats(on);
    this.daily(on);
    this.hourly(on);
  }
};

/**
 * =========================
 * UI HELPERS
 * =========================
 */
const UI = {
  showMain() {
    DOM.main.style.display = "grid";
    DOM.notFound.style.display = "none";
    DOM.errorBox.classList.add("hidden");
  },

  showNotFound() {
    DOM.main.style.display = "none";
    DOM.errorBox.classList.add("hidden");

    DOM.notFound.textContent = "City not found";
    DOM.notFound.style.display = "block";
  },

  showNetworkError() {
    DOM.main.style.display = "none";
    DOM.notFound.style.display = "none";

    DOM.errorBox.classList.remove("hidden");
  }
};
/**
 * =========================
 * API LAYER
 * =========================
 */
const API = {
  async weather(city) {
    const url = `https://api.openweathermap.org/data/2.5/weather?units=metric&q=${city}&appid=${apiKey}`;
    const res = await fetch(url);

    if (!res.ok) {
      if (res.status === 404) throw new Error("No Search Result found!");
      throw new Error("NETWORK_ERROR");
    }

    return res.json();
  },

  async forecast(city) {
    const url = `https://api.openweathermap.org/data/2.5/forecast?units=metric&q=${city}&appid=${apiKey}`;
    const res = await fetch(url);

    if (!res.ok) {
      if (res.status === 404) throw new Error("CITY_NOT_FOUND");
      throw new Error("NETWORK_ERROR");
    }

    return res.json();
  }
};

/**
 * =========================
 * TRANSFORM DATA
 * =========================
 */
const Transform = {
  daily(list) {
    const map = {};

    list.forEach(item => {
      const date = item.dt_txt.split(" ")[0];

      if (!map[date]) {
        map[date] = {
          dt: item.dt,
          temps: [],
          icon: item.weather[0].icon,
        };
      }

      map[date].temps.push(item.main.temp);
    });

    return Object.values(map).map(d => ({
      date: d.dt,
      day: new Date(d.dt * 1000).toLocaleDateString("en-US", {
        weekday: "short",
      }),
      icon: d.icon,
      hi: Math.round(Math.max(...d.temps)),
      lo: Math.round(Math.min(...d.temps)),
    }));
  }
};

/**
 * =========================
 * RENDER LAYER
 * =========================
 */
const Render = {
  weather(data) {
    DOM.cityName.textContent = data.name;

    DOM.cityDate.textContent = new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    DOM.mainTemp.textContent = Math.round(data.main.temp) + "°";
    DOM.feelsLike.textContent = Math.round(data.main.feels_like) + "°";
    DOM.humidity.textContent = data.main.humidity + "%";
    DOM.wind.textContent = Math.round(data.wind.speed) + " km/h";
    DOM.precip.textContent = data.rain?.["1h"] || 0;

    DOM.mainIcon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
  },

  daily(list) {
    const daily = Transform.daily(list);

    DOM.dailyRow.innerHTML = daily.map(d => `
      <div class="day-card">
        <div class="day-name">${d.day}</div>
        <img class="day-icon" src="https://openweathermap.org/img/wn/${d.icon}@2x.png" />
        <div class="day-temps">${d.hi}° / ${d.lo}°</div>
      </div>
    `).join("");
  },

  hourly(date, list) {
    const hours = list.filter(i => i.dt_txt.startsWith(date));

    DOM.hourlyList.innerHTML = hours.map(h => {
      const time = new Date(h.dt * 1000).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      return `
        <div class="hour-row">
          <img class="hour-icon"
            src="https://openweathermap.org/img/wn/${h.weather[0].icon}@2x.png" />
          <span class="hour-time">${time}</span>
          <span class="hour-temp">${Math.round(h.main.temp)}°</span>
        </div>
      `;
    }).join("");
  },

  daysDropdown(list) {
    const days = [...new Set(list.map(i => i.dt_txt.split(" ")[0]))];

    DOM.daySelect.innerHTML = days.map(d => `
      <option value="${d}">
        ${new Date(d).toLocaleDateString("en-US", { weekday: "long" })}
      </option>
    `).join("");
  }
};

/**
 * =========================
 * CONTROLLER
 * =========================
 */
async function loadCity(city) {
  try {
    state.loading = true;

    // SHOW ALL SKELETONS
    Loading.all(true);

    const weather = await API.weather(city);
    const forecast = await API.forecast(city);

    state.forecast = forecast.list;

    UI.showMain();

    Render.weather(weather);
    Render.daily(forecast.list);
    Render.daysDropdown(forecast.list);

    const firstDay = forecast.list[0].dt_txt.split(" ")[0];
    DOM.daySelect.value = firstDay;

    Render.hourly(firstDay, forecast.list);

    // HIDE ALL SKELETONS
    Loading.all(false);

  } catch (err) {
  console.log(err);

  if (err.message === "CITY_NOT_FOUND") {
    UI.showNotFound();
  } else {
    UI.showNetworkError();
  }

  Loading.all(false);
}

}

/**
 * =========================
 * EVENTS
 * =========================
 */
DOM.searchBtn.addEventListener("click", () => {
  const city = DOM.searchInput.value.trim();
  if (!city) return;

  loadCity(city);
});

DOM.daySelect.addEventListener("change", (e) => {
  Render.hourly(e.target.value, state.forecast);
});

DOM.errorBtn.addEventListener("click", () => {
  const city = DOM.searchInput.value.trim();

  if (!city) return;

  loadCity(city);
});