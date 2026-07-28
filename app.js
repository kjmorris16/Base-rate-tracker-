(() => {
  "use strict";

  /* ---------------------------------------------------------------
   * Bank of England Bank Rate — live fetch + fallback
   *
   * The BoE statistical database (boeapps/database) is an old ASP
   * service that generally does not send CORS headers, so a fetch()
   * from a page opened locally (or from any origin other than its
   * own) is very likely to be blocked by the browser even when the
   * network request itself would succeed. We still attempt it, but
   * always fall back gracefully — first to the last successful fetch
   * (cached in localStorage), then to a small built-in reference
   * history, and the user can always override manually.
   * --------------------------------------------------------------- */

  const BOE_SERIES_CODE = "IUDBEDR"; // Official Bank Rate history
  const BOE_CSV_URL =
    "https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp" +
    "?csv.x=yes&SeriesCodes=" + BOE_SERIES_CODE +
    "&UsingCodes=Y&CSVF=TN&Datefrom=01/Jan/2015&Dateto=now";

  // Built-in reference history (Bank Rate changes), used only if a
  // live fetch fails and there is no cached fetch to fall back on.
  // Source: Bank of England Monetary Policy Summaries.
  const SEED_HISTORY = [
    { date: "2023-08-03", rate: 5.25 },
    { date: "2024-08-01", rate: 5.00 },
    { date: "2024-11-07", rate: 4.75 },
    { date: "2025-02-06", rate: 4.50 },
    { date: "2025-05-08", rate: 4.25 },
    { date: "2025-08-07", rate: 4.00 },
    { date: "2025-12-18", rate: 3.75 },
  ];

  const STORAGE_KEYS = {
    profile: "mortgageTracker.profile",
    comparison: "mortgageTracker.comparison",
    rateCache: "mortgageTracker.rateCache",
    manualRate: "mortgageTracker.manualRate",
  };

  const MONTHS = {
    Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
    Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
  };

  function parseBoeDate(raw) {
    const s = raw.trim().replace(/"/g, "");
    const m = s.match(/^(\d{1,2})[ \/]([A-Za-z]{3})[ \/](\d{4})$/);
    if (m && MONTHS[m[2]] !== undefined) {
      return new Date(Date.UTC(+m[3], MONTHS[m[2]], +m[1]));
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function toISODate(d) {
    return d.toISOString().slice(0, 10);
  }

  function parseBoeCsv(text) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      if (cols.length < 2) continue;
      const date = parseBoeDate(cols[0]);
      const rate = parseFloat(cols[1]);
      if (date && !isNaN(rate)) rows.push({ date: toISODate(date), rate });
    }
    rows.sort((a, b) => (a.date < b.date ? -1 : 1));
    return rows;
  }

  // Collapse a full daily/periodic series into just the dates the
  // rate actually changed, most recent first.
  function toChangeEvents(rows) {
    const events = [];
    let last = null;
    for (const r of rows) {
      if (last === null || r.rate !== last) {
        events.push(r);
        last = r.rate;
      }
    }
    return events.reverse();
  }

  async function fetchLiveRate() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(BOE_CSV_URL, { signal: controller.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const text = await res.text();
      const rows = parseBoeCsv(text);
      if (rows.length === 0) throw new Error("No data rows parsed");
      const events = toChangeEvents(rows);
      const latest = rows[rows.length - 1];
      return { latest, events, fetchedAt: new Date().toISOString() };
    } finally {
      clearTimeout(timeout);
    }
  }

  function loadCache() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.rateCache);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveCache(data) {
    localStorage.setItem(STORAGE_KEYS.rateCache, JSON.stringify(data));
  }

  function loadManualOverride() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.manualRate);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function formatDateLong(iso) {
    const d = new Date(iso + "T00:00:00Z");
    return d.toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
    });
  }

  function formatRate(rate) {
    return rate.toFixed(2).replace(/\.00$/, "") + "%";
  }

  const rateValueEl = document.getElementById("rateValue");
  const rateStatusEl = document.getElementById("rateStatus");
  const rateHistoryBody = document.querySelector("#rateHistoryTable tbody");
  const refreshBtn = document.getElementById("refreshRateBtn");
  const editBtn = document.getElementById("editRateBtn");
  const editForm = document.getElementById("rateEditForm");
  const manualRateInput = document.getElementById("manualRateInput");
  const manualDateInput = document.getElementById("manualDateInput");
  const cancelManualBtn = document.getElementById("cancelManualRate");

  function renderHistory(events) {
    rateHistoryBody.innerHTML = "";
    if (!events || events.length === 0) return;
    events.slice(0, 8).forEach(({ date, rate }) => {
      const tr = document.createElement("tr");
      const tdDate = document.createElement("td");
      tdDate.textContent = formatDateLong(date);
      const tdRate = document.createElement("td");
      tdRate.textContent = formatRate(rate);
      tr.append(tdDate, tdRate);
      rateHistoryBody.appendChild(tr);
    });
  }

  function renderRate(state) {
    const manual = loadManualOverride();
    if (manual) {
      rateValueEl.textContent = formatRate(manual.rate);
      rateStatusEl.textContent =
        "Manually entered · as of " + formatDateLong(manual.date);
    } else if (state.source === "live") {
      rateValueEl.textContent = formatRate(state.latest.rate);
      rateStatusEl.textContent =
        "Live from Bank of England · as of " + formatDateLong(state.latest.date) +
        " · fetched " + new Date(state.fetchedAt).toLocaleString("en-GB");
    } else if (state.source === "cache") {
      rateValueEl.textContent = formatRate(state.latest.rate);
      rateStatusEl.textContent =
        "As of " + formatDateLong(state.latest.date) +
        " · from last successful fetch on " + new Date(state.fetchedAt).toLocaleDateString("en-GB");
    } else {
      rateValueEl.textContent = formatRate(state.latest.rate);
      rateStatusEl.textContent =
        "As of " + formatDateLong(state.latest.date) +
        " · built-in reference data (live fetch unavailable in this browser — try Refresh, or Edit manually after checking bankofengland.co.uk)";
    }
    renderHistory(state.events);
  }

  async function initRate() {
    const cached = loadCache();
    let state;
    if (cached) {
      state = { ...cached, source: "cache" };
      renderRate(state);
    } else {
      const events = toChangeEvents(SEED_HISTORY.map((r) => r));
      state = { latest: SEED_HISTORY[SEED_HISTORY.length - 1], events, fetchedAt: null, source: "seed" };
      renderRate(state);
    }
    await refreshLive(state);
  }

  async function refreshLive(fallbackState) {
    rateStatusEl.textContent = "Checking Bank of England for the latest rate…";
    try {
      const live = await fetchLiveRate();
      const state = { latest: live.latest, events: live.events, fetchedAt: live.fetchedAt, source: "live" };
      saveCache(state);
      renderRate(state);
    } catch (err) {
      renderRate(fallbackState || { latest: SEED_HISTORY[SEED_HISTORY.length - 1], events: toChangeEvents(SEED_HISTORY), source: "seed" });
    }
  }

  refreshBtn.addEventListener("click", () => {
    const cached = loadCache();
    const fallback = cached
      ? { ...cached, source: "cache" }
      : { latest: SEED_HISTORY[SEED_HISTORY.length - 1], events: toChangeEvents(SEED_HISTORY), source: "seed" };
    refreshLive(fallback);
  });

  editBtn.addEventListener("click", () => {
    const manual = loadManualOverride();
    const cached = loadCache();
    const base = manual || (cached && cached.latest) || SEED_HISTORY[SEED_HISTORY.length - 1];
    manualRateInput.value = base.rate;
    manualDateInput.value = base.date;
    editForm.classList.remove("hidden");
  });

  cancelManualBtn.addEventListener("click", () => {
    editForm.classList.add("hidden");
  });

  editForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const rate = parseFloat(manualRateInput.value);
    const date = manualDateInput.value;
    if (isNaN(rate) || !date) return;
    localStorage.setItem(STORAGE_KEYS.manualRate, JSON.stringify({ rate, date }));
    editForm.classList.add("hidden");
    const cached = loadCache();
    const state = cached
      ? { ...cached, source: "cache" }
      : { latest: SEED_HISTORY[SEED_HISTORY.length - 1], events: toChangeEvents(SEED_HISTORY), source: "seed" };
    renderRate(state);
  });

  initRate();

  /* ---------------------------------------------------------------
   * Mortgage profile + LTV
   * --------------------------------------------------------------- */

  const DEFAULT_PROFILE = {
    lender: "Barclays",
    region: "England",
    propertyValue: 465000,
    mortgageLeft: 316000,
    term: 36,
  };

  const lenderInput = document.getElementById("lender");
  const regionInput = document.getElementById("region");
  const propertyValueInput = document.getElementById("propertyValue");
  const mortgageLeftInput = document.getElementById("mortgageLeft");
  const termInput = document.getElementById("term");
  const termValueEl = document.getElementById("termValue");
  const ltvPercentEl = document.getElementById("ltvPercent");
  const ltvFillEl = document.getElementById("ltvFill");
  const ltvDetailEl = document.getElementById("ltvDetail");

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.profile);
      return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : { ...DEFAULT_PROFILE };
    } catch {
      return { ...DEFAULT_PROFILE };
    }
  }

  function saveProfile(profile) {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }

  function currentProfileFromForm() {
    return {
      lender: lenderInput.value,
      region: regionInput.value,
      propertyValue: parseFloat(propertyValueInput.value) || 0,
      mortgageLeft: parseFloat(mortgageLeftInput.value) || 0,
      term: parseInt(termInput.value, 10) || 1,
    };
  }

  function formatGBP(n) {
    return n.toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
  }

  function updateLTV() {
    const { propertyValue, mortgageLeft } = currentProfileFromForm();
    const ltv = propertyValue > 0 ? (mortgageLeft / propertyValue) * 100 : 0;
    ltvPercentEl.textContent = propertyValue > 0 ? ltv.toFixed(1) + "%" : "—";
    ltvFillEl.style.width = Math.min(100, Math.max(0, ltv)) + "%";
    ltvDetailEl.textContent = propertyValue > 0
      ? formatGBP(mortgageLeft) + " owed on " + formatGBP(propertyValue) + " property value"
      : "Enter a property value to calculate LTV";
  }

  function renderProfile(profile) {
    lenderInput.value = profile.lender;
    regionInput.value = profile.region;
    propertyValueInput.value = profile.propertyValue;
    mortgageLeftInput.value = profile.mortgageLeft;
    termInput.value = profile.term;
    termValueEl.textContent = profile.term;
    updateLTV();
  }

  function onProfileInput() {
    const profile = currentProfileFromForm();
    termValueEl.textContent = profile.term;
    saveProfile(profile);
    updateLTV();
  }

  [lenderInput, regionInput, propertyValueInput, mortgageLeftInput, termInput].forEach((el) => {
    el.addEventListener("input", onProfileInput);
    el.addEventListener("change", onProfileInput);
  });

  renderProfile(loadProfile());

  /* ---------------------------------------------------------------
   * Rate comparison table (manual entry)
   * --------------------------------------------------------------- */

  const comparisonRows = document.querySelectorAll("#comparisonTable tbody tr");

  function loadComparison() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.comparison);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveComparison() {
    const data = {};
    comparisonRows.forEach((row) => {
      const type = row.dataset.type;
      const rate = row.querySelector(".rate-input").value;
      const notes = row.querySelector(".notes-input").value;
      data[type] = { rate, notes };
    });
    localStorage.setItem(STORAGE_KEYS.comparison, JSON.stringify(data));
  }

  function renderComparison() {
    const data = loadComparison();
    comparisonRows.forEach((row) => {
      const type = row.dataset.type;
      const saved = data[type];
      if (saved) {
        row.querySelector(".rate-input").value = saved.rate || "";
        row.querySelector(".notes-input").value = saved.notes || "";
      }
    });
  }

  comparisonRows.forEach((row) => {
    row.querySelectorAll("input").forEach((input) => {
      input.addEventListener("input", saveComparison);
    });
  });

  renderComparison();
})();
