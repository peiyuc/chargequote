const form = document.querySelector("#calculatorForm");
const priceRange = document.querySelector("#priceRange");
const summary = document.querySelector("#summary");
const breakdown = document.querySelector("#breakdown");
const leadForm = document.querySelector("#leadForm");
const leadStatus = document.querySelector("#leadStatus");

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const pricing = {
  base: [650, 1100],
  homeType: {
    single: [0, 0, "Standard access for most detached homes"],
    townhome: [100, 350, "Shared walls or parking layout may add labor"],
    condo: [300, 900, "HOA approval and parking access can add complexity"],
  },
  chargerType: {
    basic: [250, 500, "Basic Level 2 charger"],
    smart: [450, 850, "Smart charger hardware"],
    tesla: [475, 850, "Tesla Wall Connector hardware"],
    hardwired: [650, 1100, "Higher amperage hardwired charger"],
  },
  panel: {
    ready: [0, 0, "Panel appears installation-ready"],
    limited: [450, 1200, "Load management may be needed"],
    upgrade: [1800, 4500, "Electrical panel upgrade likely"],
    unknown: [250, 900, "Panel inspection recommended"],
  },
  distance: {
    short: [0, 150, "Short wiring run"],
    medium: [350, 800, "Moderate wiring run"],
    long: [850, 1800, "Long wiring run"],
    veryLong: [1600, 3200, "Complex wiring run"],
  },
  permit: [100, 400],
};

function getSelectedValue(id) {
  return document.querySelector(`#${id}`).value;
}

function addRange(total, item) {
  total.low += item[0];
  total.high += item[1];
}

function calculateEstimate() {
  const total = { low: pricing.base[0], high: pricing.base[1] };
  const rows = [
    ["Base labor", pricing.base],
  ];

  const home = pricing.homeType[getSelectedValue("homeType")];
  const charger = pricing.chargerType[getSelectedValue("chargerType")];
  const panel = pricing.panel[getSelectedValue("panel")];
  const distance = pricing.distance[getSelectedValue("distance")];
  const permitRequired = document.querySelector("#permit").checked;

  [home, charger, panel, distance].forEach((item) => addRange(total, item));

  rows.push(["Home complexity", home]);
  rows.push(["Charger", charger]);
  rows.push(["Panel", panel]);
  rows.push(["Wiring distance", distance]);

  if (permitRequired) {
    addRange(total, pricing.permit);
    rows.push(["Permit", pricing.permit]);
  }

  priceRange.textContent = `${money.format(total.low)} - ${money.format(total.high)}`;
  summary.textContent = buildSummary(total, panel, distance);
  breakdown.innerHTML = rows
    .map(([label, range]) => {
      return `<div><dt>${label}</dt><dd>${money.format(range[0])} - ${money.format(range[1])}</dd></div>`;
    })
    .join("");
}

function buildSummary(total, panel, distance) {
  if (total.high >= 5000) {
    return "This looks like a higher-value project. The electrical panel or wiring path may need professional review before quoting.";
  }

  if (panel[0] > 0 || distance[0] > 800) {
    return "This installation has moderate complexity. A licensed electrician should confirm panel capacity and wiring route.";
  }

  return "This looks like a straightforward Level 2 charger installation with manageable wiring and panel requirements.";
}

async function saveLead(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(leadForm).entries());
  const estimate = priceRange.textContent;
  const lead = {
    ...data,
    estimate,
    calculator: Object.fromEntries(new FormData(form).entries()),
    sourcePath: window.location.pathname,
    createdAt: new Date().toISOString(),
  };

  if (data.company) {
    leadForm.reset();
    return;
  }

  leadStatus.textContent = "Sending your quote request...";

  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(lead),
    });

    if (!response.ok) {
      throw new Error("Lead API request failed");
    }

    leadForm.reset();
    leadStatus.textContent = "Thanks. Your quote request was sent.";
  } catch (error) {
    saveLeadLocally(lead);
    leadForm.reset();
    leadStatus.textContent = "Thanks. Your quote request was saved locally for this MVP demo.";
  }
}

function saveLeadLocally(lead) {
  const leads = JSON.parse(localStorage.getItem("chargequote_leads") || "[]");
  leads.push(lead);
  localStorage.setItem("chargequote_leads", JSON.stringify(leads));
}

form.addEventListener("input", calculateEstimate);
leadForm.addEventListener("submit", saveLead);
calculateEstimate();
