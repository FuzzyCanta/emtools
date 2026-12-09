"use strict";

const otitisGuide = "https://www.inesss.qc.ca/publications/repertoire-des-publications/publication/guide-dusage-optimal-otite-moyenne-aigue-oma-chez-lenfant-de-3-mois-et-plus.html";
const analgesicGuide = "https://www.urgencehsj.ca/protocoles/otite-moyenne-aigue/";
const medications = [
  {
    id: "acetaminophen",
    name: "Acetaminophen",
    minimumAge: 3,
    mgPerKg: 15,
    maximumDose: 1000,
    dailyLimit: { mgPerKg: 75, maximum: 4000 },
    schedule: "every 4–6 hours as needed, up to 5 doses in 24 hours",
    note: "Confirm the daily total across all acetaminophen products. Review dosing in liver disease.",
    strengths: [[32, "160 mg / 5 mL"], [80, "80 mg / mL"]],
    references: [
      [analgesicGuide, "CHU Sainte-Justine · dosing"],
      ["https://app.hhsc.ca/dose/pedsView.aspx?ID=2", "McMaster Children’s Hospital · daily limit"],
      ["https://www.aboutkidshealth.ca/how-to-give-acetaminophen-and-ibuprofen-for-fever", "SickKids · liquid strengths"]
    ]
  },
  {
    id: "ibuprofen",
    name: "Ibuprofen",
    minimumAge: 6,
    mgPerKg: 10,
    maximumDose: 400,
    dailyLimit: { mgPerKg: 40, maximum: 1600 },
    schedule: "every 6–8 hours as needed, up to 4 doses in 24 hours",
    note: "For ages 6 months and older. Avoid with significant dehydration, renal impairment, or active gastrointestinal bleeding.",
    strengths: [[20, "100 mg / 5 mL"], [40, "200 mg / 5 mL"]],
    references: [
      [analgesicGuide, "CHU Sainte-Justine · dosing"],
      ["https://academic.oup.com/pch/article/27/7/429/6885178", "CPS · precautions and daily limit"],
      ["https://www.aboutkidshealth.ca/how-to-give-acetaminophen-and-ibuprofen-for-fever", "SickKids · liquid strengths"]
    ]
  },
  {
    id: "amoxicillin",
    name: "Amoxicillin",
    minimumAge: 3,
    mgPerKg: 45,
    maximumDose: 2000,
    schedule: "every 12 hours (90 mg/kg/day)",
    note: "INESSS first-line high-dose regimen for acute otitis media when antibiotics are indicated.",
    antibiotic: true,
    strengths: [[25, "125 mg / 5 mL"], [50, "250 mg / 5 mL"]],
    references: [
      [otitisGuide, "INESSS · acute otitis media"],
      ["https://health-products.canada.ca/noc-ac/nocInfo?no=31514", "Health Canada · liquid strengths"]
    ]
  },
  {
    id: "amoxicillin-clavulanate",
    name: "Amoxicillin–clavulanate",
    minimumAge: 3,
    mgPerKg: 45,
    maximumDose: 1500,
    schedule: "every 12 hours (90 mg/kg/day of amoxicillin)",
    note: "Dose by the amoxicillin component. This INESSS option uses a 7:1 formulation alone, for example with recent antibiotics or purulent conjunctivitis. Review the guide before choosing the regimen.",
    antibiotic: true,
    strengths: [[80, "400 mg amoxicillin / 57 mg clavulanate per 5 mL"]],
    references: [
      [otitisGuide, "INESSS · acute otitis media"],
      ["https://cps.ca/fr/documents/position/otite-moyenne-aigue", "CPS · 7:1 liquid strength"]
    ]
  }
];

const ageYears = document.getElementById("age-years");
const ageMonths = document.getElementById("age-months");
const weightInput = document.getElementById("patient-weight");
const ageError = document.getElementById("age-error");
const weightError = document.getElementById("weight-error");
const antibioticRegimen = document.getElementById("antibiotic-regimen");
const growthStatus = document.getElementById("growth-status");
const growthTable = document.getElementById("growth-table");
const growthCells = growthTable.querySelectorAll("td");
const fluidStatus = document.getElementById("fluid-status");
const fluidResults = document.getElementById("fluid-results");
const fluidDaily = document.getElementById("fluid-daily");
const fluidHourly = document.getElementById("fluid-hourly");
const medicationTemplate = document.getElementById("medication-card");
const numberFormat = new Intl.NumberFormat("en-CA", { maximumFractionDigits: 2 });
const growthFormat = new Intl.NumberFormat("en-CA", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const medicationCards = medications.map(medication => {
  const card = medicationTemplate.content.firstElementChild.cloneNode(true);
  card.querySelector("h3").textContent = medication.name;
  const component = medication.id === "amoxicillin-clavulanate" ? " of amoxicillin" : "";
  card.querySelector(".regimen").textContent =
    `${medication.mgPerKg} mg/kg/dose${component} by mouth ${medication.schedule}. Max ${numberFormat.format(medication.maximumDose)} mg/dose.`;
  card.querySelector(".reference-note").textContent = medication.note;
  const strength = card.querySelector("select");
  strength.id = `${medication.id}-strength`;
  card.querySelector("label").htmlFor = strength.id;
  for (const [mgPerMl, label] of medication.strengths) {
    strength.add(new Option(label, mgPerMl));
  }
  const links = card.querySelector(".reference-links");
  links.replaceChildren();
  for (const [index, [href, title]] of medication.references.entries()) {
    if (index) links.append(" · ");
    const link = document.createElement("a");
    link.href = href;
    link.textContent = title;
    links.append(link);
  }
  document.getElementById(medication.antibiotic ? "antibiotics" : "analgesics").append(card);
  return {
    medication,
    strength,
    status: card.querySelector(".dose-status"),
    results: card.querySelector("dl"),
    dose: card.querySelector("[data-dose]"),
    volume: card.querySelector("[data-volume]"),
    daily: card.querySelector("[data-daily]")
  };
});

function readPatient() {
  const hasAge = ageYears.value !== "" || ageMonths.value !== "";
  const years = ageYears.value === "" ? 0 : ageYears.valueAsNumber;
  const months = ageMonths.value === "" ? 0 : ageMonths.valueAsNumber;
  const age = years * 12 + months;
  const invalidAge = !ageYears.validity.valid || !ageMonths.validity.valid || age > 240;
  const weight = weightInput.valueAsNumber;
  const validWeight = Number.isFinite(weight) && weight > 0;
  const invalidWeight = weightInput.validity.badInput || (weightInput.value !== "" && !validWeight);

  ageError.hidden = !invalidAge;
  ageYears.setAttribute("aria-invalid", String(!ageYears.validity.valid || age > 240));
  ageMonths.setAttribute("aria-invalid", String(!ageMonths.validity.valid || age > 240));
  weightError.hidden = !invalidWeight;
  weightInput.setAttribute("aria-invalid", String(invalidWeight));
  return {
    age: hasAge && !invalidAge ? age : null,
    weight: validWeight ? weight : null
  };
}

function updateGrowth(age) {
  const reference = age === null || typeof pediatricWeightReference === "undefined"
    ? null
    : pediatricWeightReference[age];
  growthTable.hidden = !reference;
  if (!reference) {
    growthStatus.textContent = age === null ? "Enter an age to see reference percentiles." : "Growth reference unavailable.";
    return;
  }
  growthStatus.textContent = age < 24
    ? "WHO · birth to under 2 years · kg"
    : "CDC 2000 · ages 2 through 20 years · kg";
  growthCells.forEach((cell, index) => {
    cell.textContent = growthFormat.format(reference[index]);
  });
}

function setMetric(output, value, unit) {
  output.parentElement.hidden = value === null;
  output.textContent = value === null ? "" : `${numberFormat.format(value)} ${unit}`;
}

function updateMedication(card, { age, weight }) {
  const { medication, strength, status, results, dose, volume, daily } = card;
  let message = "";
  if (age === null) message = "Enter the patient’s age.";
  else if (age < medication.minimumAge || age >= 216) {
    message = `This calculation covers ages ${medication.minimumAge} months to under 18 years.`;
  } else if (medication.antibiotic && antibioticRegimen.value !== medication.id) {
    message = "Select this regimen to calculate its dose.";
  } else if (weight === null) message = "Enter a measured weight.";

  status.hidden = !message;
  status.textContent = message;
  strength.disabled = Boolean(message);
  results.hidden = Boolean(message);
  if (message) return;

  const milligrams = Math.min(weight * medication.mgPerKg, medication.maximumDose);
  const mgPerMl = Number(strength.value);
  const maximum = medication.dailyLimit
    ? Math.min(weight * medication.dailyLimit.mgPerKg, medication.dailyLimit.maximum)
    : null;

  setMetric(dose, milligrams, "mg");
  setMetric(volume, mgPerMl ? milligrams / mgPerMl : null, "mL");
  setMetric(daily, maximum, "mg");
}

function updateFluids({ age, weight }) {
  let message = "";
  if (age === null) message = "Enter the patient’s age.";
  else if (age < 1 || age >= 192) message = "This calculation covers ages 1 month to under 16 years.";
  else if (weight === null) message = "Enter a measured weight.";

  let dailyVolume = null;
  if (!message) {
    dailyVolume = Math.min(weight, 10) * 100 +
      Math.min(Math.max(weight - 10, 0), 10) * 50 +
      Math.max(weight - 20, 0) * 20;
    if (!Number.isFinite(dailyVolume)) message = "Check the measured weight.";
  }

  fluidStatus.hidden = !message;
  fluidStatus.textContent = message;
  fluidResults.hidden = Boolean(message);
  if (message) return;

  setMetric(fluidDaily, dailyVolume, "mL/24 h");
  setMetric(fluidHourly, dailyVolume / 24, "mL/h");
}

function updateReference() {
  const patient = readPatient();
  updateGrowth(patient.age);
  medicationCards.forEach(card => updateMedication(card, patient));
  updateFluids(patient);
}

const page = document.querySelector(".reference-page");
page.addEventListener("input", updateReference);
page.addEventListener("change", updateReference);
document.getElementById("clear-reference").addEventListener("click", () => {
  for (const input of [ageYears, ageMonths, weightInput]) input.value = "";
  antibioticRegimen.value = "";
  for (const card of medicationCards) card.strength.value = "";
  updateReference();
  ageYears.focus();
});
updateReference();
