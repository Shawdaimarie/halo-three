import { create } from "zustand";
import { persist } from "zustand/middleware";

export type FinishId = "bone" | "graphite" | "alloy" | "ink";
export type KelvinId = "warm" | "neutral" | "day";

export type Finish = {
  id: FinishId;
  label: string;
  note: string;
  swatch: string;
  color: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  env: number;
};

export const FINISHES: Record<FinishId, Finish> = {
  bone: {
    id: "bone",
    label: "Bone",
    note: "Warm porcelain",
    swatch: "#f3eee6",
    color: "#f6f1e8",
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.18,
    env: 0.55,
  },
  graphite: {
    id: "graphite",
    label: "Graphite",
    note: "Soft metal",
    swatch: "#6e7582",
    color: "#5c6370",
    roughness: 0.4,
    metalness: 0.5,
    clearcoat: 0.35,
    env: 1.05,
  },
  alloy: {
    id: "alloy",
    label: "Alloy",
    note: "Satin nickel",
    swatch: "#e4e8ee",
    color: "#e7ebf0",
    roughness: 0.28,
    metalness: 0.58,
    clearcoat: 0.55,
    env: 1.15,
  },
  ink: {
    id: "ink",
    label: "Ink",
    note: "Matte ceramic",
    swatch: "#23262c",
    color: "#181a1f",
    roughness: 0.64,
    metalness: 0.05,
    clearcoat: 0.06,
    env: 0.4,
  },
};

export const KELVINS: Record<KelvinId, { id: KelvinId; label: string; k: string; color: string }> = {
  warm: { id: "warm", label: "Warm", k: "2700K", color: "#ffb169" },
  neutral: { id: "neutral", label: "Neutral", k: "4000K", color: "#ffe1be" },
  day: { id: "day", label: "Day", k: "5600K", color: "#e4eeff" },
};

export const FINISH_LIST = (["bone", "graphite", "alloy", "ink"] as const).map((id) => FINISHES[id]);
export const KELVIN_LIST = (["warm", "neutral", "day"] as const).map((id) => KELVINS[id]);

type ViewerState = {
  finish: FinishId;
  kelvin: KelvinId;
  autoRotate: boolean;
  interacting: boolean;
  keyLight: number;
  fillLight: number;
  rimLight: number;
  zoomNonce: number;
  zoomDir: -1 | 1;
  resetNonce: number;
  bag: number;
  setFinish: (id: FinishId) => void;
  setKelvin: (id: KelvinId) => void;
  setAutoRotate: (v: boolean) => void;
  toggleAutoRotate: () => void;
  setInteracting: (v: boolean) => void;
  setKeyLight: (n: number) => void;
  setFillLight: (n: number) => void;
  setRimLight: (n: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  addToBag: () => void;
};

export const useViewer = create<ViewerState>()(
  persist(
    (set) => ({
      finish: "bone",
      kelvin: "warm",
      autoRotate: true,
      interacting: false,
      keyLight: 72,
      fillLight: 38,
      rimLight: 56,
      zoomNonce: 0,
      zoomDir: -1,
      resetNonce: 0,
      bag: 0,
      setFinish: (finish) => set({ finish }),
      setKelvin: (kelvin) => set({ kelvin }),
      setAutoRotate: (autoRotate) => set({ autoRotate }),
      toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),
      setInteracting: (interacting) => set({ interacting }),
      setKeyLight: (keyLight) => set({ keyLight }),
      setFillLight: (fillLight) => set({ fillLight }),
      setRimLight: (rimLight) => set({ rimLight }),
      zoomIn: () => set((s) => ({ zoomNonce: s.zoomNonce + 1, zoomDir: -1 })),
      zoomOut: () => set((s) => ({ zoomNonce: s.zoomNonce + 1, zoomDir: 1 })),
      resetView: () => set((s) => ({ resetNonce: s.resetNonce + 1 })),
      addToBag: () => set((s) => ({ bag: s.bag + 1 })),
    }),
    {
      name: "halo-three-viewer",
      skipHydration: true,
      partialize: (s) => ({
        finish: s.finish,
        kelvin: s.kelvin,
        autoRotate: s.autoRotate,
        keyLight: s.keyLight,
        fillLight: s.fillLight,
        rimLight: s.rimLight,
      }),
    },
  ),
);
