/**
 * Google Apps Script Bridge — Blumentritt TOD Interchange Two-Round Delphi & Saaty AHP Survey
 * ==============================================================================================
 * National University – Manila | College of Architecture, Planning, and Sustainable Built Environment
 * BS Architecture (ADSGN9AS) | Student: Jonas Jeff Eta Giduquio (2022-104446)
 * Thesis Adviser: Ar. JemnerEy B. Co, UAP, RMP, SO2, MMEnP
 *
 * PRIVACY & SECURITY (REPUBLIC ACT NO. 10173):
 *   - Spreadsheet remains strictly private to jeffgiduquio@gmail.com.
 *   - doPost(e) uses text/plain JSON body so GitHub Pages fetch() executes with zero CORS preflight.
 *   - doGet(e) (?action=r1_stats) returns ONLY anonymous aggregate group statistics from
 *     Auto_Delphi_R1_R2 (Mean, Median, IQR, N, Decision) — ZERO emails, ZERO Expert_Code rows,
 *     and ZERO personally identifiable information.
 */

const SPREADSHEET_ID = '1fb_-KE84tiO_NItvxJnVnMejAgkx10ecxwsGE8njmkI';
const MANILA_TZ = 'Asia/Manila';

const R1_SHEET_NAME = 'Raw_Round1';
const R2_SHEET_NAME = 'Raw_Round2_AHP';
const DELPHI_STATS_SHEET = 'Auto_Delphi_R1_R2';

/**
 * HTTP GET handler:
 *   - ?action=r1_stats : Returns anonymous Round 1 aggregate Delphi statistics ONLY (zero PII).
 *   - ?action=ping     : Health check confirming Web App deployment.
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action).trim() : 'r1_stats';
    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        status: 'ready',
        thesis: 'Blumentritt Interchange TOD Delphi-AHP Live Bridge',
        timestamp: manilaTimestamp_()
      });
    }
    if (action === 'r1_stats') {
      return jsonResponse(buildAnonymousR1Stats_());
    }
    return jsonResponse({ ok: false, error: 'Unsupported action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/**
 * HTTP POST handler:
 *   Accepts text/plain (or application/json) JSON body to avoid browser CORS preflight.
 *   Dispatches to Raw_Round1 or Raw_Round2_AHP under ScriptLock.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Empty request body.' });
    }

    const payload = JSON.parse(e.postData.contents);
    const roundNorm = normalizeRound_(payload.round);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const ts = manilaTimestamp_();

    if (roundNorm === 'round1') {
      const consentVal = String(pick_(payload, ['Consent', 'consent', 'CONSENT', 'r1_q02'], '')).trim();
      if (!consentVal || /decline/i.test(consentVal)) {
        return jsonResponse({
          ok: false,
          error: 'Informed consent under RA 10173 is required before recording a response.'
        });
      }

      const expertCode = sanitizeText_(pick_(payload, ['Expert_Code', 'expert_code', 'EXP_CODE', 'r1_q01'], 'UNSPECIFIED'));
      const vetoAgree = parseVetoScore_(pick_(payload, [
        'Veto_Agree', 'veto_agree', 'ACCESS_VETO_AGREE', 'SAFETY_VETO_AGREE'
      ], ''));

      const row = [
        ts,
        expertCode,
        consentVal,
        sanitizeText_(pick_(payload, ['Discipline', 'discipline', 'DISCIPLINE', 'r1_q03'], '')),
        sanitizeText_(pick_(payload, ['License_Credential', 'license_credential', 'CREDENTIALS', 'r1_q04'], '')),
        sanitizeText_(pick_(payload, ['Years_Exp', 'years_exp', 'YEARS_EXP', 'r1_q05'], '')),
        formatListOrText_(pick_(payload, ['Metro_Manila_Exp', 'metro_manila_exp', 'LOCAL_EXP', 'r1_q06'], '')),
        parseLikertOptional_(pick_(payload, ['Familiarity_Blumentritt', 'familiarity_blumentritt', 'familiarity'], '')),
        parseLikertRequired_(pick_(payload, ['NV_C1_Rel', 'nv_c1_rel', 'NV-C1_REL'], ''), 'NV_C1_Rel'),
        sanitizeText_(pick_(payload, ['NV_C1_Thresh', 'nv_c1_thresh', 'NV-C1_THR'], '')),
        sanitizeText_(pick_(payload, ['NV_C1_Note', 'nv_c1_note', 'NV-C1_CMT'], '')),
        parseLikertRequired_(pick_(payload, ['NV_C2_Rel', 'nv_c2_rel', 'NV-C2_REL'], ''), 'NV_C2_Rel'),
        sanitizeText_(pick_(payload, ['NV_C2_Thresh', 'nv_c2_thresh', 'NV-C2_THR'], '')),
        sanitizeText_(pick_(payload, ['NV_C2_Note', 'nv_c2_note', 'NV-C2_CMT'], '')),
        parseLikertRequired_(pick_(payload, ['NV_C3_Rel', 'nv_c3_rel', 'NV-C3_REL'], ''), 'NV_C3_Rel'),
        sanitizeText_(pick_(payload, ['NV_C3_Thresh', 'nv_c3_thresh', 'NV-C3_THR'], '')),
        sanitizeText_(pick_(payload, ['NV_C3_Note', 'nv_c3_note', 'NV-C3_CMT'], '')),
        parseLikertRequired_(pick_(payload, ['NV_C4_Rel', 'nv_c4_rel', 'NV-C4_REL'], ''), 'NV_C4_Rel'),
        sanitizeText_(pick_(payload, ['NV_C4_Thresh', 'nv_c4_thresh', 'NV-C4_THR'], '')),
        sanitizeText_(pick_(payload, ['NV_C4_Note', 'nv_c4_note', 'NV-C4_CMT'], '')),
        parseLikertRequired_(pick_(payload, ['PV_C1_Rel', 'pv_c1_rel', 'PV-C1_REL'], ''), 'PV_C1_Rel'),
        sanitizeText_(pick_(payload, ['PV_C1_Thresh', 'pv_c1_thresh', 'PV-C1_THR'], '')),
        sanitizeText_(pick_(payload, ['PV_C1_Note', 'pv_c1_note', 'PV-C1_CMT'], '')),
        parseLikertRequired_(pick_(payload, ['PV_C2_Rel', 'pv_c2_rel', 'PV-C2_REL'], ''), 'PV_C2_Rel'),
        sanitizeText_(pick_(payload, ['PV_C2_Thresh', 'pv_c2_thresh', 'PV-C2_THR'], '')),
        sanitizeText_(pick_(payload, ['PV_C2_Note', 'pv_c2_note', 'PV-C2_CMT'], '')),
        parseLikertRequired_(pick_(payload, ['PV_C3_Rel', 'pv_c3_rel', 'PV-C3_REL'], ''), 'PV_C3_Rel'),
        sanitizeText_(pick_(payload, ['PV_C3_Thresh', 'pv_c3_thresh', 'PV-C3_THR'], '')),
        sanitizeText_(pick_(payload, ['PV_C3_Note', 'pv_c3_note', 'PV-C3_CMT'], '')),
        parseLikertRequired_(pick_(payload, ['PV_C4_Rel', 'pv_c4_rel', 'PV-C4_REL'], ''), 'PV_C4_Rel'),
        sanitizeText_(pick_(payload, ['PV_C4_Thresh', 'pv_c4_thresh', 'PV-C4_THR'], '')),
        sanitizeText_(pick_(payload, ['PV_C4_Note', 'pv_c4_note', 'PV-C4_CMT'], '')),
        vetoAgree,
        sanitizeText_(pick_(payload, ['Missing_Indicators_Comment', 'missing_indicators_comment', 'MISSING_INDICATOR'], '')),
        sanitizeText_(pick_(payload, ['R2_OptIn', 'r2_opt_in', 'r2_optin'], 'Yes')),
        sanitizeText_(pick_(payload, ['Email_Confidential', 'email_confidential', 'email'], ''))
      ];

      const sheet = ss.getSheetByName(R1_SHEET_NAME);
      if (!sheet) throw new Error('Missing sheet: ' + R1_SHEET_NAME);
      sheet.appendRow(row);

      return jsonResponse({
        ok: true,
        round: 'round1',
        expert_code: expertCode,
        timestamp: ts
      });
    }

    if (roundNorm === 'round2') {
      const expertCode = sanitizeText_(pick_(payload, ['Expert_Code', 'expert_code', 'EXP_CODE', 'r2_q01'], 'UNSPECIFIED'));

      const row = [
        ts,
        expertCode,
        parseLikertRequired_(pick_(payload, ['NV_C1_R2', 'nv_c1_r2', 'NV-C1_R2'], ''), 'NV_C1_R2'),
        parseLikertRequired_(pick_(payload, ['NV_C2_R2', 'nv_c2_r2', 'NV-C2_R2'], ''), 'NV_C2_R2'),
        parseLikertRequired_(pick_(payload, ['NV_C3_R2', 'nv_c3_r2', 'NV-C3_R2'], ''), 'NV_C3_R2'),
        parseLikertRequired_(pick_(payload, ['NV_C4_R2', 'nv_c4_r2', 'NV-C4_R2'], ''), 'NV_C4_R2'),
        parseLikertRequired_(pick_(payload, ['PV_C1_R2', 'pv_c1_r2', 'PV-C1_R2'], ''), 'PV_C1_R2'),
        parseLikertRequired_(pick_(payload, ['PV_C2_R2', 'pv_c2_r2', 'PV-C2_R2'], ''), 'PV_C2_R2'),
        parseLikertRequired_(pick_(payload, ['PV_C3_R2', 'pv_c3_r2', 'PV-C3_R2'], ''), 'PV_C3_R2'),
        parseLikertRequired_(pick_(payload, ['PV_C4_R2', 'pv_c4_r2', 'PV-C4_R2'], ''), 'PV_C4_R2'),
        sanitizeText_(pick_(payload, ['R2_Justification', 'r2_justification'], '')),
        parseSaatyNumber_(pick_(payload, ['AHP_MACRO_NV_PV', 'ahp_macro_nv_pv'], ''), 'AHP_MACRO_NV_PV'),
        parseSaatyNumber_(pick_(payload, ['AHP_NV_C1_C2', 'ahp_nv_c1_c2'], ''), 'AHP_NV_C1_C2'),
        parseSaatyNumber_(pick_(payload, ['AHP_NV_C1_C3', 'ahp_nv_c1_c3'], ''), 'AHP_NV_C1_C3'),
        parseSaatyNumber_(pick_(payload, ['AHP_NV_C1_C4', 'ahp_nv_c1_c4'], ''), 'AHP_NV_C1_C4'),
        parseSaatyNumber_(pick_(payload, ['AHP_NV_C2_C3', 'ahp_nv_c2_c3'], ''), 'AHP_NV_C2_C3'),
        parseSaatyNumber_(pick_(payload, ['AHP_NV_C2_C4', 'ahp_nv_c2_c4'], ''), 'AHP_NV_C2_C4'),
        parseSaatyNumber_(pick_(payload, ['AHP_NV_C3_C4', 'ahp_nv_c3_c4'], ''), 'AHP_NV_C3_C4'),
        parseSaatyNumber_(pick_(payload, ['AHP_PV_C1_C2', 'ahp_pv_c1_c2'], ''), 'AHP_PV_C1_C2'),
        parseSaatyNumber_(pick_(payload, ['AHP_PV_C1_C3', 'ahp_pv_c1_c3'], ''), 'AHP_PV_C1_C3'),
        parseSaatyNumber_(pick_(payload, ['AHP_PV_C1_C4', 'ahp_pv_c1_c4'], ''), 'AHP_PV_C1_C4'),
        parseSaatyNumber_(pick_(payload, ['AHP_PV_C2_C3', 'ahp_pv_c2_c3'], ''), 'AHP_PV_C2_C3'),
        parseSaatyNumber_(pick_(payload, ['AHP_PV_C2_C4', 'ahp_pv_c2_c4'], ''), 'AHP_PV_C2_C4'),
        parseSaatyNumber_(pick_(payload, ['AHP_PV_C3_C4', 'ahp_pv_c3_c4'], ''), 'AHP_PV_C3_C4'),
        parseFloatOptional_(pick_(payload, ['Client_CR_Node', 'client_cr_node'], '')),
        parseFloatOptional_(pick_(payload, ['Client_CR_Place', 'client_cr_place'], '')),
        sanitizeText_(pick_(payload, ['Client_CR_Status', 'client_cr_status'], '')),
        sanitizeText_(pick_(payload, ['Design_Priorities', 'design_priorities', 'R2_FINAL_NOTES'], ''))
      ];

      const sheet = ss.getSheetByName(R2_SHEET_NAME);
      if (!sheet) throw new Error('Missing sheet: ' + R2_SHEET_NAME);
      sheet.appendRow(row);

      return jsonResponse({
        ok: true,
        round: 'round2',
        expert_code: expertCode,
        timestamp: ts
      });
    }

    return jsonResponse({ ok: false, error: 'Invalid or missing round identifier. Use "round1" or "round2".' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (_ignore) {}
  }
}

/**
 * Reads ONLY aggregate anonymous Delphi statistics from Auto_Delphi_R1_R2.
 * Strict RA 10173 compliance: never touches Email_Confidential or Raw_Round1 rows.
 */
function buildAnonymousR1Stats_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(DELPHI_STATS_SHEET);
  if (!sheet) {
    return { ok: false, error: 'Missing sheet: ' + DELPHI_STATS_SHEET };
  }

  // Rows 4..12: Code, Indicator, Dimension, R1_N, R1_Mean, R1_Median, R1_Q1, R1_Q3, R1_IQR, R1_Decision
  const values = sheet.getRange('A4:J12').getValues();
  const totalSubmissions = Number(sheet.getRange('A15').getValue() || 0);
  const indicators = {};
  const list = [];

  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    const code = String(r[0] || '').trim();
    if (!code) continue;
    const nVal = r[3] === '' ? 0 : Number(r[3]);
    const item = {
      code: code,
      name: String(r[1] || ''),
      dimension: String(r[2] || ''),
      n: nVal,
      mean: r[4] === '' ? null : roundNum_(Number(r[4]), 2),
      median: r[5] === '' ? null : roundNum_(Number(r[5]), 2),
      q1: r[6] === '' ? null : roundNum_(Number(r[6]), 2),
      q3: r[7] === '' ? null : roundNum_(Number(r[7]), 2),
      iqr: r[8] === '' ? null : roundNum_(Number(r[8]), 2),
      decision: r[9] === '' ? 'Pending Round 1 Summary' : String(r[9])
    };
    indicators[code] = item;
    list.push(item);
  }

  return {
    ok: true,
    pending: totalSubmissions === 0,
    panel_n: totalSubmissions,
    indicators: indicators,
    items: list,
    generated_at: manilaTimestamp_()
  };
}

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function manilaTimestamp_() {
  return Utilities.formatDate(new Date(), MANILA_TZ, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function normalizeRound_(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'round1' || s === 'r1' || s === '1') return 'round1';
  if (s === 'round2' || s === 'r2' || s === '2' || s === 'round2_ahp') return 'round2';
  return '';
}

function pick_(obj, keys, fallback) {
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k] !== undefined && obj[k] !== null) {
      return obj[k];
    }
  }
  return fallback;
}

function sanitizeText_(val) {
  if (val === null || val === undefined) return '';
  let s = String(val).trim();
  // Guard against spreadsheet formula injection on arbitrary free-text inputs
  if (/^[=+\-@]/.test(s)) {
    s = "'" + s;
  }
  return s;
}

function formatListOrText_(val) {
  if (Array.isArray(val)) return sanitizeText_(val.join('; '));
  return sanitizeText_(val);
}

function parseLikertRequired_(val, fieldName) {
  const num = parseLikertOptional_(val);
  if (num === '') {
    throw new Error('Missing or invalid 1-5 rating for ' + fieldName);
  }
  return num;
}

function parseLikertOptional_(val) {
  if (val === '' || val === null || val === undefined) return '';
  if (typeof val === 'number' && val >= 1 && val <= 5) return val;
  const m = String(val).trim().match(/^([1-5])(?:\.0+)?\b/);
  if (m) return Number(m[1]);
  const f = Number(val);
  if (!isNaN(f) && f >= 1 && f <= 5) return f;
  return '';
}

function parseVetoScore_(val) {
  const direct = parseLikertOptional_(val);
  if (direct !== '') return direct;
  const s = String(val || '').trim().toLowerCase();
  if (s.indexOf('strongly agree') !== -1) return 5;
  if (s.indexOf('strongly disagree') !== -1) return 1;
  if (s.indexOf('disagree') !== -1) return 2;
  if (s.indexOf('neutral') !== -1 || s.indexOf('undecided') !== -1) return 3;
  if (s.indexOf('agree') !== -1) return 4;
  return '';
}

function parseSaatyNumber_(val, fieldName) {
  if (typeof val === 'number' && !isNaN(val) && val >= (1 / 9 - 1e-6) && val <= 9 + 1e-6) {
    return val;
  }
  const text = String(val || '').trim();
  if (!text) throw new Error('Missing Saaty pairwise value for ' + fieldName);
  const bracketMatch = text.match(/\[\s*(1\s*\/\s*[2-9]|[1-9])\s*\]/);
  const token = bracketMatch ? bracketMatch[1].replace(/\s+/g, '') : text.replace(/\s+/g, '');
  const fracMatch = token.match(/^1\/([2-9])$/);
  if (fracMatch) {
    return 1.0 / Number(fracMatch[1]);
  }
  const num = Number(token);
  if (!isNaN(num) && num >= (1 / 9 - 1e-6) && num <= 9 + 1e-6) {
    return num;
  }
  throw new Error('Invalid Saaty value for ' + fieldName + ': ' + text);
}

function parseFloatOptional_(val) {
  if (val === '' || val === null || val === undefined) return '';
  const n = Number(val);
  return isNaN(n) ? '' : n;
}

function roundNum_(n, digits) {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
}
