/**
 * Blumentritt TOD Suitability Survey — Configuration & Study Metadata
 * ==================================================================
 * Replace `APPS_SCRIPT_WEBAPP_URL` below with your deployed Google Apps Script
 * Web App `/exec` URL (see `SETUP_GUIDE.md`).
 *
 * You can also override the endpoint dynamically for testing via URL query param:
 *   round1.html?endpoint=https://script.google.com/macros/s/.../exec
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SURVEY_CONFIG = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const DEFAULT_APPS_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbxOEkDhLY0lcglqN1BYy7iPaubV1O-WK1vrQsX5lTIyzf6_b-BabKkTBkgB_VPm1004sA/exec";

  const SITE_BASE_URL = "https://jeffgiduquio-dot.github.io/blumentritt-tod-survey/";

  // Linked to private Google Spreadsheet from sheets_metadata.json (owner-only RA 10173 access)
  const SPREADSHEET_ID = "1fb_-KE84tiO_NItvxJnVnMejAgkx10ecxwsGE8njmkI";
  const SPREADSHEET_URL =
    "https://docs.google.com/spreadsheets/d/1fb_-KE84tiO_NItvxJnVnMejAgkx10ecxwsGE8njmkI/edit";

  function resolveEndpointUrl() {
    if (typeof window !== "undefined" && window.location && window.location.search) {
      try {
        const params = new URLSearchParams(window.location.search);
        const override = params.get("endpoint");
        if (override && /^https?:\/\/.+/i.test(override.trim())) {
          return override.trim();
        }
      } catch (_err) {
        // Ignore URL parsing fallback
      }
    }
    return DEFAULT_APPS_SCRIPT_URL;
  }

  const APPS_SCRIPT_WEBAPP_URL = resolveEndpointUrl();
  const IS_PLACEHOLDER_ENDPOINT =
    APPS_SCRIPT_WEBAPP_URL.includes("REPLACE_WITH_DEPLOYED_APPS_SCRIPT_ID");

  const STUDY = {
    university: "National University – Manila",
    college: "College of Architecture, Planning, and Sustainable Built Environment",
    program: "Bachelor of Science in Architecture (ADSGN9AS)",
    targetSubmission: "March 2027",
    studentName: "Jonas Jeff Eta Giduquio",
    studentNo: "2022-104446",
    studentEmail: "giduquioje@students.national-u.edu.ph",
    adviserName: "Ar. JemnerEy B. Co, UAP, RMP, SO2, MMEnP",
    title:
      "Spatial Multi-Criteria Evaluation of Transit-Oriented Development Suitability Within the NSCR–LRT-1 Blumentritt Catchment Across Tondo and Santa Cruz, Manila",
    catchment: {
      coreMeters: 400,
      catchmentMeters: 800,
      gridCount: 52,
      gridSize: "200 m × 200 m",
      crs: "PRS92 / EPSG:3123",
      tondoCount: 25,
      santaCruzCount: 27,
      skybridgeMeters: 50,
    },
    privacyStatute: "Republic Act No. 10173 (Philippine Data Privacy Act of 2012)",
    npcEmail: "info@privacy.gov.ph",
    delphiThresholds: {
      r1MeanMin: 3.50,
      r1IqrMax: 1.00,
      r2IraMin: 0.40,
      ahpCrMax: 0.10,
      ri4: 0.90,
    },
  };

  const DISCIPLINES = [
    "Licensed Architect / Urban Designer (UAP or Architecture Faculty — BP 344 & station design)",
    "Urban and Environmental Planner (Licensed EnP — DHSUD 2023 TOD & land-use planning)",
    "Transportation Engineer / Rail Specialist (LRT-1/NSCR intermodal & PUJ/tricycle feeders)",
    "City of Manila Zoning / Local Planning Officer (Tondo & Santa Cruz land use / sidewalk governance)",
    "GIS Mapping / Urban Flood Specialist (SMCE, UP-NOAH flood mapping, Metro Manila drainage)",
  ];

  const YEARS_EXPERIENCE_OPTIONS = [
    {
      value: "<7",
      label: "< 7 years (with direct Metro Manila rail, Manila zoning, or urban flood resilience involvement)",
    },
    { value: "7-10", label: "7–10 years" },
    { value: "11-15", label: "11–15 years" },
    { value: ">15", label: "> 15 years" },
  ];

  const METRO_MANILA_EXPERIENCE_OPTIONS = [
    "LRT-1, PNR, or NSCR rail stations and intermodal transfers",
    "City of Manila (Eastern Tondo District II / Santa Cruz District III) streetscape or land use",
    "BP 344 (2024 Revised IRR) universal accessibility and sidewalk design",
    "UP-NOAH flood hazard mapping or Metro Manila urban drainage (Estero de Sunog Apog / Old Antipolo)",
    "GIS Spatial Multi-Criteria Evaluation (SMCE), Delphi, or Analytic Hierarchy Process (AHP)",
  ];

  const INDICATORS = [
    {
      code: "NV-C1",
      axis: "Node Value",
      axisShort: "NV",
      name: "Rail Portal Walking Distance",
      veto: null,
      plainMeaning:
        "Real shortest street-network walking distance (not straight-line circles) from each 200 m × 200 m block center to the nearest LRT-1 gate, 4-storey NSCR portal, or 50 m elevated skybridge entry.",
      blumentrittExample:
        "Whether a Tondo or Santa Cruz block has direct alley links or must detour around fenced rail tracks.",
      thresholdsText: "≤ 400 m (5-min core) = 3  |  401–800 m (10-min zone) = 1  |  > 800 m = 0",
      thresholdsShort: "≤ 400 m = 3 | 401–800 m = 1 | > 800 m = 0",
    },
    {
      code: "NV-C2",
      axis: "Node Value",
      axisShort: "NV",
      name: "Feeder Public Transport Stop Density",
      veto: null,
      plainMeaning:
        "Number of active public utility jeepney (PUJ), bus, and tricycle loading stops or bays inside each 200 m × 200 m block.",
      blumentrittExample:
        "Curbside jeepney and tricycle bays along Rizal Ave. and Blumentritt Rd. distributing last-mile riders into Tondo and Santa Cruz.",
      thresholdsText: "≥ 4 active stops/bays = 3  |  1–3 active stops/bays = 1  |  0 = 0",
      thresholdsShort: "≥ 4 stops = 3 | 1–3 = 1 | 0 = 0",
    },
    {
      code: "NV-C3",
      axis: "Node Value",
      axisShort: "NV",
      name: "Clear Sidewalk Width",
      veto: "Access Veto",
      plainMeaning:
        "Length-weighted average unobstructed sidewalk width after subtracting market vendor stalls, utility poles, and parked vehicles (anchored to BP 344 2024 Revised IRR & ITDP 2017).",
      blumentrittExample:
        "Blumentritt Public Market edges where stalls squeeze clear paths below 1.20 m, forcing commuters onto vehicular lanes.",
      thresholdsText: "≥ 1.80 m unobstructed = 3  |  1.20–1.79 m = 1  |  < 1.20 m or impassable = 0 (Access Veto)",
      thresholdsShort: "≥ 1.80 m = 3 | 1.20–1.79 m = 1 | < 1.20 m = 0 (Access Veto)",
    },
    {
      code: "NV-C4",
      axis: "Node Value",
      axisShort: "NV",
      name: "Vertical Transfer and PWD Accessibility",
      veto: null,
      plainMeaning:
        "Ease of moving vertically between street level, the elevated LRT-1 concourse, and the 4-storey NSCR station (including the 50 m skybridge) for PWDs, seniors, and strollers (BP 344 2024 IRR).",
      blumentrittExample:
        "Working lifts, escalators, or compliant 1:20 (1:15 max exception) ramps with tactile guides versus steep uncovered stairs.",
      thresholdsText:
        "Level access, working lift/escalator, or 1:20–1:15 ramp with tactile guides = 3  |  Covered stairs with partial ramp/constrained lift = 1  |  Steep uncovered stairs / no functional PWD access = 0",
      thresholdsShort: "BP 344 1:20–1:15 / lift = 3 | Partial = 1 | No PWD = 0",
    },
    {
      code: "PV-C1",
      axis: "Place Value",
      axisShort: "PV",
      name: "Land-Use Mix Balance (LUMi)",
      veto: null,
      plainMeaning:
        "Normalized Shannon entropy (0.00 to 1.00) across K = 4 ground-level categories: residential, commercial/retail, institutional/civic, and open/transport utility.",
      blumentrittExample:
        "A Santa Cruz block combining homes, ground-floor shops, and a school or clinic scores higher than a single-use yard.",
      thresholdsText: "LUMi ≥ 0.70 = 3  |  0.40–0.69 = 1  |  < 0.40 (or K ≤ 1) = 0",
      thresholdsShort: "≥ 0.70 = 3 | 0.40–0.69 = 1 | < 0.40 = 0",
    },
    {
      code: "PV-C2",
      axis: "Place Value",
      axisShort: "PV",
      name: "Active Ground-Floor Frontage",
      veto: null,
      plainMeaning:
        "Percentage of walkable street-facing building edge featuring open shopfronts, doorways, glazed windows, or porous stalls ('eyes on the street') versus blank walls or fenced corridors.",
      blumentrittExample:
        "Welcoming storefronts along Blumentritt Rd. versus long blank warehouse or fenced rail viaduct walls.",
      thresholdsText: "≥ 60.0% active = 3  |  30.0%–59.9% = 1  |  < 30.0% = 0",
      thresholdsShort: "≥ 60.0% = 3 | 30.0%–59.9% = 1 | < 30.0% = 0",
    },
    {
      code: "PV-C3",
      axis: "Place Value",
      axisShort: "PV",
      name: "Public Open and Pervious Space",
      veto: null,
      plainMeaning:
        "Combined percentage of inside-catchment block area (Ai) made up of accessible plazas, pocket parks, institutional open yards, and rain-absorbing unpaved surfaces.",
      blumentrittExample:
        "Shaded pocket courts or permeable tree-pit strips cooling dense Tondo/Santa Cruz streets and absorbing stormwater.",
      thresholdsText: "≥ 15.0% of Ai = 3  |  5.0%–14.9% of Ai = 1  |  < 5.0% of Ai = 0",
      thresholdsShort: "≥ 15.0% = 3 | 5.0%–14.9% = 1 | < 5.0% = 0",
    },
    {
      code: "PV-C4",
      axis: "Place Value",
      axisShort: "PV",
      name: "Monsoon Flood Exposure",
      veto: "Safety Veto",
      plainMeaning:
        "Worst-case share of a block's walkable streets submerged ≥ 0.50 m (knee depth) under UP-NOAH 5-year and 25-year flood layers, cross-checked against the 100-year extreme-storm benchmark.",
      blumentrittExample:
        "Recurring monsoon flooding along Old Antipolo St. and Estero de Sunog Apog severing commuter access.",
      thresholdsText: "0.0% flooded ≥ 0.50 m = 3  |  0.1%–25.0% = 1  |  > 25.0% = 0 (Safety Veto)",
      thresholdsShort: "0.0% = 3 | 0.1%–25.0% = 1 | > 25.0% = 0 (Safety Veto)",
    },
  ];

  const EXP_CODES = Array.from({ length: 15 }, (_, i) => {
    const num = String(i + 1).padStart(2, "0");
    return `EXP-${num}`;
  });

  function buildLinkWithEndpoint(path) {
    if (typeof window === "undefined") return path;
    const params = new URLSearchParams(window.location.search);
    const ep = params.get("endpoint");
    if (ep && /^https?:\/\/.+/i.test(ep.trim())) {
      const sep = path.includes("?") ? "&" : "?";
      return `${path}${sep}endpoint=${encodeURIComponent(ep.trim())}`;
    }
    return path;
  }

  return {
    APPS_SCRIPT_WEBAPP_URL,
    IS_PLACEHOLDER_ENDPOINT,
    SITE_BASE_URL,
    SPREADSHEET_ID,
    SPREADSHEET_URL,
    STUDY,
    DISCIPLINES,
    YEARS_EXPERIENCE_OPTIONS,
    METRO_MANILA_EXPERIENCE_OPTIONS,
    INDICATORS,
    EXP_CODES,
    buildLinkWithEndpoint,
  };
});
