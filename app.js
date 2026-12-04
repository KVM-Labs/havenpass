// Optional: Paste your deployed Cloudflare Worker URL below once live
const WORKER_URL = "";
const AFFILIATE_MARKER = "havenpass";

const CORRIDOR_DATA = {
  SAP: {
    hubName: "San Pedro Sula (Honduras)",
    baseFare: 589,
    itineraries: [
      {
        id: "HP-SAP-1",
        airlineTitle: "United + Copa Airlines Interline",
        routeMeta: "{ORIGIN} -> PTY (3h 45m layover) -> SAP · Boeing 737-800 on all legs · Fits 24+ supply tubs",
        codes: "UA 1482 -> CM 415",
        isDaytimeArrival: true,
        durationMins: 510,
        bufferMins: 225,
        layoverHub: "PTY",
        tubFeePerUnit: 0,
        fareOffset: 0,
        bagBadge: "✓ Bags Checked Through to Final Stop",
        transitAlert: "🛂 Airside transfer in Panama City (PTY) — No transit visa or customs re-check",
        deskAction: "Baggage Desk Action: Call Copa Group/Humanitarian Desk 72h prior to log excess tubs in PNR.",
        lounge: {
          title: "Layover Haven Lounge: Copa Club Panama (PTY T2) — Passport & Boarding Pass Matched",
          sub: "Tied to traveler passport & active boarding pass",
          price: "+$34/person",
          url: "https://prioritypass.com"
        }
      },
      {
        id: "HP-SAP-2",
        airlineTitle: "American Airlines Direct / DFW Hub",
        routeMeta: "{ORIGIN} -> DFW (2h 20m layover) -> SAP · Mainline 737 · Humanitarian 2x50lb waiver eligible",
        codes: "AA 1140 -> AA 2281",
        isDaytimeArrival: true,
        durationMins: 445,
        bufferMins: 140,
        layoverHub: "DFW",
        tubFeePerUnit: 35,
        fareOffset: -24,
        bagBadge: "✓ Bags Checked Through to Final Stop",
        transitAlert: "🛂 US-side connection in Dallas (DFW) — Single-ticket interline baggage transfer",
        deskAction: "Baggage Desk Action: Present 501(c)(3) / NGO letter at check-in for humanitarian tub fee waiver.",
        lounge: {
          title: "Layover Haven Lounge: The Club DFW (Terminal D) — Group Day Pass Eligible",
          sub: "Tied to traveler passport & active boarding pass",
          price: "+$45/person",
          url: "https://plazapremiumlounge.com"
        }
      }
    ]
  },
  JRO: {
    hubName: "Kilimanjaro / Arusha (East Africa)",
    baseFare: 978,
    itineraries: [
      {
        id: "HP-JRO-1",
        airlineTitle: "Ethiopian Airlines + Precision Air (East Africa)",
        routeMeta: "{ORIGIN} -> ADD (4h 20m layover) -> JRO · 2x 50lb Bags FREE Humanitarian Allowance · ATR-72 regional leg",
        codes: "ET 501 -> PW 426",
        isDaytimeArrival: true,
        durationMins: 1180,
        bufferMins: 260,
        layoverHub: "ADD",
        tubFeePerUnit: 0,
        fareOffset: 0,
        bagBadge: "✓ Bags Checked Through to Final Stop",
        transitAlert: "🛂 Airside transfer in Addis Ababa (ADD) — Avoids EU/UK transit visas",
        deskAction: "Baggage Desk Action: Confirm ATR-72 regional weight balance for 2x 50lb medical/supply tubs 72h prior.",
        lounge: {
          title: "Layover Haven Lounge: Cloud Nine / Plaza Partner (ADD T2)",
          sub: "Tied to traveler passport & active boarding pass",
          price: "+$38/person",
          url: "https://plazapremiumlounge.com"
        }
      }
    ]
  },
  CUZ: {
    hubName: "Cusco (Peru / Andes)",
    baseFare: 645,
    itineraries: [
      {
        id: "HP-CUZ-1",
        airlineTitle: "LATAM Airlines Peru (LIM Hub)",
        routeMeta: "{ORIGIN} -> LIM (3h 15m layover) -> CUZ · Airbus A320 · Morning mountain weather window",
        codes: "LA 2461 -> LA 2045",
        isDaytimeArrival: true,
        durationMins: 690,
        bufferMins: 195,
        layoverHub: "LIM",
        tubFeePerUnit: 40,
        fareOffset: 0,
        bagBadge: "✓ Customs Re-Check in LIM (3h 15m Buffer)",
        transitAlert: "🛂 Peru entry in Lima (LIM) — Claim & drop supply tubs at domestic transfer belt right after customs",
        deskAction: "Baggage Desk Action: Book morning LIM -> CUZ flight before 11:00 am to avoid afternoon Andes wind delays.",
        lounge: {
          title: "Layover Haven Lounge: Sumaq VIP Lounge (LIM Domestic)",
          sub: "Tied to traveler passport & active boarding pass",
          price: "+$32/person",
          url: "https://prioritypass.com"
        }
      }
    ]
  }
};

const MONTHS = [
  { name: "Jan", code: "2027-01", mult: 0.93 },
  { name: "Feb", code: "2027-02", mult: 0.90 },
  { name: "Mar", code: "2027-03", mult: 0.97 },
  { name: "Apr", code: "2027-04", mult: 1.02 },
  { name: "May", code: "2027-05", mult: 0.95 },
  { name: "Jun", code: "2027-06", mult: 1.16 }
];
let liveMonthPrices = null;
let state = {
  origin: "IAH",
  dest: "SAP",
  nearbyOrigin: true,
  nearbyDest: false,
  teamSize: 12,
  tubs: 24,
  tripDays: 10,
  selectedMonthIdx: 2,
  sortBy: "mission",
  minBuffer: 90,
  arrivalWindow: "any",
  excludedHubs: []
};

const themeToggle = document.getElementById("themeToggle");
const gearToggleBtn = document.getElementById("gearToggleBtn");
const advancedFilterDrawer = document.getElementById("advancedFilterDrawer");
const activeFilterCount = document.getElementById("activeFilterCount");
const originInput = document.getElementById("originInput");
const destInput = document.getElementById("destInput");
const nearbyOrigin = document.getElementById("nearbyOrigin");
const nearbyDest = document.getElementById("nearbyDest");
const teamSizeSelect = document.getElementById("teamSizeSelect");
const tubCountSelect = document.getElementById("tubCountSelect");
const tripLengthSelect = document.getElementById("tripLengthSelect");
const flexibleDatesToggle = document.getElementById("flexibleDatesToggle");
const minBufferSelect = document.getElementById("minBufferSelect");
const arrivalWindowSelect = document.getElementById("arrivalWindowSelect");
const excludeHubInput = document.getElementById("excludeHubInput");
const fareMatrixSection = document.getElementById("fareMatrixSection");
const fareMatrixGrid = document.getElementById("fareMatrixGrid");
const flightResults = document.getElementById("flightResults");

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").then(() => {
      document.getElementById("offlineBadge").hidden = false;
    }).catch(() => {});
  });
}

themeToggle.addEventListener("click", () => {
  const root = document.documentElement;
  const next = root.getAttribute("data-theme") === "night" ? "day" : "night";
  root.setAttribute("data-theme", next);
  themeToggle.textContent = next === "night" ? "☀ Day" : "🌙 Night";
});

gearToggleBtn.addEventListener("click", () => {
  const isHidden = advancedFilterDrawer.hidden;
  advancedFilterDrawer.hidden = !isHidden;
  gearToggleBtn.setAttribute("aria-expanded", String(isHidden));
});

document.getElementById("resetFiltersBtn").addEventListener("click", () => {
  minBufferSelect.value = "90";
  arrivalWindowSelect.value = "any";
  excludeHubInput.value = "";
  syncAndRender();
});

document.querySelectorAll(".pill-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    originInput.value = btn.dataset.from;
    destInput.value = btn.dataset.to;
    fetchLiveWorkerFares();
    syncAndRender();
  });
});

document.getElementById("swapBtn").addEventListener("click", () => {
  const tmp = originInput.value;
  originInput.value = destInput.value;
  destInput.value = tmp;
  fetchLiveWorkerFares();
  syncAndRender();
});

document.querySelectorAll(".sort-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".sort-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.sortBy = btn.dataset.sort;
    renderFlights();
  });
});

document.getElementById("flightSearchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  fetchLiveWorkerFares();
  syncAndRender();
});

[
  nearbyOrigin, nearbyDest, teamSizeSelect, tubCountSelect,
  tripLengthSelect, flexibleDatesToggle, minBufferSelect, arrivalWindowSelect
].forEach((el) => el.addEventListener("change", syncAndRender));

[originInput, destInput, excludeHubInput].forEach((el) => el.addEventListener("change", syncAndRender));

function extractIata(raw, fallback) {
  const clean = (raw || fallback).trim().toUpperCase();
  const match = clean.match(/^([A-Z]{3})\b/);
  return match ? match[1] : clean.slice(0, 3);
}

async function fetchLiveWorkerFares() {
  if (!WORKER_URL) return;
  try {
    const o = extractIata(originInput.value, "IAH");
    const d = extractIata(destInput.value, "SAP");
    const res = await fetch(`${WORKER_URL}?origin=${o}&dest=${d}&days=${tripLengthSelect.value}`);
    const data = await res.json();
    if (data && data.ok && data.monthPrices) {
      liveMonthPrices = data.monthPrices;
      renderMatrix();
      renderFlights();
    }
  } catch (_) {
    liveMonthPrices = null;
  }
}
function buildPartnerCheckoutUrl() {
  const m = MONTHS[state.selectedMonthIdx];
  const bagsPerPax = Math.min(2, Math.ceil(state.tubs / Math.max(1, state.teamSize)));
  const params = new URLSearchParams({
    transport: "aircraft",
    adults: String(state.teamSize),
    bags: String(bagsPerPax),
    enableSelfTransfer: "false",
    enableTrueHiddenCity: "false",
    affilid: AFFILIATE_MARKER
  });
  if (state.excludedHubs.length > 0) {
    params.set("stopoverCountriesExclude", state.excludedHubs.join(","));
  }
  return `https://kiwi.com{state.origin}/${state.dest}/${m.code}-01_${m.code}-28/?${params.toString()}`;
}

function getCorridor() {
  const code = state.dest;
  if (CORRIDOR_DATA[code]) return CORRIDOR_DATA[code];
  return {
    hubName: `${code} Regional Mission Hub`,
    baseFare: 640,
    itineraries: CORRIDOR_DATA.SAP.itineraries.map((item) => ({
      ...item,
      routeMeta: item.routeMeta.replace(/SAP/g, code)
    }))
  };
}

function updateFilterBadgeCount() {
  let count = 0;
  if (state.minBuffer > 60) count++;
  if (state.arrivalWindow !== "any") count++;
  if (state.excludedHubs.length > 0) count++;
  if (document.getElementById("protectedOnlyToggle").checked) count++;
  activeFilterCount.textContent = String(count);
}

function syncAndRender() {
  state.origin = extractIata(originInput.value, "IAH");
  state.dest = extractIata(destInput.value, "SAP");
  state.nearbyOrigin = nearbyOrigin.checked;
  state.nearbyDest = nearbyDest.checked;
  state.teamSize = Number(teamSizeSelect.value);
  state.tubs = Number(tubCountSelect.value);
  state.tripDays = Number(tripLengthSelect.value);
  state.minBuffer = Number(minBufferSelect.value);
  state.arrivalWindow = arrivalWindowSelect.value;
  state.excludedHubs = excludeHubInput.value
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  updateFilterBadgeCount();
  fareMatrixSection.style.display = flexibleDatesToggle.checked ? "block" : "none";
  renderMatrix();
  renderFlights();
}

function renderMatrix() {
  const corridor = getCorridor();
  document.getElementById("matrixTubLabel").textContent = `${state.tubs} supply tubs`;
  document.getElementById("matrixDaysLabel").textContent = `${state.tripDays}-day`;

  const prices = MONTHS.map((m, idx) => {
    const base = liveMonthPrices && liveMonthPrices[idx] ? liveMonthPrices[idx] : Math.round(corridor.baseFare * m.mult);
    return base * state.teamSize;
  });
  const minPrice = Math.min(...prices);

  fareMatrixGrid.innerHTML = MONTHS.map((m, idx) => {
    const total = prices[idx];
    const isBest = total === minPrice;
    const isSelected = idx === state.selectedMonthIdx;
    return `
      <button type="button" class="matrix-cell ${isBest ? "best-fare" : ""} ${isSelected ? "selected" : ""}" data-idx="${idx}">
        <span class="matrix-month">${m.name} (${state.tripDays}d)</span>
        <span class="matrix-price">$${total.toLocaleString()}</span>
      </button>
    `;
  }).join("");

  fareMatrixGrid.querySelectorAll(".matrix-cell").forEach((cell) => {
    cell.addEventListener("click", () => {
      state.selectedMonthIdx = Number(cell.dataset.idx);
      renderMatrix();
      renderFlights();
    });
  });
}

function renderFlights() {
  const corridor = getCorridor();
  const monthMult = MONTHS[state.selectedMonthIdx].mult;
  const liveBase = liveMonthPrices && liveMonthPrices[state.selectedMonthIdx] ? liveMonthPrices[state.selectedMonthIdx] : null;
  const nearbyDiscount = state.nearbyOrigin ? -15 : 0;
  const checkoutUrl = buildPartnerCheckoutUrl();

  let filtered = corridor.itineraries.filter((item) => {
    if (item.bufferMins < state.minBuffer) return false;
    if (state.arrivalWindow === "daytime" && !item.isDaytimeArrival) return false;
    if (state.excludedHubs.includes(item.layoverHub)) return false;
    return true;
  });

  let enriched = filtered.map((item) => {
    const perPerson = liveBase
      ? Math.max(199, liveBase + item.fareOffset + nearbyDiscount)
      : Math.round((corridor.baseFare + item.fareOffset + nearbyDiscount) * monthMult);
    const totalTubCost = state.tubs * item.tubFeePerUnit;
    const grandTotal = perPerson * state.teamSize + totalTubCost;
    return { ...item, perPerson, totalTubCost, grandTotal };
  });

  if (state.sortBy === "price") {
    enriched.sort((a, b) => a.grandTotal - b.grandTotal);
  } else if (state.sortBy === "duration") {
    enriched.sort((a, b) => a.durationMins - b.durationMins);
  }

  document.getElementById("resultsCount").textContent = `${enriched.length} Protected Itineraries`;
  document.getElementById("routeSummaryBadge").textContent =
    `${state.origin}${state.nearbyOrigin ? " (+Nearby)" : ""} → ${state.dest} · ${state.teamSize} Pax · ${state.tubs} Tubs`;

  if (enriched.length === 0) {
    flightResults.innerHTML = `
      <div class="empty-state-card">
        <p><strong>No protected itineraries match your current gear filters.</strong></p>
        <p>Tap the top-right <strong>Sliders Icon</strong> to adjust layover buffer or excluded hubs.</p>
      </div>
    `;
    return;
  }

  flightResults.innerHTML = enriched.map((flight) => {
    const metaText = flight.routeMeta.replace(/\{ORIGIN\}/g, state.origin);
    return `
      <article class="flight-card">
        <div class="card-title-row">
          <h3 class="card-airline-title">${flight.airlineTitle}</h3>
        </div>
        <p class="card-route-meta">${metaText}</p>
        <div class="flight-codes-line">${flight.codes}</div>

        <div class="price-headline-block">
          <div class="price-per-person">$${flight.perPerson.toLocaleString()} <span>/ person</span></div>
          <div class="price-group-est">
            All-in Group Est: $${flight.grandTotal.toLocaleString()} (${state.teamSize} Pax · ${state.tubs} Tubs)
          </div>
        </div>

        <div class="status-pill-green">${flight.bagBadge}</div>
        <div class="transit-visa-box">${flight.transitAlert}</div>
        <div class="baggage-desk-box">${flight.deskAction}</div>

        <div class="lounge-dashed-box">
          <p class="lounge-dashed-title">${flight.lounge.title}</p>
          <p class="lounge-dashed-sub">${flight.lounge.sub}</p>
          <div class="lounge-footer-row">
            <span class="lounge-price-tag">${flight.lounge.price}</span>
            <a href="${flight.lounge.url}" target="_blank" rel="noopener noreferrer" class="lounge-link">
              Reserve Lounge Pass ↗
            </a>
          </div>
        </div>

        <div class="card-cta-stack">
          <a href="${checkoutUrl}" target="_blank" rel="noopener noreferrer" class="btn-emerald-cta">
            Continue to Partner Checkout (${state.teamSize} Pax) ↗
          </a>
          <button type="button" class="btn-art-save save-art-btn" data-flight="${flight.id}">
            🔒 Save as Encrypted Art File
          </button>
        </div>
      </article>
    `;
  }).join("");

  flightResults.querySelectorAll(".save-art-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = enriched.find((f) => f.id === btn.dataset.flight);
      openPacketModal(chosen);
    });
  });
}

const vaultModal = document.getElementById("vaultModal");
const packetOutput = document.getElementById("packetOutput");

function openPacketModal(flight) {
  const corridor = getCorridor();
  const chosen = flight || corridor.itineraries[0];
  const monthName = MONTHS[state.selectedMonthIdx].name;

  packetOutput.value = [
    `HAVENPASS ENCRYPTED MISSION PACKET (KVM LABS)`,
    `Airline: ${chosen.airlineTitle} (${chosen.codes})`,
    `Route: ${chosen.routeMeta.replace(/\{ORIGIN\}/g, state.origin)}`,
    `Window: ${monthName} (${state.tripDays} Days) | Team: ${state.teamSize} Pax | Supply Tubs: ${state.tubs}`,
    `Transit Alert: ${chosen.transitAlert}`,
    `${chosen.deskAction}`,
    `Lounge: ${chosen.lounge.title} (${chosen.lounge.price})`,
    `Lock inside Kaleidoscope Glyph PNG at https://github.io`
  ].join("\n");

  vaultModal.hidden = false;
}

document.getElementById("openVaultBtn").addEventListener("click", () => openPacketModal(null));
document.getElementById("closeVaultBtn").addEventListener("click", () => (vaultModal.hidden = true));
vaultModal.addEventListener("click", (e) => {
  if (e.target === vaultModal) vaultModal.hidden = true;
});

document.getElementById("copyPacketBtn").addEventListener("click", async () => {
  await navigator.clipboard.writeText(packetOutput.value);
  const btn = document.getElementById("copyPacketBtn");
  btn.textContent = "✓ Copied to Clipboard";
  setTimeout(() => (btn.textContent = "Copy Packet Text"), 2000);
});

syncAndRender();
