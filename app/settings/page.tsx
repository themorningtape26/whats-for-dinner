"use client";

import { useRouter } from "next/navigation";
import { BackIcon } from "@/components/Icons";
import { defaultState, update, useStore } from "@/lib/store";
import type { Prefs } from "@/lib/types";

export default function SettingsScreen() {
  const router = useRouter();
  const prefs = useStore((s) => s.prefs);
  const passcode = useStore((s) => s.passcode);

  function set<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    update((s) => ({ ...s, prefs: { ...s.prefs, [key]: value } }));
  }

  return (
    <main className="screen">
      <header className="row">
        <button className="iconbtn" aria-label="Back" onClick={() => router.back()}>
          <BackIcon />
        </button>
        <h1 className="h1">Settings</h1>
      </header>

      <section className="stack">
        <h2 className="h2">How we eat</h2>
        <div className="grid2">
          <label className="field">
            Nights per plan
            <select className="input" value={prefs.nights} onChange={(e) => set("nights", Number(e.target.value))}>
              {[2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="field">
            People
            <select className="input" value={prefs.servings} onChange={(e) => set("servings", Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <label className="field">
          Max time per dinner
          <select className="input" value={prefs.maxMinutes} onChange={(e) => set("maxMinutes", Number(e.target.value))}>
            {[20, 30, 45, 60, 90].map((n) => <option key={n} value={n}>{n} minutes</option>)}
          </select>
        </label>
        <label className="field">
          Cuisines you like
          <input className="input" value={prefs.cuisines} onChange={(e) => set("cuisines", e.target.value)} placeholder="Mediterranean, Mexican, Korean…" />
        </label>
        <label className="field">
          Diet or allergies
          <input className="input" value={prefs.diet} onChange={(e) => set("diet", e.target.value)} placeholder="e.g. no pork, nut allergy" />
        </label>
        <label className="row" style={{ fontWeight: 700, fontSize: 14, minHeight: 44 }}>
          <input type="checkbox" checked={prefs.lunches} onChange={(e) => set("lunches", e.target.checked)} style={{ width: 20, height: 20, accentColor: "var(--ink)" }} />
          Make extra of the main for lunch
        </label>
      </section>

      <section className="stack">
        <h2 className="h2">App passcode</h2>
        <label className="field">
          Only needed if the app owner set one
          <input
            className="input"
            type="password"
            autoComplete="off"
            value={passcode}
            onChange={(e) => update((s) => ({ ...s, passcode: e.target.value }))}
          />
        </label>
      </section>

      <section className="stack">
        <h2 className="h2">Data</h2>
        <p className="small muted" style={{ margin: 0 }}>Everything is stored on this device only.</p>
        <button
          className="btn"
          onClick={() => {
            if (window.confirm("Clear pantry, plan, list and saved recipes on this device?")) {
              update((s) => ({ ...defaultState, prefs: s.prefs, passcode: s.passcode }));
            }
          }}
        >
          Clear all data
        </button>
      </section>
    </main>
  );
}
