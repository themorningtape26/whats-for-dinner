"use client";

import Link from "next/link";
import { dayShort } from "@/lib/dates";
import { update, useStore } from "@/lib/store";

export default function RecipesScreen() {
  const plan = useStore((s) => s.plan);
  const saved = useStore((s) => s.saved);

  return (
    <main className="screen">
      <header className="header">
        <h1 className="h1">Recipes</h1>
      </header>

      {plan && (
        <section>
          <h2 className="h2">This run</h2>
          <div className="list">
            {plan.nights.map((n) => (
              <Link key={n.recipe.id} href={`/recipes/${n.recipe.id}`} className="list-row" style={{ textDecoration: "none" }}>
                <span className="row">
                  <span className="tag tag-outline">{dayShort(n.date)}</span>
                  <span className={n.cooked ? "strike" : ""} style={{ fontWeight: 700 }}>{n.recipe.title}</span>
                </span>
                <span className="small muted">{n.role === "main" ? "MAIN" : "LEFTOVERS"}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="h2">Saved</h2>
        {saved.length ? (
          <div className="list">
            {saved.map((r) => (
              <div key={r.id} className="list-row">
                <Link href={`/recipes/${r.id}`} style={{ textDecoration: "none", flex: 1 }}>
                  <strong>{r.title}</strong>
                  <span className="small muted"> · {r.cuisine} · {r.minutes} min</span>
                </Link>
                <button
                  className="linkbtn"
                  aria-label={`Remove ${r.title} from saved`}
                  onClick={() => update((s) => ({ ...s, saved: s.saved.filter((x) => x.id !== r.id) }))}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="list empty small muted">Save a recipe after cooking it and it lands here.</div>
        )}
      </section>
    </main>
  );
}
