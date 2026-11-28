# Blumentritt Interchange TOD Suitability — Two-Round Delphi & AHP Web Survey

**Institution:** National University – Manila, College of Architecture, Planning, and Sustainable Built Environment (BS Architecture — `ADSGN9AS`)  
**Student Researcher:** Jonas Jeff Eta Giduquio (Student No. `2022-104446`, `giduquioje@students.national-u.edu.ph`)  
**Thesis Adviser:** Ar. Jemnerey B. Co, UAP, RMP, SO2, MMEnP  
**Target Submission:** March 2027  

---

## Study Scope & Architecture

This static web application hosts the two-round expert instrument for:
> *"Spatial Multi-Criteria Evaluation of Transit-Oriented Development Suitability Within the NSCR–LRT-1 Blumentritt Catchment Across Tondo and Santa Cruz, Manila"*

- **Catchment & Grid:** 400 m core (~50.27 ha) and 800 m walking catchment (~201.06 ha) partitioned into `n = 52` uniform `200 m × 200 m` blocks (`PRS92 / EPSG:3123`) across Eastern Tondo District II (`n1 = 25`) and Santa Cruz District III (`n2 = 27`).
- **Physical Built-Environment Scope (Node Value + Place Value):** Evaluates **8 observable physical-spatial indicators** (`NV-C1`–`NV-C4` and `PV-C1`–`PV-C4`) using calibrated `3–1–0` block thresholds, an automatic **Access Veto** (`NV-C3 < 1.20 m = 0`), and an automatic **Safety Veto** (`PV-C4 > 25.0% flooded ≥ 0.50 m = 0`).
- **RA 10173 Compliance:** Built-in Republic Act No. 10173 (Philippine Data Privacy Act of 2012) informed consent gate, anonymous panelist coding (`EXP-01`–`EXP-15`), zero public PII exposure, and post-defense disposal disclosures.

---

## Repository Files

| File | Purpose |
| :--- | :--- |
| `index.html` | NU Manila Study Hub with Blumentritt context, 8-indicator preview, RA 10173 safeguards, and Round 1 / Round 2 launch cards. |
| `round1.html` | Round 1 Delphi survey: RA 10173 consent gate, expert profile, 8 indicator relevance (`1–5`) + `3–1–0` threshold checks, Access & Safety Veto agreement, open prompt, Round 2 opt-in, live Google Sheets submit + JSON/CSV backup. |
| `round2.html` | Round 2 Delphi stability (`IRA_j >= 0.40`) side-by-side WSDOT 925.1 table (`?action=r1_stats`) + interactive 13-pair Saaty `1–9` AHP (`Macro`, `Node`, `Place`) with live `CR < 0.10` coach + JSON/CSV backup. |
| `ahp-engine.js` | Pure-JS Saaty AHP principal eigenvector & Perron-Frobenius `lambda_max` solver (`RI_4 = 0.90`, `CR < 0.10`), inconsistency triad/pair coach, and Delphi stats matching `delphi_ahp_calculator.py`. |
| `config.js` | Study metadata, 8 indicator definitions, and Apps Script Web App URL with `?endpoint=<URL>` query parameter override. |
| `styles.css` | Precision NU Manila Obsidian-Navy (`#0B0F24`), Royal Blue (`#353F96`), Gold (`#C9A936`), and Clinical White (`#FFFFFF`) design system (`Inter` + `JetBrains Mono`) with print-friendly receipts. |
| `Code.gs` | Google Apps Script bridge (`doPost` + `doGet?action=r1_stats`) connected to the private Google Sheet (`Blumentritt_TOD_Delphi_AHP_Live_Dashboard`). |
| `SETUP_GUIDE.md` | Step-by-step deployment guide for Google Apps Script, GitHub Pages, and QR code regeneration. |

---

## Quick Local Verification

1. **Test AHP Math Parity (Node.js):**
   Run a verification script against `ahp-engine.js` to confirm `Macro CR = 0`, consistent `4×4` matrices pass `CR < 0.10`, and inconsistent `4×4` matrices flag `CR >= 0.10` with worst-pair/triad guidance.
2. **Preview in Browser:**
   Serve the folder locally (e.g., `python -m http.server 8080`) and visit `http://localhost:8080/index.html`, or pass `?endpoint=https://script.google.com/macros/s/.../exec` to test live Sheets integration before updating `config.js`.
