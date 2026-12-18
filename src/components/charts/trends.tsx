import { InfoHint } from "../ui/help";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { count, dateLabel, ms, percent, type Usage } from "../../lib/display";

const blue = "#4f55e5", teal = "#088c82", orange = "#d66b37";
type Series = Usage["series"];
export function Spark({ series, metric }: { series: Series; metric: "requests" | "errorRate" | "validCostCents" }) {
  return <div className="spark" aria-hidden>
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <ComposedChart data={series} accessibilityLayer={false}>
        <YAxis hide domain={["dataMin","dataMax"]}/>
        <Line dataKey={metric} stroke="currentColor" strokeWidth={1.8} dot={series.length === 1} isAnimationActive={false}/>
      </ComposedChart>
    </ResponsiveContainer>
  </div>;
}

function Trend({ series, latency = false }: { series: Series; latency?: boolean }) {
  const color = latency ? teal : blue;
  const key = latency ? "averageDailyP95Ms" : "requests";
  const incomplete = series.filter(d => (latency ? d.validLatencyObservations : d.observedObservations) < d.expectedObservations);
  return <>
    <div className="plot">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart data={series} margin={{top:10, right:12, bottom:0, left:0}}>
          <defs><linearGradient id={key} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".16"/>
            <stop offset="1" stopColor={color} stopOpacity=".01"/>
          </linearGradient></defs>
          <CartesianGrid vertical={false} stroke="#e5e9f1" strokeDasharray="3 3"/>
          <XAxis dataKey="date" axisLine={false} tickLine={false} tickMargin={10} minTickGap={22}
            interval="preserveStartEnd" tickFormatter={dateLabel}/>
          <YAxis axisLine={false} tickLine={false} width={latency ? 58 : 44}
            tickFormatter={n => latency ? n+" ms" : Intl.NumberFormat("en",{notation:"compact"}).format(n)}/>
          {!latency && <YAxis yAxisId="rate" orientation="right" axisLine={false} tickLine={false} width={48}
            tickFormatter={n => percent(n,2)}/>}
          <Tooltip isAnimationActive={false} filterNull={false} content={({label, active}) => {
            const d = series.find(row => row.date === label);
            if (!active || !d) return null;
            return <div className="tip"><strong>{dateLabel(d.date)}, {d.date.slice(0,4)}</strong>
              {latency ? <p>Avg. daily P95 {ms(d.averageDailyP95Ms)}</p> :
                <><p>Requests {count(d.requests)}</p><p>Errors {count(d.errors)} · {percent(d.errorRate)}</p></>}
              <small>{latency ? d.validLatencyObservations : d.observedObservations}/{d.expectedObservations} services</small>
            </div>;
          }}/>
          <Area type="linear" dataKey={key} stroke={color} strokeWidth={2.4} fill={`url(#${key})`}
            dot={series.length < 4} connectNulls={false} isAnimationActive={false}/>
          {!latency && <Line dataKey="errorRate" yAxisId="rate" stroke={orange} strokeWidth={2}
            dot={series.length < 4} connectNulls={false} isAnimationActive={false}/>}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
    {!!incomplete.length && <small className="note">Incomplete coverage · {incomplete.map(d => dateLabel(d.date)).join(", ")}</small>}
  </>;
}

export function Trends({ data }: { data: Usage }) {
  return <div className="trends">
    <section><h2>Daily traffic<InfoHint label="daily traffic" hint="Daily request totals use the left axis. The right axis shows daily errors divided by requests as a percentage. Gaps indicate unavailable data."/></h2>
      <div className="legend"><span style={{color:blue}}>Requests · left</span><span style={{color:orange}}>Error rate · right</span></div>
      <Trend series={data.series}/>
    </section>
    <section><h2>Average daily P95<InfoHint label="average daily P95" hint="Each point averages available service P95 latencies for that day, in milliseconds. The headline averages all eligible service-days. Higher means slower responses."/> <b className="float-right text-teal-700">{ms(data.summary.averageDailyP95Ms)}</b></h2>
      <div className="legend">Mean of eligible service-day P95s · {data.coverage.validLatency}/{data.coverage.expected}</div>
      <Trend series={data.series} latency/>
    </section>
  </div>;
}
