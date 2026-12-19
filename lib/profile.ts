export type SideEffectId =
  | "cold"
  | "neuropathy"
  | "immune"
  | "skin"
  | "hairloss"
  | "fatigue";

export const SIDE_EFFECTS: { id: SideEffectId; label: string; hint: string }[] = [
  { id: "cold", label: "Cold sensitivity", hint: "Cold air or cold things feel painful or sharp" },
  { id: "neuropathy", label: "Numbness or neuropathy", hint: "Numb, tingling or less feeling in hands or feet" },
  { id: "immune", label: "Weakened immune system", hint: "Low white blood cell counts or infection risk" },
  { id: "skin", label: "Dry or fragile skin", hint: "Skin cracks, burns or bruises easily" },
  { id: "hairloss", label: "Hair loss", hint: "Less hair to keep your head warm" },
  { id: "fatigue", label: "Fatigue or dizziness", hint: "Tired, lightheaded or unsteady on your feet" },
];

export interface Profile {
  sideEffects: SideEffectId[];
  onboarded: boolean;
}

export const EMPTY_PROFILE: Profile = { sideEffects: [], onboarded: false };
