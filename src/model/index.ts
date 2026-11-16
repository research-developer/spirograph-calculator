import { fraction, type Fraction } from "../math";
export const plates = [96, 105, 120, 144];
export const gears = [
  12, 18, 24, 30, 32, 36, 37, 40, 45, 48, 52, 56, 60, 63, 72, 80, 84,
];
export const holes = [10, 20, 30, 40, 50, 60, 70, 80, 90, 95];
export const speeds = ["0.25", "0.5", "1", "2", "4", "8", "instant"] as const;
export type Speed = (typeof speeds)[number];
export const inks = [
  ["Mint", "#a1f6c3", "#176c48"],
  ["Cornflower", "#8faeff", "#3559bd"],
  ["Violet", "#b38bff", "#7445b1"],
  ["Orchid", "#fa94dc", "#a12b80"],
  ["Coral", "#ff817e", "#b73c37"],
  ["Amber", "#ffc968", "#885708"],
  ["Lime", "#ceef81", "#5d731d"],
  ["Aqua", "#65dfe4", "#14757b"],
] as const;
export interface Stage {
  teethOuter: number;
  teethInner?: number;
  side: "inside" | "outside";
}
export interface Chain {
  stages: Stage[];
  pen: { d: Fraction };
}
export interface Setup {
  plate: number;
  gear: number;
  hole: number;
  ink: number;
}
export function chainFor({ gear, hole }: Setup): Chain {
  return {
    stages: [{ teethOuter: gear, side: "inside" }],
    pen: { d: fraction(BigInt(hole), 100n) },
  };
}
export interface Trace extends Setup {
  lo: number;
  hi: number;
}
export interface Settings extends Setup {
  mode: "auto" | "drag";
  speed: Speed;
  light: boolean;
  dozenal: boolean;
  keep: boolean;
}
export interface Drawing {
  settings: Settings;
  k: number;
  lo: number;
  hi: number;
  layers: Trace[];
}
export const defaults: Settings = {
  plate: 96,
  gear: 36,
  hole: 70,
  ink: 0,
  mode: "auto",
  speed: "1",
  light: false,
  dozenal: false,
  keep: false,
};
