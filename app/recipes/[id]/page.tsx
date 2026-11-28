"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BackIcon } from "@/components/Icons";
import { markCooked, mergeList } from "@/lib/plan";
import { uid, update, useStore } from "@/lib/store";
import type { IngredientSource } from "@/lib/types";

const SRC_LABEL: Record<IngredientSource, string> = { pantry: "ON HAND", leftover: "LEFTOVER", buy: "BUY" };
const SRC_TAG: Record<IngredientSource, string> = { pantry: "tag tag-sage", leftover: "tag tag-mustard", buy: "tag" };

export default function RecipeScreen() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const plan = useStore((s) => s.plan);
  const saved = useStore((s) => s.saved);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [note, setNote] = useState("");

  const night = plan?.nights.find((n) => n.recipe.id === id);
  const recipe = night?.recipe ?? saved.find((r) => r.id === id);

  if (!recipe) {
    return (
      <main className="screen">
        <p>That recipe isn&apos;t here anymore.</p>
        <Link href="/" className="btn">Back to plan</Link>
      </main>
    );
  }

  const isSaved = saved.some((r) => r.id === recipe.id || r.title === recipe.title);
  const toBuy = recipe.ingredients.filter((i) => i.source === "buy");

  function toggleStep(i: number) {
    setDoneSteps((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]));
  }

  return (
    <main className="screen">
      <header className="row">
        <button className="iconbtn" aria-label="Back" onClick={() => router.back()}>
          <BackIcon />
        </button>
        {night && <span className="tag">{night.role === "main" ? "THE MAIN" : "FROM LEFTOVERS"}</span>}
        {night?.cooked && <span className="tag tag-sage">COOKED</span>}
        {!night && recipe.origin && <span className="tag tag-mustard">FROM {recipe.origin.toUpperCase()}</span>}
      </header>

      <section className="ticket">
        <h1 className="ticket-title">{recipe.title}</h1>
        <div className="row small" style={{ fontWeight: 700, flexWrap: "wrap" }}>
          <span>{recipe.minutes} MIN</span>·<span>SERVES {recipe.servings}</span>·<span>{recipe.cuisine.toUpperCase()}</span>
        </div>
        <p className="small muted" style={{ margin: 0 }}>{recipe.summary}</p>
      </section>

      <section>
        <h2 className="h2">Ingredients</h2>
        <div className="list">
          {recipe.ingredients.map((ing, i) => (
            <div key={i} className={`list-row ${ing.source === "leftover" ? "src-leftover" : ing.source === "buy" ? "src-buy" : ""}`}>
              <span>
                <span style={{ fontWeight: 700 }}>{ing.name}</span>
                {ing.qty && <span className="muted"> · {ing.qty}</span>}
              </span>
              <span className={SRC_TAG[ing.source]}>{SRC_LABEL[ing.source]}</span>
            </div>
          ))}
        </div>
        {toBuy.length > 0 && (
          <button
            className="btn btn-sm"
            style={{ marginTop: 10 }}
            onClick={() => {
              update((s) => ({
                ...s,
                list: mergeList(s.list, toBuy.map((t) => ({ id: uid(), name: t.name, done: false, source: recipe.title }))),
              }));
              setNote(`Added ${toBuy.length} item${toBuy.length > 1 ? "s" : ""} to your list.`);
            }}
          >
            Add {toBuy.length} to list
          </button>
        )}
      </section>

      <section>
        <h2 className="h2">Steps</h2>
        <div className="list">
          {recipe.steps.map((step, i) => (
            <div key={i} className="list-row" style={{ alignItems: "flex-start" }}>
              <label>
                <input type="checkbox" checked={doneSteps.includes(i)} onChange={() => toggleStep(i)} />
                <span className={doneSteps.includes(i) ? "strike" : ""} style={{ lineHeight: 1.45 }}>
                  <strong>{i + 1}.</strong> {step}
                </span>
              </label>
            </div>
          ))}
        </div>
      </section>

      {recipe.leftovers.length > 0 && (
        <section className="ticket">
          <div className="small" style={{ fontWeight: 700 }}>THIS LEAVES YOU WITH</div>
          <div className="small">{recipe.leftovers.join(" · ")}</div>
        </section>
      )}

      {note && <div className="small" role="status" style={{ fontWeight: 700 }}>{note}</div>}

      <div className="stack">
        {(!night || !night.cooked) && (
          <button
            className="btn btn-tomato btn-block"
            onClick={() => {
              update((s) => markCooked(s, recipe));
              router.push("/");
            }}
          >
            Mark cooked — log leftovers
          </button>
        )}
        <button
          className="btn btn-block"
          disabled={isSaved}
          onClick={() => update((s) => ({ ...s, saved: [{ ...recipe }, ...s.saved] }))}
        >
          {isSaved ? "Saved to recipes" : "Save recipe"}
        </button>
      </div>
    </main>
  );
}
