/**
 * Blumentritt TOD Suitability — Two-Axis Saaty AHP & Delphi Math Engine
 * =====================================================================
 * Mirrors the exact mathematical pipeline in `delphi_ahp_calculator.py`:
 *   - Macro level (m = 2, RI_2 = 0.00 => CR = 0): Node Value vs. Place Value (1 pair)
 *   - Node Value cluster (m = 4, RI_4 = 0.90, CR < 0.10): NV-C1..NV-C4 (6 pairs)
 *   - Place Value cluster (m = 4, RI_4 = 0.90, CR < 0.10): PV-C1..PV-C4 (6 pairs)
 *   - Exact principal eigenvector & Perron-Frobenius eigenvalue (lambda_max)
 *     computed via power iteration seeded with normalized geometric-mean row weights.
 *   - Real-time inconsistency diagnosis (worst pair + worst triad) when CR >= 0.10.
 *
 * Works both in browser (<script src="ahp-engine.js">) via `window.BlumentrittAHP`
 * and in Node.js (`require('./ahp-engine.js')`).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BlumentrittAHP = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SAATY_RI = {
    1: 0.0,
    2: 0.0,
    3: 0.58,
    4: 0.9,
    5: 1.12,
    6: 1.24,
    7: 1.32,
    8: 1.41,
    9: 1.45,
  };

  const AHP_CR_MAX = 0.10;
  const R1_MEAN_MIN = 3.50;
  const R1_IQR_MAX = 1.00;
  const R2_IRA_MIN = 0.40;

  const NV_CODES = ["NV-C1", "NV-C2", "NV-C3", "NV-C4"];
  const PV_CODES = ["PV-C1", "PV-C2", "PV-C3", "PV-C4"];
  const MACRO_CODES = ["NV", "PV"];

  const MACRO_PAIRS = [["NV", "PV"]];
  const NV_PAIRS = [
    ["NV-C1", "NV-C2"],
    ["NV-C1", "NV-C3"],
    ["NV-C1", "NV-C4"],
    ["NV-C2", "NV-C3"],
    ["NV-C2", "NV-C4"],
    ["NV-C3", "NV-C4"],
  ];
  const PV_PAIRS = [
    ["PV-C1", "PV-C2"],
    ["PV-C1", "PV-C3"],
    ["PV-C1", "PV-C4"],
    ["PV-C2", "PV-C3"],
    ["PV-C2", "PV-C4"],
    ["PV-C3", "PV-C4"],
  ];

  const SAATY_DISCRETE_VALUES = [
    { val: 9, label: "9", desc: "Extremely more important" },
    { val: 8, label: "8", desc: "Very strong to extreme" },
    { val: 7, label: "7", desc: "Very strongly more important" },
    { val: 6, label: "6", desc: "Strong to very strong" },
    { val: 5, label: "5", desc: "Strongly more important" },
    { val: 4, label: "4", desc: "Moderate to strong" },
    { val: 3, label: "3", desc: "Moderately more important" },
    { val: 2, label: "2", desc: "Equal to moderate" },
    { val: 1, label: "1", desc: "Equally important" },
    { val: 1 / 2, label: "1/2", desc: "Equal to moderate (reverse)" },
    { val: 1 / 3, label: "1/3", desc: "Moderately more important (reverse)" },
    { val: 1 / 4, label: "1/4", desc: "Moderate to strong (reverse)" },
    { val: 1 / 5, label: "1/5", desc: "Strongly more important (reverse)" },
    { val: 1 / 6, label: "1/6", desc: "Strong to very strong (reverse)" },
    { val: 1 / 7, label: "1/7", desc: "Very strongly more important (reverse)" },
    { val: 1 / 8, label: "1/8", desc: "Very strong to extreme (reverse)" },
    { val: 1 / 9, label: "1/9", desc: "Extremely more important (reverse)" },
  ];

  /**
   * Parse a Saaty scale token from number, fraction string ("1/3"), or bracketed text ("[1/5] ...").
   */
  function parseSaatyValue(raw) {
    if (typeof raw === "number" && !Number.isNaN(raw)) {
      if (raw < 1 / 9 - 1e-9 || raw > 9 + 1e-9) {
        throw new Error(`Numeric Saaty value out of [1/9, 9]: ${raw}`);
      }
      return raw;
    }

    const text = String(raw ?? "").trim();
    if (!text) {
      throw new Error("Empty Saaty pairwise value");
    }

    const bracketMatch = text.match(/\[\s*(1\s*\/\s*[2-9]|[1-9])\s*\]/);
    if (bracketMatch) {
      return evalFraction(bracketMatch[1].replace(/\s+/g, ""));
    }

    const plainMatch = text.match(/^\s*(1\s*\/\s*[2-9]|[1-9])\s*$/);
    if (plainMatch) {
      return evalFraction(plainMatch[1].replace(/\s+/g, ""));
    }

    const num = Number(text);
    if (Number.isFinite(num) && num >= 1 / 9 - 1e-9 && num <= 9 + 1e-9) {
      return num;
    }

    throw new Error(`Unable to parse Saaty scale token from "${raw}"`);
  }

  function evalFraction(token) {
    if (token.includes("/")) {
      const [num, den] = token.split("/").map(Number);
      return num / den;
    }
    return Number(token);
  }

  /**
   * Format a positive ratio in [1/9, 9] as a crisp human-readable Saaty label.
   */
  function formatSaatyRatio(val, itemA, itemB) {
    let best = SAATY_DISCRETE_VALUES[8];
    let minDiff = Infinity;
    for (const candidate of SAATY_DISCRETE_VALUES) {
      const diff = Math.abs(Math.log(val) - Math.log(candidate.val));
      if (diff < minDiff) {
        minDiff = diff;
        best = candidate;
      }
    }
    if (Math.abs(best.val - 1) < 1e-6) {
      return `[1] Equal (${itemA} = ${itemB})`;
    }
    if (best.val > 1) {
      return `[${best.label}] ${itemA} over ${itemB}`;
    }
    const recip = Math.round(1 / best.val);
    return `[1/${recip}] ${itemB} over ${itemA} (${recip}x)`;
  }

  /**
   * Build an m x m positive reciprocal matrix A where A[j][i] = 1 / A[i][j].
   * `pairValues` keys can be `"A_vs_B"` or `"A|B"`.
   */
  function buildReciprocalMatrix(items, pairValues) {
    const m = items.length;
    const idxMap = new Map(items.map((code, i) => [code, i]));
    const mat = Array.from({ length: m }, () => Array(m).fill(1.0));

    for (const [rawKey, rawVal] of Object.entries(pairValues || {})) {
      let a, b;
      if (rawKey.includes("_vs_")) {
        [a, b] = rawKey.split("_vs_");
      } else if (rawKey.includes("|")) {
        [a, b] = rawKey.split("|");
      } else {
        continue;
      }
      if (!idxMap.has(a) || !idxMap.has(b)) continue;
      const i = idxMap.get(a);
      const j = idxMap.get(b);
      const val = parseSaatyValue(rawVal);
      mat[i][j] = val;
      mat[j][i] = 1.0 / val;
    }

    return mat;
  }

  /**
   * Compute geometric-mean row weights (normalized to sum to 1).
   */
  function geometricMeanWeights(mat) {
    const m = mat.length;
    const raw = mat.map((row) => {
      const logSum = row.reduce((acc, x) => acc + Math.log(x), 0);
      return Math.exp(logSum / m);
    });
    const total = raw.reduce((a, b) => a + b, 0);
    return raw.map((x) => x / total);
  }

  /**
   * Compute exact principal eigenvector weights, lambda_max, CI, RI, and CR.
   * Uses power iteration seeded by geometric-mean weights to converge to machine
   * precision (< 1e-13) matching numpy.linalg.eig's Perron-Frobenius root.
   */
  function analyzeSaatyMatrix(mat) {
    const m = mat.length;
    if (m === 0 || mat.some((r) => r.length !== m)) {
      throw new Error("AHP matrix must be non-empty and square.");
    }

    if (m === 1) {
      return {
        m: 1,
        weights: [1.0],
        lambdaMax: 1.0,
        ci: 0.0,
        ri: 0.0,
        cr: 0.0,
        consistent: true,
      };
    }

    if (m === 2) {
      const a = mat[0][1];
      const w0 = a / (1.0 + a);
      const w1 = 1.0 / (1.0 + a);
      return {
        m: 2,
        weights: [w0, w1],
        lambdaMax: 2.0,
        ci: 0.0,
        ri: 0.0,
        cr: 0.0,
        consistent: true,
      };
    }

    let w = geometricMeanWeights(mat);
    let lambdaMax = m;

    for (let iter = 0; iter < 2000; iter++) {
      const aw = new Array(m).fill(0);
      for (let i = 0; i < m; i++) {
        let sum = 0;
        for (let j = 0; j < m; j++) {
          sum += mat[i][j] * w[j];
        }
        aw[i] = sum;
      }

      const normSum = aw.reduce((a, b) => a + b, 0);
      const wNext = aw.map((x) => x / normSum);

      // Compute lambda_max via Rayleigh-style component average
      let lamSum = 0;
      for (let i = 0; i < m; i++) {
        lamSum += aw[i] / w[i];
      }
      lambdaMax = lamSum / m;

      let maxDiff = 0;
      for (let i = 0; i < m; i++) {
        const diff = Math.abs(wNext[i] - w[i]);
        if (diff > maxDiff) maxDiff = diff;
      }
      w = wNext;
      if (maxDiff < 1e-14) {
        break;
      }
    }

    // Final exact lambda_max from converged w
    const awFinal = mat.map((row) =>
      row.reduce((acc, val, j) => acc + val * w[j], 0)
    );
    lambdaMax = awFinal.reduce((acc, val, i) => acc + val / w[i], 0) / m;

    const ri = SAATY_RI[m] !== undefined ? SAATY_RI[m] : 1.45;
    let ci = (lambdaMax - m) / (m - 1);
    if (Math.abs(ci) < 1e-12) ci = 0.0;
    const cr = ri === 0 ? 0.0 : ci / ri;

    return {
      m,
      weights: w,
      lambdaMax,
      ci,
      ri,
      cr,
      consistent: cr < AHP_CR_MAX,
    };
  }

  /**
   * Diagnose which pairwise comparison or triad is driving CR >= 0.10.
   */
  function diagnoseInconsistency(items, pairs, pairValues, analysis) {
    const m = items.length;
    if (m <= 2 || analysis.consistent) {
      return {
        needsAdjustment: false,
        worstPairKey: null,
        worstTriad: null,
        pairErrors: {},
        message: "",
      };
    }

    const idxMap = new Map(items.map((code, i) => [code, i]));
    const mat = buildReciprocalMatrix(items, pairValues);
    const w = analysis.weights;

    // 1. Pairwise log-residual against eigenvector priority ratios
    const pairErrors = {};
    let worstPair = null;
    let maxErr = -1;

    for (const [a, b] of pairs) {
      const i = idxMap.get(a);
      const j = idxMap.get(b);
      const aij = mat[i][j];
      const implied = w[i] / w[j];
      const logErr = Math.abs(Math.log(aij) - Math.log(implied));
      const key = `${a}_vs_${b}`;
      pairErrors[key] = logErr;
      if (logErr > maxErr) {
        maxErr = logErr;
        worstPair = {
          key,
          a,
          b,
          currentVal: aij,
          impliedVal: implied,
          logErr,
          currentLabel: formatSaatyRatio(aij, a, b),
          suggestedLabel: formatSaatyRatio(
            Math.max(1 / 9, Math.min(9, implied)),
            a,
            b
          ),
        };
      }
    }

    // 2. Triad transitivity check (i, j, k): ideal a_ij * a_jk == a_ik
    let worstTriad = null;
    let maxTriadErr = -1;
    for (let i = 0; i < m; i++) {
      for (let j = i + 1; j < m; j++) {
        for (let k = j + 1; k < m; k++) {
          const aij = mat[i][j];
          const ajk = mat[j][k];
          const aik = mat[i][k];
          const triadErr = Math.abs(
            Math.log(aij) + Math.log(ajk) - Math.log(aik)
          );
          if (triadErr > maxTriadErr) {
            maxTriadErr = triadErr;
            worstTriad = {
              items: [items[i], items[j], items[k]],
              triadErr,
            };
          }
        }
      }
    }

    let message = "";
    if (worstPair) {
      message =
        `Most inconsistent comparison: ${worstPair.a} vs. ${worstPair.b} ` +
        `(currently ${worstPair.currentLabel}; your other judgments imply ${worstPair.suggestedLabel}).`;
    }
    if (worstTriad) {
      message += ` Check logical order among (${worstTriad.items.join(" -> ")}).`;
    }

    return {
      needsAdjustment: true,
      worstPairKey: worstPair ? worstPair.key : null,
      worstPair,
      worstTriad,
      pairErrors,
      message: message.trim(),
    };
  }

  /**
   * Evaluate one AHP cluster given items, pairs, and pairValues map.
   */
  function evaluateCluster(items, pairs, pairValues) {
    const mat = buildReciprocalMatrix(items, pairValues);
    const analysis = analyzeSaatyMatrix(mat);
    const weightsMap = {};
    items.forEach((code, idx) => {
      weightsMap[code] = analysis.weights[idx];
    });
    const diagnosis = diagnoseInconsistency(items, pairs, pairValues, analysis);
    return {
      ...analysis,
      items,
      matrix: mat,
      weightsMap,
      diagnosis,
    };
  }

  /**
   * Compute full Two-Axis AHP global weights from Macro, Node, and Place pair maps.
   */
  function computeTwoAxisWeights(macroPairValues, nvPairValues, pvPairValues) {
    const macro = evaluateCluster(MACRO_CODES, MACRO_PAIRS, macroPairValues);
    const node = evaluateCluster(NV_CODES, NV_PAIRS, nvPairValues);
    const place = evaluateCluster(PV_CODES, PV_PAIRS, pvPairValues);

    const wNV = macro.weightsMap["NV"];
    const wPV = macro.weightsMap["PV"];

    const globalWeights = {};
    let globalSum = 0;

    for (const code of NV_CODES) {
      const gw = wNV * node.weightsMap[code];
      globalWeights[code] = gw;
      globalSum += gw;
    }
    for (const code of PV_CODES) {
      const gw = wPV * place.weightsMap[code];
      globalWeights[code] = gw;
      globalSum += gw;
    }

    return {
      macro,
      node,
      place,
      globalWeights,
      globalSum,
      allConsistent: macro.consistent && node.consistent && place.consistent,
    };
  }

  /**
   * Helper to compute descriptive stats for Delphi Likert arrays (matches numpy percentile linear interpolation).
   */
  function percentileLinear(sortedArr, p) {
    const n = sortedArr.length;
    if (n === 0) return NaN;
    if (n === 1) return sortedArr[0];
    const idx = (p / 100) * (n - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    const frac = idx - lo;
    return sortedArr[lo] * (1 - frac) + sortedArr[hi] * frac;
  }

  function computeDelphiStats(values) {
    const nums = values
      .map(Number)
      .filter((x) => Number.isFinite(x) && x >= 1 && x <= 5);
    const n = nums.length;
    if (n === 0) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    const mean = nums.reduce((a, b) => a + b, 0) / n;
    const median = percentileLinear(sorted, 50);
    const q1 = percentileLinear(sorted, 25);
    const q3 = percentileLinear(sorted, 75);
    const iqr = q3 - q1;
    const absDevSum = nums.reduce((acc, v) => acc + Math.abs(v - median), 0);
    const ira = 1.0 - (2.0 * absDevSum) / (n * 4.0);
    return {
      n,
      mean,
      median,
      q1,
      q3,
      iqr,
      ira,
      r1Retain: mean >= R1_MEAN_MIN - 1e-12 && iqr <= R1_IQR_MAX + 1e-12,
      r2Stable: ira >= R2_IRA_MIN - 1e-12,
    };
  }

  return {
    SAATY_RI,
    AHP_CR_MAX,
    R1_MEAN_MIN,
    R1_IQR_MAX,
    R2_IRA_MIN,
    NV_CODES,
    PV_CODES,
    MACRO_CODES,
    MACRO_PAIRS,
    NV_PAIRS,
    PV_PAIRS,
    SAATY_DISCRETE_VALUES,
    parseSaatyValue,
    formatSaatyRatio,
    buildReciprocalMatrix,
    geometricMeanWeights,
    analyzeSaatyMatrix,
    diagnoseInconsistency,
    evaluateCluster,
    computeTwoAxisWeights,
    computeDelphiStats,
  };
});
