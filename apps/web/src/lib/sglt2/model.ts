import { FIXED, type DerivedParams } from "./parameters";
import { N_STATES, State } from "./types";

export type ModelOutputs = {
  UGE: number;
  Glucoselumen1conc: number;
  Glucoselumen2conc: number;
  Dapalumen1conc: number;
  Empalumen1conc: number;
  reabsSGLT2dr: number;
  reabsSGLT1dr: number;
};

function concentrations(y: Float64Array, derived: DerivedParams) {
  const Dapacomp1conc = y[State.Dapacomp1] / FIXED.Vpl;
  const Dapacomp2conc = y[State.Dapacomp2] / FIXED.Vprfdapa;
  const Dapalumen1conc = y[State.Dapalumen1] / FIXED.Vlumen1;
  const Dapalumen2conc = y[State.Dapalumen2] / FIXED.Vlumen2;
  const Empacomp1conc = y[State.Empacomp1] / FIXED.Vclempa;
  const Empacomp2conc = y[State.Empacomp2] / FIXED.Vprfempa;
  const Empalumen1conc = y[State.Empalumen1] / FIXED.Vlumen1;
  const Empalumen2conc = y[State.Empalumen2] / FIXED.Vlumen2;
  const Glucoselumen1conc = y[State.Glucoselumen1] / FIXED.Vlumen1;
  const Glucoselumen2conc = y[State.Glucoselumen2] / FIXED.Vlumen2;
  const Glucosebladderconc = y[State.Glucosebladder] / FIXED.Vbladder;
  const Dapabladderconc = y[State.Dapabladder] / FIXED.Vbladder;
  const Empabladderconc = y[State.Empabladder] / FIXED.Vbladder;

  const inhibSGLT2 =
    1 +
    Dapalumen1conc / derived.KidapaSGLT2 +
    Empalumen1conc / derived.KiempaSGLT2;
  const inhibSGLT1 =
    1 +
    Dapalumen2conc / derived.KidapaSGLT1 +
    Empalumen2conc / derived.KiempaSGLT1;

  const reabsSGLT1dr =
    (derived.VmaxSGLT1 * Glucoselumen2conc) /
    (FIXED.KmreabsSGLT1 * inhibSGLT1 + Glucoselumen2conc);
  const reabsSGLT2dr =
    (derived.VmaxSGLT2 * Glucoselumen1conc) /
    (FIXED.KmreabsSGLT2 * inhibSGLT2 + Glucoselumen1conc);

  return {
    Dapacomp1conc,
    Dapacomp2conc,
    Dapalumen1conc,
    Dapalumen2conc,
    Dapabladderconc,
    Empacomp1conc,
    Empacomp2conc,
    Empalumen1conc,
    Empalumen2conc,
    Empabladderconc,
    Glucoselumen1conc,
    Glucoselumen2conc,
    Glucosebladderconc,
    inhibSGLT1,
    inhibSGLT2,
    reabsSGLT1dr,
    reabsSGLT2dr,
  };
}

/** ODE right-hand side matching rxode2 model-sglt2-rxode2-simp-empa.txt */
export function derivatives(
  _t: number,
  y: Float64Array,
  dydt: Float64Array,
  derived: DerivedParams,
): void {
  const c = concentrations(y, derived);

  dydt[State.Dapasc] = -FIXED.k_tr_d * y[State.Dapasc];
  dydt[State.Dt1] = FIXED.k_tr_d * y[State.Dapasc] - FIXED.k_tr_d * y[State.Dt1];
  dydt[State.Dt2] = FIXED.k_tr_d * y[State.Dt1] - FIXED.k_tr_d * y[State.Dt2];
  dydt[State.Dt3] = FIXED.k_tr_d * y[State.Dt2] - FIXED.k_tr_d * y[State.Dt3];
  dydt[State.Dt4] = FIXED.k_tr_d * y[State.Dt3] - FIXED.k_tr_d * y[State.Dt4];
  dydt[State.Dt5] =
    FIXED.k_tr_d * y[State.Dt4] - FIXED.kabsdapa * y[State.Dt5];
  dydt[State.Dapacomp1] =
    FIXED.kabsdapa * y[State.Dt5] -
    FIXED.CLdapapls * c.Dapacomp1conc -
    derived.GFR * FIXED.fupdapa * c.Dapacomp1conc -
    FIXED.Qdapa * c.Dapacomp1conc +
    FIXED.Qdapa * c.Dapacomp2conc;
  dydt[State.Dapacomp2] =
    FIXED.Qdapa * c.Dapacomp1conc - FIXED.Qdapa * c.Dapacomp2conc;
  dydt[State.Dapalumen1] =
    derived.GFR * FIXED.fupdapa * c.Dapacomp1conc -
    FIXED.Qlumen * c.Dapalumen1conc;
  dydt[State.Dapalumen2] =
    FIXED.Qlumen * c.Dapalumen1conc - FIXED.Qbladder * c.Dapalumen2conc;
  dydt[State.Dapabladder] =
    FIXED.Qbladder * c.Dapalumen2conc - c.Dapabladderconc * FIXED.Qurine;
  dydt[State.Dapaurine] = c.Dapabladderconc * FIXED.Qurine;

  dydt[State.Empasc] = -FIXED.k_tr_e * y[State.Empasc];
  dydt[State.Et1] = FIXED.k_tr_e * y[State.Empasc] - FIXED.k_tr_e * y[State.Et1];
  dydt[State.Et2] = FIXED.k_tr_e * y[State.Et1] - FIXED.k_tr_e * y[State.Et2];
  dydt[State.Et3] = FIXED.k_tr_e * y[State.Et2] - FIXED.k_tr_e * y[State.Et3];
  dydt[State.Et4] = FIXED.k_tr_e * y[State.Et3] - FIXED.k_tr_e * y[State.Et4];
  dydt[State.Et5] =
    FIXED.k_tr_e * y[State.Et4] - FIXED.kabsempa * y[State.Et5];
  dydt[State.Empacomp1] =
    FIXED.kabsempa * y[State.Et5] -
    FIXED.CLempapls * c.Empacomp1conc -
    derived.GFR * FIXED.fuempa * c.Empacomp1conc -
    FIXED.Qempa * c.Empacomp1conc +
    FIXED.Qempa * c.Empacomp2conc;
  dydt[State.Empacomp2] =
    FIXED.Qempa * c.Empacomp1conc - FIXED.Qempa * c.Empacomp2conc;
  dydt[State.Empalumen1] =
    derived.GFR * FIXED.fuempa * c.Empacomp1conc -
    FIXED.Qlumen * c.Empalumen1conc;
  dydt[State.Empalumen2] =
    FIXED.Qlumen * c.Empalumen1conc - FIXED.Qbladder * c.Empalumen2conc;
  dydt[State.Empabladder] =
    FIXED.Qbladder * c.Empalumen2conc - c.Empabladderconc * FIXED.Qurine;
  dydt[State.Empaurine] = c.Empabladderconc * FIXED.Qurine;

  dydt[State.Glucoselumen1] =
    derived.Glucosepls * derived.GFR -
    c.reabsSGLT2dr -
    FIXED.Qlumen * c.Glucoselumen1conc;
  dydt[State.Glucoselumen2] =
    FIXED.Qlumen * c.Glucoselumen1conc -
    c.reabsSGLT1dr -
    FIXED.Qbladder * c.Glucoselumen2conc;
  dydt[State.Glucosebladder] =
    FIXED.Qbladder * c.Glucoselumen2conc -
    FIXED.Qurine * c.Glucosebladderconc;
  dydt[State.UGEmmol] = FIXED.Qurine * c.Glucosebladderconc;
}

export function computeOutputs(
  y: Float64Array,
  derived: DerivedParams,
): ModelOutputs {
  const c = concentrations(y, derived);
  return {
    UGE: (y[State.UGEmmol] * FIXED.MWglucose) / 1000,
    Glucoselumen1conc: c.Glucoselumen1conc,
    Glucoselumen2conc: c.Glucoselumen2conc,
    Dapalumen1conc: c.Dapalumen1conc,
    Empalumen1conc: c.Empalumen1conc,
    reabsSGLT2dr: c.reabsSGLT2dr,
    reabsSGLT1dr: c.reabsSGLT1dr,
  };
}

/** Numerical Jacobian for Rosenbrock linear systems */
export function jacobian(
  t: number,
  y: Float64Array,
  derived: DerivedParams,
  jac: Float64Array,
  eps = 1e-7,
): void {
  const f0 = new Float64Array(N_STATES);
  const f1 = new Float64Array(N_STATES);
  const yPert = new Float64Array(N_STATES);

  derivatives(t, y, f0, derived);

  for (let j = 0; j < N_STATES; j++) {
    const scale = Math.max(Math.abs(y[j]), 1);
    const h = eps * scale;
    yPert.set(y);
    yPert[j] += h;
    derivatives(t, yPert, f1, derived);
    for (let i = 0; i < N_STATES; i++) {
      jac[i * N_STATES + j] = (f1[i] - f0[i]) / h;
    }
  }
}
