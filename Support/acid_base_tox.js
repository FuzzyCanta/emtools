"use strict";

const concentration = "mmol/L";
const osmolality = "mOsm/kg";
const pressure = "mmHg";
const inputGroups = [
  {
    title: "Gaz du sang",
    fields: [
      { id: "ph", label: "pH" },
      { id: "pco2", label: "PaCO₂", unit: pressure },
      { id: "hco3", label: "HCO₃⁻", unit: concentration },
      { id: "lactate", label: "Lactate", unit: concentration, allowZero: true }
    ]
  },
  {
    title: "Biochimie",
    fields: [
      { id: "na", label: "Sodium (Na⁺)", unit: concentration },
      { id: "k", label: "Potassium (K⁺)", unit: concentration },
      { id: "cl", label: "Chlorure (Cl⁻)", unit: concentration },
      { id: "glucose", label: "Glucose", unit: concentration },
      { id: "urea", label: "Urée", unit: concentration, allowZero: true },
      { id: "albumin", label: "Albumine", unit: "g/L" }
    ]
  },
  {
    title: "Osmolalité et éthanol",
    fields: [
      { id: "osmMeasured", label: "Osmolalité mesurée", unit: osmolality },
      { id: "roh", label: "Éthanolémie", unit: concentration, allowZero: true }
    ]
  }
];

const decimal = new Intl.NumberFormat("fr-CA", { maximumFractionDigits: 2 });
const anionGap = ({ na, cl, hco3 }) => na - (cl + hco3);
const calculatedOsmolality = ({ na, glucose, urea }) => 2 * na + glucose + urea;
const osmolalGap = values => values.osmMeasured - calculatedOsmolality(values);
const winterEstimate = ({ hco3 }) => 1.5 * hco3 + 8;
const winterContext = "À interpréter en cas d’acidose métabolique.";
const deltaAnionGap = values => anionGap(values) - 12;
const deltaBicarbonate = ({ hco3 }) => 24 - hco3;

const resultGroups = [
  {
    title: "Acidose métabolique",
    results: [
      {
        id: "anionGap", label: "Gap anionique (GA)", unit: concentration, requires: ["na", "cl", "hco3"],
        calculate: anionGap, reference: "Repère 4 à 12 mmol/L",
        formula: "Na⁺ − (Cl⁻ + HCO₃⁻)"
      },
      {
        id: "corrAnionGap", label: "GA corrigé pour l’albumine", unit: concentration,
        requires: ["na", "cl", "hco3", "albumin"],
        calculate: values => anionGap(values) + 0.25 * (40 - values.albumin),
        formula: "GA + 0,25 × (40 − albumine en g/L)"
      },
      {
        id: "sid", label: "Strong ion difference (SID)", unit: concentration,
        requires: ["na", "k", "cl", "lactate"],
        calculate: ({ na, k, cl, lactate }) => (na + k) - cl - lactate,
        formula: "(Na⁺ + K⁺) − Cl⁻ − lactate (formule simplifiée)"
      },
      {
        id: "baseExcess", label: "Excès de base estimé", unit: concentration, requires: ["ph", "hco3"],
        calculate: ({ ph, hco3 }) => 0.9287 * (hco3 - 24.4 + 14.83 * (ph - 7.40)),
        reference: "Repère −2 à +2 mmol/L",
        formula: "0,9287 × [HCO₃⁻ − 24,4 + 14,83 × (pH − 7,40)]"
      }
    ]
  },
  {
    title: "Compensation respiratoire",
    results: [
      {
        id: "expectedPco2Display", label: "PCO₂ attendue (Winter)", unit: pressure, requires: ["hco3"],
        calculate: winterEstimate, reference: winterContext,
        format: center => `${decimal.format(center - 2)} à ${decimal.format(center + 2)}`,
        formula: "1,5 × HCO₃⁻ + 8 ± 2 mmHg"
      },
      {
        id: "winterComparison", label: "PaCO₂ mesurée et plage attendue", unit: pressure,
        requires: ["hco3", "pco2"], calculate: ({ pco2 }) => pco2,
        detail: (pco2, values) => {
          const center = winterEstimate(values);
          if (pco2 < center - 2) return "Sous la plage attendue";
          if (pco2 > center + 2) return "Au-dessus de la plage attendue";
          return "Dans la plage attendue";
        }
      }
    ]
  },
  {
    title: "Trou osmolaire et toxicologie",
    results: [
      {
        id: "corrNa", label: "Sodium corrigé pour la glycémie", unit: concentration, requires: ["na", "glucose"],
        calculate: ({ na, glucose }) => glucose > 5.5 ? na + 0.016 * (glucose * 18 - 100) : null,
        unavailable: "Calcul proposé si le glucose dépasse 5,5 mmol/L.",
        formula: "Na⁺ + 0,016 × (glucose × 18 − 100) si le glucose dépasse 5,5 mmol/L"
      },
      {
        id: "calcOsm", label: "Osmolalité calculée", unit: osmolality, requires: ["na", "glucose", "urea"],
        calculate: calculatedOsmolality, reference: "Repère 275 à 295 mOsm/kg",
        formula: "2 × Na⁺ + glucose + urée"
      },
      {
        id: "osmGap", label: "Gap osmolaire", unit: osmolality,
        requires: ["osmMeasured", "na", "glucose", "urea"],
        calculate: osmolalGap, reference: "Repère < 10 mOsm/kg",
        formula: "Osmolalité mesurée − osmolalité calculée"
      },
      {
        id: "rohosmGap", label: "Gap osmolaire corrigé pour l’éthanol", unit: osmolality,
        requires: ["osmMeasured", "na", "glucose", "urea", "roh"],
        calculate: values => osmolalGap(values) - values.roh * 1.25,
        formula: "Gap osmolaire − (1,25 × éthanolémie en mmol/L)"
      }
    ]
  },
  {
    title: "Delta–delta",
    results: [
      {
        id: "deltaAg", label: "Δ du gap anionique", unit: concentration,
        requires: ["na", "cl", "hco3"], calculate: deltaAnionGap, formula: "GA − 12"
      },
      {
        id: "deltaHco3", label: "Δ du bicarbonate", unit: concentration,
        requires: ["hco3"], calculate: deltaBicarbonate, formula: "24 − HCO₃⁻"
      },
      {
        id: "deltaDeltaRatio", label: "Rapport delta–delta", requires: ["na", "cl", "hco3"],
        calculate: values => {
          const delta = deltaBicarbonate(values);
          return delta === 0 ? null : deltaAnionGap(values) / delta;
        },
        unavailable: "Rapport indéfini quand le Δ du bicarbonate vaut 0.",
        reference: "À interpréter en cas d’acidose métabolique à GA élevé.",
        formula: "Δ du gap anionique ÷ Δ du bicarbonate"
      }
    ]
  }
];

const byId = id => document.getElementById(id);
const form = byId("measurements");
const reset = byId("reset");
const inputs = new Map();
const results = new Map();

function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

for (const group of inputGroups) {
  const section = element("section", "input-section");
  const title = element("h3", "", group.title);
  title.id = `input-group-${group.fields[0].id}`;
  section.setAttribute("aria-labelledby", title.id);
  const grid = element("div", "fields");
  for (const field of group.fields) {
    const wrapper = element("div", "field");
    const label = element("label", "", field.label);
    label.htmlFor = field.id;
    const measurement = element("div", "measurement");
    const input = element("input");
    input.id = field.id;
    input.type = "text";
    input.inputMode = "decimal";
    input.spellcheck = false;
    const unit = element("span", "unit", field.unit);
    unit.id = `unit_${field.id}`;
    const error = element("p", "field-error");
    error.id = `error_${field.id}`;
    error.hidden = true;
    input.setAttribute("aria-describedby", [field.unit && unit.id, error.id].filter(Boolean).join(" "));
    measurement.append(input);
    if (field.unit) measurement.append(unit);
    wrapper.append(label, measurement, error);
    grid.append(wrapper);
    inputs.set(field.id, { input, error, allowZero: field.allowZero });
  }
  section.append(title, grid);
  form.append(section);
}

for (const group of resultGroups) {
  const section = element("section", "result-group");
  const title = element("h3", "", group.title);
  title.id = `result-group-${group.results[0].id}`;
  section.setAttribute("aria-labelledby", title.id);
  const list = element("dl");
  for (const result of group.results) {
    const row = element("div", "result-row");
    const name = element("dt", "", result.label);
    const description = element("dd");
    const value = element("span", "result-value");
    value.id = `out_${result.id}`;
    const note = element("span", "result-note");
    description.append(value, note);
    if (result.reference) name.append(element("span", "reference", result.reference));
    row.append(name, description);
    list.append(row);
    results.set(result.id, { ...result, value, note });

    if (result.formula) {
      const formula = element("li");
      formula.append(element("strong", "", result.label), ` · ${result.formula}`);
      byId("formula-list").append(formula);
    }
  }
  section.append(title, list);
  byId("output-groups").append(section);
}

function readInput({ input, error, allowZero }) {
  const text = input.value.trim();
  let value = null;
  let message = "";
  if (text) {
    const number = Number(text.replace(",", "."));
    if (!/^\+?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(text) || !Number.isFinite(number)) {
      message = allowZero ? "Entrez un nombre positif ou nul." : "Entrez un nombre positif.";
    } else if (number === 0 && !allowZero) {
      message = "Entrez une valeur supérieure à 0.";
    } else {
      value = number;
    }
  }
  if (message) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
  error.textContent = message;
  error.hidden = !message;
  return value;
}

function updateResults() {
  const values = Object.fromEntries([...inputs].map(([id, field]) => [id, readInput(field)]));
  let count = 0;
  for (const result of results.values()) {
    const hasRequiredInputs = result.requires.every(id => values[id] !== null);
    const number = hasRequiredInputs ? result.calculate(values) : null;
    const available = Number.isFinite(number);
    if (available) {
      const formatted = result.format ? result.format(number) : decimal.format(number);
      result.value.textContent = [formatted, result.unit].filter(Boolean).join(" ");
      result.note.textContent = result.detail ? result.detail(number, values) : "";
      count++;
    } else {
      result.value.textContent = "";
      result.note.textContent = number === null
        ? (hasRequiredInputs ? result.unavailable : "")
        : "Valeur hors plage de calcul.";
    }
  }
  const countLabel = `${count} sur ${results.size} disponibles`;
  const countElement = byId("result-count");
  if (countElement.textContent !== countLabel) countElement.textContent = countLabel;
  const hasInput = [...inputs.values()].some(field => field.input.value !== "");
  reset.disabled = !hasInput;
}

form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("input", updateResults);

reset.addEventListener("click", () => {
  form.reset();
  updateResults();
  inputs.get("ph").input.focus();
});

updateResults();
byId("status").hidden = true;
byId("workspace").hidden = false;
byId("methods").hidden = false;
