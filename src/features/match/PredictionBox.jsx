import { useState, useEffect } from "react";
import { request } from "../../services/api";
import { hasScore } from "../../utils/reconcileScore";

export default function PredictionBox({ id, match, h2h }) {
  const [values, setValues] = useState(null);
  const last5 = (h2h || []).filter(hasScore).filter(m =>
    Date.parse(m.start_time) < Math.min(Date.now(), Date.parse(match?.start_time))
    && ["finished","ft","ended","full_time"].includes(m.status)
  ).slice(0,5);
  const wins = team => last5.filter(m => m.home_team === team
    ? m.home_score > m.away_score : m.away_team === team && m.away_score > m.home_score).length;
  const body = JSON.stringify({ranked: match?.league_priority != null,
    home_wins: wins(match?.home_team), away_wins: wins(match?.away_team)});
  useEffect(() => {
    const controller = new AbortController();
    setValues(null);
    request("/prediction", {method:"POST", body, headers:{"Content-Type":"application/json"}, signal:controller.signal})
      .then(res => res.json()).then(data => {
        if (!controller.signal.aborted) setValues(data.percentages);
      }).catch(() => { if (!controller.signal.aborted) setValues([]); });
    return () => controller.abort();
  }, [body]);
  if (!match) return null;
  const [home,draw,away] = values || [];
  return (
    <section id={id} className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-zinc-900/40 p-4">
        <h3 className="mb-3 text-lg font-semibold text-zinc-200">
          Prediction (beta)
        </h3>
        <div className="grid gap-2 md:grid-cols-3">
          <Odd label={match.home_team} value={home} />
          <Odd label="Draw" value={draw} />
          <Odd label={match.away_team} value={away} />
        </div>
        {values?.length === 0 && <p>FAVS API nije dostupan.</p>}
        <p className="mt-3 text-xs text-zinc-500">
          Ovo je jednostavna heuristika. Kad budemo spremni s pravim modelom
          (npr. xG forma, ELO, Poisson), samo zamijenimo kalkulaciju unutar ove
          komponente.
        </p>
      </div>
    </section>
  );
}

function Odd({ label, value }) {
  return (
    <div className="rounded-lg border border-white/10 bg-zinc-900/60 p-3">
      <div className="text-xs text-zinc-400">{label}</div>
      <div className="text-2xl font-bold text-zinc-100">{value ?? "—"}{value == null ? "" : "%"}</div>
      <div className="mt-2 h-2 w-full rounded-full bg-zinc-800">
        <div
          className="h-2 rounded-full bg-emerald-500"
          style={{ width: `${value ?? 0}%` }}
        />
      </div>
    </div>
  );
}
