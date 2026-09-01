import assert from "node:assert/strict";
import test from "node:test";

const domain = await import("../.test-dist/lib/domain.js");
const content = await import("../.test-dist/lib/content.js");
const flow = await import("../.test-dist/lib/learning-flow.js");
const studentCopy = await import("../.test-dist/lib/student-copy.js");
const updateHistory = await import("../.test-dist/lib/update-history.js");

test("candidate sets ignore ordering and repeated selections", () => {
  assert.equal(domain.sameCandidateSet(["a", "b", "a"], ["b", "a"]), true);
  assert.equal(domain.sameCandidateSet(["a"], ["a", "b"]), false);
});

test("student-facing labels use familiar words and returned-marker preserves its meaning", () => {
  assert.equal(studentCopy.studentStatusLabels.single, "한 가지 뜻으로 읽혀요");
  assert.equal(studentCopy.studentStatusLabels.multiple, "두 가지 이상으로 읽혀요");
  assert.equal(studentCopy.labelSituationKey("화자"), "말한 사람");
  assert.equal(studentCopy.labelSituationKey("함께 본 대상"), "함께 보고 있던 것");
  const marker = content.events.find((event) => event.id === "returned-marker");
  assert.equal(marker?.targetDescription, "사인펜을 넣을 빈자리예요.");
  assert.equal(marker?.repairs.find((repair) => repair.id === "repeat-marker")?.preservesIntent, true);
  assert.equal(marker?.repairs.find((repair) => repair.id === "repeat-marker")?.addedInfo, "사인펜을 다시 써도 뜻은 같아요.");
  assert.equal(marker?.repairs.find((repair) => repair.id === "keep")?.addedInfo, "앞뒤 내용을 보면 사인펜 이야기라는 것을 알 수 있어요.");
  assert.equal(marker?.omissionSlot?.label, "사인펜을 넣을 빈자리예요.");
  const robot = content.events.find((event) => event.id === "robot-demo-subject");
  assert.equal(robot?.omissionSlot?.label, "서연이나 도윤을 넣을 빈자리예요.");
  assert.equal(robot?.targetDescription, "서연이나 도윤을 넣을 빈자리예요.");
  assert.ok(content.events.every((event) => event.evidences.every((evidence) => evidence.label === "이유가 되는 문장")));
  assert.equal(content.tutorial.title, "안내 문제: 지도 카드");
  assert.equal(content.tutorial.targetDescription, "앞뒤 내용에서 무엇을 가리키는지 살펴봐요.");
  for (const event of content.events.filter((item) => item.targetKind === "reference")) assert.equal(event.targetDescription.includes(event.target), false, event.id);
});

test("context parser keeps closing quotes with their sentence and avoids narration labels", () => {
  const turns = content.splitContextTurns(["읽기방이 있어요. ‘그곳에서 기다려요.’"], "도서 도우미");
  assert.deepEqual(turns.map((turn) => turn.sentence), ["읽기방이 있어요.", "‘그곳에서 기다려요.’"]);
  assert.ok(turns.every((turn) => turn.speaker !== "설명 문장" && !/^['’”]$/.test(turn.sentence)));
});

test("context parser keeps a quoted clause and its following speech verb together", () => {
  const turns = content.splitContextTurns(["선생님이 지도 카드를 들어 보이며 ‘이것을 먼저 확인해요.’라고 말했어요. 다음 활동을 시작했어요."], "선생님");
  assert.deepEqual(turns.map((turn) => turn.sentence), ["선생님이 지도 카드를 들어 보이며 ‘이것을 먼저 확인해요.’라고 말했어요.", "다음 활동을 시작했어요."]);
  assert.equal(turns[0].speaker, undefined);
});

test("context parser labels direct speech but not narration containing a quote", () => {
  const directSpeech = content.splitContextTurns(["‘이것을 먼저 확인해요.’"], "선생님");
  assert.equal(directSpeech[0].speaker, "선생님");
  const narration = content.splitContextTurns(["선생님이 ‘이것을 먼저 확인해요.’라고 말했어요."], "선생님");
  assert.equal(narration[0].speaker, undefined);
});

test("five-step rail maps event screens and validates missing learner choices", () => {
  assert.equal(flow.progressForStep("context-reading")?.number, 1);
  assert.equal(flow.progressForStep("interpretation-feedback")?.number, 4);
  assert.equal(flow.progressForStep("before-after-review")?.number, 5);
  assert.equal(flow.progressForStep("route-summary"), null);
  assert.equal(flow.validationMessageFor({ stage: "candidates", candidates: [], evidences: [], status: null, expectedStatus: "single" }), "가리키는 것을 하나 이상 골라요. 정말 모르겠으면 마지막 선택지를 골라도 괜찮아요.");
  assert.equal(flow.validationMessageFor({ stage: "evidence", candidates: ["a"], evidences: [], status: null, expectedStatus: "single" }), "내 생각을 알려 주는 문장을 하나 골라요.");
  assert.equal(flow.validationMessageFor({ stage: "interpretation", candidates: ["a"], evidences: ["e"], status: null, expectedStatus: "single" }), "뜻이 몇 가지인지 먼저 골라요.");
});

test("student-visible update history uses easy words", () => {
  const visibleHistory = updateHistory.updateHistory.map((item) => `${item.title} ${item.detail}`).join(" ");
  for (const term of ["사건", "문맥", "근거", "항로", "여러 가능성"]) assert.doesNotMatch(visibleHistory, new RegExp(term));
  assert.match(visibleHistory, /앞뒤 내용/);
  assert.match(visibleHistory, /까닭/);
  assert.match(visibleHistory, /여러 가지 뜻/);
});

test("interpretation evaluator reports each learning need", () => {
  const event = {
    supportedCandidateIds: ["a", "b"],
    supportedEvidenceIds: ["front"],
    expectedStatus: "multiple",
  };
  assert.equal(domain.evaluateInterpretation(event, ["a", "b"], ["front"], "multiple").kind, "correct");
  assert.equal(domain.evaluateInterpretation(event, ["a"], ["front"], "multiple").kind, "partial-candidates");
  assert.equal(domain.evaluateInterpretation(event, ["a", "b", "c"], ["front"], "multiple").kind, "unnecessary-candidate");
  assert.equal(domain.evaluateInterpretation(event, ["a", "b"], [], "multiple").kind, "missing-evidence");
  assert.equal(domain.evaluateInterpretation(event, ["a", "b"], ["front"], "single").kind, "wrong-status");
  assert.equal(domain.evaluateInterpretation({ ...event, expectedStatus: "unresolved", supportedCandidateIds: [] }, [], [], "unresolved").kind, "insufficient-information");
});

test("repair evaluator separates intent-preserving and non-preserving repairs", () => {
  const repairs = [
    { id: "keep", type: "keep", preservesIntent: true },
    { id: "replace", type: "replace", preservesIntent: true },
    { id: "bad", type: "insert", preservesIntent: false },
  ];
  assert.equal(domain.evaluateRepair(repairs, "keep").kind, "valid");
  assert.equal(domain.evaluateRepair(repairs, "bad").kind, "intent-changed");
});

test("content validator catches broken content contracts", () => {
  const invalid = {
    id: "bad",
    target: "이것",
    context: ["문장 하나"],
    candidates: [{ id: "a", label: "대상" }],
    supportedCandidateIds: ["missing"],
    evidences: [],
    supportedEvidenceIds: [],
    expectedStatus: "single",
    repairs: [{ id: "keep", type: "keep", preservesIntent: true }],
  };
  assert.match(domain.validateEvent(invalid).join(" "), /target|후보|근거/);
});

test("content validator rejects duplicate identifiers and duplicate supported candidates", () => {
  const duplicate = {
    id: "duplicate",
    target: "이것",
    context: ["이것을 확인해요."],
    candidates: [{ id: "a", label: "첫 대상" }, { id: "a", label: "둘째 대상" }],
    supportedCandidateIds: ["a", "a"],
    evidences: [{ id: "e", supports: ["a"] }, { id: "e", supports: ["a"] }],
    supportedEvidenceIds: ["e"],
    expectedStatus: "multiple",
    repairs: [{ id: "r", type: "replace", preservesIntent: true }, { id: "r", type: "insert", preservesIntent: true }],
  };
  assert.match(domain.validateEvent(duplicate).join(" "), /중복/);
});

test("state reducer clears later work when returning and changing routes", () => {
  const full = domain.reduceState(domain.initialState, { type: "START", route: "basic" });
  const selected = domain.reduceState(full, { type: "SET_CANDIDATES", ids: ["supply-kit"] });
  const later = { ...selected, step: "repair-selection", feedback: { kind: "correct" }, repairId: "keep" };
  const back = domain.reduceState(later, { type: "GO", step: "referent-selection" });
  assert.equal(back.feedback, null);
  assert.equal(back.repairId, null);
  const revisitingEvidence = domain.reduceState(later, { type: "GO", step: "evidence-selection" });
  assert.equal(revisitingEvidence.feedback, null);
  assert.equal(revisitingEvidence.repairId, null);
  assert.deepEqual(domain.reduceState(back, { type: "START", route: "extended" }), domain.initialStateFor("extended"));
  const tutorialExit = domain.reduceState({ ...full, candidates: ["supply-kit"], step: "before-after-review" }, { type: "LEAVE_TUTORIAL" });
  assert.equal(tutorialExit.route, null);
  assert.equal(tutorialExit.step, "route-select");
  assert.deepEqual(tutorialExit.candidates, []);
});

test("candidate, evidence, and status changes invalidate downstream interpretation work", () => {
  const full = { ...domain.initialStateFor("basic"), candidates: ["a"], evidences: ["e"], status: "single", feedback: { kind: "correct" }, repairId: "keep" };
  const afterCandidates = domain.reduceState(full, { type: "SET_CANDIDATES", ids: ["b"] });
  assert.deepEqual(afterCandidates.candidates, ["b"]);
  assert.deepEqual(afterCandidates.evidences, []);
  assert.equal(afterCandidates.status, null);
  assert.equal(afterCandidates.feedback, null);
  assert.equal(afterCandidates.repairId, null);
  const afterEvidence = domain.reduceState(full, { type: "SET_EVIDENCES", ids: ["new-e"] });
  assert.deepEqual(afterEvidence.evidences, ["new-e"]);
  assert.equal(afterEvidence.status, null);
  assert.equal(afterEvidence.feedback, null);
  assert.equal(afterEvidence.repairId, null);
  const afterStatus = domain.reduceState(full, { type: "SET_STATUS", status: "multiple" });
  assert.equal(afterStatus.status, "multiple");
  assert.equal(afterStatus.feedback, null);
  assert.equal(afterStatus.repairId, null);
});

test("all eleven reviewed events meet the learner-content contract", () => {
  assert.equal(content.events.length, 11);
  for (const event of content.events) {
    assert.deepEqual(domain.validateEvent(event), [], event.id);
  }
  assert.equal(content.events.filter((event) => event.route === "basic").length, 5);
  assert.equal(content.events.filter((event) => event.route === "extended").length, 5);
  assert.equal(content.tutorial.id, "tutorial-control-map");
  assert.ok(content.events.every((event) => event.intendedMeaning && event.intendedMeaning.length > 8));
  for (const id of ["returned-marker", "robot-demo-subject"]) {
    const event = content.events.find((item) => item.id === id);
    assert.equal(event?.targetKind, "omission");
    assert.ok(event?.omissionSlot?.label.includes("빈자리"));
    assert.ok(event?.contextTurns.some((turn) => turn.sentence.includes(event.omissionSlot.slotText)));
  }
});

test("completion records preserve the student's choices and reset with a new route", () => {
  const started = domain.reduceState(domain.initialState, { type: "START", route: "basic" });
  const recorded = domain.reduceState(started, { type: "COMPLETE", record: { eventId: "supply-box-this", candidateIds: ["supply-box"], evidenceIds: ["context-clue"], status: "single", repairId: "keep", revisedSentence: "이것부터 책상에 놓아요." } });
  assert.deepEqual(recorded.completedRecords, [{ eventId: "supply-box-this", candidateIds: ["supply-box"], evidenceIds: ["context-clue"], status: "single", repairId: "keep", revisedSentence: "이것부터 책상에 놓아요." }]);
  assert.deepEqual(domain.reduceState(recorded, { type: "START", route: "basic" }).completedRecords, []);
  const next = domain.reduceState({ ...recorded, candidates: ["supply-box"], evidences: ["context-clue"], status: "single", feedback: { kind: "correct" }, repairId: "keep" }, { type: "NEXT_EVENT" });
  assert.equal(next.completedRecords.length, 1);
  assert.deepEqual(next.candidateIds, undefined);
  assert.deepEqual(next.candidates, []);
});
