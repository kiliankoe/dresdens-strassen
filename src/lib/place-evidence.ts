import { PLACE_EVIDENCE_A_G } from "./place-evidence/a-g";
import { PLACE_EVIDENCE_H_P } from "./place-evidence/h-p";
import { PLACE_EVIDENCE_Q_Z } from "./place-evidence/q-z";
import type { PlaceEvidence } from "./types";

export const PLACE_EVIDENCE_BY_STREET_ID: Record<string, PlaceEvidence> = {
  ...PLACE_EVIDENCE_A_G,
  ...PLACE_EVIDENCE_H_P,
  ...PLACE_EVIDENCE_Q_Z,
};
