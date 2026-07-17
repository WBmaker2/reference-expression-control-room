export type Status = "single" | "multiple" | "unresolved";
export type RepairType = "keep" | "replace" | "insert";
export type FeedbackKind =
  | "correct"
  | "partial-candidates"
  | "unnecessary-candidate"
  | "missing-evidence"
  | "wrong-status"
  | "insufficient-information";

export type InterpretationEvent = {
  supportedCandidateIds: string[];
  supportedEvidenceIds: string[];
  expectedStatus: Status;
};
export type Repair = { id: string; type: RepairType; preservesIntent: boolean };
export type ContentEvent = InterpretationEvent & {
  id: string;
  target: string;
  context: string[];
  candidates: { id: string; label: string }[];
  evidences: { id: string; supports: string[]; text?: string; label?: string }[];
  repairs: Repair[];
};

const unique = (ids: string[]) => [...new Set(ids)].sort();
export const sameCandidateSet = (left: string[], right: string[]) =>
  JSON.stringify(unique(left)) === JSON.stringify(unique(right));

export function evaluateInterpretation(
  event: InterpretationEvent,
  candidates: string[],
  evidences: string[],
  status: Status | null,
): { kind: FeedbackKind } {
  if (event.expectedStatus === "unresolved" && candidates.length === 0 && status === "unresolved") {
    return { kind: "insufficient-information" };
  }
  if (status !== event.expectedStatus) return { kind: "wrong-status" };
  const wanted = new Set(event.supportedCandidateIds);
  const selected = new Set(candidates);
  if ([...selected].some((id) => !wanted.has(id))) return { kind: "unnecessary-candidate" };
  if (![...wanted].every((id) => selected.has(id))) return { kind: "partial-candidates" };
  if (event.supportedEvidenceIds.some((id) => !evidences.includes(id))) return { kind: "missing-evidence" };
  return { kind: "correct" };
}

export function evaluateRepair(repairs: Repair[], repairId: string | null) {
  const repair = repairs.find((item) => item.id === repairId);
  if (!repair) return { kind: "unknown" as const };
  return { kind: repair.preservesIntent ? "valid" as const : "intent-changed" as const, repair };
}

export function validateEvent(event: ContentEvent) {
  const errors: string[] = [];
  const duplicate = (ids: string[]) => new Set(ids).size !== ids.length;
  if (!event.context.some((line) => line.includes(event.target))) errors.push("target 문자열이 문맥에 없습니다.");
  const candidateIds = new Set(event.candidates.map((item) => item.id));
  if (duplicate(event.candidates.map((item) => item.id))) errors.push("후보 ID가 중복되었습니다.");
  if (duplicate(event.evidences.map((item) => item.id))) errors.push("근거 ID가 중복되었습니다.");
  if (duplicate(event.repairs.map((item) => item.id))) errors.push("수정안 ID가 중복되었습니다.");
  if (duplicate(event.supportedCandidateIds)) errors.push("지원 후보 ID가 중복되었습니다.");
  if (event.supportedCandidateIds.some((id) => !candidateIds.has(id))) errors.push("후보 참조가 올바르지 않습니다.");
  const evidenceIds = new Set(event.evidences.map((item) => item.id));
  if (event.supportedEvidenceIds.some((id) => !evidenceIds.has(id))) errors.push("근거 참조가 올바르지 않습니다.");
  const count = new Set(event.supportedCandidateIds).size;
  if ((event.expectedStatus === "single" && count !== 1) || (event.expectedStatus === "multiple" && count < 2) || (event.expectedStatus === "unresolved" && count !== 0)) errors.push("상태별 후보 수가 맞지 않습니다.");
  if (event.expectedStatus === "single" && !event.repairs.some((item) => item.type === "keep" && item.preservesIntent)) errors.push("single에는 keep 수정안이 필요합니다.");
  if (event.expectedStatus !== "single" && event.repairs.filter((item) => item.preservesIntent).length < 2) errors.push("여러 해석 또는 정보 부족 사건에는 유효 수정안이 2개 필요합니다.");
  if (event.evidences.some((item) => item.supports.some((id) => !candidateIds.has(id)))) errors.push("근거의 대상 연결이 올바르지 않습니다.");
  return errors;
}

export type Step = "start" | "concept-guide" | "route-select" | "context-reading" | "referent-selection" | "evidence-selection" | "interpretation-selection" | "interpretation-feedback" | "repair-intent" | "repair-selection" | "before-after-review" | "route-summary";
export type Route = "basic" | "extended";
export type CompletionRecord = { eventId: string; candidateIds: string[]; evidenceIds: string[]; status: Status; repairId: string; revisedSentence: string };
export type AppState = { route: Route | null; step: Step; candidates: string[]; evidences: string[]; status: Status | null; feedback: { kind: FeedbackKind } | null; repairId: string | null; completedRecords: CompletionRecord[] };
export const initialState: AppState = { route: null, step: "start", candidates: [], evidences: [], status: null, feedback: null, repairId: null, completedRecords: [] };
export const initialStateFor = (route: Route): AppState => ({ ...initialState, route, step: "context-reading" });
const clearLater = (state: AppState): AppState => ({ ...state, feedback: null, repairId: null });
export function reduceState(state: AppState, action: { type: "START"; route: Route } | { type: "RESET" } | { type: "LEAVE_TUTORIAL" } | { type: "NEXT_EVENT" } | { type: "GO"; step: Step } | { type: "SET_CANDIDATES"; ids: string[] } | { type: "SET_EVIDENCES"; ids: string[] } | { type: "SET_STATUS"; status: Status } | { type: "SET_FEEDBACK"; feedback: { kind: FeedbackKind } } | { type: "SET_REPAIR"; repairId: string } | { type: "COMPLETE"; record: CompletionRecord }) {
  if (action.type === "RESET") return initialState;
  if (action.type === "LEAVE_TUTORIAL") return { ...initialState, step: "route-select" as Step };
  if (action.type === "START") return initialStateFor(action.route);
  if (action.type === "NEXT_EVENT") return { ...state, step: "context-reading" as Step, candidates: [], evidences: [], status: null, feedback: null, repairId: null };
  if (action.type === "GO") {
    const invalidatesLater = ["context-reading", "referent-selection", "evidence-selection", "interpretation-selection"].includes(action.step);
    return invalidatesLater ? { ...clearLater(state), step: action.step } : { ...state, step: action.step };
  }
  if (action.type === "SET_CANDIDATES") return { ...state, candidates: unique(action.ids), evidences: [], status: null, feedback: null, repairId: null };
  if (action.type === "SET_EVIDENCES") return { ...state, evidences: unique(action.ids), status: null, feedback: null, repairId: null };
  if (action.type === "SET_STATUS") return { ...state, status: action.status, feedback: null, repairId: null };
  if (action.type === "SET_FEEDBACK") return { ...state, feedback: action.feedback };
  if (action.type === "COMPLETE") return { ...state, completedRecords: [...state.completedRecords.filter((record) => record.eventId !== action.record.eventId), action.record] };
  return { ...state, repairId: action.repairId };
}
