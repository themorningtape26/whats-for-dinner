"use client";

import { useSyncExternalStore } from "react";
import type { AppState } from "./types";

const KEY = "wfd:v1";

export const defaultState: AppState = {
  pantry: [],
  plan: null,
  list: [],
  saved: [],
  prefs: {
    nights: 4,
    servings: 2,
    maxMinutes: 45,
    lunches: true,
    cuisines: "",
    diet: "",
  },
  passcode: "",
};

let state: AppState | null = null;
const listeners = new Set<() => void>();

function read(): AppState {
  if (state) return state;
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<AppState>) : {};
    state = { ...defaultState, ...parsed, prefs: { ...defaultState.prefs, ...parsed.prefs } };
  } catch {
    state = defaultState;
  }
  return state;
}

export function getState(): AppState {
  return read();
}

export function update(fn: (s: AppState) => AppState) {
  state = fn(read());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or unavailable: keep in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Select a slice of state. Selectors must return existing references, not new objects. */
export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(read()),
    () => selector(defaultState),
  );
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
