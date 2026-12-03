// parse.js — reads CSV / XLSX files in the browser, validates them, and
// calculates precision and linearity. Nothing here leaves the browser.

export const REQUIRED = [
  "run_id",
  "experiment",
  "operator_code",
  "run_date",
  "copies_per_reaction",
  "replicate",
  "cq_value",
];

const ALIASES = {
  run: "run_id",
  runid: "run_id",
  operator: "operator_code",
  analyst: "operator_code",
  date: "run_date",
  testing_date: "run_date",
  copies: "copies_per_reaction",
  copy_number: "copies_per_reaction",
  cq: "cq_value",
  ct: "cq_value",
};

const normHeader = (h) => {
  const key = String(h ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return ALIASES[key] || key;
};

/* ---------- Reading files ---------- */

// Small CSV parser: handles quotes, escaped quotes, CRLF, BOM and , ; tab delimiters.
export function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const firstLine = text.split(/\r?\n/, 1)[0];
  const delim = [",", ";", "\t"]
    .map((d) => [d, firstLine.split(d).length])
    .sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === delim) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export const tableFromText = (text) => parseCsv(text);

// Returns an array of arrays (first row = header).
export async function readTable(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "csv") return parseCsv(await file.text());
  if (ext === "xlsx") {
    // Requires: npm install xlsx
    const XLSX = await import("xlsx");
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    if (!ws) throw new Error("The workbook has no sheets.");
    return XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: "" });
  }
  throw new Error("Only CSV and XLSX files can be read.");
}

/* ---------- Validation ---------- */

const toNumber = (v) => {
  if (typeof v === "number") return v;
  const s = String(v ?? "")
    .replace(/,/g, "")
    .trim();
  return s === "" ? NaN : Number(s);
};

// Accepts YYYY-MM-DD, YYYY/MM/DD, or an Excel date serial number.
const toIsoDate = (v) => {
  if (typeof v === "number" && v > 20000 && v < 80000)
    return new Date(Math.round((v - 25569) * 86400 * 1000))
      .toISOString()
      .slice(0, 10);
  const m = String(v ?? "")
    .trim()
    .match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return null;
  const iso = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso
    ? null
    : iso;
};

export function buildDataset(table) {
  const indexed = table
    .map((r, i) => [i + 1, r])
    .filter(([, r]) => r.some((c) => String(c ?? "").trim() !== ""));
  if (indexed.length < 2)
    throw new Error("The file needs a header row and at least one data row.");
  const columns = indexed[0][1].map(normHeader);
  const missing = REQUIRED.filter((c) => !columns.includes(c));
  const rowCount = indexed.length - 1;
  if (missing.length)
    return { columns, missing, rows: [], issues: [], issueCount: 0, rowCount };
  const at = Object.fromEntries(REQUIRED.map((c) => [c, columns.indexOf(c)]));
  const rows = [];
  const issues = [];
  let issueCount = 0;
  for (const [line, r] of indexed.slice(1)) {
    const problems = [];
    const run_id = String(r[at.run_id] ?? "").trim();
    const experiment = String(r[at.experiment] ?? "").trim();
    const operator_code = String(r[at.operator_code] ?? "").trim();
    const run_date = toIsoDate(r[at.run_date]);
    const copies = toNumber(r[at.copies_per_reaction]);
    const replicate = String(r[at.replicate] ?? "").trim();
    const cq = toNumber(r[at.cq_value]);
    if (!run_id) problems.push("run_id is empty");
    if (!run_date) problems.push("run_date must be YYYY-MM-DD");
    if (!Number.isFinite(copies) || copies <= 0)
      problems.push("copies_per_reaction must be a number above 0");
    if (!Number.isFinite(cq)) problems.push("cq_value is not a number");
    if (problems.length) {
      issueCount++;
      if (issues.length < 25)
        issues.push({ line, message: problems.join("; ") });
      continue;
    }
    rows.push({
      run_id,
      experiment,
      operator_code,
      run_date,
      copies,
      replicate,
      cq,
    });
  }
  return { columns, missing, rows, issues, issueCount, rowCount };
}

/* ---------- Statistics ---------- */

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => {
  if (a.length < 2) return null;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};
const groupBy = (rows, keyFn) => {
  const map = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(r);
  }
  return map;
};
const fmtCopies = (n) => n.toLocaleString("en-US");

export function precisionByGroup(rows, grouping) {
  const experiments = new Set(rows.map((r) => r.experiment));
  const pick = {
    run: (r) => r.run_id,
    analyst: (r) => r.operator_code || "(no analyst)",
    day: (r) => r.run_date,
  }[grouping];
  const groups = groupBy(
    rows,
    (r) => `${r.experiment}\u0000${pick(r)}\u0000${r.copies}`,
  );
  return [...groups.values()]
    .map((g) => {
      const cqs = g.map((r) => r.cq);
      const m = mean(cqs);
      const s = sd(cqs);
      const prefix =
        experiments.size > 1 && g[0].experiment ? `${g[0].experiment} · ` : "";
      return {
        group: `${prefix}${pick(g[0])}`,
        label: `${prefix}${pick(g[0])} · ${fmtCopies(g[0].copies)} copies`,
        count: g.length,
        mean: m,
        sd: s,
        rsd: s === null || m === 0 ? null : (s / Math.abs(m)) * 100,
        copies: g[0].copies,
      };
    })
    .sort(
      (a, b) =>
        a.group.localeCompare(b.group, undefined, { numeric: true }) ||
        a.copies - b.copies,
    );
}

export function linearityByRun(rows) {
  const experiments = new Set(rows.map((r) => r.experiment));
  const groups = groupBy(rows, (r) => `${r.experiment}\u0000${r.run_id}`);
  return [...groups.values()].map((g) => {
    const prefix =
      experiments.size > 1 && g[0].experiment ? `${g[0].experiment} · ` : "";
    const label = `${prefix}${g[0].run_id}`;
    const levels = new Set(g.map((r) => r.copies)).size;
    if (levels < 3)
      return {
        label,
        points: g.length,
        levels,
        note: "Needs at least 3 dilution levels",
      };
    const xs = g.map((r) => Math.log10(r.copies));
    const ys = g.map((r) => r.cq);
    const mx = mean(xs);
    const my = mean(ys);
    const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
    const syy = ys.reduce((s, y) => s + (y - my) ** 2, 0);
    const slope = sxy / sxx;
    const intercept = my - slope * mx;
    const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
    return {
      label,
      points: g.length,
      levels,
      slope,
      intercept,
      r2,
      efficiency: slope < 0 ? (10 ** (-1 / slope) - 1) * 100 : null,
      xy: xs.map((x, i) => [x, ys[i]]),
    };
  });
}

// criterion = one entry of state.criteria; returns "Pass" | "Fail" | "Not assessed"
export function evaluate(criterion, value) {
  if (!criterion || value === null || value === undefined || Number.isNaN(value))
    return "Not assessed";
  const lo = criterion.value === "" ? NaN : Number(criterion.value);
  if (Number.isNaN(lo)) return "Not assessed";
  if (criterion.operator === "≤") return value <= lo ? "Pass" : "Fail";
  if (criterion.operator === "≥") return value >= lo ? "Pass" : "Fail";
  if (criterion.operator === "Between") {
    const hi = criterion.upper === "" ? NaN : Number(criterion.upper);
    if (Number.isNaN(hi)) return "Not assessed";
    return value >= lo && value <= hi ? "Pass" : "Fail";
  }
  return "Not assessed";
}

// Builds the stored run record (results + outcomes + the criteria used).
export function buildRun(rows, { file, fileId, grouping, criteria }) {
  const crit = (id) => criteria.find((c) => c.id === id);
  return {
    file,
    fileId,
    rows: rows.length,
    grouping,
    at: new Date().toISOString(),
    criteria: criteria.map(
      ({ id, characteristic, metric, operator, value, upper, unit }) => ({
        id,
        characteristic,
        metric,
        operator,
        value,
        upper: upper ?? "",
        unit,
      }),
    ),
    precision: precisionByGroup(rows, grouping).map((r) => ({
      ...r,
      outcome: evaluate(crit("precision"), r.rsd),
    })),
    linearity: linearityByRun(rows).map((l) => ({
      ...l,
      outcome: l.note ? "Not assessed" : evaluate(crit("linearity"), l.r2),
    })),
  };
}

export function criteriaText(c) {
  if (c.value === "" || c.value === undefined) return "not specified";
  const unit = c.unit ? ` ${c.unit}` : "";
  if (c.operator === "Between")
    return c.upper === "" || c.upper === undefined
      ? "not specified"
      : `${c.value} to ${c.upper}${unit}`;
  return `${c.operator} ${c.value}${unit}`;
}

export function summarizeOutcomes(run) {
  const all = [
    ...run.precision.map((r) => r.outcome),
    ...run.linearity.map((l) => l.outcome),
  ];
  return {
    pass: all.filter((o) => o === "Pass").length,
    fail: all.filter((o) => o === "Fail").length,
    notAssessed: all.filter((o) => o === "Not assessed").length,
  };
}

/* ---------- Browser storage for parsed rows (IndexedDB) ---------- */
// Parsed rows can be large, so they live in IndexedDB rather than localStorage.
// Only a small summary is kept on the study itself.

const DB_NAME = "assay-demo-files";
const STORE = "datasets";
const memory = new Map();

const openDb = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const run = async (mode, fn) => {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
};

export async function saveDataset(id, data) {
  memory.set(id, data); // always usable this session, even if IndexedDB is blocked
  try {
    await run("readwrite", (s) => s.put(data, id));
    return true;
  } catch {
    return false;
  }
}

export async function loadDataset(id) {
  if (memory.has(id)) return memory.get(id);
  try {
    const value = await run("readonly", (s) => s.get(id));
    if (value) memory.set(id, value);
    return value || null;
  } catch {
    return null;
  }
}

export async function deleteDataset(id) {
  memory.delete(id);
  try {
    await run("readwrite", (s) => s.delete(id));
  } catch {
    /* nothing stored */
  }
}

export async function clearDatasets() {
  memory.clear();
  try {
    await run("readwrite", (s) => s.clear());
  } catch {
    /* nothing stored */
  }
}
