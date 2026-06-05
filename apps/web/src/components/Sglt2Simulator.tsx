"use client";

import { useEffect, useState } from "react";
import { DEFAULT_INDIVIDUAL, PARAM_BOUNDS } from "@/lib/sglt2/parameters";
import { simulateSglt2 } from "@/lib/sglt2/simulate";
import type { IndividualParams, SimulationResult } from "@/lib/sglt2/types";
import { ParameterSlider } from "./ParameterSlider";
import { ResultsChart } from "./ResultsChart";

const T2DM_PRESET: IndividualParams = {
  VmaxreabsSGLT2hs: 87.591,
  VmaxreabsSGLT2t2d: 117.816,
  GFR: 5.886,
  MPGinitial: 7.796,
  kt2d: 1,
};

export function Sglt2Simulator() {
  const [params, setParams] = useState<IndividualParams>(T2DM_PRESET);
  const [doseDapaMg, setDoseDapaMg] = useState(10);
  const [doseEmpaMg, setDoseEmpaMg] = useState(25);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    setIsRunning(true);
    setError(null);

    const timer = window.setTimeout(() => {
      try {
        setResult(simulateSglt2(params, { doseDapaMg, doseEmpaMg }));
      } catch (simError) {
        setResult(null);
        setError(
          simError instanceof Error ? simError.message : "Simulation failed",
        );
      } finally {
        setIsRunning(false);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [params, doseDapaMg, doseEmpaMg]);

  const points = result?.points ?? [];
  const finalUge = points.at(-1)?.UGE ?? 0;

  const updateParam = <K extends keyof IndividualParams>(
    key: K,
    value: IndividualParams[K],
  ) => {
    setParams((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="simulator">
      <header className="simulator__header">
        <div>
          <p className="eyebrow">Browser ODE solver · ROS3P Rosenbrock</p>
          <h1>SGLT2 QSP Model</h1>
          <p className="subtitle">
            Dapagliflozin + empagliflozin renal glucose reabsorption model,
            translated from rxode2 and solved entirely client-side.
          </p>
        </div>
        <div className="summary-pill">
          <span>24 h cumulative UGE</span>
          <strong>{isRunning ? "…" : `${finalUge.toFixed(2)} g`}</strong>
        </div>
      </header>

      <div className="simulator__layout">
        <aside className="controls-panel">
          <section className="controls-section">
            <h2>Dosing</h2>
            <label className="control-field" htmlFor="dose-dapa">
              <div className="control-field__header">
                <span>Dapagliflozin dose</span>
                <span className="control-field__value">{doseDapaMg} mg</span>
              </div>
              <input
                id="dose-dapa"
                type="range"
                min={0}
                max={20}
                step={1}
                value={doseDapaMg}
                onChange={(event) => setDoseDapaMg(Number(event.target.value))}
              />
            </label>
            <label className="control-field" htmlFor="dose-empa">
              <div className="control-field__header">
                <span>Empagliflozin dose</span>
                <span className="control-field__value">{doseEmpaMg} mg</span>
              </div>
              <input
                id="dose-empa"
                type="range"
                min={0}
                max={50}
                step={1}
                value={doseEmpaMg}
                onChange={(event) => setDoseEmpaMg(Number(event.target.value))}
              />
            </label>
          </section>

          <section className="controls-section">
            <div className="controls-section__header">
              <h2>Individual parameters</h2>
              <button
                type="button"
                className="ghost-button"
                onClick={() => setParams(DEFAULT_INDIVIDUAL)}
              >
                Healthy default
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={() => setParams(T2DM_PRESET)}
              >
                T2DM preset
              </button>
            </div>
            {(Object.keys(PARAM_BOUNDS) as Array<keyof IndividualParams>).map(
              (key) => {
                const bounds = PARAM_BOUNDS[key];
                return (
                  <ParameterSlider
                    key={key}
                    id={key}
                    label={bounds.label}
                    unit={bounds.unit}
                    value={params[key]}
                    min={bounds.min}
                    max={bounds.max}
                    step={bounds.step}
                    onChange={(value) => updateParam(key, value)}
                  />
                );
              },
            )}
          </section>
        </aside>

        <div className="results-panel">
          {error ? <div className="error-banner">{error}</div> : null}
          {isRunning ? (
            <div className="loading-banner">Running Rosenbrock integration…</div>
          ) : null}

          <ResultsChart
            title="Cumulative urinary glucose excretion (UGE)"
            data={points}
            yLabel="UGE (g)"
            series={[{ key: "UGE", label: "UGE", color: "#f59e0b" }]}
          />

          <ResultsChart
            title="Luminal drug concentrations (proximal tubule)"
            data={points}
            yLabel="Concentration (mM)"
            dualAxis
            series={[
              {
                key: "Dapalumen1conc",
                label: "Dapa lumen 1",
                color: "#ef4444",
                yAxisId: "left",
              },
              {
                key: "Empalumen1conc",
                label: "Empa lumen 1",
                color: "#22c55e",
                yAxisId: "right",
              },
            ]}
          />

          <ResultsChart
            title="Glucose along nephron segments"
            data={points}
            yLabel="Glucose (mM)"
            series={[
              {
                key: "Glucoselumen1conc",
                label: "Proximal (SGLT2 segment)",
                color: "#60a5fa",
              },
              {
                key: "Glucoselumen2conc",
                label: "Distal (SGLT1 segment)",
                color: "#a78bfa",
              },
            ]}
          />

          <ResultsChart
            title="Transporter reabsorption flux"
            data={points}
            yLabel="Flux (mmol/h)"
            series={[
              {
                key: "reabsSGLT2dr",
                label: "SGLT2 reabsorption",
                color: "#38bdf8",
              },
              {
                key: "reabsSGLT1dr",
                label: "SGLT1 reabsorption",
                color: "#c084fc",
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
