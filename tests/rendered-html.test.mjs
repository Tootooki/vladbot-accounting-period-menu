import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../", import.meta.url);
const readProjectFile = (relativePath) => readFile(new URL(relativePath, projectRoot), "utf8");

test("publishes the period menu with cache-safe assets", async () => {
  const [html, css, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /ACCOUNTING_ALL_PERIODS_V2 — Period Menu/);
  assert.match(html, /styles\.css\?v=3/);
  assert.match(html, /app\.js\?v=3/);
  assert.equal((html.match(/data-period=/g) ?? []).length, 9);
  assert.match(javascript, /menu-trigger/);
  assert.match(javascript, /"365d":\[132,149\]/);
  assert.match(css, /\.menu-backdrop\[hidden\]\s*\{[^}]*display:\s*none\s*!important/s);
});

test("supports every independent menu close path", async () => {
  const [html, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /id="menu-close"/);
  assert.match(html, /id="menu-close-bottom"/);
  assert.match(javascript, /closeButton\.addEventListener\('click',closeMenu\)/);
  assert.match(javascript, /bottomCloseButton\.addEventListener\('click',closeMenu\)/);
  assert.match(javascript, /event\.target===backdrop/);
  assert.match(javascript, /event\.key==='Escape'/);
  assert.match(javascript, /backdrop\.hidden=true/);
});

test("keeps clean frozen category labels", async () => {
  const javascript = await readProjectFile("docs/app.js");

  assert.match(javascript, /PISTACHIO_TOTALS:'PISTACHIO'/);
  assert.match(javascript, /KATAIFI_TOTALS:'KATAIFI'/);
  assert.match(javascript, /CHOCO_TOTALS:'CHOCOS'/);
  assert.doesNotMatch(javascript, /v:totalLabel/);
});
