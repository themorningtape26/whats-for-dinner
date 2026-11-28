"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CameraIcon } from "@/components/Icons";
import { photoToDataUrl, postJSON } from "@/lib/api";
import { dayShort } from "@/lib/dates";
import { getState, uid, update, useStore } from "@/lib/store";
import type { GeneratedRecipe, Recipe } from "@/lib/types";

const MAX_SHOTS = 6;

export default function RecipesScreen() {
  const router = useRouter();
  const plan = useStore((s) => s.plan);
  const saved = useStore((s) => s.saved);
  const [shots, setShots] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function addShots(files: FileList | null) {
    if (!files?.length) return;
    setPreparing(true);
    setError("");
    try {
      const room = MAX_SHOTS - shots.length;
      const picked = Array.from(files).slice(0, room);
      // Screenshots are text: keep them larger and sharper than food photos.
      const urls = await Promise.all(picked.map((f) => photoToDataUrl(f, 2000, 0.9)));
      setShots((s) => [...s, ...urls]);
      if (files.length > room) setError(`Kept the first ${MAX_SHOTS} screenshots.`);
    } catch {
      setError("Couldn't read that image. Try a regular screenshot.");
    } finally {
      setPreparing(false);
    }
  }

  async function runImport() {
    setBusy(true);
    setError("");
    try {
      const res = await postJSON<{ recipe: GeneratedRecipe }>("/api/import", {
        images: shots,
        text: caption,
        pantry: getState().pantry.map((p) => p.name),
      });
      const recipe: Recipe = { ...res.recipe, id: uid(), origin: "Instagram" };
      update((s) => ({ ...s, saved: [recipe, ...s.saved] }));
      setShots([]);
      setCaption("");
      router.push(`/recipes/${recipe.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      setBusy(false);
    }
  }

  const ready = (shots.length > 0 || caption.trim().length > 0) && !preparing;

  return (
    <main className="screen">
      <header className="header">
        <h1 className="h1">Recipes</h1>
        <span className="small muted" style={{ fontWeight: 700 }}>{saved.length} SAVED</span>
      </header>

      <section className="ticket" aria-labelledby="import">
        <span className="tag" style={{ alignSelf: "flex-start" }}>IMPORT</span>
        <h2 id="import" className="ticket-title" style={{ fontSize: 20 }}>Grab a recipe from Instagram</h2>
        <p className="small muted" style={{ margin: 0 }}>
          Screenshot the caption (and any recipe slides), add them here. Several screenshots of one post become one recipe.
        </p>

        <label className="btn btn-block" style={{ cursor: preparing || busy ? "default" : "pointer" }}>
          {preparing ? (<><span className="spinner" /> Preparing…</>) : (<><CameraIcon size={20} /> {shots.length ? "Add more screenshots" : "Choose screenshots"}</>)}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={preparing || busy || shots.length >= MAX_SHOTS}
            onChange={(e) => {
              addShots(e.target.files);
              e.target.value = "";
            }}
            style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
          />
        </label>

        {shots.length > 0 && (
          <div className="row between small" style={{ fontWeight: 700 }}>
            <span>{shots.length} screenshot{shots.length > 1 ? "s" : ""} ready</span>
            <button className="linkbtn" onClick={() => setShots([])} disabled={busy}>Clear</button>
          </div>
        )}

        <label className="field">
          Or paste the caption (optional)
          <textarea
            className="input"
            rows={4}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Long-press the caption in Instagram, copy, paste here"
            style={{ padding: 12, resize: "vertical" }}
          />
        </label>

        {error && <div className="error" role="alert">{error}</div>}

        <button className="btn btn-ink btn-block" onClick={runImport} disabled={!ready || busy}>
          {busy ? (<><span className="spinner" /> Reading the recipe…</>) : "Import recipe"}
        </button>
      </section>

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
                  <span className="small muted"> · {r.cuisine} · {r.minutes} min{r.origin ? ` · ${r.origin}` : ""}</span>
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
          <div className="list empty small muted">Import from Instagram or save a planned recipe and it lands here. The planner picks mains from these.</div>
        )}
      </section>
    </main>
  );
}
