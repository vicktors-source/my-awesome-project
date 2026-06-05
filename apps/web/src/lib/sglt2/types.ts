export const N_STATES = 28;

export const State = {
  Dapasc: 0,
  Dt1: 1,
  Dt2: 2,
  Dt3: 3,
  Dt4: 4,
  Dt5: 5,
  Dapacomp1: 6,
  Dapacomp2: 7,
  Dapalumen1: 8,
  Dapalumen2: 9,
  Dapabladder: 10,
  Dapaurine: 11,
  Empasc: 12,
  Et1: 13,
  Et2: 14,
  Et3: 15,
  Et4: 16,
  Et5: 17,
  Empacomp1: 18,
  Empacomp2: 19,
  Empalumen1: 20,
  Empalumen2: 21,
  Empabladder: 22,
  Empaurine: 23,
  Glucoselumen1: 24,
  Glucoselumen2: 25,
  Glucosebladder: 26,
  UGEmmol: 27,
} as const;

export type IndividualParams = {
  VmaxreabsSGLT2hs: number;
  VmaxreabsSGLT2t2d: number;
  GFR: number;
  MPGinitial: number;
  kt2d: number;
};

export type DoseParams = {
  doseDapaMg: number;
  doseEmpaMg: number;
};

export type SimulationPoint = {
  time: number;
  UGE: number;
  Glucoselumen1conc: number;
  Glucoselumen2conc: number;
  Dapalumen1conc: number;
  Empalumen1conc: number;
  reabsSGLT2dr: number;
  reabsSGLT1dr: number;
};

export type SimulationResult = {
  points: SimulationPoint[];
  params: IndividualParams;
  doses: DoseParams;
};
