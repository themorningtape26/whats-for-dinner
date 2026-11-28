"use client";

import { useEffect, useRef, useState } from "react";
import { CameraIcon, TrashIcon } from "@/components/Icons";
import { photoToDataUrl, postJSON } from "@/lib/api";
import { addDays, daysUntil, shelfLabel, today } from "@/lib/dates";
import { uid, update, useStore } from "@/lib/store";
import type { PantryItem, ScannedItem } from "@/lib/types";

export default function PantryScreen() {
  const pantry = useStore((s) => s.pantry);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [scanned, setScanned] = useState<(ScannedItem & { keep: boolean })[]>([]);
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [days, setDays] = useState("");

  useEffect(() => {
    if (window.location.hash === "#scan") fileRef.current?.focus();
  }, []);

  async function onPhoto(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const image = await photoToDataUrl(file);
      const res = await postJSON<{ items: ScannedItem[] }>("/api/scan", { image });
      if (!res.items.length) setError("Didn't spot any food in that photo. Try closer or better light.");
      setScanned(res.items.map((i) => ({ ...i, keep: true })));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function addScanned() {
    const items: PantryItem[] = scanned
      .filter((i) => i.keep)
      .map((i) => ({
        id: uid(),
        name: i.name,
        qty: i.qty,
        kind: "grocery",
        addedAt: new Date().toISOString(),
        useBy: i.shelfLifeDays > 0 ? addDays(today(), i.shelfLifeDays) : undefined,
      }));
    update((s) => ({ ...s, pantry: [...items, ...s.pantry] }));
    setScanned([]);
  }

  function addManual(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const d = parseInt(days, 10);
    update((s) => ({
      ...s,
      pantry: [
        {
          id: uid(),
          name: name.trim(),
          qty: qty.trim(),
          kind: "grocery",
          addedAt: new Date().toISOString(),
          useBy: d > 0 ? addDays(today(), d) : undefined,
        },
        ...s.pantry,
      ],
    }));
    setName("");
    setQty("");
    setDays("");
  }

  const sorted = [...pantry].sort((a, b) => {
    const da = a.useBy ? daysUntil(a.useBy) : 9999;
    const db = b.useBy ? daysUntil(b.useBy) : 9999;
    return da - db;
  });

  return (
    <main className="screen">
      <header className="header">
        <h1 className="h1">Pantry</h1>
        <span className="small muted" style={{ fontWeight: 700 }}>{pantry.length} ITEMS</span>
      </header>

      <section id="scan" className="ticket">
        <span className="tag" style={{ alignSelf: "flex-start" }}>SCAN</span>
        <h2 className="ticket-title" style={{ fontSize: 20 }}>Snap a receipt, haul or fridge</h2>
        <p className="small muted" style={{ margin: 0 }}>We&apos;ll list what&apos;s in it and guess how long each item keeps.</p>
        <label className="btn btn-ink btn-block" style={{ cursor: busy ? "default" : "pointer" }}>
          {busy ? (<><span className="spinner" /> Reading photo…</>) : (<><CameraIcon size={20} /> Take or choose photo</>)}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            disabled={busy}
            onChange={(e) => onPhoto(e.target.files?.[0])}
            style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
          />
        </label>
        {error && <div className="error" role="alert">{error}</div>}
      </section>

      {scanned.length > 0 && (
        <section>
          <h2 className="h2">Found {scanned.length} items</h2>
          <div className="list">
            {scanned.map((i, n) => (
              <div key={n} className="list-row">
                <label>
                  <input
                    type="checkbox"
                    checked={i.keep}
                    onChange={() => setScanned((s) => s.map((x, k) => (k === n ? { ...x, keep: !x.keep } : x)))}
                  />
                  <span>
                    <strong>{i.name}</strong>
                    {i.qty && <span className="muted"> · {i.qty}</span>}
                  </span>
                </label>
                <span className="small muted">~{i.shelfLifeDays}d</span>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn btn-tomato" onClick={addScanned}>Add to pantry</button>
            <button className="linkbtn" onClick={() => setScanned([])}>Discard</button>
          </div>
        </section>
      )}

      <section>
        <h2 className="h2">Add by hand</h2>
        <form className="stack" onSubmit={addManual}>
          <label className="field">
            Item
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. cilantro" />
          </label>
          <div className="grid2">
            <label className="field">
              Amount
              <input className="input" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="1 bunch" />
            </label>
            <label className="field">
              Keeps (days)
              <input className="input" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} placeholder="5" />
            </label>
          </div>
          <button className="btn" type="submit" disabled={!name.trim()}>Add item</button>
        </form>
      </section>

      <section>
        <h2 className="h2">On the shelf</h2>
        {sorted.length ? (
          <div className="list">
            {sorted.map((p) => (
              <div key={p.id} className={`list-row ${p.kind === "leftover" ? "src-leftover" : ""}`}>
                <span>
                  <strong>{p.name}</strong>
                  {p.qty && <span className="muted"> · {p.qty}</span>}
                  {p.kind === "leftover" && <span className="small muted"> · leftover</span>}
                </span>
                <span className="row">
                  {p.useBy && (
                    <span className={daysUntil(p.useBy) <= 2 ? "soon small" : "small muted"}>{shelfLabel(p.useBy)}</span>
                  )}
                  <button
                    className="iconbtn"
                    style={{ width: 44, height: 44, boxShadow: "none" }}
                    aria-label={`Remove ${p.name}`}
                    onClick={() => update((s) => ({ ...s, pantry: s.pantry.filter((x) => x.id !== p.id) }))}
                  >
                    <TrashIcon size={18} />
                  </button>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="list empty small muted">Empty shelf. Scan a receipt to fill it fast.</div>
        )}
      </section>
    </main>
  );
}
