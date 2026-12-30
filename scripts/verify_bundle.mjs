import assert from "node:assert/strict";
import { readFileSync as read, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import ts from "typescript";
import { parse } from "csv-parse/sync";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const robots =
  "57da634dad39c44136665a8af18c922819c6904b1789a981b1935cb2404cc3af";
for (const f of ["robots.txt", "public/robots.txt", "dist/robots.txt"]) {
  assert.equal(read(f).length, 1531);
  assert.equal(sha(read(f)), robots);
}
const json = (p) => JSON.parse(read(p, "utf8"));

const files = (p) =>
  readdirSync(p, { withFileTypes: true }).flatMap((f) =>
    [".git", "node_modules", "test-results", "playwright-report"].includes(
      f.name,
    )
      ? []
      : f.isDirectory()
        ? files(p + "/" + f.name)
        : [p + "/" + f.name],
  );
for (const path of files(".")) {
  assert.doesNotMatch(
    path,
    /\/\.env|DST044[5-7]|supermag|\/l1[_/.]|\.(cdf|nc|parquet|h5)$/i,
  );
  if (path.endsWith(".woff2")) continue;
  const text = read(path, "utf8");
  assert.doesNotMatch(
    text,
    /DST044[5-7]|\b(?:B_[NE]|bz[_]gsm|v[_]sw_kms|p[_]dyn_npa)\b|[A-Z]:[\\/]+(?:users|dev)[\\/]|\/(?:home|Users)\/|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i,
    path,
  );
  if (/^\.\/(src|dist)\//.test(path))
    assert.doesNotMatch(
      text,
      /protects\s+the\s+grid|prevents\s+blackouts|full\s+protection|imm[u]ne|voltage\s+collapse/i,
      path,
    );
}
const dir = "dist/data/";
const evidence = json(dir + "provenance_metrics.json"),
  eu = json(dir + "eu_transferability.json");
for (const path of files("public/data"))
  assert(read(path).equals(read(path.replace("public/", "dist/"))));
for (const group of Object.values(evidence.groups))
  for (const x of group) assert.match(x.sha256, /^[a-f0-9]{64}$/);
for (const x of evidence.groups.dossier.filter((x) =>
  x.file.startsWith("dist/"),
))
  assert.equal(sha(read(dir + x.file.split("web-v1-data/")[1])), x.sha256);
assert.equal(
  sha(read(dir + "eu_transferability.json")),
  evidence.groups.Europe[0].sha256,
);
assert.equal(eu.profiles.length, 2);
for (const x of eu.profiles) {
  assert.equal(x.layers.at(-1)[0], null);
  assert(x.peak_vkm > 0 && x.unblocked.min_pu > 0 && x.scheduled.min_pu > 0);
  assert(Math.abs(x.uniform.pearson) <= 1 && Math.abs(x.quebec.pearson) <= 1);
}
const r = json("dist/data/storm_replays.json"),
  d = json("dist/data/underwriting_dossier.json");
const js = ts.transpileModule(read("src/Replay.tsx", "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.React,
  },
}).outputText;
const { history } = await import(
  "data:text/javascript;base64," +
    Buffer.from(js.replace(/^import .*$/gm, "")).toString("base64")
);
assert.equal(r.presets.length, 4);
for (const p of r.presets) {
  assert.equal(sha(JSON.stringify(p.ledger)), evidence.ledger_sha256[p.id]);
  for (const [i, series] of history(p, d).entries()) {
    const expected = Object.values(p.ledger)[i];
    for (const [k, val] of Object.entries(series.at(-1)))
      assert.equal(
        +val.toFixed(k === "v_min_pu" ? 6 : 2),
        expected[k],
        p.id + " " + k,
      );
  }
}
const hero = r.presets[0],
  i = hero.minutes.reduce(
    (b, x, j) => (x[14] > hero.minutes[b][14] ? j : b),
    0,
  );
assert.equal(hero.minutes[i][16], 0);
assert(hero.minutes[i][1] < hero.threshold_vkm);
console.log(
  "Gannon peak",
  new Date(Date.parse(hero.start_utc) + 60000 * i),
  hero.minutes[i][14],
  hero.minutes[i][1],
  hero.threshold_vkm,
);
console.log(
  "All checks passed. Build bytes",
  files("dist").reduce((s, p) => s + statSync(p).size, 0),
);

assert.equal(hero.ledger.do_nothing.peak_ieff_a_phase, 105.75);
assert.equal(hero.ledger.solhelm_mond95.peak_ieff_a_phase, 59.4);
for (const [k, v] of Object.entries(evidence.counts))
  assert.equal(d.provenance[k], v);
assert.deepEqual(
  evidence.pages[1][0][2].slice(1).map((row) => Number(row[2])),
  eu.profiles.map((x) => x.peak_vkm),
);
const csv = (k) =>
  parse(read(dir + "exports/oasis_style_" + k + ".csv"), {
    columns: true,
    skip_empty_lines: true,
  });
const scores = csv("exposure"),
  hazard = csv("hazard_footprint");
assert.equal(scores.length, d.scorecard.length);
scores.forEach((x, i) => {
  const y = d.scorecard[i];
  assert.equal(x.asset, y.asset);
  assert.equal(Number(x.score), y.score);
  assert.equal(x.fleet, y.fleet);
});
const footprints = d.stress.rows.flatMap((x) =>
  x.bus_a_ph.map((v, i) => [x.fleet, x.status, i + 1, v]),
);
assert.deepEqual(
  hazard.map((x) => [x.fleet, x.status, +x.case_bus, +x.bus_a_ph]),
  footprints,
);
console.log("CSV, provenance and EU checks passed");

const region = json(dir + "regional_benchmarks.json");
assert.equal(
  sha(read(dir + "regional_benchmarks.json")),
  evidence.groups.regional[0].sha256,
);
assert.deepEqual(region.comparison, evidence.pages[0][0][2]);
assert.equal(region.references.length, 5);
for (const row of region.references) {
  assert.match(row[4], /^https:\/\/doi[.]org\/10[.]/);
  assert.match(row[3], /p[.] |Table /);
}
const geo = d.basis.geology;
assert.deepEqual(
  region.comparison.slice(1).map((row) => row.slice(1)),
  [
    [
      geo.uniform_vkm,
      d.basis.mitigation[0].gannon_peak_a_ph,
      d.basis.mitigation.at(-1).gannon_peak_a_ph,
    ],
    [
      geo.quebec_vkm,
      geo.quebec_full.do_nothing_peak_ieff,
      geo.quebec_full.solhelm_peak_ieff,
    ],
    ...eu.profiles.map((x) => [
      x.peak_vkm,
      x.unblocked.peak_a_ph,
      x.scheduled.peak_a_ph,
    ]),
  ].map((row) => row.map((n) => n.toFixed(2))),
);
console.log("Regional context and brief parity verified");
