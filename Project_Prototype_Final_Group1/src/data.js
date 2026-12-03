export const STORAGE_KEY = "group1-assay-demo-v3";
export const roles = ["Analyst", "QA Lead", "QA Reviewer", "Administrator"];
export const baseCriteria = [
  {
    id: "precision",
    characteristic: "Precision",
    metric: "Relative standard deviation",
    operator: "≤",
    value: "",
    unit: "%",
  },
  {
    id: "accuracy",
    characteristic: "Accuracy",
    metric: "Recovery",
    operator: "Between",
    value: "",
    upper: "",
    unit: "%",
  },
  {
    id: "linearity",
    characteristic: "Linearity",
    metric: "R²",
    operator: "≥",
    value: "",
    unit: "",
  },
];
// Built-in fictional file used by the demo fixture. No separate file is needed.
export const sampleCsv = `run_id,experiment,operator_code,run_date,copies_per_reaction,replicate,cq_value
Run A,DEMO-LV,OP1,2026-11-10,500,1,28.36
Run A,DEMO-LV,OP1,2026-11-10,500,2,28.48
Run A,DEMO-LV,OP1,2026-11-10,500,3,28.54
Run A,DEMO-LV,OP1,2026-11-10,5000,1,25.02
Run A,DEMO-LV,OP1,2026-11-10,5000,2,25.14
Run A,DEMO-LV,OP1,2026-11-10,5000,3,25.26
Run A,DEMO-LV,OP1,2026-11-10,50000,1,21.73
Run A,DEMO-LV,OP1,2026-11-10,50000,2,21.83
Run A,DEMO-LV,OP1,2026-11-10,50000,3,21.90
Run A,DEMO-LV,OP1,2026-11-10,500000,1,18.39
Run A,DEMO-LV,OP1,2026-11-10,500000,2,18.53
Run A,DEMO-LV,OP1,2026-11-10,500000,3,18.58
Run B,DEMO-LV,OP2,2026-11-11,500,1,28.48
Run B,DEMO-LV,OP2,2026-11-11,500,2,28.65
Run B,DEMO-LV,OP2,2026-11-11,500,3,28.73
Run B,DEMO-LV,OP2,2026-11-11,5000,1,25.11
Run B,DEMO-LV,OP2,2026-11-11,5000,2,25.26
Run B,DEMO-LV,OP2,2026-11-11,5000,3,25.41
Run B,DEMO-LV,OP2,2026-11-11,50000,1,21.76
Run B,DEMO-LV,OP2,2026-11-11,50000,2,21.91
Run B,DEMO-LV,OP2,2026-11-11,50000,3,22.00
Run B,DEMO-LV,OP2,2026-11-11,500000,1,18.41
Run B,DEMO-LV,OP2,2026-11-11,500000,2,18.54
Run B,DEMO-LV,OP2,2026-11-11,500000,3,18.64
`;
export function initialState() {
  return {
    studies: [
      {
        id: "DEMO-001",
        name: "Lentiviral qPCR assessment",
        method: "DEMO-QPCR-01",
        purpose:
          "Explore precision, accuracy and linearity across analysts and testing runs.",
        units: "Cq",
        characteristics: ["Precision", "Accuracy", "Linearity"],
        created: "2026-12-01",
        files: [
          {
            id: "sample-1",
            name: "fictional_standard_curve.csv",
            size: new TextEncoder().encode(sampleCsv).length,
            type: "CSV",
            sample: true,
          },
        ],
        sample: true,
        grouping: "run",
        dataset: "sample-1",
        comments: [],
        saved: false,
      },
      {
        id: "DEMO-002",
        name: "Between-day precision",
        method: "DEMO-QPCR-02",
        purpose:
          "Walk through a precision study and select grouping by testing date.",
        units: "Cq",
        characteristics: ["Precision"],
        created: "2026-12-01",
        files: [],
        sample: true,
        grouping: "day",
        dataset: "",
        comments: [],
        saved: false,
      },
      {
        id: "DEMO-003",
        name: "Reference titer comparison",
        method: "DEMO-TITER-01",
        purpose:
          "Explore the planned accuracy workflow against a qualified reference.",
        units: "IU/mL",
        characteristics: ["Accuracy"],
        created: "2026-12-01",
        files: [],
        sample: true,
        grouping: "analyst",
        dataset: "",
        comments: [],
        saved: false,
      },
    ],
    criteria: baseCriteria,
    criteriaSaved: false,
  };
}
export function loadState() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (
      value &&
      Array.isArray(value.studies) &&
      value.studies.every(
        (s) => s.id && Array.isArray(s.files) && Array.isArray(s.comments),
      ) &&
      Array.isArray(value.criteria)
    )
      return value;
  } catch {
    /* A new demo session can still run when browser storage is unavailable. */
  }
  return initialState();
}
export const sampleResults = {
  run: [
    {
      label: "Run A · 5,000 copies",
      analyst: "OP1",
      day: "2026-11-10",
      count: 3,
      mean: "25.14",
      sd: "0.12",
      rsd: "0.48",
    },
    {
      label: "Run B · 5,000 copies",
      analyst: "OP2",
      day: "2026-11-11",
      count: 3,
      mean: "25.26",
      sd: "0.15",
      rsd: "0.59",
    },
  ],
  analyst: [
    {
      label: "OP1 · 5,000 copies",
      analyst: "OP1",
      day: "2026-11-10",
      count: 3,
      mean: "25.14",
      sd: "0.12",
      rsd: "0.48",
    },
    {
      label: "OP2 · 5,000 copies",
      analyst: "OP2",
      day: "2026-11-11",
      count: 3,
      mean: "25.26",
      sd: "0.15",
      rsd: "0.59",
    },
  ],
  day: [
    {
      label: "Nov 10 · 5,000 copies",
      analyst: "OP1",
      day: "2026-11-10",
      count: 3,
      mean: "25.14",
      sd: "0.12",
      rsd: "0.48",
    },
    {
      label: "Nov 11 · 5,000 copies",
      analyst: "OP2",
      day: "2026-11-11",
      count: 3,
      mean: "25.26",
      sd: "0.15",
      rsd: "0.59",
    },
  ],
};
export const groupNames = {
  run: "Testing run",
  analyst: "Analyst",
  day: "Testing date",
};
export const moneylessBytes = (n) =>
  n >= 1024 * 1024
    ? `${(n / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`;
