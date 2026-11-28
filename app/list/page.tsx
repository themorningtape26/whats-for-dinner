"use client";

import { useState } from "react";
import { TrashIcon } from "@/components/Icons";
import { uid, update, useStore } from "@/lib/store";

export default function ListScreen() {
  const list = useStore((s) => s.list);
  const [name, setName] = useState("");
  const open = list.filter((i) => !i.done);
  const done = list.filter((i) => i.done);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    update((s) => ({ ...s, list: [...s.list, { id: uid(), name: name.trim(), done: false }] }));
    setName("");
  }

  function toggle(id: string) {
    update((s) => ({ ...s, list: s.list.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) }));
  }

  return (
    <main className="screen">
      <header className="header">
        <h1 className="h1">List</h1>
        <span className="small muted" style={{ fontWeight: 700 }}>{open.length} TO GET</span>
      </header>

      <form className="row" onSubmit={add}>
        <label className="field" style={{ flex: 1 }}>
          <span className="sr-only" style={{ position: "absolute", left: -9999 }}>Add item</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Add an item" />
        </label>
        <button className="btn btn-ink" type="submit" disabled={!name.trim()}>Add</button>
      </form>

      {open.length ? (
        <div className="list">
          {open.map((i) => (
            <div key={i.id} className="list-row">
              <label>
                <input type="checkbox" checked={false} onChange={() => toggle(i.id)} />
                <span>
                  <strong>{i.name}</strong>
                  {i.source && <span className="small muted"> · for {i.source}</span>}
                </span>
              </label>
              <button
                className="iconbtn"
                style={{ width: 44, height: 44, boxShadow: "none" }}
                aria-label={`Remove ${i.name}`}
                onClick={() => update((s) => ({ ...s, list: s.list.filter((x) => x.id !== i.id) }))}
              >
                <TrashIcon size={18} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="list empty small muted">Nothing to buy. Planning adds what the main needs.</div>
      )}

      {done.length > 0 && (
        <section>
          <div className="row between">
            <h2 className="h2">In the cart</h2>
            <button className="linkbtn" onClick={() => update((s) => ({ ...s, list: s.list.filter((i) => !i.done) }))}>
              Clear
            </button>
          </div>
          <div className="list">
            {done.map((i) => (
              <div key={i.id} className="list-row">
                <label>
                  <input type="checkbox" checked onChange={() => toggle(i.id)} />
                  <span className="strike">{i.name}</span>
                </label>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
