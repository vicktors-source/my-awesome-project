import { derivatives, jacobian } from "./model";
import type { DerivedParams } from "./parameters";
import { N_STATES } from "./types";

/**
 * ROS3P — 3-stage Rosenbrock-Wanner method of order 3 (Lang & Verwer, 2001).
 * Coefficients from Table 5.1 of the ROS3P paper.
 */
const GAMMA = 0.7886751345948129;
const A21 = 1.267949192431123;
const C21 = -1.607695154586736;
const A31 = 1.267949192431123;
const C31 = -3.464101615137755;
const A32 = 0;
const C32 = -1.732050807568877;
const ALPHA2 = 1;
const ALPHA3 = 1;
const M1 = 2;
const M2 = 0.5773502691896258;
const M3 = 0.4226497308963742;

export type RosenbrockOptions = {
  t0: number;
  tEnd: number;
  y0: Float64Array;
  derived: DerivedParams;
  h?: number;
  maxSteps?: number;
  onStep?: (t: number, y: Float64Array) => void;
};

export type RosenbrockResult = {
  success: boolean;
  message: string;
  steps: number;
  t: number;
  y: Float64Array;
};

function solveLinear(
  matrix: Float64Array,
  rhs: Float64Array,
  n: number,
  work: Float64Array,
): boolean {
  work.set(rhs);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotVal = Math.abs(matrix[col * n + col]);

    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(matrix[row * n + col]);
      if (val > pivotVal) {
        pivotVal = val;
        pivotRow = row;
      }
    }

    if (pivotVal < 1e-14) {
      return false;
    }

    if (pivotRow !== col) {
      for (let k = 0; k < n; k++) {
        const idx1 = pivotRow * n + k;
        const idx2 = col * n + k;
        const tmp = matrix[idx1];
        matrix[idx1] = matrix[idx2];
        matrix[idx2] = tmp;
      }
      const tmp = work[pivotRow];
      work[pivotRow] = work[col];
      work[col] = tmp;
    }

    const pivot = matrix[col * n + col];
    for (let row = col + 1; row < n; row++) {
      const factor = matrix[row * n + col] / pivot;
      matrix[row * n + col] = 0;
      for (let k = col + 1; k < n; k++) {
        matrix[row * n + k] -= factor * matrix[col * n + k];
      }
      work[row] -= factor * work[col];
    }
  }

  for (let row = n - 1; row >= 0; row--) {
    let sum = work[row];
    for (let col = row + 1; col < n; col++) {
      sum -= matrix[row * n + col] * work[col];
    }
    work[row] = sum / matrix[row * n + row];
  }

  return true;
}

function buildW(jac: Float64Array, h: number, w: Float64Array): void {
  const scale = GAMMA * h;
  for (let i = 0; i < N_STATES; i++) {
    w[i * N_STATES + i] = 1 - scale * jac[i * N_STATES + i];
    for (let j = i + 1; j < N_STATES; j++) {
      w[i * N_STATES + j] = -scale * jac[i * N_STATES + j];
      w[j * N_STATES + i] = -scale * jac[j * N_STATES + i];
    }
  }
}

function rosenbrockStep(
  t: number,
  y: Float64Array,
  h: number,
  derived: DerivedParams,
  jac: Float64Array,
  w: Float64Array,
  wWork: Float64Array,
  k1: Float64Array,
  k2: Float64Array,
  k3: Float64Array,
  g: Float64Array,
  yStage: Float64Array,
  yNew: Float64Array,
): boolean {
  const gammaH = GAMMA * h;

  jacobian(t, y, derived, jac);
  buildW(jac, h, w);

  derivatives(t, y, g, derived);
  for (let i = 0; i < N_STATES; i++) {
    g[i] *= gammaH;
  }
  wWork.set(w);
  if (!solveLinear(wWork, g, N_STATES, k1)) {
    return false;
  }

  for (let i = 0; i < N_STATES; i++) {
    yStage[i] = y[i] + A21 * k1[i];
  }
  derivatives(t + ALPHA2 * h, yStage, g, derived);
  for (let i = 0; i < N_STATES; i++) {
    g[i] = gammaH * g[i] + C21 * k1[i];
  }
  wWork.set(w);
  if (!solveLinear(wWork, g, N_STATES, k2)) {
    return false;
  }

  for (let i = 0; i < N_STATES; i++) {
    yStage[i] = y[i] + A31 * k1[i] + A32 * k2[i];
  }
  derivatives(t + ALPHA3 * h, yStage, g, derived);
  for (let i = 0; i < N_STATES; i++) {
    g[i] = gammaH * g[i] + C31 * k1[i] + C32 * k2[i];
  }
  wWork.set(w);
  if (!solveLinear(wWork, g, N_STATES, k3)) {
    return false;
  }

  for (let i = 0; i < N_STATES; i++) {
    yNew[i] = y[i] + M1 * k1[i] + M2 * k2[i] + M3 * k3[i];
  }

  return true;
}

/** Fixed-step ROS3P integrator for stiff ODE systems. */
export function solveRosenbrock(options: RosenbrockOptions): RosenbrockResult {
  const {
    t0,
    tEnd,
    y0,
    derived,
    h = 0.05,
    maxSteps = 10_000,
    onStep,
  } = options;

  const y = new Float64Array(y0);
  const yNew = new Float64Array(N_STATES);
  const yStage = new Float64Array(N_STATES);
  const jac = new Float64Array(N_STATES * N_STATES);
  const w = new Float64Array(N_STATES * N_STATES);
  const wWork = new Float64Array(N_STATES * N_STATES);
  const k1 = new Float64Array(N_STATES);
  const k2 = new Float64Array(N_STATES);
  const k3 = new Float64Array(N_STATES);
  const g = new Float64Array(N_STATES);

  let t = t0;
  let steps = 0;

  onStep?.(t, y);

  while (t < tEnd - 1e-12 && steps < maxSteps) {
    const step = Math.min(h, tEnd - t);

    if (
      !rosenbrockStep(
        t,
        y,
        step,
        derived,
        jac,
        w,
        wWork,
        k1,
        k2,
        k3,
        g,
        yStage,
        yNew,
      )
    ) {
      return {
        success: false,
        message: "Rosenbrock linear solve failed",
        steps,
        t,
        y,
      };
    }

    t += step;
    y.set(yNew);
    steps += 1;
    onStep?.(t, y);
  }

  if (steps >= maxSteps) {
    return {
      success: false,
      message: "Maximum integration steps exceeded",
      steps,
      t,
      y,
    };
  }

  return {
    success: true,
    message: "Integration completed",
    steps,
    t,
    y,
  };
}
