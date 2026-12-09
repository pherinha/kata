import { build } from "esbuild";

export default function (cfg) {
  // CSS estático (tokens.css é gerado por template), fontes geradas por scripts/build-fonts.mjs
  cfg.addPassthroughCopy({
    "src/assets/css/*.css": "assets/css",
    "src/assets/fonts": "assets/fonts",
    "src/assets/img": "assets/img",
    "src/manifest.webmanifest": "manifest.webmanifest"
  });
  cfg.addWatchTarget("src/assets/js/");
  cfg.addWatchTarget("src/assets/css/");

  // JS: um bundle ES module; minificado só em `eleventy` (build), não em serve/watch
  cfg.on("eleventy.before", async () => {
    await build({
      entryPoints: ["src/assets/js/app/main.js"], entryNames: "app", chunkNames: "chunks/[name]-[hash]",
      bundle: true, splitting: true, format: "esm", target: "es2020",
      minify: process.env.ELEVENTY_RUN_MODE === "build",
      sourcemap: true, outdir: "_site/assets", logLevel: "warning"
    });
  });

  return { dir: { input: "src", output: "_site" }, htmlTemplateEngine: "liquid", markdownTemplateEngine: "liquid" };
}
