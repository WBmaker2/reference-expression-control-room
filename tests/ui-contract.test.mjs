import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../app/ControlRoom.tsx", import.meta.url), "utf8");

test("dialog moves focus into its first available control and keeps a trap", () => {
  assert.match(source, /requestAnimationFrame\(\(\) => .*\.focus\(\)\)/);
  assert.match(source, /document\.addEventListener\("keydown", trapTab\)/);
  assert.match(source, /event\.key === "Escape"/);
});

test("multiple comparison uses the event's actual supported candidate count", () => {
  assert.match(source, /current\.supportedCandidateIds\.length/);
});

test("context shortcut keys cannot change state while a dialog is open", () => {
  assert.match(source, /if \(dialog \|\| !current/);
  assert.match(source, /\[current, state\.step, lineMode, dialog\]/);
});

test("event-change state is not reset from an effect", () => {
  assert.doesNotMatch(source, /useEffect\(\(\) => \{ setIntentConfirmed\(false\); setLine\(0\); \}/);
  assert.match(source, /const resetEventView/);
});

test("screen uses inline alerts and locks body scroll for dialogs", () => {
  assert.doesNotMatch(source, /\balert\(/);
  assert.match(source, /role="alert"/);
  assert.match(source, /document\.body\.style\.overflow/);
  assert.match(source, /aria-current=\{.*"step"/);
});

test("start screen uses the value-focused title without a duplicate hero title", () => {
  assert.match(source, /state\.step === "start" \? "앞뒤 내용을 따라 뜻을 밝혀요"/);
  assert.doesNotMatch(source, /className="hero-value"/);
});

test("update history uses a stable date-and-title key", () => {
  assert.match(source, /key=\{`\$\{item\.date\}-\$\{item\.title\}`\}/);
});

test("elementary flow exposes friendly navigation, leave dialog, and compact progress", () => {
  for (const label of ["앞뒤 내용 다시 보기", "가리킬 것 다시 고르기", "까닭 다시 고르기", "대상부터 다시 고르기", "뜻 판단으로 돌아가기", "뜻 다시 보기", "고칠 문장 다시 고르기", "활동을 나갈까요?", "활동 고르기로"]) assert.match(source, new RegExp(label));
  assert.match(source, /learningActive \? "learning-active"/);
  assert.match(source, /className="event-progress-compact"/);
  assert.doesNotMatch(source, /className="sr-only" aria-live="polite"/);
  assert.match(source, /먼저 이것만 기억해요/);
  assert.match(source, /3~4학년 기초 활동/);
});

test("elementary CSS keeps responsive progress, details, and safe area contracts", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  for (const selector of [".learning-active .app-header", ".event-progress-compact", ".concept-more", "env(safe-area-inset-bottom)"]) assert.match(css, new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("reviewed student copy removes remaining hard terms and offers recovery", () => {
  for (const label of ["앞뒤 내용 탐험 활동", "활동 방법", "알 수 없을 때는 억지로 고르지 않아요.", "이 문제에서 분명하게 전할 뜻을 확인했어요.", "문제를 불러오지 못했어요. 처음으로 돌아가 다시 시작해 주세요.", "처음으로 돌아가기", "지금 고른 내용이 모두 지워져요."]) assert.match(source, new RegExp(label));
  assert.doesNotMatch(source, /이 사건에서/);
});

test("evidence card shows its student label only once", () => {
  assert.doesNotMatch(source, /studentCopy\.evidenceLabel\}: \{item\.label\}/);
  assert.match(source, /<strong>\{item\.label\}<\/strong>/);
});

test("every step change clears local repair confirmation and warning", () => {
  assert.match(source, /const setStep = \(step: typeof state\.step\) => \{ setInlineError\(null\); setIntentConfirmed\(false\); setRepairNotice\(null\); dispatch\(\{ type: "GO", step \}\); \};/);
});

test("direct speech speaker label has a visible separator", () => {
  assert.match(source, /<small>\{turn\.speaker\}: <\/small>/);
});


test("omission guidance and completion takeaway explain the learning move", () => {
  assert.match(source, /targetKind === "omission"/);
  assert.match(source, /빠진 내용을 찾아요/);
  assert.match(source, /이 문장과 맞는 선택/);
  assert.match(source, /learning-takeaway/);
  assert.match(source, /feedbackRecovery/);
  assert.match(source, /앞뒤 내용을 살펴보면 가리키는 말의 뜻을 더 정확하게 알 수 있어요/);
});
