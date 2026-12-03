"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export interface Appearance {
  theme: "classic" | "soft";
  kvLayout: "side" | "stacked";
  font: "mono" | "proportional";
  spacing: "standard" | "comfortable";
  transition: "morph" | "crossfade";
}

export interface PlayerPrefs extends Appearance {
  speed: number;
  muted: boolean;
}

const DEFAULTS: PlayerPrefs = {
  theme: "classic",
  kvLayout: "side",
  font: "mono",
  spacing: "standard",
  transition: "morph",
  speed: 1,
  muted: true,
};

const KEY = "stepviz:prefs";

const Ctx = createContext<{ prefs: PlayerPrefs; set: (p: Partial<PlayerPrefs>) => void }>({
  prefs: DEFAULTS,
  set: () => {},
});

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<PlayerPrefs>(DEFAULTS);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setPrefs({ ...DEFAULTS, ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
  }, []);
  const set = (p: Partial<PlayerPrefs>) =>
    setPrefs((cur) => {
      const next = { ...cur, ...p };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  return <Ctx.Provider value={{ prefs, set }}>{children}</Ctx.Provider>;
}

export const usePrefs = () => useContext(Ctx);
