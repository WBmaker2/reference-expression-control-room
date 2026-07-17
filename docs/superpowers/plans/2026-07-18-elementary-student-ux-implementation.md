# 초등학생 문구·활동 흐름 개선 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 3~4학년 학생이 교사 도움 없이 쉬운 문구와 일관된 이전·다음 버튼으로 11개 문제의 학습 흐름을 완주하도록 개선합니다.

**Architecture:** 학생용 공통 문구와 상황표 이름을 순수 모듈로 분리하고, 기존 reducer와 `single`·`multiple`·`unresolved` 판정 구조는 유지합니다. `ControlRoom`은 공통 문구를 사용해 헤더·개념 안내·단계 이동·결과 화면을 구성하고, CSS는 모바일에서만 헤더와 진행표를 압축합니다.

**Tech Stack:** React 19, TypeScript 5.9, Vinext/Vite, CSS, Node `node:test`

## Global Constraints

- 기준 사용자는 교사 도움 없이 사용하는 초등 3~4학년입니다.
- 5~6학년 도전 활동의 `여러 뜻·정보 부족·생략` 개념 깊이는 유지합니다.
- 기본 5개, 도전 5개, 안내 1개의 총 11개 문제를 유지합니다.
- 점수, 순위, 자유 입력, 개인정보, 영구 저장, 외부 API를 추가하지 않습니다.
- 학생 화면은 쉬운 말을 쓰고 교사용 안내와 검수 문서에는 교육과정 용어를 유지합니다.
- 네이티브 `alert`를 사용하지 않습니다.
- 모든 터치 목표는 44px 이상으로 유지합니다.
- 모든 코드 파일은 500줄 미만으로 유지합니다.
- 앱 `업데이트 내역` 맨 앞에 `2026-07-18 · 초등학생 문구와 활동 흐름 개선`을 추가합니다.
- 이 작업공간은 Git 저장소가 아니므로 각 작업의 커밋 단계는 변경 파일·검증 결과 기록으로 대체합니다.

---

## 파일 구조

- Create `lib/student-copy.ts`: 학생용 상태 문구, 피드백, 상황표 이름, 공통 버튼·오류 문구.
- Modify `lib/content.ts`: 빠진 말 설명과 자연스러운 생략 수정 선택지의 의미 보존 판정.
- Modify `lib/learning-flow.ts`: 학생용 5단계 이름과 쉬운 검증 문구 사용.
- Modify `app/ControlRoom.tsx`: 쉬운 문구, 짧은 개념 안내, 활동 중 헤더, 이전 버튼, 활동 나가기, 결과 문구, 중복 알림 제거.
- Modify `app/globals.css`: 모바일 압축 헤더·진행표, `details`, 양방향 행동 바.
- Modify `lib/update-history.ts`: 2026-07-18 개선 내역.
- Modify `tests/domain.test.mjs`: 학생 문구 모듈과 자연스러운 생략 회귀 테스트.
- Modify `tests/ui-contract.test.mjs`: 이전 버튼, 구체적인 CTA, 활동 나가기, 중복 `aria-live` 제거, 모바일 진행표 계약.
- Modify `.gstack/design-reports/2026-07-18-student-dogfood/student-dogfood-audit.md`: 구현 상태와 전후 검증 결과.

---

### Task 1: 학생용 언어 모듈과 학습 판정 바로잡기

**Files:**
- Create: `lib/student-copy.ts`
- Modify: `lib/content.ts`
- Modify: `lib/learning-flow.ts`
- Test: `tests/domain.test.mjs`

**Interfaces:**
- Produces: `studentStatusLabels`, `studentFeedbackText`, `studentCopy`, `labelSituationKey(key: string): string`.
- Consumes: `Status` from `lib/domain.ts`.
- Later tasks import these exact exports from `@/lib/student-copy` or compiled `../.test-dist/lib/student-copy.js`.

- [x] **Step 1: Write failing student-copy and natural-omission tests**

Add to `tests/domain.test.mjs`:

```js
const studentCopy = await import("../.test-dist/lib/student-copy.js");

test("student-facing labels replace abstract classroom terminology", () => {
  assert.equal(studentCopy.labelSituationKey("화자"), "말한 사람");
  assert.equal(studentCopy.labelSituationKey("청자"), "듣는 사람");
  assert.equal(studentCopy.labelSituationKey("함께 본 대상"), "함께 보고 있던 것");
  assert.equal(studentCopy.studentStatusLabels.single, "한 가지 뜻으로 읽혀요");
  assert.equal(studentCopy.studentStatusLabels.multiple, "두 가지 이상으로 읽혀요");
  assert.equal(studentCopy.studentStatusLabels.unresolved, "앞뒤 내용만으로는 알 수 없어요");
});

test("explicitly repeating the omitted marker preserves the intended meaning", () => {
  const event = content.events.find((item) => item.id === "returned-marker");
  const repeated = event.repairs.find((item) => item.id === "repeat-marker");
  assert.equal(repeated.preservesIntent, true);
  assert.equal(repeated.addedInfo, "사인펜을 다시 써도 뜻은 같아요.");
  assert.equal(event.targetDescription, "사인펜을 넣을 빈자리예요.");
});
```

- [x] **Step 2: Run the focused tests and verify RED**

Run: `npm run test:domain`

Expected: FAIL because `lib/student-copy.ts` does not exist and `repeat-marker.preservesIntent` is currently `false`.

- [x] **Step 3: Implement the student copy module**

Create `lib/student-copy.ts`:

```ts
import type { Status } from "./domain.js";

export const studentStatusLabels: Record<Status, string> = {
  single: "한 가지 뜻으로 읽혀요",
  multiple: "두 가지 이상으로 읽혀요",
  unresolved: "앞뒤 내용만으로는 알 수 없어요",
};

export const studentFeedbackText = {
  correct: "앞뒤 내용과 내가 고른 답이 잘 맞아요.",
  "partial-candidates": "가리킬 수 있는 것이 더 있는지 살펴봐요.",
  "unnecessary-candidate": "앞뒤 내용과 이어지지 않는 것을 빼 봐요.",
  "missing-evidence": "그렇게 생각한 까닭을 하나 골라요.",
  "wrong-status": "한 가지, 두 가지 이상, 알 수 없음 중에서 다시 골라 봐요.",
  "insufficient-information": "맞아요. 앞뒤 내용이 없어서 지금은 누구와 어디인지 알 수 없어요.",
} as const;

export const studentCopy = {
  contextRecall: "앞뒤 내용 다시 보기",
  noContextCandidate: "앞뒤 내용만으로 알 수 없음",
  candidatePrompt: "가리킬 수 있는 것을 모두 골라요. 여러 개일 수도 있어요.",
  evidencePrompt: "그렇게 생각한 까닭을 골라요.",
  evidenceCard: "이유가 되는 문장",
  candidateError: "가리킬 수 있는 것을 먼저 골라요. 알 수 없으면 마지막 선택지를 골라요.",
  evidenceError: "그렇게 생각한 까닭을 하나 골라요.",
  statusError: "몇 가지 뜻으로 읽히는지 골라요.",
} as const;

const situationLabels: Record<string, string> = {
  화자: "말한 사람",
  청자: "듣는 사람",
  "함께 본 대상": "함께 보고 있던 것",
};

export function labelSituationKey(key: string) {
  return situationLabels[key] ?? key;
}
```

- [x] **Step 4: Correct content descriptions and omission semantics**

In `lib/content.ts`:

```ts
const omissionSlots = {
  "returned-marker": { slotText: "[무엇이 빠져 있어요]", label: "사인펜을 넣을 빈자리예요." },
  "robot-demo-subject": { slotText: "[누가 빠져 있어요]", label: "서연이나 도윤을 넣을 빈자리예요." },
};
```

Change `returned-marker.targetDescription` to `사인펜을 넣을 빈자리예요.` and its repeat repair to:

```ts
choice(
  "repeat-marker",
  "insert",
  "사인펜을 다시 쓰기",
  "민수는 사인펜을 잠시 쓰고 보관함에 넣었어요.",
  "사인펜을 다시 써도 뜻은 같아요.",
  true,
)
```

Change the `keep` helper call for this event to use the event-specific explanation `앞뒤 내용을 보면 사인펜 이야기라는 것을 알 수 있어요.` by extending `keep(sentence, addedInfo = "앞뒤 내용을 보면 뜻이 통해요.")`.

- [x] **Step 5: Use easy progress and validation labels**

In `lib/learning-flow.ts`, import `studentCopy` and replace labels/messages:

```ts
export const eventRail = [
  { number: 1, label: "앞뒤 읽기", steps: ["context-reading"] },
  { number: 2, label: "가리킬 것", steps: ["referent-selection"] },
  { number: 3, label: "까닭 찾기", steps: ["evidence-selection"] },
  { number: 4, label: "뜻 고르기", steps: ["interpretation-selection", "interpretation-feedback"] },
  { number: 5, label: "문장 고치기", steps: ["repair-intent", "repair-selection", "before-after-review"] },
] as const;

export function validationMessageFor(input: ValidationInput) {
  if (input.stage === "candidates" && input.candidates.length === 0) return studentCopy.candidateError;
  if (input.stage === "evidence" && input.expectedStatus !== "unresolved" && input.evidences.length === 0) return studentCopy.evidenceError;
  if (input.stage === "interpretation" && !input.status) return studentCopy.statusError;
  return null;
}
```

- [x] **Step 6: Verify Task 1 GREEN**

Run: `npm run test:domain`

Expected: all domain tests PASS, including the two new tests.

- [x] **Step 7: Record the Task 1 checkpoint**

Record changed files and `npm run test:domain` output in the implementation report. Git commit is skipped because the workspace has no `.git` repository.

---

### Task 2: 쉬운 학생 흐름, 이전 버튼, 활동 나가기 구현

**Files:**
- Modify: `app/ControlRoom.tsx`
- Modify: `tests/ui-contract.test.mjs`

**Interfaces:**
- Consumes: `studentStatusLabels`, `studentFeedbackText`, `studentCopy`, `labelSituationKey` from Task 1.
- Produces: `.learning-active`, `.event-progress-compact`, `.concept-more`, leave dialog, and exact button labels used by Task 3 CSS and QA.

- [x] **Step 1: Write failing UI contract tests**

Add to `tests/ui-contract.test.mjs`:

```js
test("student flow has specific back and next actions", () => {
  for (const label of [
    "앞뒤 내용 다시 보기",
    "가리킬 것 다시 고르기",
    "까닭 다시 고르기",
    "대상부터 다시 고르기",
    "뜻 판단으로 돌아가기",
    "뜻 다시 보기",
    "고칠 문장 다시 고르기",
    "문장 고치러 가기",
    "확인한 문장 보기",
  ]) assert.match(source, new RegExp(label));
});

test("active learning uses a compact header and leave confirmation", () => {
  assert.match(source, /learning-active/);
  assert.match(source, /활동 나가기/);
  assert.match(source, /지금 고른 내용은 사라져요\. 활동 고르기로 갈까요\?/);
  assert.match(source, /event-progress-compact/);
});

test("screen reader title is announced once through focused heading", () => {
  assert.doesNotMatch(source, /className="sr-only" aria-live="polite"/);
  assert.match(source, /id="step-title" tabIndex=\{-1\}/);
});

test("concept and route screens use elementary-friendly labels", () => {
  assert.match(source, /먼저 이것만 기억해요/);
  assert.match(source, /연습 문제 해보기/);
  assert.match(source, /활동 바로 고르기/);
  assert.match(source, /3~4학년 기초 활동/);
  assert.match(source, /5~6학년 도전 활동/);
  assert.doesNotMatch(source, />학습 항로 고르기</);
});
```

- [x] **Step 2: Run UI contracts and verify RED**

Run: `npm test`

Expected: FAIL because the new labels, leave dialog, compact progress class, and back buttons are missing.

- [x] **Step 3: Import student copy and simplify shared components**

At the top of `app/ControlRoom.tsx`:

```ts
import { labelSituationKey, studentCopy, studentFeedbackText, studentStatusLabels } from "@/lib/student-copy";
```

Update `Situation` so `dt` renders `labelSituationKey(key)`. Update `ContextRecall` to render `studentCopy.contextRecall`. Remove local `statusLabels` and `feedbackText` constants.

Update `EventRail` so the existing full `<ol className="event-rail">` remains in the accessibility tree and a sibling `<p className="event-progress-compact" aria-hidden="true">` shows five dots plus `{current.number}/5 {current.label}` on small screens.

- [x] **Step 4: Implement active header and leave dialog**

Derive `const learningActive = Boolean(current);` and use `className={`room ${learningActive ? "learning-active" : ""}`}`.

When `learningActive` is true, the header nav renders only `도움말` and `활동 나가기`. Add `leave` to `DialogKind` and render:

```tsx
{dialog === "leave" && <Dialog title="활동을 나갈까요?" onClose={closeDialog}>
  <p>지금 고른 내용은 사라져요. 활동 고르기로 갈까요?</p>
  <div className="actions">
    <button onClick={closeDialog}>계속하기</button>
    <button className="primary" onClick={leaveActivity}>활동 고르기로</button>
  </div>
</Dialog>}
```

`leaveActivity` closes the dialog, clears event view state, resets index/tutorial mode, dispatches `RESET`, then dispatches `GO` with `route-select`.

Render the reset note only when `state.step === "start"`. Remove the hidden `aria-live` title paragraph and retain focused `#step-title`.

- [x] **Step 5: Simplify concept, route, prompts, and result copy**

Implement the approved exact labels from the design spec:

- `먼저 이것만 기억해요`
- three visible concept rules
- `<details className="concept-more"><summary>조금 더 알아보기</summary>…</details>`
- `연습 문제 해보기`, `활동 바로 고르기`
- `활동 고르기`, `3~4학년 기초 활동`, `5~6학년 도전 활동`, `문제 5개`
- `앞뒤 내용 다시 보기`, `이유가 되는 문장`, and the three student status labels
- `어떤 뜻으로 말했나요?`, `처음 문장`, `고칠 문장을 골라요`
- dynamic `확인한 문장` for keep repairs and `고친 문장` otherwise
- tutorial last button `연습 끝내기`, regular last button `다음 문제`
- summary order `내가 고른 것 · 까닭 · 뜻 · 확인한 문장`

- [x] **Step 6: Add all backward actions**

Add secondary buttons with exact destinations:

```tsx
// interpretation-selection
<button onClick={() => setStep("evidence-selection")}>까닭 다시 고르기</button>

// interpretation-feedback
<button onClick={() => setStep("referent-selection")}>대상부터 다시 고르기</button>

// repair-intent
<button onClick={() => setStep("interpretation-selection")}>뜻 판단으로 돌아가기</button>

// repair-selection
<button onClick={() => setStep("repair-intent")}>뜻 다시 보기</button>

// before-after-review
<button onClick={() => setStep("repair-selection")}>고칠 문장 다시 고르기</button>
```

Keep the existing candidate→context and evidence→candidate back paths but rename their labels to the approved student copy.

- [x] **Step 7: Verify Task 2 GREEN**

Run: `npm test`

Expected: all domain, rendered HTML, and UI contract tests PASS.

- [x] **Step 8: Record the Task 2 checkpoint**

Record changed files and test counts in the implementation report. Git commit is skipped because the workspace has no `.git` repository.

---

### Task 3: 모바일 밀도, 업데이트 기록, 최종 실사용 검증

**Files:**
- Modify: `app/globals.css`
- Modify: `lib/update-history.ts`
- Modify: `.gstack/design-reports/2026-07-18-student-dogfood/student-dogfood-audit.md`
- Create: `.gstack/design-reports/2026-07-18-student-dogfood/screenshots/*-after.png`

**Interfaces:**
- Consumes: `.learning-active`, `.event-progress-compact`, `.event-rail`, `.concept-more`, `.event-actions` from Task 2.
- Produces: verified 375px and 1280px layouts and dated implementation evidence.

- [x] **Step 1: Add a failing CSS/UI contract for responsive hooks**

Extend `tests/ui-contract.test.mjs` to read `app/globals.css` as `styles` and add:

```js
test("mobile learning layout has compact header and progress styles", () => {
  assert.match(styles, /\.learning-active \.app-header/);
  assert.match(styles, /\.event-progress-compact/);
  assert.match(styles, /\.concept-more/);
  assert.match(styles, /env\(safe-area-inset-bottom\)/);
});
```

- [x] **Step 2: Run the responsive contract and verify RED**

Run: `node --test tests/ui-contract.test.mjs`

Expected: FAIL because the new CSS selectors are missing.

- [x] **Step 3: Implement desktop and mobile styles**

In `app/globals.css`:

```css
.event-progress-compact { display:none; }
.concept-more { margin:1rem 0; border:1px solid var(--line); border-radius:14px; background:#f5fbfa; }
.concept-more summary { min-height:44px; padding:.75rem 1rem; cursor:pointer; font-weight:800; }
.concept-more > div { padding:0 1rem 1rem; }

@media (max-width:640px) {
  .learning-active .app-header { display:flex; align-items:center; gap:.6rem; padding:.45rem .25rem; }
  .learning-active .app-header .eyebrow,
  .learning-active .app-header div > p:last-child { display:none; }
  .learning-active .app-header h1 { font-size:1.35rem; }
  .learning-active .app-header nav { margin:0 0 0 auto; }
  .event-progress-compact { display:flex; align-items:center; justify-content:space-between; gap:.75rem; margin:.65rem 0; }
  .event-progress-compact span { display:flex; gap:.3rem; }
  .event-progress-compact i { width:.7rem; height:.7rem; border-radius:50%; background:#d9ecea; }
  .event-progress-compact i.done { background:var(--navy); }
  .event-rail { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }
  .event-actions { scroll-margin-bottom:7rem; }
}
```

Preserve the existing sticky action bar, safe-area padding, reduced-motion, forced-colors, and interactive `focus-visible` rules.

- [x] **Step 4: Add the dated update history entry**

Insert first in `lib/update-history.ts`:

```ts
{
  date: "2026-07-18",
  title: "초등학생 문구와 활동 흐름 개선",
  detail: "어려운 학습 용어를 쉬운 말로 바꾸고, 이전 버튼·모바일 진행표·활동 나가기와 자연스러운 생략 판정을 개선했습니다.",
},
```

- [x] **Step 5: Run fresh automated verification**

Run in order:

```bash
npm run lint
npm run typecheck
npm run validate
npm test
npm run build
```

Expected: every command exits `0`; content validation reports 11 events; all tests pass.

- [x] **Step 6: Run 375px mobile browser dogfooding**

Using the project-specific local URL, complete:

`시작 → 연습 문제 → 가리킬 것 → 까닭 → 뜻 → 뜻 확인 → 문장 선택 → 마지막 확인 → 연습 끝내기`

Verify:

- no horizontal scroll
- no interactive target below 44px
- compact header and `3/5 까닭 찾기`
- every previous button returns to the expected step
- leave dialog cancels safely and then exits to activity selection
- no console errors

Save screenshots with `-after` suffix and visually inspect each file.

- [x] **Step 7: Run representative content checks**

- Basic: complete `돌려준 사인펜`; verify both keep and explicit `사인펜을` repairs are accepted.
- Extended: complete one `multiple` or `unresolved` problem; verify the easy labels do not remove the deeper concept.
- Desktop 1280px: verify the full five-step rail remains visible and the active header actions are usable.

- [x] **Step 8: Update the audit report**

Append implementation status, before/after screenshot links, automated test counts, viewport metrics, and remaining concerns to `.gstack/design-reports/2026-07-18-student-dogfood/student-dogfood-audit.md`.

- [x] **Step 9: Record the Task 3 checkpoint**

Record all verification evidence and note that Git commit/push/deploy were not performed because the workspace is not a Git repository and deployment is outside scope.

---

## Final Review Gate

- [x] Spec reviewer confirms every approved requirement is implemented and no scoring/storage/new-content scope was added.
- [x] Code-quality reviewer confirms React state transitions, dialog cleanup, mobile CSS, accessibility, and tests have no Critical or Important issues.
- [x] Re-run every failed review check after fixes.
- [x] Report the local URL and link the design, implementation plan, audit report, and final screenshots.
