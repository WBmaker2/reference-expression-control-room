import type { FeedbackKind, Status } from "./domain.js";

export const studentStatusLabels: Record<Status, string> = {
  single: "한 가지 뜻으로 읽혀요",
  multiple: "두 가지 이상으로 읽혀요",
  unresolved: "앞뒤 내용만으로는 알 수 없어요",
};

export const studentFeedbackText: Record<FeedbackKind, string> = {
  correct: "앞뒤 내용과 내가 고른 답이 잘 맞아요.",
  "partial-candidates": "가리킬 수 있는 것이 더 있는지 살펴봐요.",
  "unnecessary-candidate": "앞뒤 내용과 이어지지 않는 것을 빼 봐요.",
  "missing-evidence": "그렇게 생각한 까닭을 하나 골라요.",
  "wrong-status": "한 가지, 두 가지 이상, 알 수 없음 중에서 다시 골라 봐요.",
  "insufficient-information": "맞아요. 앞뒤 내용이 없어서 지금은 누구와 어디인지 알 수 없어요.",
};

export const studentCopy = {
  contextAgain: "앞뒤 내용 다시 보기",
  noContext: "앞뒤 내용만으로 알 수 없음",
  candidatesLegend: "가리킬 수 있는 것을 모두 골라요. 여러 개일 수도 있어요.",
  evidenceLegend: "그렇게 생각한 까닭을 골라요.",
  evidenceLabel: "이유가 되는 문장",
  candidateError: "가리킬 수 있는 것을 먼저 골라요. 알 수 없으면 마지막 선택지를 골라요.",
  evidenceError: "그렇게 생각한 까닭을 하나 골라요.",
  interpretationError: "몇 가지 뜻으로 읽히는지 먼저 골라요.",
} as const;

export function labelSituationKey(key: string) {
  return ({ 화자: "말한 사람", 청자: "듣는 사람", "함께 본 대상": "함께 보고 있던 것" } as Record<string, string>)[key] ?? key;
}
