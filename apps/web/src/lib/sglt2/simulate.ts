import { computeOutputs } from "./model";
import { DEFAULT_INDIVIDUAL, FIXED, deriveParams } from "./parameters";
import { solveRosenbrock } from "./rosenbrock";
import {
  N_STATES,
  State,
  type DoseParams,
  type IndividualParams,
  type SimulationResult,
} from "./types";

export function createInitialState(
  individual: IndividualParams,
  doses: DoseParams,
): Float64Array {
  const derived = deriveParams(individual);
  const y = new Float64Array(N_STATES);

  const amtDapa =
    doses.doseDapaMg > 0
      ? (doses.doseDapaMg * FIXED.Fdapa) / FIXED.MWdapa
      : 0;
  const amtEmpa =
    doses.doseEmpaMg > 0
      ? (doses.doseEmpaMg * FIXED.Fempa) / FIXED.MWempa
      : 0;

  y[State.Dapasc] = amtDapa;
  y[State.Empasc] = amtEmpa;
  y[State.Glucoselumen1] = derived.S12_0;
  y[State.Glucoselumen2] = derived.S3_0;
  y[State.Glucosebladder] = derived.glucoseBladder0;
  y[State.UGEmmol] = 0;

  return y;
}

function interpolateState(
  yPrev: Float64Array,
  yNext: Float64Array,
  alpha: number,
  out: Float64Array,
): void {
  for (let i = 0; i < N_STATES; i++) {
    out[i] = yPrev[i] + alpha * (yNext[i] - yPrev[i]);
  }
}

export function simulateSglt2(
  individual: IndividualParams = DEFAULT_INDIVIDUAL,
  doses: DoseParams,
  tEnd = 24,
  outputInterval = 0.25,
): SimulationResult {
  const derived = deriveParams(individual);
  const y0 = createInitialState(individual, doses);
  const points: SimulationResult["points"] = [];

  let nextOutput = 0;
  let tPrev = 0;
  const yPrev = new Float64Array(y0);
  const yInterp = new Float64Array(N_STATES);

  const recordOutputsUntil = (t: number, y: Float64Array) => {
    while (nextOutput <= t + 1e-12 && nextOutput <= tEnd) {
      const span = t - tPrev;
      const alpha = span > 0 ? (nextOutput - tPrev) / span : 0;
      interpolateState(yPrev, y, alpha, yInterp);
      const outputs = computeOutputs(yInterp, derived);
      points.push({
        time: nextOutput,
        ...outputs,
      });
      nextOutput += outputInterval;
    }
    tPrev = t;
    yPrev.set(y);
  };

  recordOutputsUntil(0, y0);

  const result = solveRosenbrock({
    t0: 0,
    tEnd,
    y0,
    derived,
    h: 0.05,
    onStep: (t, y) => {
      recordOutputsUntil(t, y);
    },
  });

  if (!result.success) {
    throw new Error(result.message);
  }

  if (points.length === 0 || points[points.length - 1].time < tEnd) {
    const outputs = computeOutputs(result.y, derived);
    points.push({
      time: tEnd,
      ...outputs,
    });
  }

  return {
    points,
    params: individual,
    doses,
  };
}
