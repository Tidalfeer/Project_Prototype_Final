# Lentiviral qPCR Assay Assessment Application

CPAN314 Project Development I · Group 1 · Phase 3

A working React frontend for a stakeholder demonstration. The interface follows
study setup, file selection, assessment grouping and QA review. It implements the
frontend scope described in the supplied class discussion. Backend processing is
explicitly shown as work in progress.

## Fastest way to present

1. Extract the whole ZIP. Do not open files inside the compressed archive.
2. Double-click **OPEN_DEMO.html** in the extracted project folder.
3. It opens in a desktop browser with no installation or internet connection.
4. Select **Demo walkthrough** in the left navigation.
5. Use **Reset demo data** before a fresh recording.

The offline file is a generated copy of the React app. Keep the `public` folder
next to it so the demo CSV download link works. Browser storage support for local
files varies; if a storage warning appears, use the local server method below.
The demo can still run for that session without storage.

## Run the editable source

Install Node.js 20.19 or newer with npm. Open a terminal in this extracted project
folder, where `package.json` is located, then run:

```bash
npm ci
npm run dev
```

Open the address printed in the terminal, normally **http://127.0.0.1:5173**.
Keep that terminal open while presenting. Use Ctrl+C to stop it.

In Windows PowerShell, if `npm.ps1` is blocked, use `npm.cmd ci` and
`npm.cmd run dev` instead. No PowerShell policy change is needed.

## Build and preview

```bash
npm run build
npm run preview
```

The preview address is normally **http://127.0.0.1:4173**. The production build is
in `dist`. To regenerate the double-click version after changing the source:

```bash
npm run build:offline
```

`OPEN_DEMO.html` must be regenerated after source edits if you want to present
the new version using the offline file. It is included already built in this ZIP.

## What actually works

- Create a study with method ID, purpose, units and selected characteristics.
- Search studies and filter draft or saved review examples.
- Navigate all study sections and use browser back/forward navigation.
- Select or drop CSV/XLSX files and display their names and sizes.
- Apply simple filename-extension and 10 MB selection checks.
- Change the selected dataset and precision grouping control.
- View separately labelled fictional precision, accuracy and linearity examples.
- Edit browser-only criterion fields with the QA Lead demo role.
- Add reviewer comments and save a browser-only review example.
- Download a real CSV of the demo review information and print that review.
- Persist demo records in browser storage when available and reset the demo.
- Use a responsive layout, labelled form controls and keyboard-accessible dialogs.

## What remains planned

No spreadsheet contents are read, parsed, validated or sent to a server. No assay
statistics, scientific acceptance checks or Pass/Fail decisions are computed.
Sample results are fictional fixtures and are not connected to selected files or
edited criteria. The CSV export contains review metadata and comments, not assay
results. The displayed charts are illustrative.

The demo role selector changes interface controls only. It is not sign-in or a
security boundary. Authentication, backend permissions, a shared database, audit
history, integrations and analytical report generation remain future work.

Browser storage contains study fields, criterion fields, comments and selected
file names/sizes. It does not contain file contents. Treat this as demonstration
storage and use fictional information for the recording. Data is not shared
across computers. The offline file and local-server app have separate storage.

## Project structure

```text
src/App.jsx                  Screens and frontend interactions
src/data.js                  Fictional fixtures and browser state
src/styles.css               Responsive interface and print styles
src/main.jsx                 React entry point
public/samples/              Fictional demo CSV
scripts/build-offline.mjs    Builds the double-click demo
docs/                        Setup, recording guide and feature traceability
OPEN_DEMO.html               Prebuilt offline demo
dist/                        Prebuilt static website
```

Dependencies are pinned in `package.json` and `package-lock.json`. The package
contains React 18.3.1, React DOM 18.3.1, Vite 6.4.1 and esbuild 0.25.12. No backend,
database, Python installation, environment variables, API keys or CDN assets are
required. System fonts and inline SVG icons keep the app self-contained.

## GitHub

See **docs/GITHUB.md**. Upload the extracted project files, not just the ZIP.
Keep `package.json`, `index.html` and `src` at your repository root. `node_modules`
is intentionally excluded. Hosting on GitHub Pages is optional and is not required
for a locally recorded demonstration.

## Presentation and final submission

Follow **docs/RECORDING_GUIDE.md** for a 10–15 minute structure. Review
**docs/FEATURE_MATRIX.md** for an accurate working/planned feature distinction.
The source ZIP is one of the Phase 3 deliverables. The assignment also requests
the final documentation DOCX, final task distribution DOCX and recorded video.
Actual member contributions must be supplied by the team; they are not invented
in this code package.
