"use client";

import Link from "next/link";
import { useState } from "react";
import { CameraIcon, GearIcon } from "@/components/Icons";
import { postJSON } from "@/lib/api";
import { dayShort, daysUntil, shelfLabel } from "@/lib/dates";
import { buildPlan, mergeList, shoppingFromPlan } from "@/lib/plan";
import { update, useStore } from "@/lib/store";
import type { PlanResponse } from "@/lib/types";

export default function PlanScreen() {
  const plan = useStore((s) => s.plan);
  const pantry = useStore((s) => s.pantry);
  const prefs = useStore((s) => s.prefs);
  const saved = useStore((s) => s.saved);
  const [fromSaved, setFromSaved] = useState(true);
  const [planning, setPlanning] = useState(false);
  const [craving, setCraving] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const nights = plan?.nights ?? [];
  const idx = nights.findIndex((n) => !n.cooked);
  const tonight = idx >= 0 ? nights[idx] : null;
  const upNext = idx >= 0 ? nights.slice(idx + 1, idx + 3) : [];
  const soon = pantry
    .filter((p) => p.useBy && daysUntil(p.useBy) <= 5)
    .sort((a, b) => daysUntil(a.useBy!) - daysUntil(b.useBy!))
    .slice(0, 4);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const res = await postJSON<PlanResponse>("/api/plan", {
        pantry: pantry.map((p) => ({
          name: p.name,
          qty: p.qty,
          kind: p.kind,
          daysLeft: p.useBy ? daysUntil(p.useBy) : null,
        })),
        prefs,
        craving: craving.trim(),
        library: fromSaved ? saved : [],
      });
      const next = buildPlan(res);
      update((s) => ({ ...s, plan: next, list: mergeList(s.list, shoppingFromPlan(next)) }));
      setPlanning(false);
      setCraving("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't make a plan.");
    } finally {
      setBusy(false);
    }
  }

  const showPlanner = planning || !tonight;

  return (
    <main className="screen">
      <header className="header">
        <h1 className="h1">
          What&apos;s for
          <br />
          dinner?
        </h1>
        <div className="row">
          <Link href="/settings" className="iconbtn" aria-label="Settings">
            <GearIcon />
          </Link>
          <Link href="/pantry#scan" className="iconbtn" aria-label="Scan groceries">
            <CameraIcon />
          </Link>
        </div>
      </header>

      {showPlanner ? (
        <section className="ticket" aria-labelledby="new-plan">
          <div className="row between">
            <span className="tag">NEW TICKET</span>
            <span className="small" style={{ fontWeight: 700 }}>
              {prefs.nights} NIGHTS · {prefs.servings} PEOPLE
            </span>
          </div>
          <h2 id="new-plan" className="ticket-title">
            {plan ? "Plan the next run" : "Plan your first week"}
          </h2>
          <p className="small muted" style={{ margin: 0 }}>
            One main you shop for, then {prefs.nights - 1} more nights built from what it leaves behind
            {pantry.length ? ` and the ${pantry.length} items in your pantry` : ""}.
          </p>
          <label className="field">
            Craving anything for the main? (optional)
            <input
              className="input"
              value={craving}
              onChange={(e) => setCraving(e.target.value)}
              placeholder="e.g. salmon, something spicy, tacos"
            />
          </label>
          {saved.length > 0 && (
            <label className="row" style={{ fontWeight: 700, fontSize: 14, minHeight: 44 }}>
              <input
                type="checkbox"
                checked={fromSaved}
                onChange={(e) => setFromSaved(e.target.checked)}
                style={{ width: 20, height: 20, accentColor: "var(--ink)" }}
              />
              Pick the main from our {saved.length} saved recipe{saved.length > 1 ? "s" : ""}
            </label>
          )}
          {error && <div className="error" role="alert">{error}</div>}
          <button className="btn btn-ink btn-block" onClick={generate} disabled={busy}>
            {busy ? (<><span className="spinner" /> Writing the ticket…</>) : "Plan my dinners"}
          </button>
          {plan && tonight && (
            <button className="linkbtn" onClick={() => setPlanning(false)}>
              Keep current plan
            </button>
          )}
          {!pantry.length && (
            <Link href="/pantry#scan" className="small" style={{ fontWeight: 700 }}>
              Tip: scan your groceries first for a better plan →
            </Link>
          )}
        </section>
      ) : (
        tonight && (
          <section className="ticket" aria-labelledby="tonight">
            <div className="row between">
              <span className="tag">ORDER UP · {dayShort(tonight.date)}</span>
              <span className="small" style={{ fontWeight: 700 }}>{tonight.recipe.minutes} MIN</span>
            </div>
            <h2 id="tonight" className="ticket-title">{tonight.recipe.title}</h2>
            <p className="small muted" style={{ margin: 0 }}>{tonight.recipe.summary}</p>
            {tonight.recipe.leftovers.length > 0 && (
              <div className="dashed small" style={{ lineHeight: 1.5 }}>
                <div style={{ fontWeight: 700 }}>LEFTOVERS ON DECK</div>
                <div>{tonight.recipe.leftovers.join(" · ")}</div>
              </div>
            )}
            <Link href={`/recipes/${tonight.recipe.id}`} className="btn btn-ink btn-block">
              Let&apos;s cook
            </Link>
          </section>
        )
      )}

      {!showPlanner && upNext.length > 0 && (
        <section>
          <div className="row between">
            <h2 className="h2">Next up</h2>
            <button className="linkbtn" onClick={() => setPlanning(true)}>New plan</button>
          </div>
          <div className="grid2">
            {upNext.map((n) => (
              <Link key={n.recipe.id} href={`/recipes/${n.recipe.id}`} className="card">
                <span className="tag tag-outline" style={{ alignSelf: "flex-start" }}>{dayShort(n.date)}</span>
                <span style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.2 }}>{n.recipe.title}</span>
                {n.uses.length > 0 && <span className="small muted">uses {n.uses.join(", ")}</span>}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="h2">86 it soon</h2>
        {soon.length ? (
          <div className="list">
            {soon.map((p) => (
              <div key={p.id} className="list-row">
                <span style={{ fontWeight: 700 }}>
                  {p.name}
                  {p.kind === "leftover" && <span className="small muted"> · leftover</span>}
                </span>
                <span className={daysUntil(p.useBy!) <= 2 ? "soon small" : "small"}>{shelfLabel(p.useBy)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="list empty small muted">Nothing about to turn. Nice.</div>
        )}
      </section>
    </main>
  );
}
