import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import * as Slider from "@radix-ui/react-slider";
import { Minus, Pause, Plus, RotateCcw, RotateCw } from "lucide-react";
import { FINISH_LIST, FINISHES, KELVIN_LIST, useViewer, type FinishId, type KelvinId } from "@/lib/viewer-store";

const Stage = lazy(() => import("@/components/viewer/stage"));

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [hint, setHint] = useState(true);
  const interacting = useViewer((s) => s.interacting);

  useEffect(() => {
    void useViewer.persist.rehydrate();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      useViewer.setState({ autoRotate: false });
    }
    setWebgl(hasWebGL());
    setReady(true);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, [role='slider']")) return;
      if (event.key === "r" || event.key === "R") useViewer.getState().resetView();
      if (event.key === "-" || event.key === "_") useViewer.getState().zoomOut();
      if (event.key === "=" || event.key === "+") useViewer.getState().zoomIn();
      if (event.key === " ") {
        event.preventDefault();
        useViewer.getState().toggleAutoRotate();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span>Atelier North</span>
        </div>
        <p className="topbar-note">Studio viewer</p>
        <BagMeta />
      </header>

      <section
        className={interacting ? "stage is-dragging" : "stage"}
        aria-label="3D view of the Halo Three lamp. Drag to orbit, pinch or scroll to zoom."
        onPointerDown={() => setHint(false)}
      >
        {webgl ? (
          ready ? (
            <StageBoundary>
              <Suspense fallback={<StagePlaceholder />}>
                <Stage />
              </Suspense>
            </StageBoundary>
          ) : (
            <StagePlaceholder />
          )
        ) : (
          <div className="stage-fallback">
            <p>This screen can’t draw the lamp.</p>
          </div>
        )}
        <p className={hint ? "hint" : "hint is-gone"}>
          <span className="hint-narrow">Drag to orbit · Pinch to zoom</span>
          <span className="hint-wide">Drag to orbit · Scroll to zoom</span>
        </p>
        <StageTools />
      </section>

      <aside className="panel">
        <ProductCopy />
        <FinishPicker />
        <BulbPicker />
        <LightSliders />
        <Purchase />
      </aside>
    </main>
  );
}

function BagMeta() {
  const bag = useViewer((s) => s.bag);
  return (
    <p className="topbar-meta">
      <span className="topbar-price">$680</span>
      <span className="stock" aria-live="polite">
        {bag > 0 ? `Bag ${bag}` : "In stock"}
      </span>
    </p>
  );
}

function ProductCopy() {
  return (
    <div>
      <p className="eyebrow">Desk lamp</p>
      <h1 className="product-title">Halo Three</h1>
      <p className="product-price">$680</p>
      <p className="lede">Three shades over a single stem. Orbit the piece, then set the finish and the bulb.</p>
      <dl className="specs">
        <div>
          <dt>Height</dt>
          <dd>46 cm</dd>
        </div>
        <div>
          <dt>Bulb</dt>
          <dd>E26 · 8 W</dd>
        </div>
        <div>
          <dt>Cord</dt>
          <dd>2 m</dd>
        </div>
      </dl>
    </div>
  );
}

function FinishPicker() {
  const finish = useViewer((s) => s.finish);
  const setFinish = useViewer((s) => s.setFinish);
  const current = FINISHES[finish];
  return (
    <section>
      <h2 className="block-label">Finish</h2>
      <ul className="swatches">
        {FINISH_LIST.map((item) => (
          <li key={item.id} className="swatch-item">
            <button
              type="button"
              className="swatch"
              style={{ background: item.swatch }}
              aria-pressed={finish === item.id}
              aria-label={`${item.label}, ${item.note}`}
              onClick={() => setFinish(item.id as FinishId)}
            />
            <span className="swatch-name">{item.label}</span>
          </li>
        ))}
      </ul>
      <p className="finish-note">
        <span key={current.id}>
          {current.label} · {current.note}
        </span>
      </p>
    </section>
  );
}

function BulbPicker() {
  const kelvin = useViewer((s) => s.kelvin);
  const setKelvin = useViewer((s) => s.setKelvin);
  return (
    <section>
      <h2 className="block-label">Bulb</h2>
      <div className="segment" role="radiogroup" aria-label="Bulb temperature">
        {KELVIN_LIST.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={kelvin === item.id}
            aria-pressed={kelvin === item.id}
            onClick={() => setKelvin(item.id as KelvinId)}
          >
            {item.label}
            <small>{item.k}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function LightSliders() {
  const keyLight = useViewer((s) => s.keyLight);
  const fillLight = useViewer((s) => s.fillLight);
  const rimLight = useViewer((s) => s.rimLight);
  const setKeyLight = useViewer((s) => s.setKeyLight);
  const setFillLight = useViewer((s) => s.setFillLight);
  const setRimLight = useViewer((s) => s.setRimLight);
  return (
    <section>
      <h2 className="block-label">Studio light</h2>
      <div className="sliders">
        <LightSlider label="Key" value={keyLight} onChange={setKeyLight} />
        <LightSlider label="Fill" value={fillLight} onChange={setFillLight} />
        <LightSlider label="Rim" value={rimLight} onChange={setRimLight} />
      </div>
    </section>
  );
}

function LightSlider({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="slider-row">
      <div className="slider-label">
        <span>{label}</span>
        <span className="tabular">{value}</span>
      </div>
      <Slider.Root
        className="slider"
        min={0}
        max={100}
        step={1}
        value={[value]}
        onValueChange={(next) => onChange(next[0] ?? 0)}
        aria-label={label}
      >
        <Slider.Track className="slider-track">
          <Slider.Range className="slider-range" />
        </Slider.Track>
        <Slider.Thumb className="slider-thumb" />
      </Slider.Root>
    </div>
  );
}

function Purchase() {
  const finish = useViewer((s) => s.finish);
  const bag = useViewer((s) => s.bag);
  const addToBag = useViewer((s) => s.addToBag);
  const name = FINISHES[finish].label;
  return (
    <div className="buy">
      <button type="button" className="btn-primary" onClick={addToBag}>
        Add to bag
      </button>
      <p className="fine" aria-live="polite">
        {bag > 0 ? `${bag} in the bag · ${name}` : "Ships in a week · 30-day return"}
      </p>
      <p className="keys">R reset · +/− zoom · space rotate</p>
    </div>
  );
}

function StageTools() {
  const auto = useViewer((s) => s.autoRotate);
  const toggle = useViewer((s) => s.toggleAutoRotate);
  const zoomIn = useViewer((s) => s.zoomIn);
  const zoomOut = useViewer((s) => s.zoomOut);
  const resetView = useViewer((s) => s.resetView);
  return (
    <div className="stage-overlay">
      <div className="tool-group" role="group" aria-label="Camera">
        <button type="button" className="tool" aria-label="Zoom out" onClick={zoomOut}>
          <Minus size={18} strokeWidth={1.75} />
        </button>
        <button type="button" className="tool" aria-label="Zoom in" onClick={zoomIn}>
          <Plus size={18} strokeWidth={1.75} />
        </button>
        <button type="button" className="tool" aria-label="Reset camera" onClick={resetView}>
          <RotateCcw size={18} strokeWidth={1.75} />
        </button>
      </div>
      <button
        type="button"
        className="tool"
        aria-pressed={auto}
        aria-label={auto ? "Pause rotation" : "Rotate"}
        onClick={toggle}
      >
        <span className="icon-swap" key={auto ? "on" : "off"}>
          {auto ? <Pause size={16} strokeWidth={1.75} /> : <RotateCw size={18} strokeWidth={1.75} />}
        </span>
      </button>
    </div>
  );
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function StagePlaceholder() {
  return (
    <div className="stage-fallback">
      <p>Studio</p>
    </div>
  );
}

class StageBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="stage-fallback">
          <div>
            <p>The studio couldn’t start.</p>
            <p className="fallback-detail">{this.state.error.message}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
