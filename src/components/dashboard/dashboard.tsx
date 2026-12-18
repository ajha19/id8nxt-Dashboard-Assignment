"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowRight, ChevronDown, CircleDollarSign, Database, Layers, ShieldAlert, TriangleAlert } from "lucide-react";
import { count, dateLabel, ms, percent, query, range, usd, type Usage } from "../../lib/display";
import { HelpButton, InfoHint } from "../ui/help";
import { Comparison } from "../charts/comparison";
import { Spark, Trends } from "../charts/trends";
import { Filters } from "./filters";
import { Performance } from "./performance";

function Metrics({ data }: { data: Usage }) {
  const { summary: s, coverage: c } = data;
  const cards = [
    ["Total Requests", count(s.totalRequests), c.observed+"/"+c.expected+" service-days observed", Activity, "requests", "Sum of requests across observed days for the selected services. Missing days are excluded."],
    ["Weighted Error Rate", percent(s.errorRate), count(s.totalErrors)+" observed errors", ShieldAlert, "errorRate", "Total errors divided by total requests, shown as a percentage. Higher-volume services carry more weight."],
    ["Valid Operating Cost", usd(s.validCostCents), c.validCost+"/"+c.expected+" valid cost observations", CircleDollarSign, "validCostCents", "Sum of valid USD costs for this selection. Negative costs and missing observations are excluded."],
  ] as const;
  return <div className="metrics">{cards.map(([title,value,detail,Icon,metric,hint]) =>
    <section key={metric}><h2><Icon/>{title}<InfoHint label={title} hint={hint}/></h2><strong>{value}</strong>
      <small>{detail}</small><Spark series={data.series} metric={metric}/>
    </section>)}</div>;
}

function Quality({ quality }: { quality: Usage["quality"] }) {
  return <details id="quality">
    <summary><Database/>Data quality <span>{quality.issues.length} findings · Full dataset</span><ChevronDown className="ml-auto"/></summary>
    {quality.issues.map(issue => <article key={[issue.date,issue.service,issue.type].join("/")}>
      <strong>{issue.service} · {dateLabel(issue.date)}</strong>
      <span>{issue.inSelection ? "In selection" : "Outside selection"}</span>
      <p>{issue.field && <b>{issue.field} = {String(issue.originalValue)} · </b>}{issue.action}</p>
      {!!issue.sourceIndexes.length && <small>Source indexes {issue.sourceIndexes.join(", ")}</small>}
    </article>)}
  </details>;
}

export default function Dashboard() {
  const [data,setData] = useState<Usage>();
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const [revision,setRevision] = useState(0);
  function apply(q: string) {
    history.pushState(null,"",location.pathname + (q ? "?"+q : ""));
    setRevision(n => n+1);
  }
  useEffect(() => {
    const back = () => setRevision(n => n+1);
    window.addEventListener("popstate",back);
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/usage"+location.search,{signal:controller.signal});
        const result = await response.json();
        if (!response.ok) {
          setError(result.details?.[0]?.message ?? result.error);
        } else setData(result);
      } catch {
        if (!controller.signal.aborted) setError("Could not load usage data.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => { controller.abort(); window.removeEventListener("popstate",back); };
  },[revision]);

  function focus(service: string) {
    apply(query([service], data?.meta.filters.from, data?.meta.filters.to));
    window.scrollTo(0,0);
  }
  const insight = data?.insights[0];
  return <>
    <header><div className="wrap flex items-center">
      <Layers className="logo"/>ID8NXT <span className="brand">Operations</span>
      {data && !error && <HelpButton hint="Open the data-quality findings and see which affect your selection." className="ml-auto" onClick={() => {
        const report = document.querySelector("details");
        if (report) { report.open = true; report.scrollIntoView(); report.querySelector("summary")?.focus(); }
      }}><Database/>Data quality <b>{data.quality.issues.length}</b></HelpButton>}
    </div></header>
    <main className="wrap" aria-busy={loading}>
      <div className="heading"><h1>Operations overview</h1>
        {data && !error && <Filters key={revision} meta={data.meta} apply={apply}/>}
      </div>
      {loading && <div role="status" className="loading">Loading usage…</div>}
      {error ? <section role="alert" className="state">{error}
        <button onClick={() => setRevision(n => n+1)}>Retry</button><button onClick={() => apply("")}>Reset filters</button>
      </section> : data && <div className="stack">
        {data.coverage.observed ? <>
          <Metrics data={data}/>
          {insight && <aside>
            <TriangleAlert/>
            <div><h2>Search performance is degrading</h2>
              <p>Weighted error rate rose from <b>{percent(insight.first.errorRate,2)}</b> to <b>{percent(insight.last.errorRate,2)}</b> (+{insight.errorRateChangePercentagePoints.toFixed(2)} pp).
              Average daily P95 rose from <b>{ms(insight.first.averageDailyP95Ms)}</b> to <b>{ms(insight.last.averageDailyP95Ms)}</b> ({insight.latencyMultiplier.toFixed(2)}×).</p>
              <small>{range(insight.first.from,insight.first.to)} vs {range(insight.last.from,insight.last.to)} · Seven-day windows</small>
            </div>
            {data.meta.filters.service.length > 1 && <button onClick={() => focus(insight.service)}>View Search <ArrowRight/></button>}
          </aside>}
          <Trends data={data}/>
          <Comparison rows={data.services} period={data.meta.effectiveRange} focus={focus}/>
          <Performance rows={data.services} focus={focus}/>
        </> : <section className="state">No observations for this selection.<button onClick={() => apply("")}>Reset filters</button></section>}
        <Quality quality={data.quality}/>
      </div>}
    </main>
  </>;
}
