import { useSyncExternalStore } from "react";
import { DARK_QUERY as QUERY, THEME_KEY as KEY } from "./theme-script";

/** Light / dark theme. Follows the system until the user picks one (stored in localStorage). */
export type Theme = "light" | "dark";

const listeners = new Set<() => void>();

function getTheme(): Theme {
  const v = localStorage.getItem(KEY);
  if (v === "light" || v === "dark") return v;
  return matchMedia(QUERY).matches ? "dark" : "light";
}

function apply() {
  document.documentElement.classList.toggle("dark", getTheme() === "dark");
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const mq = matchMedia(QUERY);
  mq.addEventListener("change", apply);
  return () => {
    listeners.delete(cb);
    mq.removeEventListener("change", apply);
  };
}

export function toggleTheme() {
  localStorage.setItem(KEY, getTheme() === "dark" ? "light" : "dark");
  apply();
}

export const useTheme = () => useSyncExternalStore(subscribe, getTheme, (): Theme => "light");
