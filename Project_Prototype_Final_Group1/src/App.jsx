import React, { useEffect, useRef, useState } from "react";
import {
  STORAGE_KEY,
  roles,
  initialState,
  loadState,
  sampleResults,
  groupNames,
  moneylessBytes,
  sampleCsv,
} from "./data.js";
import {
  REQUIRED,
  buildDataset,
  readTable,
  tableFromText,
  precisionByGroup,
  linearityByRun,
  evaluate,
  criteriaText,
  summarizeOutcomes,
  buildRun,
  saveDataset,
  loadDataset,
  deleteDataset,
  clearDatasets,
} from "./parse.js";

const paths = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  flask: "M9 3h6 M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3 M8 14h8",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h5",
  sliders: "M4 5h16 M4 12h16 M4 19h16 M8 2v6 M16 9v6 M10 16v6",
  check: "M5 12l4 4L19 6",
  review: "M9 3H5v18h14V3h-4 M9 2h6v4H9z M8 12l2 2 5-5 M8 18h7",
  arrow: "M5 12h14 M14 7l5 5-5 5",
  back: "M19 12H5 M10 7l-5 5 5 5",
  plus: "M12 5v14 M5 12h14",
  upload: "M12 16V3 M7 8l5-5 5 5 M4 15v5h16v-5",
  download: "M12 3v13 M7 11l5 5 5-5 M4 16v5h16v-5",
  search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  info: "M12 11v6 M12 7h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  close: "M6 6l12 12 M18 6 6 18",
  clock: "M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M15 3a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  book: "M12 5v16 M3 3l9 2 9-2v16l-9 2-9-2z",
  refresh: "M20 7V2l-3 3 M20 7a9 9 0 1 0 1 8",
  chart: "M4 3v17h17 M8 15l4-5 4 2 5-7",
  shield: "M12 2l8 4v6c0 5-8 10-8 10S4 17 4 12V6z M8 12l3 3 5-6",
  chevron: "M9 5l7 7-7 7",
  folder: "M3 7V4h6l2 3h10v13H3z",
  trash: "M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7",
  play: "M8 4l12 8-12 8z",
};
export function Icon({ name, size = 20, ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name] || paths.file} />
    </svg>
  );
}
const Button = ({
  children,
  icon,
  variant = "primary",
  className = "",
  ...props
}) => (
  <button className={`button ${variant} ${className}`} {...props}>
    {icon && <Icon name={icon} size={17} />}
    {children}
  </button>
);
const Pill = ({ children, tone = "neutral" }) => (
  <span className={`pill ${tone}`}>{children}</span>
);
const Notice = ({ children, tone = "" }) => (
  <div className={`notice ${tone}`}>
    <Icon name="info" size={18} />
    <div>{children}</div>
  </div>
);
const navigate = (path) => {
  window.location.hash = path;
};
const today = () => new Date().toISOString().slice(0, 10);
const uid = (prefix) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

function Modal({ title, children, onClose, wide = false }) {
  const box = useRef();
  useEffect(() => {
    const previous = document.activeElement;
    const nodes = () =>
      [
        ...box.current.querySelectorAll(
          "button, input, select, textarea, a[href]",
        ),
      ].filter((x) => !x.disabled);
    (box.current.querySelector("input") || nodes()[0])?.focus();
    const handle = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const list = nodes();
        const first = list[0];
        const last = list.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handle);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handle);
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        ref={box}
        className={`modal ${wide ? "wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <button
            aria-label="Close dialog"
            className="icon-button"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function NewStudy({ onClose, onCreate }) {
  const [selected, setSelected] = useState([
    "Precision",
    "Accuracy",
    "Linearity",
  ]);
  const [error, setError] = useState("");
  return (
    <Modal title="Create a study" onClose={onClose}>
      <p className="muted">
        Give your assessment a clear starting point. This study stays in this
        browser.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (!selected.length)
            return setError("Select at least one assessment characteristic.");
          const name = f.get("name").trim(),
            method = f.get("method").trim();
          if (!name || !method)
            return setError("Enter a study name and method ID.");
          onCreate({
            id: uid("STUDY"),
            name,
            method,
            purpose: f.get("purpose").trim(),
            units: f.get("units"),
            characteristics: selected,
            created: today(),
            files: [],
            grouping: "run",
            dataset: "",
            comments: [],
            saved: false,
          });
        }}
      >
        <label className="field">
          Study name
          <input
            name="name"
            required
            maxLength="90"
            placeholder="e.g. Lentiviral qPCR precision study"
          />
        </label>
        <div className="form-grid">
          <label className="field">
            Method ID
            <input
              name="method"
              required
              maxLength="40"
              placeholder="e.g. QPCR-001"
            />
          </label>
          <label className="field">
            Measurement units
            <select name="units">
              <option>Cq</option>
              <option>IU/mL</option>
              <option>Copies/reaction</option>
            </select>
          </label>
        </div>
        <label className="field">
          Study purpose
          <textarea
            name="purpose"
            rows="3"
            maxLength="400"
            placeholder="What will this study help your team assess?"
          />
        </label>
        <fieldset>
          <legend>Assessment characteristics</legend>
          <div className="checks">
            {["Precision", "Accuracy", "Linearity"].map((c) => (
              <label key={c}>
                <input
                  type="checkbox"
                  checked={selected.includes(c)}
                  onChange={() => {
                    setSelected(
                      selected.includes(c)
                        ? selected.filter((x) => x !== c)
                        : [...selected, c],
                    );
                    setError("");
                  }}
                />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon="plus">
            Create study
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ExampleChart({ type = "precision" }) {
  return (
    <div className="chart-frame">
      <svg
        viewBox="0 0 600 195"
        role="img"
        aria-label={
          type === "linearity"
            ? "Illustrative standard curve with fictional points; not calculated from a file"
            : "Illustrative Cq measurements by run; not calculated from a file"
        }
      >
        {[35, 75, 115, 155].map((y, i) => (
          <g key={y}>
            <line x1="58" x2="565" y1={y} y2={y} stroke="#e7ece9" />
            <text
              x="44"
              y={y + 4}
              textAnchor="end"
              fill="#75827c"
              fontSize="11"
            >
              {type === "linearity" ? 34 - i * 6 : (25.6 - i * 0.2).toFixed(1)}
            </text>
          </g>
        ))}
        {type === "linearity" ? (
          <>
            <path d="M80 37L545 156" fill="none" stroke="#176e60" strokeWidth="2" />
            {[
              [90, 40],
              [175, 65],
              [270, 82],
              [360, 108],
              [450, 132],
              [540, 151],
            ].map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="5"
                fill="#176e60"
                stroke="white"
                strokeWidth="2"
              />
            ))}
            <text
              x="300"
              y="185"
              textAnchor="middle"
              fontSize="11"
              fill="#75827c"
            >
              Log₁₀ copies per reaction · example
            </text>
          </>
        ) : (
          <>
            <path
              d="M130 111L230 95L330 103L430 78"
              fill="none"
              stroke="#8fc5af"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
            {[
              [130, 111],
              [230, 95],
              [330, 103],
              [430, 78],
            ].map(([x, y], i) => (
              <g key={i}>
                <line x1={x} x2={x} y1={y - 14} y2={y + 14} stroke="#76ad98" />
                <circle
                  cx={x}
                  cy={y}
                  r="6"
                  fill="#176e60"
                  stroke="white"
                  strokeWidth="2"
                />
                <text
                  x={x}
                  y="182"
                  textAnchor="middle"
                  fill="#75827c"
                  fontSize="11"
                >
                  {["A · rep 1", "A · rep 2", "B · rep 1", "B · rep 2"][i]}
                </text>
              </g>
            ))}
          </>
        )}
        <text
          x="12"
          y="100"
          transform="rotate(-90 12 100)"
          textAnchor="middle"
          fontSize="11"
          fill="#75827c"
        >
          Cq · illustrative
        </text>
      </svg>
    </div>
  );
}

function StudyList({ studies, onNew, role, onGuide }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const shown = studies.filter(
    (s) =>
      `${s.name} ${s.method}`.toLowerCase().includes(search.toLowerCase()) &&
      (filter === "all" || (filter === "saved" ? s.saved : !s.saved)),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">LENTIVIRAL qPCR</div>
          <h1>Your assay workspace</h1>
          <p className="muted">
            Organize measurements. Bring clarity to your review.
          </p>
        </div>
        <Button icon="plus" onClick={onNew} disabled={role !== "Analyst"}>
          New study
        </Button>
      </div>
      {role !== "Analyst" && (
        <p className="role-hint">
          Switch to Analyst in the demo role menu to create a study.
        </p>
      )}
      <div className="stats-grid">
        {[
          {
            label: "Studies in this browser",
            value: studies.length.toString().padStart(2, "0"),
            icon: "flask",
            note: "A dedicated space for each assessment",
          },
          {
            label: "Files in your workspace",
            value: studies
              .reduce((n, s) => n + s.files.length, 0)
              .toString()
              .padStart(2, "0"),
            icon: "folder",
            note: "Sample files and selected file details",
          },
          {
            label: "Saved review examples",
            value: studies
              .filter((s) => s.saved)
              .length.toString()
              .padStart(2, "0"),
            icon: "review",
            note: "Browser-only demonstration records",
          },
        ].map((x) => (
          <section className="stat-card" key={x.label}>
            <div className="stat-title">
              {x.label}
              <span className="soft-icon">
                <Icon name={x.icon} />
              </span>
            </div>
            <div className="stat-value">{x.value}</div>
            <p>{x.note}</p>
          </section>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="card studies-card">
          <div className="card-heading">
            <div>
              <h2>Studies</h2>
              <p>Pick up where your assessment begins.</p>
            </div>
            <Pill>{studies.length} total</Pill>
          </div>
          <div className="table-toolbar">
            <label className="search-field">
              <Icon name="search" size={17} />
              <input
                aria-label="Search studies"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search studies or method ID"
              />
            </label>
            <select
              aria-label="Filter studies"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="saved">Saved example</option>
            </select>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Study / method</th>
                  <th>Characteristics</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Open study</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <button
                        className="study-name"
                        onClick={() => navigate(`/studies/${s.id}/overview`)}
                      >
                        {s.name}
                      </button>
                      <div className="small muted">
                        {s.method} <span className="dot">·</span>{" "}
                        {s.sample
                          ? "Fictional demo study"
                          : "Created in this browser"}
                      </div>
                    </td>
                    <td>
                      <div className="tag-list">
                        {s.characteristics.map((c) => (
                          <Pill key={c}>{c}</Pill>
                        ))}
                      </div>
                    </td>
                    <td>
                      <Pill tone={s.saved ? "green" : "amber"}>
                        {s.saved ? "Saved example" : "Draft"}
                      </Pill>
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label={`Open ${s.name}`}
                        onClick={() => navigate(`/studies/${s.id}/overview`)}
                      >
                        <Icon name="chevron" size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!shown.length && (
            <div className="empty">
              <Icon name="search" size={28} />
              <h3>No matching studies</h3>
              <p>Try another search or choose a different status.</p>
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear filters
              </Button>
            </div>
          )}
          <div className="table-foot">
            Demo studies use fictional information. Selected files are read in
            this browser only.
          </div>
        </section>
        <aside className="right-stack">
          <section className="guide-card">
            <span className="guide-icon">
              <Icon name="flask" size={28} />
            </span>
            <div className="eyebrow">FROM DATA TO REVIEW</div>
            <h2>One clear workflow.</h2>
            <p>
              Set up a study, select a file and explore how the assessment will
              come together.
            </p>
            <button onClick={onGuide}>
              Take the demo tour <Icon name="arrow" size={17} />
            </button>
          </section>
          <section className="card compact">
            <div className="mini-title">
              <Icon name="clock" size={18} />
              <h3>Phase 3 scope</h3>
            </div>
            <ul className="scope-list">
              <li>
                <span className="green-dot" />
                Working frontend interactions
              </li>
              <li>
                <span className="green-dot" />
                Browser-only demo records
              </li>
              <li>
                <span className="amber-dot" />
                Processing & backend planned
              </li>
            </ul>
            <button className="text-link" onClick={() => navigate("/status")}>
              View implementation status <Icon name="arrow" size={15} />
            </button>
          </section>
        </aside>
      </div>
      <div className="bottom-note">
        <Icon name="shield" size={16} />
        <span>
          Built for a clearer QA review workflow <span className="dot">·</span>{" "}
          CPAN314 / Group 1
        </span>
      </div>
    </>
  );
}

const statusLabel = {
  ready: "Read · ready",
  issues: "Read · rows skipped",
  invalid: "Read · columns missing",
};
const fileTone = (f) =>
  f.status === "ready" ? "green" : f.status ? "amber" : "blue";

function Upload({ study, role, patch, toast }) {
  const input = useRef();
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [previewId, setPreviewId] = useState(null);
  const choose = async (file) => {
    if (!file || busy) return;
    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      setError("Choose a CSV or XLSX spreadsheet.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("For this demo, choose a file smaller than 10 MB.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const data = buildDataset(await readTable(file));
      const status = data.missing.length
        ? "invalid"
        : !data.rows.length
          ? "invalid"
          : data.issueCount
            ? "issues"
            : "ready";
      const entry = {
        id: uid("file"),
        name: file.name,
        size: file.size,
        type: file.name.split(".").at(-1).toUpperCase(),
        sample: false,
        status,
        rowCount: data.rowCount,
        validCount: data.rows.length,
        missing: data.missing,
        issueCount: data.issueCount,
        issues: data.issues.slice(0, 10),
        preview: data.rows.slice(0, 8),
      };
      if (data.rows.length)
        await saveDataset(entry.id, { rows: data.rows, columns: data.columns });
      patch({
        files: [...study.files, entry],
        dataset: status === "invalid" ? study.dataset : entry.id,
        ...(status === "invalid"
          ? {}
          : { lastRun: null, saved: false, savedSnapshot: null }),
      });
      setPreviewId(entry.id);
      toast(
        status === "ready"
          ? `Read ${entry.validCount} rows from ${file.name}.`
          : status === "issues"
            ? `Read ${entry.validCount} of ${entry.rowCount} rows. ${entry.issueCount} had problems and were skipped.`
            : `${file.name} was read but cannot be assessed. See the details below.`,
      );
    } catch (e) {
      setError(`Could not read ${file.name}: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const previewFile = study.files.find((f) => f.id === previewId);
  return (
    <>
      <div className="section-intro">
        <h2>Files & import</h2>
        <p className="muted">
          Select a spreadsheet. It is read in this browser and checked against
          the expected columns.
        </p>
      </div>
      <Notice>
        Files are read and validated locally. The rows are kept in this
        browser only. Nothing is sent to a server.
      </Notice>
      <div className="upload-grid">
        <section className="card padded">
          <div
            className={`drop-zone ${drag ? "dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (role === "Analyst") setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              if (role === "Analyst") choose(e.dataTransfer.files[0]);
            }}
          >
            <span className="upload-icon">
              <Icon name="upload" size={28} />
            </span>
            <h3>Bring your assay data</h3>
            <p>Drag a spreadsheet here or choose a file.</p>
            <Button
              variant="secondary"
              icon="plus"
              disabled={role !== "Analyst" || busy}
              onClick={() => input.current.click()}
            >
              {busy ? "Reading file…" : "Choose spreadsheet"}
            </Button>
            <input
              ref={input}
              data-testid="file-input"
              type="file"
              accept=".csv,.xlsx"
              hidden
              onChange={(e) => {
                choose(e.target.files[0]);
                e.target.value = "";
              }}
            />
            <span className="small muted">
              CSV or XLSX · up to 10 MB · one file at a time
            </span>
          </div>
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          {role !== "Analyst" && (
            <p className="role-hint">
              Use the Analyst demo role to select files.
            </p>
          )}
        </section>
        <section className="card padded">
          <h3>Start with the template</h3>
          <p className="muted">
            A fictional CSV is included for the recording. Download it and
            select it above.
          </p>
          <Button
            variant="secondary"
            icon="download"
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([sampleCsv], { type: "text/csv;charset=utf-8;" }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = "fictional_standard_curve.csv";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Download demo CSV
          </Button>
          <div className="field-preview">
            <span>Expected fields</span>
            <div className="tag-list">
              {REQUIRED.map((f) => (
                <code key={f}>{f}</code>
              ))}
            </div>
            <p className="small muted">
              Dates as YYYY-MM-DD (or Excel dates). Column order does not
              matter.
            </p>
          </div>
        </section>
      </div>
      <section className="card">
        <div className="card-heading">
          <div>
            <h2>Selected files</h2>
            <p>Files are read in this browser and checked row by row.</p>
          </div>
          <Pill>{study.files.length} files</Pill>
        </div>
        {study.files.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Type / size</th>
                  <th>Rows</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {study.files.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div className="file-name">
                        <Icon name="file" size={19} />
                        <span>{f.name}</span>
                      </div>
                      {f.sample && (
                        <span className="small muted">
                          Included fictional fixture
                        </span>
                      )}
                    </td>
                    <td>
                      {f.type} <span className="dot">·</span>{" "}
                      {moneylessBytes(f.size)}
                    </td>
                    <td>
                      {f.status
                        ? `${f.validCount} of ${f.rowCount} usable`
                        : "Read when assessed"}
                    </td>
                    <td>
                      <Pill tone={fileTone(f)}>
                        {f.status
                          ? statusLabel[f.status]
                          : f.sample
                            ? "Demo fixture"
                            : "Selected locally"}
                      </Pill>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="text-link"
                          disabled={!f.status}
                          onClick={() =>
                            setPreviewId(previewId === f.id ? null : f.id)
                          }
                        >
                          {previewId === f.id ? "Hide details" : "View details"}
                        </button>
                        <button
                          disabled={role !== "Analyst"}
                          aria-label={`Remove ${f.name}`}
                          className="icon-button"
                          onClick={() => {
                            deleteDataset(f.id);
                            if (previewId === f.id) setPreviewId(null);
                            patch({
                              files: study.files.filter((x) => x.id !== f.id),
                              dataset:
                                study.dataset === f.id ? "" : study.dataset,
                              ...(study.lastRun?.fileId === f.id
                                ? { lastRun: null }
                                : {}),
                              saved: false,
                              savedSnapshot: null,
                            });
                            toast("File and its stored rows removed.");
                          }}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">
            <Icon name="folder" size={30} />
            <h3>No files selected yet</h3>
            <p>Select a CSV or XLSX file to read it.</p>
          </div>
        )}
      </section>
      {previewFile?.status && (
        <section className="card padded">
          <h3>{previewFile.name}</h3>
          {previewFile.missing.length > 0 && (
            <p role="alert" className="error-text">
              Missing required columns: {previewFile.missing.join(", ")}. This
              file cannot be assessed.
            </p>
          )}
          {previewFile.issueCount > 0 && (
            <>
              <p className="muted">
                {previewFile.issueCount} row
                {previewFile.issueCount === 1 ? "" : "s"} skipped
                {previewFile.issueCount > previewFile.issues.length
                  ? ` (first ${previewFile.issues.length} shown)`
                  : ""}
                :
              </p>
              <ul className="small">
                {previewFile.issues.map((i) => (
                  <li key={i.line}>
                    Row {i.line}: {i.message}
                  </li>
                ))}
              </ul>
            </>
          )}
          {previewFile.preview.length > 0 && (
            <>
              <p className="muted small">
                First {previewFile.preview.length} usable rows
              </p>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      {REQUIRED.map((c) => (
                        <th key={c}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewFile.preview.map((r, i) => (
                      <tr key={i}>
                        <td>{r.run_id}</td>
                        <td>{r.experiment}</td>
                        <td>{r.operator_code}</td>
                        <td>{r.run_date}</td>
                        <td>{r.copies}</td>
                        <td>{r.replicate}</td>
                        <td>{r.cq}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}

const fx = (v, d = 2) =>
  v === null || v === undefined || Number.isNaN(v) ? "—" : v.toFixed(d);
const outcomeTone = (o) =>
  o === "Pass" ? "green" : o === "Fail" ? "amber" : "neutral";

function LinearityChart({ fit }) {
  const l = 58,
    r = 565,
    t = 20,
    b = 160;
  const xs = fit.xy.map((p) => p[0]);
  const ys = fit.xy.map((p) => p[1]);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs);
  const pad = (Math.max(...ys) - Math.min(...ys)) * 0.1 || 1;
  const y0 = Math.min(...ys) - pad,
    y1 = Math.max(...ys) + pad;
  const sx = (x) => (x1 === x0 ? (l + r) / 2 : l + ((x - x0) / (x1 - x0)) * (r - l));
  const sy = (y) => b - ((y - y0) / (y1 - y0)) * (b - t);
  const levels = [...new Set(xs)];
  return (
    <div className="chart-frame">
      <svg
        viewBox="0 0 600 195"
        role="img"
        aria-label={`Standard curve for ${fit.label}: slope ${fx(fit.slope, 3)}, R squared ${fx(fit.r2, 4)}`}
      >
        {[0, 1, 2, 3].map((i) => {
          const y = y0 + ((y1 - y0) * i) / 3;
          return (
            <g key={i}>
              <line x1={l} x2={r} y1={sy(y)} y2={sy(y)} stroke="#e7ece9" />
              <text
                x="44"
                y={sy(y) + 4}
                textAnchor="end"
                fill="#75827c"
                fontSize="11"
              >
                {y.toFixed(1)}
              </text>
            </g>
          );
        })}
        {levels.map((x) => (
          <text
            key={x}
            x={sx(x)}
            y="178"
            textAnchor="middle"
            fill="#75827c"
            fontSize="11"
          >
            {x.toFixed(1)}
          </text>
        ))}
        <path
          d={`M${sx(x0)} ${sy(fit.slope * x0 + fit.intercept)}L${sx(x1)} ${sy(fit.slope * x1 + fit.intercept)}`}
          fill="none"
          stroke="#176e60"
          strokeWidth="2"
        />
        {fit.xy.map(([x, y], i) => (
          <circle
            key={i}
            cx={sx(x)}
            cy={sy(y)}
            r="4"
            fill="#176e60"
            stroke="white"
            strokeWidth="2"
          />
        ))}
        <text x="300" y="192" textAnchor="middle" fontSize="11" fill="#75827c">
          Log₁₀ copies per reaction · {fit.label}
        </text>
      </svg>
    </div>
  );
}

const sameLimits = (a, b) =>
  JSON.stringify(a.map((c) => [c.id, c.operator, String(c.value), String(c.upper ?? "")])) ===
  JSON.stringify(b.map((c) => [c.id, c.operator, String(c.value), String(c.upper ?? "")]));

function CriteriaUsed({ run }) {
  return (
    <p className="small muted">
      Criteria used:{" "}
      {run.criteria.map((c) => `${c.characteristic} ${criteriaText(c)}`).join(" · ")}
    </p>
  );
}

function PrecisionTable({ run }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{groupNames[run.grouping]}</th>
            <th>Included</th>
            <th>Mean Cq</th>
            <th>SD</th>
            <th>%RSD</th>
            <th>Outcome</th>
          </tr>
        </thead>
        <tbody>
          {run.precision.map((r) => (
            <tr key={r.label}>
              <td>{r.label}</td>
              <td>{r.count}</td>
              <td>{fx(r.mean)}</td>
              <td>{fx(r.sd)}</td>
              <td>{r.rsd === null ? "n < 2" : `${fx(r.rsd)}%`}</td>
              <td>
                <Pill tone={outcomeTone(r.outcome)}>{r.outcome}</Pill>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LinearityTable({ run }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Run</th>
            <th>Points</th>
            <th>Levels</th>
            <th>Slope</th>
            <th>R²</th>
            <th>Efficiency</th>
            <th>Outcome</th>
          </tr>
        </thead>
        <tbody>
          {run.linearity.map((l) => (
            <tr key={l.label}>
              <td>{l.label}</td>
              <td>{l.points}</td>
              <td>{l.levels}</td>
              <td>{l.note ? "—" : fx(l.slope, 3)}</td>
              <td>{l.note ? l.note : fx(l.r2, 4)}</td>
              <td>
                {l.efficiency === null || l.efficiency === undefined
                  ? "—"
                  : `${fx(l.efficiency, 1)}%`}
              </td>
              <td>
                <Pill tone={outcomeTone(l.outcome)}>{l.outcome}</Pill>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LinearityCharts({ run }) {
  const fits = run.linearity.filter((l) => l.xy);
  return (
    <>
      {fits.slice(0, 4).map((l) => (
        <LinearityChart key={l.label} fit={l} />
      ))}
      {fits.length > 4 && (
        <p className="small muted">
          Charts are shown for the first 4 runs. The table lists all runs.
        </p>
      )}
    </>
  );
}

function RunResults({ run, study, liveCriteria, children }) {
  const [characteristic, setCharacteristic] = useState(
    study.characteristics[0] || "Precision",
  );
  const changed = liveCriteria && !sameLimits(liveCriteria, run.criteria);
  return (
    <section className="card example-results">
      <div className="card-heading">
        <div>
          <h2>Assessment results</h2>
          <p>
            {run.file} · {run.rows} rows used · calculated{" "}
            {new Date(run.at).toLocaleString()}
          </p>
        </div>
        <Pill tone="green">Calculated from your file</Pill>
      </div>
      <div className="sub-tabs">
        {study.characteristics.map((c) => (
          <button
            key={c}
            className={characteristic === c ? "active" : ""}
            onClick={() => setCharacteristic(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="padded results-body">
        {changed && (
          <Notice>
            The acceptance criteria have changed since these results were
            calculated. Run the assessment again to apply the new limits.
          </Notice>
        )}
        {characteristic === "Precision" ? (
          <>
            <div className="result-context">
              <Pill tone="green">By {groupNames[run.grouping].toLowerCase()}</Pill>
              <span className="small muted">
                Sample SD and %RSD of Cq per group and dilution level
              </span>
            </div>
            <PrecisionTable run={run} />
          </>
        ) : characteristic === "Linearity" ? (
          <>
            <div className="result-context">
              <Pill tone="green">Per-run view</Pill>
              <span className="small muted">
                Least-squares fit of Cq against log₁₀ copies
              </span>
            </div>
            <LinearityTable run={run} />
            <LinearityCharts run={run} />
          </>
        ) : (
          <p className="muted">
            Accuracy compares measurements with a qualified reference value. The
            current spreadsheet format has no reference column, so accuracy is
            not calculated yet.
          </p>
        )}
        <CriteriaUsed run={run} />
        <div className="result-note">
          <Icon name="shield" size={17} />
          Outcomes use the limits that were set when the assessment was run. A
          blank limit shows Not assessed.
        </div>
        {children}
      </div>
    </section>
  );
}

function PrintReport({ study, snapshot }) {
  const run = snapshot.run;
  const out = run ? summarizeOutcomes(run) : null;
  return (
    <div className="print-only">
      <h2>QA review record · {study.name}</h2>
      <p>
        Prototype output calculated in the browser. This is not a validated or
        approved assay record.
      </p>
      <table>
        <tbody>
          {[
            ["Method", study.method],
            ["Selected file", snapshot.datasetName],
            ["Rows used", run ? run.rows : "No assessment attached"],
            ["Precision grouping", groupNames[snapshot.grouping]],
            ["Results calculated", run ? new Date(run.at).toLocaleString() : "—"],
            ["Review saved", new Date(snapshot.savedAt).toLocaleString()],
            ["Saved by", snapshot.savedBy],
            [
              "Outcome summary",
              out
                ? `${out.pass} pass · ${out.fail} fail · ${out.notAssessed} not assessed`
                : "—",
            ],
          ].map(([k, v]) => (
            <tr key={k}>
              <th>{k}</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {run ? (
        <>
          <CriteriaUsed run={run} />
          {study.characteristics.includes("Precision") && (
            <>
              <h3>Precision</h3>
              <PrecisionTable run={run} />
            </>
          )}
          {study.characteristics.includes("Linearity") && (
            <>
              <h3>Linearity</h3>
              <LinearityTable run={run} />
              <LinearityCharts run={run} />
            </>
          )}
          {study.characteristics.includes("Accuracy") && (
            <p>Accuracy: not calculated (no reference value in the file format).</p>
          )}
        </>
      ) : (
        <p>No assessment results were attached when this review was saved.</p>
      )}
      <h3>Reviewer comments</h3>
      {snapshot.comments.length ? (
        <ul>
          {snapshot.comments.map((c) => (
            <li key={c.id}>
              <strong>{c.topic || "General"}</strong> · {c.author} ·{" "}
              {new Date(c.at).toLocaleDateString()}: {c.text}
            </li>
          ))}
        </ul>
      ) : (
        <p>No comments.</p>
      )}
    </div>
  );
}

function Assessment({ study, role, patch, criteria, toast }) {
  const [example, setExample] = useState(false);
  const [run, setRun] = useState(study.lastRun || null);
  const [busy, setBusy] = useState(false);
  const [characteristic, setCharacteristic] = useState(
    study.characteristics[0] || "Precision",
  );
  const selectionChange = (update) => {
    patch({ ...update, lastRun: null, saved: false, savedSnapshot: null });
    setExample(false);
    setRun(null);
  };
  const runAssessment = async () => {
    const f = study.files.find((x) => x.id === study.dataset);
    if (!f || busy) return;
    setBusy(true);
    setExample(false);
    setRun(null);
    patch({ lastRun: null, saved: false, savedSnapshot: null });
    try {
      let data = await loadDataset(f.id);
      if (!data && f.sample) {
        const d = buildDataset(tableFromText(sampleCsv));
        data = { rows: d.rows, columns: d.columns };
      }
      if (!data)
        throw new Error(
          "The rows for this file are no longer stored in this browser. Remove the file and select it again.",
        );
      if (!data.rows.length)
        throw new Error("This file has no usable rows to assess.");
      const result = buildRun(data.rows, {
        file: f.name,
        fileId: f.id,
        grouping: study.grouping,
        criteria,
      });
      setRun(result);
      patch({ lastRun: result });
      toast(`Assessment calculated from ${data.rows.length} rows.`);
    } catch (e) {
      setRun({ error: e.message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="section-intro">
        <h2>Assessment workspace</h2>
        <p className="muted">
          Choose the context for your assessment and explore the intended result
          layout.
        </p>
      </div>
      <section className="card padded">
        <div className="assessment-controls">
          <label className="field">
            Dataset
            <select
              aria-label="Assessment dataset"
              value={study.dataset}
              disabled={role !== "Analyst"}
              onChange={(e) => selectionChange({ dataset: e.target.value })}
            >
              <option value="">Choose a selected file</option>
              {study.files.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Precision grouping
            <select
              aria-label="Precision grouping"
              value={study.grouping}
              disabled={role !== "Analyst"}
              onChange={(e) => selectionChange({ grouping: e.target.value })}
            >
              <option value="run">By testing run</option>
              <option value="analyst">By analyst</option>
              <option value="day">By testing date</option>
            </select>
          </label>
          <Button
            icon="play"
            disabled={!study.dataset || role !== "Analyst" || busy}
            onClick={runAssessment}
          >
            {busy ? "Calculating…" : "Run assessment"}
          </Button>
        </div>
        {role !== "Analyst" && (
          <p className="role-hint">
            Switch to the Analyst demo role to run an assessment.
          </p>
        )}
        {role === "Analyst" && !study.dataset && (
          <p className="role-hint">
            Choose a dataset first. Add a file under Files &amp; import.
          </p>
        )}
        <p className="small muted">
          Precision is calculated per group and dilution level from the selected
          file. Linearity is always calculated per run. Accuracy needs a
          reference value and is not calculated yet.
        </p>
      </section>
      <section className="assessment-empty card">
        <div className="soft-icon large">
          <Icon name="chart" size={30} />
        </div>
        <div>
          <h3>Run the assessment on your file.</h3>
          <p>
            Pick a dataset and grouping, then run the assessment. You can also
            open a fictional example that is independent of your files.
          </p>
        </div>
        <Button
          variant="secondary"
          icon="chart"
          onClick={() => {
            setExample(true);
            toast(
              "Showing a fictional example, not results from your selected file.",
            );
          }}
        >
          Open sample results
        </Button>
      </section>
      {run?.error && (
        <p role="alert" className="error-text">
          {run.error}
        </p>
      )}
      {run && !run.error && (
        <RunResults run={run} study={study} liveCriteria={criteria}>
          <Button
            variant="secondary"
            icon="arrow"
            onClick={() => navigate(`/studies/${study.id}/review`)}
          >
            Continue to QA review
          </Button>
        </RunResults>
      )}
      {example && (
        <section className="card example-results">
          <div className="card-heading">
            <div>
              <h2>Sample assessment</h2>
              <p>
                Fictional presentation fixture · independent of your files and
                criteria
              </p>
            </div>
            <Pill tone="amber">Illustrative only</Pill>
          </div>
          <div className="example-banner">
            <Icon name="info" size={17} />
            <span>
              No values below were calculated from an uploaded file. Editing
              criteria does not evaluate this fixture.
            </span>
          </div>
          <div className="sub-tabs">
            {study.characteristics.map((c) => (
              <button
                key={c}
                className={characteristic === c ? "active" : ""}
                onClick={() => setCharacteristic(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="padded results-body">
            <div className="result-context">
              <Pill tone="green">
                {characteristic === "Precision"
                  ? groupNames[study.grouping]
                  : characteristic === "Linearity"
                    ? "Per-run view"
                    : "Reference comparison"}
              </Pill>
              <span className="small muted">
                Fixture experiment DEMO-LV ·{" "}
                {characteristic === "Precision"
                  ? "5,000 copies / reaction"
                  : "fictional display"}
              </span>
            </div>
            {characteristic === "Precision" ? (
              <>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>{groupNames[study.grouping]}</th>
                        <th>Included</th>
                        <th>Mean Cq</th>
                        <th>SD</th>
                        <th>%RSD</th>
                        <th>Outcome</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sampleResults[study.grouping].map((r) => (
                        <tr key={r.label}>
                          <td>{r.label}</td>
                          <td>{r.count}</td>
                          <td>{r.mean}</td>
                          <td>{r.sd}</td>
                          <td>{r.rsd}%</td>
                          <td>
                            <Pill>Not assessed</Pill>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ExampleChart />
              </>
            ) : characteristic === "Linearity" ? (
              <>
                <div className="mini-metrics">
                  <div>
                    <span>Example run</span>
                    <strong>Run A</strong>
                  </div>
                  <div>
                    <span>Illustrative slope</span>
                    <strong>−3.32</strong>
                  </div>
                  <div>
                    <span>Illustrative R²</span>
                    <strong>0.998</strong>
                  </div>
                  <div>
                    <span>Outcome</span>
                    <Pill>Not assessed</Pill>
                  </div>
                </div>
                <ExampleChart type="linearity" />
                <p className="small muted">
                  A fitted curve and residual plots will be generated by the
                  planned analysis service. This drawing is a visual
                  placeholder.
                </p>
              </>
            ) : (
              <>
                <div className="mini-metrics">
                  <div>
                    <span>Example measured titer</span>
                    <strong>9.5 × 10⁶</strong>
                    <span>IU/mL</span>
                  </div>
                  <div>
                    <span>Example reference</span>
                    <strong>1.0 × 10⁷</strong>
                    <span>IU/mL</span>
                  </div>
                  <div>
                    <span>Illustrative recovery</span>
                    <strong>95%</strong>
                  </div>
                  <div>
                    <span>Outcome</span>
                    <Pill>Not assessed</Pill>
                  </div>
                </div>
                <p className="muted">
                  Reference selection and recovery calculations will be
                  connected to the processing service. These values only
                  demonstrate the presentation.
                </p>
              </>
            )}
            <div className="result-note">
              <Icon name="shield" size={17} />
              Acceptance criteria are not evaluated in this frontend
              demonstration.
            </div>
            <Button
              variant="secondary"
              icon="arrow"
              onClick={() => navigate(`/studies/${study.id}/review`)}
            >
              Continue to QA review
            </Button>
          </div>
        </section>
      )}
    </>
  );
}

function Review({ study, role, patch, toast, criteria }) {
  const [comment, setComment] = useState("");
  const [topic, setTopic] = useState("General");
  const run = study.lastRun || null;
  const snap = study.savedSnapshot
    ? { comments: [], savedBy: "Demo QA Reviewer", run: null, ...study.savedSnapshot }
    : null;
  const out = run ? summarizeOutcomes(run) : null;
  const topics = ["General", ...study.characteristics, "Data file"];
  const save = () => {
    patch({
      saved: true,
      savedSnapshot: {
        grouping: run?.grouping || study.grouping,
        datasetName:
          run?.file ||
          study.files.find((f) => f.id === study.dataset)?.name ||
          "No selected file",
        savedAt: new Date().toISOString(),
        savedBy: "Demo QA Reviewer",
        run,
        comments: study.comments,
      },
    });
    toast(
      run
        ? "Review saved in this browser with the results and comments shown."
        : "Review saved without assessment results. Run an assessment first to attach them.",
    );
  };
  const fixture = study.files.find((f) => f.sample);
  const loadDemoResults = () => {
    const d = buildDataset(tableFromText(sampleCsv));
    patch({
      lastRun: buildRun(d.rows, {
        file: fixture.name,
        fileId: fixture.id,
        grouping: study.grouping,
        criteria,
      }),
      dataset: fixture.id,
      saved: false,
      savedSnapshot: null,
    });
    toast("Results calculated from the built-in fictional file.");
  };
  const csv = () => {
    const r = snap.run;
    const q = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
    // Stop spreadsheet apps treating user-typed text as a formula.
    const t = (v) => (/^[=+\-@\t\r]/.test(String(v ?? "")) ? `'${v}` : v);
    const line = (...cells) => cells.map(q).join(",");
    const n = (v, d = 2) =>
      v === null || v === undefined || Number.isNaN(v) ? "" : v.toFixed(d);
    const rows = [
      line("PROTOTYPE OUTPUT", "Calculated in the browser. Not a validated or approved assay record."),
      line("Study", t(study.name)),
      line("Method", t(study.method)),
      line("Selected file", t(snap.datasetName)),
      line("Rows used", r ? r.rows : "No assessment attached"),
      line("Precision grouping", groupNames[snap.grouping]),
      line("Results calculated", r ? r.at : ""),
      line("Review saved", snap.savedAt),
      line("Saved by", snap.savedBy),
      line("Review status", "Saved in this browser only (no shared record)"),
    ];
    if (r) {
      const o = summarizeOutcomes(r);
      rows.push(line("Outcome summary", `${o.pass} pass; ${o.fail} fail; ${o.notAssessed} not assessed`), "");
      r.criteria.forEach((c) =>
        rows.push(line("Criterion", c.characteristic, c.metric, criteriaText(c))),
      );
      if (study.characteristics.includes("Precision")) {
        rows.push("", line("Precision"), line(groupNames[r.grouping], "Included", "Mean Cq", "SD", "%RSD", "Outcome"));
        r.precision.forEach((x) =>
          rows.push(line(x.label, x.count, n(x.mean), n(x.sd), n(x.rsd), x.outcome)),
        );
      }
      if (study.characteristics.includes("Linearity")) {
        rows.push("", line("Linearity"), line("Run", "Points", "Levels", "Slope", "R2", "Efficiency %", "Outcome", "Note"));
        r.linearity.forEach((x) =>
          rows.push(
            line(x.label, x.points, x.levels, n(x.slope, 3), n(x.r2, 4), n(x.efficiency, 1), x.outcome, x.note || ""),
          ),
        );
      }
      if (study.characteristics.includes("Accuracy"))
        rows.push("", line("Accuracy", "Not calculated (no reference value in the file format)"));
      rows.push(
        "",
        line("Calculation basis", "Sample SD (n-1) and %RSD of Cq per group and dilution level; linearity is a least-squares fit of Cq against log10 copies per run."),
      );
    } else {
      rows.push("", line("Assessment results", "None attached. No assessment was run before this review was saved."));
    }
    rows.push("", line("Reviewer comments"), line("Topic", "Author", "Date", "Comment"));
    if (snap.comments.length)
      snap.comments.forEach((c) =>
        rows.push(line(c.topic || "General", c.author, c.at, t(c.text))),
      );
    else rows.push(line("No comments"));
    const blob = new Blob(["\uFEFF" + rows.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${study.method.replace(/[^a-z0-9_-]/gi, "_")}_QA_REVIEW.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("QA review CSV downloaded with the saved results, criteria and comments.");
  };
  return (
    <>
      <div className="section-intro">
        <h2>QA review</h2>
        <p className="muted">
          Check the calculated results, add comments for the team, and save a
          record you can export or print.
        </p>
      </div>
      <Notice>
        Review actions below save a record in this browser. They do not approve
        an assay or create a shared server record.
      </Notice>
      <div className="review-grid">
        <section className="card padded">
          <div className="card-heading flush">
            <h3>Review summary</h3>
            <Pill tone={study.saved ? "green" : "amber"}>
              {study.saved ? "Saved locally" : "Not saved yet"}
            </Pill>
          </div>
          <dl className="detail-list">
            <div>
              <dt>Study</dt>
              <dd>{study.name}</dd>
            </div>
            <div>
              <dt>Method</dt>
              <dd>{study.method}</dd>
            </div>
            <div>
              <dt>Grouping</dt>
              <dd>{groupNames[run?.grouping || snap?.grouping || study.grouping]}</dd>
            </div>
            <div>
              <dt>Selected file</dt>
              <dd>
                {run?.file ||
                  snap?.datasetName ||
                  study.files.find((f) => f.id === study.dataset)?.name ||
                  "No file selected"}
              </dd>
            </div>
            <div>
              <dt>Analytical outcome</dt>
              <dd>
                {out
                  ? `${out.pass} pass · ${out.fail} fail · ${out.notAssessed} not assessed`
                  : "No assessment attached"}
              </dd>
            </div>
          </dl>
          {!run && (
            <>
              <p className="small muted">
                No results to review yet.{" "}
                <button
                  className="text-link"
                  onClick={() => navigate(`/studies/${study.id}/assessment`)}
                >
                  Run an assessment <Icon name="arrow" size={15} />
                </button>
              </p>
              {fixture && (
                <Button
                  variant="secondary"
                  icon="play"
                  onClick={loadDemoResults}
                >
                  Use built-in demo results
                </Button>
              )}
            </>
          )}
          <Button
            icon="check"
            onClick={save}
            disabled={role !== "QA Reviewer" || study.saved}
          >
            {study.saved ? "Review saved" : "Save review"}
          </Button>
          {role !== "QA Reviewer" && (
            <p className="small muted">
              Switch to QA Reviewer to add comments and save.
            </p>
          )}
          {!study.saved && (
            <p className="small muted">
              Export and print turn on after the review is saved. Switch to QA
              Reviewer and click Save review.
            </p>
          )}
          <div className="export-row">
            <Button
              variant="secondary"
              icon="download"
              disabled={!study.saved}
              onClick={csv}
            >
              Export CSV
            </Button>
            <Button
              variant="secondary"
              icon="file"
              disabled={!study.saved}
              onClick={() => window.print()}
            >
              Print review
            </Button>
          </div>
        </section>
        <section className="card padded">
          <h3>Reviewer comments</h3>
          <p className="muted small">
            Comments are tied to this study. Adding one after saving means the
            review needs to be saved again so the record stays consistent.
          </p>
          <div className="comments">
            {study.comments.length ? (
              study.comments.map((c) => (
                <article className="comment" key={c.id}>
                  <div>
                    <strong>{c.author}</strong>
                    <span>
                      {c.topic || "General"} ·{" "}
                      {new Date(c.at).toLocaleDateString()}
                    </span>
                  </div>
                  <p>{c.text}</p>
                </article>
              ))
            ) : (
              <div className="comment-empty">
                No comments yet. Add a note for the team.
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!comment.trim()) return;
              patch({
                comments: [
                  ...study.comments,
                  {
                    id: uid("comment"),
                    author: "Demo QA Reviewer",
                    topic,
                    text: comment.trim(),
                    at: new Date().toISOString(),
                  },
                ],
                saved: false,
                savedSnapshot: null,
              });
              setComment("");
              toast("Comment added. Save the review to include it in the record.");
            }}
          >
            <label className="field">
              Comment is about
              <select
                aria-label="Comment topic"
                value={topic}
                disabled={role !== "QA Reviewer"}
                onChange={(e) => setTopic(e.target.value)}
              >
                {topics.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Add a review comment
              <textarea
                aria-label="Review comment"
                value={comment}
                maxLength="1000"
                rows="3"
                disabled={role !== "QA Reviewer"}
                onChange={(e) => setComment(e.target.value)}
                placeholder="e.g. Run B %RSD is close to the limit. Confirm the replicate count with the analyst."
              />
            </label>
            <Button
              variant="secondary"
              type="submit"
              disabled={!comment.trim() || role !== "QA Reviewer"}
            >
              Add comment
            </Button>
          </form>
        </section>
      </div>
      {run && (
        <RunResults key={run.at} run={run} study={study} liveCriteria={criteria} />
      )}
      {snap && <PrintReport study={study} snapshot={snap} />}
    </>
  );
}

function Workspace({ study, tab, role, patch, toast, openWip, criteria }) {
  const tabs = [
    ["overview", "Overview"],
    ["files", "Files & import"],
    ["assessment", "Assessment"],
    ["review", "QA review"],
  ];
  return (
    <>
      <button className="breadcrumb" onClick={() => navigate("/studies")}>
        <Icon name="back" size={15} />
        All studies
      </button>
      <div className="page-heading workspace-heading">
        <div>
          <div className="eyebrow">{study.method}</div>
          <h1>{study.name}</h1>
          <p className="muted">
            Study workspace <span className="dot">·</span> {study.units}{" "}
            <span className="dot">·</span>{" "}
            {study.sample ? "Fictional demo study" : "Browser-only study"}
          </p>
        </div>
        <Pill tone={study.saved ? "green" : "amber"}>
          {study.saved ? "Saved review example" : "Draft study"}
        </Pill>
      </div>
      <nav className="workspace-tabs" aria-label="Study sections">
        {tabs.map(([key, label], i) => (
          <button
            key={key}
            aria-current={tab === key ? "page" : undefined}
            className={tab === key ? "active" : ""}
            onClick={() => navigate(`/studies/${study.id}/${key}`)}
          >
            <span>{i + 1}</span>
            {label}
          </button>
        ))}
      </nav>
      {tab === "overview" ? (
        <div className="overview-grid">
          <section className="card padded">
            <h2>Study details</h2>
            <p className="muted">
              {study.purpose || "No study purpose was entered."}
            </p>
            <dl className="detail-list">
              <div>
                <dt>Method ID</dt>
                <dd>{study.method}</dd>
              </div>
              <div>
                <dt>Assay</dt>
                <dd>Lentiviral qPCR</dd>
              </div>
              <div>
                <dt>Units</dt>
                <dd>{study.units}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{study.created}</dd>
              </div>
              <div>
                <dt>Characteristics</dt>
                <dd>
                  <div className="tag-list">
                    {study.characteristics.map((c) => (
                      <Pill key={c}>{c}</Pill>
                    ))}
                  </div>
                </dd>
              </div>
            </dl>
          </section>
          <section className="card padded">
            <h2>Your assessment pathway</h2>
            <p className="muted">
              A simple route from file selection to review.
            </p>
            <ol className="pathway">
              {[
                [
                  "Select a spreadsheet",
                  "Select a CSV or XLSX file; it is read and checked in this browser.",
                  "files",
                ],
                [
                  "Define the assessment",
                  "Select a dataset and grouping, then run the assessment.",
                  "assessment",
                ],
                [
                  "Explore the result layout",
                  "View precision and linearity calculated from your file.",
                  "assessment",
                ],
                [
                  "Review and document",
                  "Add comments and save a browser example.",
                  "review",
                ],
              ].map(([a, b, t], i) => (
                <li key={a}>
                  <span>{i + 1}</span>
                  <div>
                    <button
                      onClick={() => navigate(`/studies/${study.id}/${t}`)}
                    >
                      {a}
                    </button>
                    <p>{b}</p>
                  </div>
                  <Icon name="chevron" size={16} />
                </li>
              ))}
            </ol>
            <Button
              icon="arrow"
              onClick={() => navigate(`/studies/${study.id}/files`)}
            >
              Go to files & import
            </Button>
          </section>
        </div>
      ) : tab === "files" ? (
        <Upload study={study} role={role} patch={patch} toast={toast} />
      ) : tab === "assessment" ? (
        <Assessment
          key={study.id}
          study={study}
          role={role}
          patch={patch}
          toast={toast}
          criteria={criteria}
        />
      ) : (
        <Review
          study={study}
          role={role}
          patch={patch}
          toast={toast}
          criteria={criteria}
        />
      )}
    </>
  );
}

function Criteria({ state, setState, role, toast }) {
  const update = (id, field, value) =>
    setState((s) => ({
      ...s,
      criteriaSaved: false,
      criteria: s.criteria.map((c) =>
        c.id === id ? { ...c, [field]: value } : c,
      ),
    }));
  const [error, setError] = useState("");
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">QUALITY FRAMEWORK</div>
          <h1>Acceptance criteria</h1>
          <p className="muted">
            Define the intended limits for each assessment characteristic.
          </p>
        </div>
        <Pill tone="blue">Interface demonstration</Pill>
      </div>
      <Notice>
        These are demo configuration fields. Limits are not applied to files or
        sample results. Real limits must be supplied and confirmed by QA.
      </Notice>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const invalid = state.criteria.some(
            (c) =>
              c.operator === "Between" &&
              c.value !== "" &&
              c.upper !== "" &&
              Number(c.value) > Number(c.upper),
          );
          if (invalid)
            return setError(
              "The lower recovery limit must not exceed the upper limit.",
            );
          setError("");
          setState((s) => ({ ...s, criteriaSaved: true }));
          toast(
            "Demo criteria saved in this browser. They are not used for assessment.",
          );
        }}
      >
        <section className="card">
          <div className="card-heading">
            <div>
              <h2>Assessment limits</h2>
              <p>Blank limits mean a requirement has not yet been specified.</p>
            </div>
            <Pill tone={state.criteriaSaved ? "green" : "amber"}>
              {state.criteriaSaved ? "Saved locally" : "Draft configuration"}
            </Pill>
          </div>
          <div className="criteria-list">
            {state.criteria.map((c) => (
              <div className="criteria-row" key={c.id}>
                <div>
                  <h3>{c.characteristic}</h3>
                  <p className="muted small">{c.metric}</p>
                </div>
                <div className="limit-inputs">
                  <span className="operator">{c.operator}</span>
                  <label className="field">
                    <span className="sr-only">
                      {c.characteristic}{" "}
                      {c.operator === "Between" ? "lower limit" : "limit"}
                    </span>
                    <input
                      type="number"
                      step="any"
                      aria-label={`${c.characteristic} ${c.operator === "Between" ? "lower limit" : "limit"}`}
                      placeholder="Not specified"
                      disabled={role !== "QA Lead"}
                      value={c.value}
                      onChange={(e) => update(c.id, "value", e.target.value)}
                    />
                  </label>
                  {c.operator === "Between" && (
                    <>
                      <span className="muted">to</span>
                      <label className="field">
                        <span className="sr-only">Accuracy upper limit</span>
                        <input
                          type="number"
                          step="any"
                          aria-label="Accuracy upper limit"
                          placeholder="Not specified"
                          disabled={role !== "QA Lead"}
                          value={c.upper}
                          onChange={(e) =>
                            update(c.id, "upper", e.target.value)
                          }
                        />
                      </label>
                    </>
                  )}
                  <span className="unit">{c.unit}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="card-footer">
            {role !== "QA Lead" && (
              <p className="muted small">
                Switch to QA Lead to edit the demo criteria.
              </p>
            )}
            {error && (
              <p role="alert" className="error-text">
                {error}
              </p>
            )}
            <Button type="submit" icon="check" disabled={role !== "QA Lead"}>
              Save demo criteria
            </Button>
          </div>
        </section>
      </form>
    </>
  );
}

function Status() {
  const items = [
    [
      "Study creation & navigation",
      "Working frontend",
      "Create studies, search the list and move through the workflow.",
    ],
    [
      "CSV / XLSX selection",
      "Working frontend",
      "Select or drop a real file; it is read and checked in this browser.",
    ],
    [
      "Grouping controls",
      "Working frontend",
      "Choose analyst, date or run. No grouping is computed from a file.",
    ],
    [
      "Criteria & reviewer comments",
      "Browser-only demo",
      "QA Lead edits the limits; QA Reviewer adds comments tagged to a topic.",
    ],
    [
      "Save / CSV / print",
      "Browser-only demo",
      "Save a QA review record (results, criteria used, comments) and export it as CSV or print it.",
    ],
    [
      "Spreadsheet parsing & validation",
      "Working frontend",
      "Read CSV and XLSX rows in the browser, map columns and list rows that fail checks.",
    ],
    [
      "Precision / linearity",
      "Working frontend",
      "Calculated in the browser from the selected file and compared with the criteria limits.",
    ],
    [
      "Accuracy",
      "Planned backend",
      "Needs a reference value and a defined spreadsheet format for it.",
    ],
    [
      "Sign-in & permissions",
      "Planned backend",
      "Authenticate users and enforce server-side permissions. Role selection is only for this demo.",
    ],
    [
      "Database / audit / integrations",
      "Future work",
      "Persist shared records and design traceability and integration controls.",
    ],
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">PHASE 3 / DELIVERY</div>
          <h1>Implementation status</h1>
          <p className="muted">
            What works now and what the next stage will connect.
          </p>
        </div>
        <Pill>Frontend prototype</Pill>
      </div>
      <section className="card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Capability</th>
                <th>Status</th>
                <th>What to expect</th>
              </tr>
            </thead>
            <tbody>
              {items.map(([a, b, c]) => (
                <tr key={a}>
                  <td>
                    <strong>{a}</strong>
                  </td>
                  <td>
                    <Pill
                      tone={
                        b === "Working frontend"
                          ? "green"
                          : b === "Browser-only demo"
                            ? "blue"
                            : "amber"
                      }
                    >
                      {b}
                    </Pill>
                  </td>
                  <td className="status-description">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Notice>
        No data leaves this browser. Calculations are not validated for
        regulated use; check them independently before relying on them.
      </Notice>
    </>
  );
}

function Guide({ onOpenExample }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">PRESENTATION GUIDE</div>
          <h1>A walkthrough that tells the story</h1>
          <p className="muted">
            Follow the same path your analysts and QA team will take.
          </p>
        </div>
        <Button icon="play" onClick={onOpenExample}>
          Open example study
        </Button>
      </div>
      <div className="guide-steps">
        {[
          [
            "01",
            "Start with the stakeholder need",
            "Explain how the application helps organize assay information and supports a clear QA review.",
          ],
          [
            "02",
            "Create a study",
            "Use the Analyst demo role. Enter a method ID and choose the assessment characteristics.",
          ],
          [
            "03",
            "Select a spreadsheet",
            "Download the fictional CSV from Files & import and select it. Point out the row count and the status after it is read.",
          ],
          [
            "04",
            "Show the Phase 2 refinement",
            "Change precision grouping between analyst, testing date and run, then run the assessment and compare the tables and charts.",
          ],
          [
            "05",
            "Walk through the QA handoff",
            "Switch to QA Lead to edit demo criteria, then QA Reviewer to add a comment and save a review example.",
          ],
          [
            "06",
            "Close with the delivery boundary",
            "Export the demo review CSV and show Implementation status. Explain backend plans and remaining validation work.",
          ],
        ].map(([n, title, body]) => (
          <section className="card tour-step" key={n}>
            <span>{n}</span>
            <div>
              <h2>{title}</h2>
              <p className="muted">{body}</p>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

export default function App() {
  const [state, setState] = useState(loadState);
  const [role, setRole] = useState("Analyst");
  const [route, setRoute] = useState(
    () => window.location.hash.slice(1) || "/studies",
  );
  const [modal, setModal] = useState(null);
  const [toastMessage, setToast] = useState("");
  const [storageError, setStorageError] = useState(false);
  const main = useRef();
  useEffect(() => {
    const listener = () =>
      setRoute(window.location.hash.slice(1) || "/studies");
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [state]);
  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToast(""), 5200);
    return () => clearTimeout(t);
  }, [toastMessage]);
  useEffect(() => {
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [route]);
  const parts = route.split("/").filter(Boolean);
  const activeStudy =
    parts[0] === "studies" && parts[1]
      ? state.studies.find((s) => s.id === parts[1])
      : null;
  const tab = ["overview", "files", "assessment", "review"].includes(parts[2])
    ? parts[2]
    : "overview";
  const patchStudy = (id, update) =>
    setState((s) => ({
      ...s,
      studies: s.studies.map((x) => (x.id === id ? { ...x, ...update } : x)),
    }));
  const openWip = () => setModal("processing");
  const title = activeStudy
    ? "Study workspace"
    : {
        "/criteria": "Acceptance criteria",
        "/status": "Implementation status",
        "/guide": "Demo walkthrough",
        "/review": "Review queue",
        "/files": "File library",
        "/users": "User administration",
      }[route] || "Study overview";
  const openFirst = () => navigate(`/studies/${state.studies[0]?.id}/overview`);
  return (
    <>
      <a
        href="#main-content"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to main content
      </a>
      <div className="app-shell">
        <aside className="sidebar">
          <button className="brand" onClick={() => navigate("/studies")}>
            <span className="brand-mark">
              <Icon name="flask" size={25} />
            </span>
            <span>
              Assay<span className="brand-light">Workspace</span>
            </span>
          </button>
          <div className="sidebar-label">ASSESSMENT PLATFORM</div>
          <nav aria-label="Main navigation">
            {[
              ["/studies", "grid", "Studies"],
              ["/files", "folder", "File library"],
              ["/criteria", "sliders", "Acceptance criteria"],
              ["/review", "review", "Review queue"],
            ].map(([url, icon, label]) => (
              <button
                key={url}
                className={
                  route === url || (url === "/studies" && activeStudy)
                    ? "nav-item active"
                    : "nav-item"
                }
                onClick={() => navigate(url)}
                aria-current={route === url ? "page" : undefined}
              >
                <Icon name={icon} size={19} />
                <span>{label}</span>
                {url === "/studies" && (
                  <span className="nav-count">{state.studies.length}</span>
                )}
              </button>
            ))}
            <div className="sidebar-label section-label">PROJECT</div>
            {[
              ["/guide", "book", "Demo walkthrough"],
              ["/status", "chart", "Implementation status"],
              ["/users", "users", "User administration"],
            ].map(([url, icon, label]) => (
              <button
                key={url}
                className={`nav-item ${route === url ? "active" : ""}`}
                onClick={() => navigate(url)}
              >
                <Icon name={icon} size={19} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <span className="sidebar-demo-dot" />
            Frontend demonstration<p>CPAN314 · Group 1</p>
            <button onClick={() => setModal("reset")}>
              <Icon name="refresh" size={14} />
              Reset demo data
            </button>
          </div>
        </aside>
        <div className="main-shell">
          <header className="topbar">
            <div className="topbar-path">
              Workspace <Icon name="chevron" size={12} />
              <strong>{title}</strong>
            </div>
            <div className="topbar-right">
              <span className="demo-label">FRONTEND DEMO</span>
              <div className="user-role">
                <span className="avatar">G1</span>
                <label>
                  Demo role
                  <select
                    aria-label="Demo role"
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value);
                      setToast(
                        `Demo role changed to ${e.target.value}. This is not authentication.`,
                      );
                    }}
                  >
                    {roles.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </header>
          <div className="scope-banner">
            <Icon name="info" size={15} />
            <span>
              Interactive frontend prototype <span className="dot">·</span>{" "}
              Backend processing is work in progress. Examples are fictional.
            </span>
            <button onClick={() => navigate("/status")}>
              View scope <Icon name="arrow" size={14} />
            </button>
          </div>
          {storageError && (
            <div className="storage-warning" role="alert">
              Browser storage is unavailable. Your current demo works but
              changes may be lost on refresh.
            </div>
          )}
          <main
            id="main-content"
            ref={main}
            tabIndex="-1"
            className="main-content"
          >
            {activeStudy ? (
              <Workspace
                key={activeStudy.id}
                study={activeStudy}
                tab={tab}
                role={role}
                patch={(u) => patchStudy(activeStudy.id, u)}
                toast={setToast}
                openWip={openWip}
                criteria={state.criteria}
              />
            ) : parts[0] === "studies" && parts[1] ? (
              <div className="empty card">
                <h1>Study not found</h1>
                <p>This study is not in the current browser's demo data.</p>
                <Button onClick={() => navigate("/studies")}>
                  Back to studies
                </Button>
              </div>
            ) : route === "/criteria" ? (
              <Criteria
                state={state}
                setState={setState}
                role={role}
                toast={setToast}
              />
            ) : route === "/status" ? (
              <Status />
            ) : route === "/guide" ? (
              <Guide onOpenExample={openFirst} />
            ) : route === "/users" ? (
              <>
                <div className="page-heading">
                  <div>
                    <div className="eyebrow">ACCESS MANAGEMENT</div>
                    <h1>User administration</h1>
                    <p className="muted">
                      An intended part of the future secure application.
                    </p>
                  </div>
                  <Pill tone="amber">Work in progress</Pill>
                </div>
                <section className="card empty">
                  <div className="soft-icon large">
                    <Icon name="shield" size={35} />
                  </div>
                  <h2>Account management comes next.</h2>
                  <p>
                    Sign-in, account creation and server-enforced permissions
                    require the planned backend. Use the demo role menu to
                    explore each interface today.
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => navigate("/status")}
                  >
                    View implementation status
                  </Button>
                </section>
              </>
            ) : route === "/files" ? (
              <>
                <div className="page-heading">
                  <div>
                    <div className="eyebrow">DATA ORGANIZATION</div>
                    <h1>File library</h1>
                    <p className="muted">
                      All selected file details, organized by study.
                    </p>
                  </div>
                </div>
                <section className="card">
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>File</th>
                          <th>Study</th>
                          <th>Status</th>
                          <th>Open</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.studies.flatMap((s) =>
                          s.files.map((f) => (
                            <tr key={f.id}>
                              <td>
                                <div className="file-name">
                                  <Icon name="file" />
                                  {f.name}
                                </div>
                              </td>
                              <td>{s.name}</td>
                              <td>
                                <Pill tone={fileTone(f)}>
                                  {f.status
                                    ? statusLabel[f.status]
                                    : f.sample
                                      ? "Fictional fixture"
                                      : "Selected locally"}
                                </Pill>
                              </td>
                              <td>
                                <button
                                  className="text-link"
                                  onClick={() =>
                                    navigate(`/studies/${s.id}/files`)
                                  }
                                >
                                  Open study <Icon name="arrow" size={15} />
                                </button>
                              </td>
                            </tr>
                          )),
                        )}
                      </tbody>
                    </table>
                  </div>
                  {!state.studies.some((s) => s.files.length) && (
                    <div className="empty">
                      <h3>No selected files</h3>
                      <p>Open a study to select a spreadsheet.</p>
                    </div>
                  )}
                </section>
              </>
            ) : route === "/review" ? (
              <>
                <div className="page-heading">
                  <div>
                    <div className="eyebrow">QUALITY ASSURANCE</div>
                    <h1>Review queue</h1>
                    <p className="muted">
                      Choose a study for a browser-only review walkthrough.
                    </p>
                  </div>
                </div>
                <section className="card">
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Study</th>
                          <th>Comments</th>
                          <th>Review example</th>
                          <th>Open</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.studies.map((s) => (
                          <tr key={s.id}>
                            <td>
                              <strong>{s.name}</strong>
                            </td>
                            <td>{s.comments.length}</td>
                            <td>
                              <Pill tone={s.saved ? "green" : "amber"}>
                                {s.saved ? "Saved locally" : "Draft"}
                              </Pill>
                            </td>
                            <td>
                              <button
                                className="text-link"
                                onClick={() =>
                                  navigate(`/studies/${s.id}/review`)
                                }
                              >
                                Open review <Icon name="arrow" size={15} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            ) : (
              <StudyList
                studies={state.studies}
                onNew={() => setModal("new")}
                role={role}
                onGuide={() => navigate("/guide")}
              />
            )}
          </main>
          <footer className="app-footer">
            <span>
              Assay Workspace <span className="dot">/</span> Lentiviral qPCR
              assessment
            </span>
            <span>Phase 3 · Frontend prototype</span>
          </footer>
        </div>
      </div>
      {modal === "new" && (
        <NewStudy
          onClose={() => setModal(null)}
          onCreate={(s) => {
            setState((x) => ({ ...x, studies: [s, ...x.studies] }));
            setModal(null);
            navigate(`/studies/${s.id}/overview`);
            setToast("Study created in this browser.");
          }}
        />
      )}
      {modal === "processing" && (
        <Modal
          title="Assessment processing is work in progress"
          onClose={() => setModal(null)}
        >
          <div className="wip-icon">
            <Icon name="flask" size={36} />
          </div>
          <p>
            The file-selection interface is working. Your file has not been
            uploaded, read or analyzed.
          </p>
          <p className="muted">
            The planned backend will validate spreadsheet rows, organize
            measurements and calculate precision, accuracy and linearity before
            checking acceptance criteria.
          </p>
          <Notice>
            For the presentation, choose “Open sample results” in the assessment
            workspace. That example is fictional and separate from your selected
            file.
          </Notice>
          <div className="modal-actions">
            <Button onClick={() => setModal(null)}>Return to workspace</Button>
          </div>
        </Modal>
      )}
      {modal === "reset" && (
        <Modal title="Reset the frontend demo?" onClose={() => setModal(null)}>
          <p>
            This removes studies, file details, criteria and comments stored by
            this demo in this browser. The three fictional example studies will
            be restored.
          </p>
          <p className="muted">
            Original files on your computer are not changed.
          </p>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                clearDatasets();
                setState(initialState());
                setRole("Analyst");
                setModal(null);
                navigate("/studies");
                setToast("Demo data reset. Ready for a fresh walkthrough.");
              }}
            >
              Reset demo data
            </Button>
          </div>
        </Modal>
      )}
      <div
        className={`toast ${toastMessage ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastMessage && (
          <>
            <Icon name="check" size={18} />
            <span>{toastMessage}</span>
          </>
        )}
      </div>
    </>
  );
}
