import type { Status, Step } from "./domain.js";
import { studentCopy } from "./student-copy.js";

export const eventRail = [
  { number: 1, label: "앞뒤 읽기", steps: ["context-reading"] },
  { number: 2, label: "가리킬 것", steps: ["referent-selection"] },
  { number: 3, label: "까닭 찾기", steps: ["evidence-selection"] },
  { number: 4, label: "뜻 고르기", steps: ["interpretation-selection", "interpretation-feedback"] },
  { number: 5, label: "문장 고치기", steps: ["repair-intent", "repair-selection", "before-after-review"] },
] as const;

export const progressForStep = (step: Step) =>
  eventRail.find((item) => (item.steps as readonly string[]).includes(step)) ?? null;

type ValidationInput = {
  stage: "candidates" | "evidence" | "interpretation";
  candidates: string[];
  evidences: string[];
  status: Status | null;
  expectedStatus: Status;
};

export function validationMessageFor(input: ValidationInput) {
  if (input.stage === "candidates" && input.candidates.length === 0) return studentCopy.candidateError;
  if (input.stage === "evidence" && input.expectedStatus !== "unresolved" && input.evidences.length === 0) return studentCopy.evidenceError;
  if (input.stage === "interpretation" && !input.status) return studentCopy.interpretationError;
  return null;
}
