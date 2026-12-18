import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { count, ms, percent, usd, type Row } from "../../lib/display";

const columns = {
  service: "Service", totalRequests: "Requests", totalErrors: "Errors",
  errorRate: "Error rate", averageDailyP95Ms: "Avg. daily P95", validCostCents: "Valid cost",
};
type Column = keyof typeof columns;

export function Performance({ rows, focus }: { rows: Row[]; focus: (s: string) => void }) {
  const [sort, setSort] = useState<Column>("errorRate");
  const [asc, setAsc] = useState(false);
  const ordered = [...rows].sort((a,b) => {
    const x = a[sort], y = b[sort];
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1);
  });
  return <section className="performance">
    <h2>Service performance</h2>
    <p>Sort by column or select a service to focus.</p>
    <div className="overflow-x-auto" tabIndex={0}>
      <table aria-label="Service performance"><thead><tr>
        {(Object.keys(columns) as Column[]).map(key => {
          const Icon = key !== sort ? ChevronsUpDown : asc ? ArrowUp : ArrowDown;
          return <th key={key} aria-sort={key === sort ? asc ? "ascending" : "descending" : "none"}>
            <button onClick={() => { setAsc(sort === key ? !asc : key === "service"); setSort(key); }}>{columns[key]}<Icon/></button>
          </th>;
        })}
        <th>Days</th>
      </tr></thead>
      <tbody>{ordered.map(r => <tr key={r.service}>
        <td><button onClick={() => focus(r.service)}>{r.service}</button><small>{r.region}</small></td>
        <td>{count(r.totalRequests)}</td><td>{count(r.totalErrors)}</td>
        <td>{percent(r.errorRate)}</td>
        <td>{ms(r.averageDailyP95Ms)}{r.coverage.validLatency < r.coverage.expected && <small>{r.coverage.validLatency}/{r.coverage.expected} valid</small>}</td>
        <td>{usd(r.validCostCents)}{r.coverage.validCost < r.coverage.expected && <small>{r.coverage.validCost}/{r.coverage.expected} valid</small>}</td>
        <td>{r.coverage.observed}/{r.coverage.expected}</td>
      </tr>)}</tbody></table>
    </div>
  </section>;
}
