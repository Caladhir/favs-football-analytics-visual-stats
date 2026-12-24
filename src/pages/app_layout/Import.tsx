import { useState } from "react";
import { preview } from "../../sport/batch";
import { request } from "../../services/api";

async function template(name: "audit" | "import") {
  return (await request("/templates/" + name)).text();
}

function save(file: string, content: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], { type: "text/plain;charset=utf-8" }),
  );
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function download(rows: ReturnType<typeof preview>["rows"]) {
  const sql = await template("import");
  const bytes = new TextEncoder().encode(JSON.stringify(rows));
  let str = "";
  for (let i = 0; i < bytes.length; i += 8192)
    str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  save("favs-trial.sql", sql.replace("__DATA__", btoa(str)));
}
export default function ImportPage() {
  const [data, setData] = useState<ReturnType<typeof preview> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function load(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setBusy(true);
    setData(null);
    setError("");
    try {
      if (files.reduce((n, f) => n + f.size, 0) > 15000000)
        throw Error("Podijeli uvoz na pakete do 15 MB.");
      setData(
        preview(
          await Promise.all(
            files.map(async (f): Promise<unknown> =>
              JSON.parse(await f.text()),
            ),
          ),
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid packet");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-5xl px-6 py-24 space-y-6">
      <h1 className="text-3xl font-bold">Uvoz utakmica</h1>
      <p>
        Odaberi jedan ili više Sport_FAVS JSON paketa. Pregled se obrađuje
        lokalno. Za usporedbu zajedno otvori prognoze i rezultate.
      </p>
      <input
        aria-label="JSON paketi"
        disabled={busy}
        type="file"
        accept=".json"
        multiple
        onChange={load}
      />
      <button
        className="block underline"
        onClick={() =>
          template("audit")
            .then((sql) => save("audit.sql", sql))
            .catch(() => setError("FAVS API nije dostupan."))
        }
      >
        Preuzmi provjeru baze
      </button>
      {error && (
        <p role="alert" className="text-red-500">
          {error}
        </p>
      )}
      {data && (
        <>
          <p>
            Zapisi {data.rows.length} · Završene {data.finished} · Preskočeno{" "}
            {data.skipped}
          </p>
          <p>
            Prva dostupna Sport prognoza prije početka · 1X2 za 90 minuta ·
            Uzorak {data.evaluated} · Brier {data.brier?.toFixed(4) ?? "—"}
          </p>
          {!!data.rows.length && (
            <button
              className="rounded-lg bg-emerald-700 text-white px-4 py-2"
              onClick={() =>
                download(data.rows).catch(() =>
                  setError("FAVS API nije dostupan."),
                )
              }
            >
              Preuzmi probni SQL
            </button>
          )}
          <p>
            SQL se pokreće u Supabase SQL Editoru. Završava s ROLLBACK i ne
            sprema izmjene.
          </p>
          <div className="overflow-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th>Utakmica</th>
                  <th>Faza</th>
                  <th>Rezultat</th>
                  <th>Sport 1 / X / 2 (%)</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr
                    className="border-b"
                    key={[r.match_id, r.phase, r.read_at].join("/")}
                  >
                    <td className="py-3">
                      {r.home_team} – {r.away_team}
                    </td>
                    <td>{r.phase}</td>
                    <td>
                      {Array.isArray(r.score) ? r.score.join(" : ") : "—"}
                    </td>
                    <td>
                      {Array.isArray(r.sport?.w)
                        ? r.sport.w.map((n) => Number(n).toFixed(1)).join(" / ")
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
