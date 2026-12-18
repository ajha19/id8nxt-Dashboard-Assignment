import { HelpButton, InfoHint } from "../ui/help";
import { useState } from "react";
import { ms, percent, type Row, type Usage } from "../../lib/display";

const options = { errorRate: "Error rate", averageDailyP95Ms: "Avg. daily P95" };

export function Comparison({ rows, period, focus }: { rows: Row[]; period: Usage["meta"]["effectiveRange"]; focus: (service: string) => void }) {
  const [metric, setMetric] = useState<keyof typeof options>("errorRate");
  const ranked = [...rows].sort((a,b) => (b[metric] ?? -1) - (a[metric] ?? -1));
  const peak = ranked[0]?.[metric];
  return <section>
    <div className="flex justify-between items-center gap-2 flex-wrap">
      <h2>Service comparison<InfoHint label="service comparison" hint="Services rank highest first for the selected period. Compare errors as a percentage of requests or mean daily P95 in milliseconds. The longest bar marks the highest value."/></h2>
      <div className="toggle">
        {(Object.keys(options) as (keyof typeof options)[]).map(key =>
          <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>{options[key]}</button>)}
      </div>
    </div>
    <figure className="comparison" aria-label={options[metric]+" by service, highest first"}>
      {ranked.map(row => {
        const value = row[metric];
        const formatted = metric === "errorRate" ? percent(value) : ms(value);
        return <HelpButton key={row.service} onClick={() => focus(row.service)}
          hint={period ? `${period.from} – ${period.to} · ${row.service} · ${options[metric]} ${formatted}` : formatted}>
          {row.service}
          <span className="track">{value !== null && <span style={{
            width: (peak ? value / peak * 100 : 0)+"%",
            background: metric === "errorRate" ? "#777ce5" : "#178f83",
          }}/>}</span>
          <span className="text-right">{formatted}</span>
        </HelpButton>;
      })}
    </figure>
  </section>;
}
