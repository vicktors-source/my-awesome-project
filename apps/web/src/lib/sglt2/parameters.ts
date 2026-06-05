import type { IndividualParams } from "./types";

/** Fixed physiological and drug parameters from legacy-materials/model-sglt2-rxode2-simp-empa.txt */
export const FIXED = {
  Vpl: 2.75,
  Vlumen1: 0.045,
  Vlumen2: 0.019,
  Vbladder: 0.2,
  Qlumen: 2.7,
  Qbladder: 0.72,
  Qurine: 0.06,
  MWglucose: 180,
  KmreabsSGLT1: 0.5,
  KmreabsSGLT2: 4,
  Vmax_hs: 105.6,
  Vmax_t2d: 140,
  Fdapa: 0.78,
  fupdapa: 0.086,
  MWdapa: 408.87,
  kabsdapa: 0.5071,
  Qdapa: 13.65,
  Vprfdapa: 98.57,
  CLdapapls: 13.07,
  k_tr_d: 10.38,
  KidapaSGLT2ex: 103.1,
  KidapaSGLT1ex: 119.3,
  Fempa: 1,
  fuempa: 0.138,
  MWempa: 450.9,
  kabsempa: 0.224,
  Vclempa: 3.02,
  Vprfempa: 60.4,
  CLempapls: 9.87,
  Qempa: 5.16,
  k_tr_e: 10,
  KiempaSGLT2ex: 3.1,
  KiempaSGLT1ex: 8300,
} as const;

export const DEFAULT_INDIVIDUAL: IndividualParams = {
  VmaxreabsSGLT2hs: 87.591,
  VmaxreabsSGLT2t2d: 117.816,
  GFR: 6.696,
  MPGinitial: 5,
  kt2d: 0,
};

export const PARAM_BOUNDS: Record<
  keyof IndividualParams,
  { min: number; max: number; step: number; label: string; unit: string }
> = {
  VmaxreabsSGLT2hs: {
    min: 50,
    max: 150,
    step: 0.1,
    label: "Vmax SGLT2 (healthy)",
    unit: "mmol/h",
  },
  VmaxreabsSGLT2t2d: {
    min: 50,
    max: 180,
    step: 0.1,
    label: "Vmax SGLT2 (T2DM)",
    unit: "mmol/h",
  },
  GFR: {
    min: 2,
    max: 12,
    step: 0.01,
    label: "GFR",
    unit: "L/h",
  },
  MPGinitial: {
    min: 3,
    max: 15,
    step: 0.01,
    label: "Plasma glucose",
    unit: "mM",
  },
  kt2d: {
    min: 0,
    max: 1,
    step: 0.01,
    label: "T2DM fraction",
    unit: "",
  },
};

export type DerivedParams = ReturnType<typeof deriveParams>;

export function deriveParams(individual: IndividualParams) {
  const {
    VmaxreabsSGLT2hs,
    VmaxreabsSGLT2t2d,
    GFR,
    MPGinitial,
    kt2d,
  } = individual;

  const KidapaSGLT2 = FIXED.KidapaSGLT2ex / 1e9;
  const KidapaSGLT1 = FIXED.KidapaSGLT1ex / 1e6;
  const KiempaSGLT2 = FIXED.KiempaSGLT2ex / 1e6;
  const KiempaSGLT1 = FIXED.KiempaSGLT1ex / 1e6;

  const VmaxreabsSGLT1hs = FIXED.Vmax_hs - VmaxreabsSGLT2hs;
  const VmaxreabsSGLT1t2d = FIXED.Vmax_t2d - VmaxreabsSGLT2t2d;
  const VmaxSGLT1 =
    VmaxreabsSGLT1hs * (1 - kt2d) + VmaxreabsSGLT1t2d * kt2d;
  const VmaxSGLT2 =
    VmaxreabsSGLT2hs * (1 - kt2d) + VmaxreabsSGLT2t2d * kt2d;

  const Glucosepls = MPGinitial;

  const b12 =
    FIXED.KmreabsSGLT2 * FIXED.Vlumen1 +
    (VmaxSGLT2 * FIXED.Vlumen1) / FIXED.Qlumen -
    (FIXED.Vlumen1 * Glucosepls * GFR) / FIXED.Qlumen;
  const c12 =
    (-Glucosepls * GFR * FIXED.Vlumen1 * FIXED.Vlumen1 * FIXED.KmreabsSGLT2) /
    FIXED.Qlumen;
  const S12_0 = 0.5 * (-b12 + Math.sqrt(b12 * b12 - 4 * c12));

  const b3 =
    FIXED.KmreabsSGLT1 * FIXED.Vlumen2 +
    (VmaxSGLT1 * FIXED.Vlumen2) / FIXED.Qbladder -
    (FIXED.Vlumen2 * FIXED.Qlumen * S12_0) / (FIXED.Qbladder * FIXED.Vlumen1);
  const c3 =
    (-FIXED.Qlumen * S12_0 * FIXED.Vlumen2 * FIXED.Vlumen2 * FIXED.KmreabsSGLT1) /
    (FIXED.Qbladder * FIXED.Vlumen1);
  const S3_0 = 0.5 * (-b3 + Math.sqrt(b3 * b3 - 4 * c3));

  const glucoseBladder0 =
    (FIXED.Vbladder * FIXED.Qbladder * S3_0) / (FIXED.Vlumen2 * FIXED.Qurine);

  return {
    KidapaSGLT2,
    KidapaSGLT1,
    KiempaSGLT2,
    KiempaSGLT1,
    VmaxSGLT1,
    VmaxSGLT2,
    Glucosepls,
    S12_0,
    S3_0,
    glucoseBladder0,
    GFR,
  };
}
