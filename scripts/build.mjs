// Build: bundle frontend into public/ (Vercel static output).
// Also emits dist/buff-naiwa-single.html — one self-contained offline file.
import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "fs";

mkdirSync("public", { recursive: true });
mkdirSync("dist", { recursive: true });

await build({
  entryPoints: ["src/main.js"],
  bundle: true, minify: true, format: "iife",
  outfile: "public/bundle.js",
});
copyFileSync("index.html", "public/index.html");
if (!existsSync("public/naiwa_morph_meshopt.glb"))
  throw new Error("public/naiwa_morph_meshopt.glb missing");

// Single-file offline build. NOTE: function replacer is mandatory —
// the bundle contains "$&" sequences that String.replace would expand
// into the matched text and corrupt the script (learned the hard way).
const html = readFileSync("index.html", "utf8");
const bundle = readFileSync("public/bundle.js", "utf8");
const glb = readFileSync("public/naiwa_morph_meshopt.glb").toString("base64");
const out = html.replace('<script src="bundle.js"></script>', () =>
  `<script>window.__GLB_DATA_URL__="data:model/gltf-binary;base64,${glb}";</script>\n` +
  `<script>${bundle.replaceAll("</script", "<\\/script")}</script>`);
writeFileSync("dist/buff-naiwa-single.html", out);
console.log("build ok; single file MB:", (out.length / 1048576).toFixed(2));
