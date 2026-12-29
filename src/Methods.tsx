import { useEffect, useState } from "react";
type References = {
  coverage: string[][];
  lead: string[][];
  late: string[];
  excluded: string[];
  ots: string[];
  bridge: string[];
  event: string;
};
const repo = "https://github.com/Aarush2099/solhelm";
export function Methods({ d }: { d: Record<string, any> }) {
  const [c, set] = useState<References>(),
    [failed, fail] = useState(false);
  useEffect(() => {
    fetch("/data/citations.json")
      .then((r) => r.json())
      .then(set)
      .catch(() => fail(true));
  }, []);
  if (!c)
    return (
      <p>
        {failed
          ? "Validation references unavailable. Reload to retry."
          : "Loading validation references…"}
      </p>
    );
  const v = d.provenance;
  return (
    <div className="methods">
      <div className="grid two">
        {["primary", "secondary"].map((name, i) => {
          const pass = v[name + "_pass"],
            total = v[name + "_total"];
          return (
            <article key={name}>
              <small>
                {i ? "NOAA NCEI · PRE-REGISTERED" : "NASA CDAWeb · LOCKED"}　
                {v[name]}
              </small>
              <h2>{i ? "Secondary evaluation" : "Primary test"}</h2>
              <b className="good">{pass} PASS</b>　/　
              <b className="bad">{total - pass} FAIL</b>　 ·　Storm input
              quality
              <table>
                <thead>
                  <tr>
                    <th>Horizon</th>
                    <th>Sample</th>
                    <th>Mondrian q95 coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {c.coverage.map((x) => (
                    <tr key={x[0] + x[1]}>
                      <td>{x[0]} min</td>
                      <td>{x[1]}</td>
                      <td>{x[3 - i]}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {i ? (
                <>
                  <h4>Bridge check</h4>
                  <p>
                    Both comparison groups reported {c.bridge[0].toLowerCase()}.
                    The diagnostic bridge and primary evaluation remain
                    separate.
                  </p>
                  <p>
                    <b>{c.event}</b> missed the lead-time criterion. The dwell
                    controller held a late alert issued {c.late[0]} and{" "}
                    {c.late[1]} minutes before the spike at the respective
                    horizons.
                  </p>
                  <p>
                    <b>{c.excluded[0]}</b> was excluded with {c.excluded[1]}%
                    solar-wind speed completeness.
                  </p>
                  <p className="note">
                    OpenTimestamps block {c.ots[0]} followed the first download
                    by {c.ots[1]}m {c.ots[2]}s. The receipt confirms the digest
                    but cannot independently prove pre-download timing.
                  </p>
                </>
              ) : (
                <>
                  <h4>Gannon · lead time v2</h4>
                  <table>
                    <tbody>
                      {c.lead.map(([threshold, lead]) => (
                        <tr key={threshold}>
                          <td>{threshold} V/km</td>
                          <td className={lead === "n/a" ? "bad" : ""}>
                            {lead === "n/a" ? "Missed" : Number(lead) + " min"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p>
                    {v.ablation} Tail coverage measures performance on
                    high-field intervals.
                  </p>
                </>
              )}
            </article>
          );
        })}
      </div>
      <article className="downloads">
        <div className="row">
          <h3>Research record</h3>
          <mark>Provisional holdout · SEALED · 0 files downloaded</mark>
        </div>
        <p>
          SuperMAG (Gjerloev 2012) ·{" "}
          <a href="https://doi.org/10.17593/14515-74000">
            WDC for Geomagnetism Kyoto ↗
          </a>{" "}
          NASA CDAWeb · NOAA NCEI · NERC TPL-007-4 Attachment 1 Table 4
        </p>
        {[
          ["GitHub", repo],
          ["Zenodo " + v.doi, "https://doi.org/" + v.doi],
          ["Python companion", "https://solhelm.streamlit.app/"],
          ...[
            "SECONDARY_EVAL_v1.2.0",
            "PHYSICS_REALISM",
            "RELEASE_READINESS",
          ].map((x) => [
            x.replaceAll("_", " "),
            repo + "/blob/main/docs/" + x + ".md",
          ]),
        ].map(([n, url]) => (
          <a key={url} href={url}>
            {n} ↗
          </a>
        ))}
      </article>
    </div>
  );
}
