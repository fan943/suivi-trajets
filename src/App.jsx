import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Copy, Check } from "lucide-react";

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
const STORAGE_KEY = "suivi-trajets";

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

// Get monday of current week
function getMonday(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function fmtDate(d) {
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function parseTime(str) {
  if (!str) return null;
  const [h, m] = str.split(":").map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}

function diffMin(start, end) {
  if (start === null || end === null) return null;
  const d = end - start;
  return d >= 0 ? d : null;
}

function fmtMin(min) {
  if (min === null) return "--";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}

const makeDay = () => ({ departMatin: "", arriveeSite: "", departSite: "", arriveeM: "" });
const makeWeek = () => DAYS.map(() => makeDay());

function TimeInput({ value, onChange, placeholder }) {
  return (
    <input
      type="time"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

export default function App() {
  const saved = loadSaved();

  // weekKey = ISO monday date string e.g. "2026-06-15"
  const [currentMonday, setCurrentMonday] = useState(() => getMonday());
  const [weeks, setWeeks] = useState(saved?.weeks ?? {});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ weeks }));
    } catch (e) {}
  }, [weeks]);

  const weekKey = currentMonday.toISOString().slice(0, 10);
  const days = weeks[weekKey] ?? makeWeek();

  const setDay = (i, field, value) => {
    const newDays = days.map((d, idx) => idx === i ? { ...d, [field]: value } : d);
    setWeeks((prev) => ({ ...prev, [weekKey]: newDays }));
  };

  const prevWeek = () => {
    const d = new Date(currentMonday);
    d.setDate(d.getDate() - 7);
    setCurrentMonday(d);
  };
  const nextWeek = () => {
    const d = new Date(currentMonday);
    d.setDate(d.getDate() + 7);
    setCurrentMonday(d);
  };
  const goToday = () => setCurrentMonday(getMonday());

  // Calculations
  const dayTotals = days.map((d) => {
    const aller = diffMin(parseTime(d.departMatin), parseTime(d.arriveeSite));
    const retour = diffMin(parseTime(d.departSite), parseTime(d.arriveeM));
    const total = aller !== null && retour !== null ? aller + retour : null;
    return { aller, retour, total };
  });

  const weekTotal = dayTotals.reduce((acc, d) => {
    return d.total !== null ? acc + d.total : acc;
  }, 0);
  const hasAny = dayTotals.some((d) => d.total !== null);

  const vendredi = new Date(currentMonday);
  vendredi.setDate(vendredi.getDate() + 4);
  const weekLabel = `Semaine du ${fmtDate(currentMonday)} au ${fmtDate(vendredi)}`;

  const report = [
    weekLabel,
    "",
    ...days.map((d, i) => {
      const dt = dayTotals[i];
      const parts = [];
      if (d.departMatin) parts.push(`Départ : ${d.departMatin}`);
      if (d.arriveeSite) parts.push(`Arrivée site : ${d.arriveeSite}`);
      if (d.departSite) parts.push(`Départ site : ${d.departSite}`);
      if (d.arriveeM) parts.push(`Retour : ${d.arriveeM}`);
      const trajet = dt.total !== null ? `Trajet total : ${fmtMin(dt.total)}` : "";
      return `${DAYS[i]}\n  ${parts.join(" | ")}${trajet ? "\n  " + trajet : ""}`;
    }),
    "",
    `Total semaine : ${hasAny ? fmtMin(weekTotal) : "--"}`,
  ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {}
  };

  return (
    <div className="app">
      <style>{`
        * { box-sizing: border-box; font-family: -apple-system, system-ui, "Segoe UI", Roboto, sans-serif; }
        .app { background: #0f1115; color: #e5e7eb; min-height: 100%; padding: 12px; max-width: 480px; margin: 0 auto; }
        .head { text-align: center; padding: 6px 0 14px; }
        .head h1 { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size: 13px;
          letter-spacing: 0.25em; color: #8b94a3; margin: 0; text-transform: uppercase; }

        .week-nav { display: flex; align-items: center; justify-content: space-between; gap: 8px;
          background: #1a1e24; border: 1px solid #2d333d; border-radius: 12px; padding: 10px 14px; margin-bottom: 12px; }
        .week-nav span { font-size: 13px; color: #e5e7eb; font-weight: 600; text-align: center; flex: 1; }
        .week-nav button { background: #14171c; border: 1px solid #2d333d; border-radius: 8px; color: #e5e7eb;
          width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; }
        .today-btn { font-size: 11px; padding: 4px 10px; background: #14171c; border: 1px solid #2d333d;
          border-radius: 6px; color: #38bdf8; font-weight: 600; margin-bottom: 10px; display: block; width: 100%; }

        .day-card { background: #1a1e24; border: 1px solid #2d333d; border-left: 3px solid #38bdf8;
          border-radius: 10px; margin-bottom: 8px; padding: 12px; }
        .day-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
        .day-name { font-size: 14px; font-weight: 700; color: #e5e7eb; }
        .day-total { font-size: 13px; font-weight: 700; color: #38bdf8; background: #14171c;
          border: 1px solid #2d333d; border-radius: 6px; padding: 3px 10px; }

        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .field { display: flex; flex-direction: column; gap: 4px; }
        .field label { font-size: 11px; color: #8b94a3; }
        .field input[type=time] { background: #14171c; border: 1px solid #2d333d; border-radius: 8px;
          color: #e5e7eb; padding: 8px; font-size: 14px; width: 100%; }
        .sub-total { display: flex; gap: 8px; margin-top: 8px; }
        .sub { flex: 1; background: #14171c; border: 1px solid #2d333d; border-radius: 8px;
          padding: 6px 10px; font-size: 12px; color: #8b94a3; text-align: center; }
        .sub span { display: block; font-size: 13px; font-weight: 700; color: #c3c8d1; margin-top: 2px; }

        .week-total { background: #1a1e24; border: 1px solid #38bdf8; border-radius: 12px;
          padding: 14px; margin: 12px 0; display: flex; justify-content: space-between; align-items: center; }
        .week-total .label { font-size: 14px; color: #8b94a3; font-weight: 600; }
        .week-total .value { font-size: 22px; font-weight: 700; color: #38bdf8; }

        .copy-btn { width: 100%; padding: 12px; border-radius: 10px; border: none; background: #38bdf8;
          color: #0f1115; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; }
      `}</style>

      <div className="head"><h1>Suivi Trajets</h1></div>

      <div className="week-nav">
        <button onClick={prevWeek}><ChevronLeft size={18} /></button>
        <span>{weekLabel}</span>
        <button onClick={nextWeek}><ChevronRight size={18} /></button>
      </div>
      <button className="today-btn" onClick={goToday}>Semaine en cours</button>

      {days.map((d, i) => {
        const dt = dayTotals[i];
        return (
          <div className="day-card" key={i}>
            <div className="day-head">
              <span className="day-name">{DAYS[i]}</span>
              <span className="day-total">{dt.total !== null ? fmtMin(dt.total) : "--"}</span>
            </div>
            <div className="grid">
              <div className="field">
                <label>Départ matin</label>
                <TimeInput value={d.departMatin} onChange={(v) => setDay(i, "departMatin", v)} />
              </div>
              <div className="field">
                <label>Arrivée site</label>
                <TimeInput value={d.arriveeSite} onChange={(v) => setDay(i, "arriveeSite", v)} />
              </div>
              <div className="field">
                <label>Départ site</label>
                <TimeInput value={d.departSite} onChange={(v) => setDay(i, "departSite", v)} />
              </div>
              <div className="field">
                <label>Retour maison</label>
                <TimeInput value={d.arriveeM} onChange={(v) => setDay(i, "arriveeM", v)} />
              </div>
            </div>
            <div className="sub-total">
              <div className="sub">Aller<span>{dt.aller !== null ? fmtMin(dt.aller) : "--"}</span></div>
              <div className="sub">Retour<span>{dt.retour !== null ? fmtMin(dt.retour) : "--"}</span></div>
            </div>
          </div>
        );
      })}

      <div className="week-total">
        <span className="label">Total semaine</span>
        <span className="value">{hasAny ? fmtMin(weekTotal) : "--"}</span>
      </div>

      <button className="copy-btn" onClick={copy}>
        {copied ? <><Check size={16} /> Copié</> : <><Copy size={16} /> Copier le récap</>}
      </button>
    </div>
  );
}
