import { HelpButton } from "../ui/help";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, Layers3, RotateCcw } from "lucide-react";
import { query, range, startDate, type Usage } from "../../lib/display";

export function Filters({ meta, apply }: { meta: Usage["meta"]; apply: (q: string) => void }) {
  const { available, filters, effectiveRange } = meta;
  const { from, to } = effectiveRange ?? available;
  const [open, setOpen] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpen("");
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  const [selected, setSelected] = useState<string[]>(filters.service);
  const [custom, setCustom] = useState(false);
  const all = filters.service.length === available.services.length;
  const current = all ? [] : filters.service;
  function dates(start?: string, end?: string) {
    apply(query(current, start, end));
    setOpen("");
  }
  return <div className="filters" onKeyDown={e => { if (e.key === "Escape") setOpen(""); }}
    ref={panel}>
    <div className="relative">
      <HelpButton hint={"Filter by one or more services. Selected: " + (all ? "all services" : current.join(", "))}
        data-active={!all} aria-expanded={open === "services"} onClick={() => {
        setSelected(filters.service);
        setOpen(open === "services" ? "" : "services");
      }}><Layers3 />{all ? "All services" : current.length === 1 ? current[0] : current.length + " services"}<ChevronDown /></HelpButton>
      {open === "services" && <div className="menu">
        <div className="flex justify-between"><button onClick={() => setSelected(available.services)}>Select all</button>
          <button onClick={() => setSelected([])}>Clear</button></div>
        {available.services.map(s => <label key={s}>
          <input type="checkbox" checked={selected.includes(s)} onChange={e => setSelected(
            e.target.checked ? [...selected, s] : selected.filter(x => x !== s)
          )} />{s}</label>)}
        <button className="primary" disabled={!selected.length} onClick={() => {
          apply(query(selected.length === available.services.length ? [] : selected, filters.from, filters.to));
          setOpen("");
        }}>Apply services</button>
      </div>}
    </div>
    <div className="relative">
      <HelpButton hint={effectiveRange ? `Showing ${from} through ${to}, inclusive. Presets end on the latest available date.` : "Choose a date range within the available data."}
        data-active={Boolean(filters.from || filters.to)} aria-expanded={open === "dates"} onClick={() => {
        setCustom(false); setOpen(open === "dates" ? "" : "dates");
      }}><CalendarDays />{effectiveRange ? range(from,to) + ", " + to.slice(0,4) : "Date range"}<ChevronDown /></HelpButton>
      {open === "dates" && <div className="menu right-0">
        <button onClick={() => dates()}>All dates</button>
        {[7,14].map(days => <button key={days} onClick={() => dates(startDate(available.to, days), available.to)}>Last {days} Days</button>)}
        <button onClick={() => setCustom(true)}>Custom Range</button>
        {custom && <form onSubmit={e => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          dates(String(fields.get("from")), String(fields.get("to")));
        }}>
          <label>From<input name="from" required type="date" min={available.from} max={available.to} defaultValue={from}/></label>
          <label>To<input name="to" required type="date" min={available.from} max={available.to} defaultValue={to}/></label>
          <button className="primary">Apply dates</button>
        </form>}
      </div>}
    </div>
    {(!all || filters.from || filters.to) && <button aria-label="Reset filters" onClick={() => apply("")}><RotateCcw />Reset</button>}
  </div>;
}
