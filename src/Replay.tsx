import { memo, useState, useEffect, useMemo } from "react";
type Row = Record<string, any>;
type Series = (number | null)[][];
const colors = ["#1b365d", "#2563eb", "#b45309", "#0f766e"];
const clock = (ms: number) => new Date(ms).toISOString().slice(11, 16);
const num = (x: number | null, n = 2) => (x == null ? "—" : x.toFixed(n));
export function history(p: Row, d: Row) {
  const series: Series = p.minutes,
    horizon = parseInt(d.provenance.forecast.split(" ")[1]);
  const hit = series.map((_, i) =>
    series
      .slice(i + 1, i + 1 + horizon)
      .some((x) => x[0] != null && x[0] >= p.threshold_vkm),
  );
  return Object.keys(p.ledger).map((name, j) => {
    let peak = 0,
      min = Infinity,
      armed = 0,
      edges = 0,
      falseAlarms = 0,
      was = false,
      miss = false,
      low = 0,
      high = 0,
      watch = 0;
    return series.map((x, i) => {
      let a = !!x[[-1, 10, 13, 16][j]],
        current = x[[6, 8, 11, 14][j]],
        v = x[[7, 9, 12, 15][j]];
      if (current != null) {
        peak = Math.max(peak, current);
        high += +(current >= d.parameters.screening_a);
        watch += +(current >= d.parameters.breadth_a);
      }
      if (v != null) {
        min = Math.min(min, v);
        low += +(v < d.parameters.v_policy_pu);
      }
      if (a) {
        armed++;
        if (!was) {
          edges++;
          miss = true;
          falseAlarms++;
        }
        if (miss && hit[i]) {
          miss = false;
          falseAlarms--;
        }
      }
      was = a;
      return {
        peak_ieff_a_phase: peak,
        v_min_pu: min,
        switches: edges,
        armed_minutes: armed,
        armed_duty_pct: (100 * armed) / (i + 1),
        fa_switches: falseAlarms,
        min_ge_75a: high,
        min_ge_25a: watch,
        "min_lt_0.92": low,
      };
    });
  });
}
function Plot({ data, i, labels, cols, threshold, title, start, move }: Row) {
  const paths = useMemo(() => {
    const vals = data
      .flatMap((r: number[]) => cols.map((c: number) => r[c]))
      .filter((v: number) => v != null);
    let low = title.includes("pu") ? Math.min(...vals, threshold) - 0.005 : 0,
      hi = Math.max(...vals, threshold) * 1.025;
    const y = (v: number) => 100 - (94 * (v - low)) / (hi - low);
    const line = (c: number) =>
      data
        .map((r: number[], j: number) =>
          r[c] == null
            ? ""
            : (j && data[j - 1][c] != null ? "L" : "M") +
              ((800 * j) / (data.length - 1)).toFixed(2) +
              " " +
              y(r[c]).toFixed(2),
        )
        .join("");
    return (
      <>
        {[0, 1, 2].map((n) => (
          <g key={n}>
            <path d={"M0 " + (6 + n * 47) + "h800"} stroke="#e2ddd3" />
            <text x="-6" y={10 + n * 47} textAnchor="end">
              {num(hi - ((hi - low) * n) / 2, low ? 3 : 1)}
            </text>
          </g>
        ))}
        {cols.length === 4 &&
          data.map((r: number[], j: number) =>
            j && r[1] != null && data[j - 1][1] != null ? (
              <rect
                key={j}
                x={(800 * (j - 1)) / (data.length - 1)}
                width={800 / (data.length - 1) + 0.2}
                y={y(r[1])}
                height={Math.max(0, 100 - y(r[1]))}
                fill="#dfeaff"
              />
            ) : null,
          )}
        {cols.map((c: number, k: number) => (
          <path
            key={c}
            stroke={colors[k]}
            fill="none"
            d={line(c)}
            strokeWidth="1.7"
            strokeDasharray={k === 2 ? "5 3" : ""}
          />
        ))}
        <path
          d={"M0 " + y(threshold) + "h800"}
          stroke="#9f1239"
          strokeDasharray="4 4"
        />
        <text x="797" textAnchor="end" y={y(threshold) - 3} fill="#9f1239">
          {threshold}
        </text>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <text key={v} x={800 * v} y="118" textAnchor="middle">
            {clock(start + Math.round((data.length - 1) * v) * 60000)}
          </text>
        ))}
      </>
    );
  }, [data, title, threshold, start]);
  return (
    <div className="plot">
      <div>
        <b>{title}</b>{" "}
        {labels.map((l: string, j: number) => (
          <span key={l} style={{ color: colors[j] }}>
            　━ {l} {num(data[i][cols[j]], title.includes("pu") ? 4 : 2)}
          </span>
        ))}
      </div>
      <svg
        viewBox="-50 -6 874 128"
        onClick={(e) => {
          let pt = e.currentTarget.createSVGPoint();
          pt.x = e.clientX;
          pt.y = e.clientY;
          move(
            Math.round(
              Math.max(
                0,
                Math.min(
                  1,
                  pt.matrixTransform(e.currentTarget.getScreenCTM()!.inverse())
                    .x / 800,
                ),
              ) *
                (data.length - 1),
            ),
          );
        }}
      >
        {paths}
        <path
          d={"M" + (800 * i) / (data.length - 1) + " 0v102"}
          stroke="#141923"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
function MapView({ r, p, time }: Row) {
  const [on, set] = useState(true),
    [bus, choose] = useState(r.topology.trafos[1].hv_idx);
  const { buses, lines, trafos } = r.topology;
  const lookup = useMemo(
    () =>
      new Map<number, any[]>(
        r.maps
          .filter(
            (x: any[]) =>
              x[0] === p.fleet &&
              x[1] === (on ? "solhelm_mond95" : "do_nothing"),
          )
          .map((x: any[]) => [Date.parse(x[2]), x]),
      ),
    [r, p, on],
  );
  const m = lookup.get(time);
  const pos = (i: number) => [buses[i].x * 440, buses[i].y * 335];
  return (
    <article>
      <h3>IEEE RTS · {buses.length} buses</h3>
      <div className="choices">
        {["Solhelm Policy", "Do Nothing"].map((s, i) => (
          <button key={s} aria-pressed={on === !i} onClick={() => set(!i)}>
            {s}
          </button>
        ))}
      </div>
      <svg className="network" viewBox="0 0 440 345">
        {lines.map((l: Row, i: number) => (
          <path
            key={i}
            d={"M" + pos(l.u_idx) + "L" + pos(l.v_idx)}
            stroke="#94a3b8"
            strokeWidth={l.circuits * 1.4}
          />
        ))}
        {trafos.map((l: Row, i: number) => (
          <path
            key={i}
            d={"M" + pos(l.hv_idx) + "L" + pos(l.lv_idx)}
            stroke="#1b365d"
            strokeDasharray="4 3"
            strokeWidth="2"
          />
        ))}
        {buses.map((b: Row, i: number) => {
          const fill = !m
            ? "#64748b"
            : m[6][i] === "armed-blocked"
              ? "#0f766e"
              : b.is_trafo_hv
                ? "#b45309"
                : "#1b365d";
          return (
            <g
              key={i}
              tabIndex={0}
              onFocus={() => choose(i)}
              onPointerEnter={() => choose(i)}
              transform={"translate(" + pos(i) + ")"}
            >
              {bus === i && <circle r="18" fill="none" stroke={fill} />}
              {b.is_trafo_hv ? (
                <rect x="-13" y="-13" width="26" height="26" fill={fill} />
              ) : (
                <circle r="12" fill={fill} />
              )}
              <text textAnchor="middle" fill="white" y="4">
                {b.case_bus}
              </text>
            </g>
          );
        })}
      </svg>
      <b>
        Bus {buses[bus].case_bus} ·{" "}
        {m
          ? num(m[4][bus], 5) + " pu / " + num(m[5][bus]) + " A neutral"
          : "Topology only"}
      </b>
      <p>
        ● Grounded　<span className="good">■ Blocked</span>　
        <span className="warn">■ Open to GIC</span>
        <br />
        Squares indicate HV neutrals. Case labels are 1-based.
      </p>
      <div className="note">
        Per-bus states cover {r.presets[0].storm} {r.maps[0][2].slice(11, 16)}–
        {r.maps.at(-1)[2].slice(11, 16)} UTC on the locked primary{" "}
        {r.map_threshold_vkm} V/km schedule only. Other trigger schedules may
        differ.
      </div>
    </article>
  );
}
const Network = () => memo(MapView);
function Player({ p, d, r, guided }: Row) {
  const MapPanel = useMemo(Network, []);
  const base = Date.parse(p.start_utc),
    peak = useMemo(
      () =>
        p.minutes.reduce(
          (best: number, row: number[], i: number) =>
            row[0] > p.minutes[best][0] ? i : best,
          0,
        ),
      [p],
    ),
    midnight = Math.floor((base + peak * 60000) / 86400000) * 86400000;
  const [full, expand] = useState(false),
    first = full
      ? 0
      : Math.max(
          0,
          p.storm === r.presets[0].storm
            ? (midnight - base) / 60000 - 180
            : peak - 180,
        ),
    last = full
      ? p.minutes.length - 1
      : Math.min(first + 390, p.minutes.length - 1);
  const [i, set] = useState(guided ? peak : first),
    [play, run] = useState(false),
    [speed, rate] = useState(15);
  const data = useMemo(
      () => p.minutes.slice(first, last + 1),
      [first, last, p],
    ),
    hist = useMemo(() => history(p, d), [p, d]);
  useEffect(() => {
    if (!play) return;
    let id = 0;
    const origin = performance.now(),
      from = i;
    function frame(t: number) {
      let v = Math.min(
        last,
        from + Math.floor((Math.max(0, t - origin) * speed) / 1000),
      );
      set(v);
      if (v < last) id = requestAnimationFrame(frame);
      else run(false);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [play, speed, last]);
  function jump(n: number) {
    run(false);
    set(n);
  }
  const t = base + i * 60000,
    x = p.minutes[i],
    shared = {
      data,
      i: i - first,
      start: base + first * 60000,
      move: (j: number) => jump(first + j),
    },
    led = Object.values(p.ledger) as Row[];
  return (
    <>
      <article className="transport">
        <div className="row">
          <b id="utc">
            {new Date(t).toISOString().slice(0, 10)}　{clock(t)} UTC
          </b>
          <mark>
            {["R0 Quiet", "R1 Elevated", "R2 Storm"][x[4] ?? -1] || "Gap"}
          </mark>
          <button
            className="primary"
            onClick={() => {
              if (i === last) set(first);
              run(!play);
            }}
          >
            {play ? "Pause" : "Play"}
          </button>
          <button onClick={() => jump(first)}>Reset</button>
          <button onClick={() => jump(peak)}>Peak jump</button>
          <select
            aria-label="Speed"
            value={speed}
            onChange={(e) => rate(+e.target.value)}
          >
            {[1, 5, 15, 30, 60].map((v) => (
              <option value={v} key={v}>
                {v} min/s
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              jump(full ? peak : i);
              expand(!full);
            }}
          >
            {full ? "Peak window" : "Full timeline"}
          </button>
          <b>
            Storm peak　{num(led[0].peak_ieff_a_phase)} →{" "}
            {num(led[3].peak_ieff_a_phase)} A/ph
          </b>
        </div>
        <input
          aria-label="UTC timeline"
          type="range"
          min={first}
          max={last}
          value={i}
          onChange={(e) => jump(+e.target.value)}
        />
      </article>
      <div className="grid replay">
        <article>
          <Plot
            {...shared}
            title="|E| · V/km"
            cols={[0, 1, 2, 3]}
            labels={[
              "Observed",
              "Mondrian q95",
              "Marginal LogCQR q95 [Ablation]",
              "q50",
            ]}
            threshold={p.threshold_vkm}
          />
          <Plot
            {...shared}
            title="Min pu"
            cols={[7, 15]}
            labels={["Do Nothing", "Solhelm"]}
            threshold={d.parameters.v_policy_pu}
          />
          <Plot
            {...shared}
            title="Max A/ph"
            cols={[6, 14]}
            labels={["Do Nothing", "Solhelm"]}
            threshold={d.parameters.screening_a}
          />
          <div className="sub">
            UTC · Blue shading shows the one-sided Mondrian interval from zero.
            Dashed red lines show thresholds.
          </div>
        </article>
        <MapPanel
          r={r}
          p={p}
          time={
            t >= Date.parse(r.maps[0][2]) && t <= Date.parse(r.maps.at(-1)[2])
              ? t
              : 0
          }
        />
      </div>
      {["Cumulative through " + clock(t) + " UTC", "Full storm"].map(
        (label, k) => (
          <article key={k}>
            <h3>{label}</h3>
            <table>
              <thead>
                <tr>
                  {[
                    "Policy",
                    "Peak A/ph",
                    "Min pu",
                    "≥25 min",
                    "≥75 min",
                    "Low V min",
                    "Switches",
                    "Armed min",
                    "Duty %",
                    "False alarms",
                  ].map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {led.map((l, j) => {
                  const q = k ? l : hist[j][i];
                  return (
                    <tr key={j}>
                      <td>
                        {
                          [
                            "Do Nothing",
                            "Naive",
                            "Marginal LogCQR [Ablation]",
                            "Solhelm Mondrian",
                          ][j]
                        }
                      </td>
                      <td>{num(q.peak_ieff_a_phase)}</td>
                      <td>{num(q.v_min_pu, 6)}</td>
                      <td>{q.min_ge_25a}</td>
                      <td>{q.min_ge_75a}</td>
                      <td>{q["min_lt_0.92"]}</td>
                      <td>{q.switches}</td>
                      <td>{q.armed_minutes}</td>
                      <td>{num(q.armed_duty_pct)}</td>
                      <td>{q.fa_switches}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </article>
        ),
      )}
      <p>
        False alarms use the historical forward target for retrospective scoring
        only. Dispatch is frozen.
      </p>
    </>
  );
}
export default function Replay({ r, d, guided }: Row) {
  const [id, set] = useState(0);
  return (
    <div id="replay" className="player">
      <div className="choices">
        {r.presets.map((p: Row, i: number) => (
          <button key={i} aria-pressed={i === id} onClick={() => set(i)}>
            {p.label}
          </button>
        ))}
      </div>
      <Player
        guided={guided && id === 0}
        key={id}
        p={r.presets[id]}
        r={r}
        d={d}
      />
    </div>
  );
}
