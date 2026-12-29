import assert from "node:assert/strict";
import { readFileSync as read, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import ts from "typescript";
assert(read("robots.txt").equals(read(rootPath())));
function rootPath() {
  return "../solhelm/robots.txt";
}
const json = (p) => JSON.parse(read(p, "utf8"));
const root = "../solhelm/";
const files = (p) =>
  readdirSync(p, { withFileTypes: true }).flatMap((f) =>
    [".git", "node_modules"].includes(f.name)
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
const src = root + "dist/web-v1-data";
for (const folder of ["dist", "public"]) {
  assert(read(folder + "/robots.txt").equals(read(root + "robots.txt")));
  for (const path of files(src))
    assert(
      read(path).equals(read(folder + "/data" + path.slice(src.length))),
      path,
    );
}
const entries = json(root + "data/raw/MANIFEST.json").phase8a_artifacts;
assert.equal(entries.length, 4);
for (const x of entries) {
  assert.match(
    x.file_path,
    /^data\/raw\/risk_v1\/(scenarios|evt|basis_risk|exposure)\.json$/,
  );
  assert.equal(
    createHash("sha256")
      .update(read(root + x.file_path))
      .digest("hex"),
    x.sha256,
  );
}
const ref = json(root + "data/raw/demo/summary_nh5.json");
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
  const key =
    p.storm + "_k" + p.k_ref.toFixed(2) + "_split" + p.split + "_" + p.fleet;
  assert.deepEqual(p.ledger, ref.ledgers[key][p.threshold_vkm.toFixed(3)]);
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
