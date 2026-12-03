import { build } from "esbuild";
import { writeFile } from "node:fs/promises";

const result = await build({
  entryPoints: ["src/main.jsx"],
  bundle: true,
  minify: true,
  format: "iife",
  outfile: "offline/app.js",
  write: false,
  define: {
    "process.env.NODE_ENV": '"production"',
    "import.meta.env.BASE_URL": '"./public/"',
  },
  legalComments: "inline",
});
const js = result.outputFiles
  .find((file) => file.path.endsWith(".js"))
  .text.replaceAll("</script", "<\\/script");
const css = result.outputFiles.find((file) => file.path.endsWith(".css")).text;
const html = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#123c3b"><title>Assay Workspace · Offline Demo</title><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`;
await writeFile("OPEN_DEMO.html", html);
console.log(
  "Created OPEN_DEMO.html. Open it directly after extracting the whole project.",
);
