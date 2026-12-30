import { Fragment } from "react";
type Data = Record<string, any>;
function Grid({ rows }: { rows: string[][] }) {
  return (
    <table>
      <thead>
        <tr>
          {rows[0].map((x, i) => (
            <th key={i}>{x}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.slice(1).map((row, i) => (
          <tr key={i}>
            {row.map((x, j) => (
              <td key={j}>{x}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
function linked(text: string) {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((x, i) => {
    const match = x.match(/^\[(.+)\]\((.+)\)$/);
    return match ? (
      <a key={i} href={match[2]}>
        {match[1]}
      </a>
    ) : (
      x
    );
  });
}
export function Brief({ d }: { d: Data }) {
  return (
    <div className="brief">
      {d.evidence.pages.map((page: any[], i: number) => (
        <article key={i}>
          <small>
            Solhelm / Executive brief　·　{d.provenance.secondary}　 /　 {i + 1}{" "}
            of {d.evidence.pages.length}
          </small>
          <h1>{page[0][0]}</h1>
          <div className="note">{d.disclaimer}</div>
          {page.map(([title, text, rows], j) => (
            <Fragment key={j}>
              {j > 0 && <h3>{title}</h3>}
              <p
                className={title === d.regional.asset ? "assetBox" : undefined}
              >
                {linked(text)}
              </p>
              {rows && <Grid rows={rows} />}
            </Fragment>
          ))}
          <footer>
            DOI {d.provenance.doi}　·　{d.evidence.reference.web}
          </footer>
        </article>
      ))}
    </div>
  );
}
export function Regional({ r }: { r: Data }) {
  return (
    <article className="regional">
      <h3>Regional 1-in-100-Yr E-Field Calibration (Peer-Reviewed)</h3>
      <p>{r.mapping}</p>
      <table>
        <thead>
          <tr>
            {[
              "Region",
              "Study design",
              "Field or model input",
              "Primary source",
            ].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.references.map(([area, basis, result, source, url]: string[]) => (
            <tr key={url}>
              <th scope="row">{area}</th>
              <td>{basis}</td>
              <td>{result}</td>
              <td>
                <a href={url}>{source}</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">{r.evt}</p>
    </article>
  );
}
export function Europe({ d, full = false }: { d: Data; full?: boolean }) {
  const e = d.eu;
  const g = d.basis.geology;
  return (
    <article id="europe">
      <small>Geology sensitivity　 /　 Ottawa Gannon replay</small>
      <h2>European transferability</h2>
      {!full && (
        <div className="grid two assetBox">
          <div>
            <small>European Asset Framing</small>
            <h3>{d.regional.asset}</h3>
            {d.regional.lines.map((line: string) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div>
            <Grid rows={d.regional.comparison} />
          </div>
        </div>
      )}
      <p>
        {e.method} The reference peaks were <b>{g.uniform_vkm} V/km</b> for
        uniform {e.conductivity} S/m and <b>{g.quebec_vkm} V/km</b> for Quebec.
        A common Canadian storm cannot establish European site hazard.
      </p>
      {full && <Grid rows={d.evidence.pages[1][0][2]} />}
      <p>
        Base is unblocked. T3 follows the original trigger schedule. Local
        validation requires network, grounding, equipment and regional field
        measurements.
      </p>
      {full && (
        <>
          <div className="grid two">
            {e.profiles.map((x: Data) => (
              <div key={x.name}>
                <h4>
                  {x.region} · cell {x.cell} · p. {x.page}
                </h4>
                <Grid
                  rows={[
                    ["Top km", "Thickness km", "Ω m"],
                    ...x.layers.map(([km, res]: number[], i: number) => [
                      x.layers
                        .slice(0, i)
                        .reduce((a: number, y: number[]) => a + y[0], 0),
                      km ?? "Half-space",
                      res,
                    ]),
                  ]}
                />
                <p>
                  Peak {x.utc} · {e.taps} taps. Unblocked / scheduled
                  non-convergence counts {x.unblocked.nc} / {x.scheduled.nc}.
                </p>
                <Grid
                  rows={[
                    ["Reference", "Peak ratio", "Pearson r"],
                    ...["uniform", "quebec"].map((k) => [
                      k,
                      x[k].ratio,
                      x[k].pearson,
                    ]),
                  ]}
                />
              </div>
            ))}
          </div>
          <Grid
            rows={[
              ["Transferable methods", "Required local evidence"],
              ...e.transfer.map((x: string, i: number) => [x, e.required[i]]),
            ]}
          />
        </>
      )}
      <p>
        <a href={e.url}>{e.source} ↗</a> ·{" "}
        <a href={"https://doi.org/" + e.doi}>Paper ↗</a>
      </p>
      <code>SHA-256 · {d.evidence.groups.Europe[0].sha256}</code>
    </article>
  );
}
export function Sources({ d }: { d: Data }) {
  return (
    <article>
      <h3>Source register</h3>
      <p>
        SHA-256 digests identify the exact files behind each group. Coverage
        uses both evaluations. Bridge results share the lead-time sources.
      </p>
      {Object.entries(d.evidence.groups).map(([key, files]) => (
        <details key={key}>
          <summary>
            {key} · {(files as any[]).length} sources
          </summary>
          {(files as Data[]).map((x) => (
            <p key={x.file}>
              {x.file}
              <br />
              <code>{x.sha256}</code>
            </p>
          ))}
        </details>
      ))}
    </article>
  );
}
