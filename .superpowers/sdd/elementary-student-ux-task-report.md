# 초등학생 사용자 UX 개선 작업 보고서

## 변경 내용

- `lib/student-copy.ts`에 학생용 상태·피드백·오류 문구와 상황표 라벨 변환을 모았습니다.
- 반환 마커 사건의 빈자리 설명, 반복 선택의 뜻 보존, 추가 설명을 승인 문구로 바꿨습니다.
- 5단계 활동 이름, 쉬운 화면 용어, 이전 이동, 활동 나가기 확인 대화상자, 결과 화면 표현을 반영했습니다.
- 연습 안내와 활동 고르기를 단순화하고, 모바일 압축 진행표와 접근 가능한 데스크톱 진행표를 추가했습니다.
- 업데이트 내역 최상단에 2026-07-18 개선 기록을 추가했습니다.

## RED

먼저 다음 명령을 실행했습니다.

```sh
npm run test:domain && node --test tests/ui-contract.test.mjs
```

초기 결과는 `ERR_MODULE_NOT_FOUND: .test-dist/lib/student-copy.js`였고, 학생용 문구 모듈을 추가한 뒤에는 UI 계약 두 건이 실패했습니다. 실패 내용은 학생용 이전 이동/모바일 진행표 문구와 관련 CSS 선택자가 아직 없다는 것이었습니다.

## GREEN

구현 후 다음 명령을 모두 통과했습니다.

```text
npm run lint                         PASS
npm run typecheck                    PASS
npm run validate                     PASS (콘텐츠 검증 완료: 11개 사건)
npm run test:domain                  PASS (13/13)
node --test tests/ui-contract.test.mjs PASS (9/9)
npm run build                        PASS
```

`app/ControlRoom.tsx` 148줄, `lib/student-copy.ts` 31줄, `lib/learning-flow.ts` 28줄로 모두 500줄 미만입니다.

## 자체 검토

- 데이터 계약은 11문제를 그대로 사용하며, 상태 값·리듀서·개인정보/저장소/외부 API 동작을 추가하지 않았습니다.
- 대화상자의 포커스 이동·Tab 가두기·Escape·배경 스크롤 잠금을 유지했습니다.
- 모바일에서는 진행표를 시각적으로 압축하고, 데스크톱 `ol`은 접근 가능한 구조로 유지했습니다.
- 44px 버튼, 안전 영역 패딩, 줄이기 동작, 강제 색상 및 키보드 초점 규칙을 유지했습니다.

## 우려 사항

- 요청 범위에 따라 로컬 개발 서버나 브라우저를 열어 수동 화면 검수는 하지 않았습니다. 정적 계약·타입·빌드 검증은 모두 통과했습니다.
- 현재 작업 폴더는 Git 저장소로 인식되지 않아 변경 파일의 Git diff/status는 확인할 수 없었습니다. 커밋·푸시·배포는 수행하지 않았습니다.

## Fix RED (리뷰 반영 전)

리뷰 지적을 먼저 테스트에 추가·수정한 뒤 다음 실패를 확인했습니다.

```text
npm run test:domain                         exit 1
  - 반환 마커 빠진말 label이 "목적어 자리..."로 남아 있음
  - 후보 미선택 오류가 "가능한 대상/문맥" 표현으로 남아 있음
  - 두 빠진말 label에 "빈자리"가 없음
node --test tests/ui-contract.test.mjs      exit 1
  - 시작 제목, 안내 문구, 복구 버튼과 쉬운 reset 문구가 아직 없음
npm test                                    exit 1
  - 학생용 시작 설명으로 바뀐 렌더링 결과와 기존 HTML 계약 기대값이 불일치
```

## Fix GREEN (리뷰 반영 후)

- 후보 미선택 오류를 `가리킬 수 있는 것이나 ‘앞뒤 내용만으로 알 수 없음’을 먼저 골라요.`로 바꾸고, 모든 근거 label을 `이유가 되는 문장`으로 통일했습니다.
- 두 빠진말 문제의 학생용 빈자리 문구와 로봇 발표 대상 설명을 승인 문구로 맞췄습니다.
- 개념 안내의 세 번째 규칙, 접힌 생략 안내, 시작/진행 중 도움말, 쉬운 reset 문구, 불러오기 실패 복구 버튼을 반영했습니다.
- 남아 있던 학생 화면의 `사건`, `문맥`, `앞 문맥` 표현을 승인 범위의 `문제`, `앞뒤 내용` 표현으로 바꿨습니다.

각 최종 명령의 결과는 다음과 같습니다.

```text
npm run test:domain  exit 0  (13/13 통과)
npm test             exit 0  (도메인 13/13, 렌더/UI 계약 11/11 통과)
npm run lint         exit 0
npm run typecheck    exit 0
npm run validate     exit 0  (콘텐츠 검증 완료: 11개 사건)
```

## Fix 2 RED (두 번째 재검토 반영 전)

승인 문구와 화면·메타데이터 계약을 먼저 변경해 다음 실패를 확인했습니다.

```text
npm run test:domain                         exit 1
  - 후보 미선택 오류가 새 승인 문구와 다름
  - 학생이 여는 업데이트 내역에 사건·문맥·근거·항로·여러 가능성이 남아 있음
node --test tests/ui-contract.test.mjs      exit 1
  - 근거 카드가 "이유가 되는 문장: 이유가 되는 문장"으로 중복 표기됨
```

## Fix 2 GREEN (두 번째 재검토 반영 후)

- 후보 미선택 오류를 `가리킬 수 있는 것을 먼저 골라요. 알 수 없으면 마지막 선택지를 골라요.`로 정확히 맞췄습니다.
- 근거 카드에는 콘텐츠 label을 한 번만 표시하도록 했습니다.
- 업데이트 내역과 브라우저 제목·설명을 `앞뒤 내용` 중심의 쉬운 말로 통일했고, 렌더링 HTML 계약도 갱신했습니다.

```text
npm run test:domain  exit 0  (14/14 통과)
npm test             exit 0  (도메인 14/14, 렌더/UI 계약 12/12 통과)
npm run lint         exit 0
npm run typecheck    exit 0
npm run validate     exit 0  (콘텐츠 검증 완료: 11개 사건)
npm run build        exit 0
```

## Browser Dogfood Fix 2 RED

화자 표시와 참조 문제 목표 설명을 먼저 회귀 테스트로 고정했습니다.

```text
npm run test:domain                    exit 1
  - 기초 참조 문제 targetDescription에 target 문자열이 남아 있음
node --test tests/ui-contract.test.mjs exit 1
  - 직접 발화 speaker label에 화면 구분자 없음
```

## Browser Dogfood Fix 2 GREEN

- 직접 발화 화자 표기를 `민지: `처럼 콜론과 공백으로 구분했습니다.
- `이것`, `그곳`을 반복하던 두 기초 문제의 목표 설명을 대상 이름 없는 쉬운 문구로 바꿨습니다.
- 모든 참조 문제의 목표 설명이 target 문자열을 그대로 반복하지 않는지 회귀 테스트로 확인했습니다.

```text
npm run test:domain  exit 0  (15/15 통과)
npm test             exit 0  (도메인 15/15, 렌더/UI 계약 14/14 통과)
npm run lint         exit 0
npm run typecheck    exit 0
npm run validate     exit 0  (콘텐츠 검증 완료: 11개 사건)
npm run build        exit 0
```

## Quality Fix RED (단계 이동 로컬 상태)

`tests/ui-contract.test.mjs`에 단계 이동 함수가 dispatch 전에 `setIntentConfirmed(false)`와 `setRepairNotice(null)`을 호출하는 계약을 추가했습니다.

```text
node --test tests/ui-contract.test.mjs  exit 1
  - every step change clears local repair confirmation and warning
  - 기존 setStep은 inline error만 지우고 두 로컬 상태를 유지함
```

## Quality Fix GREEN (단계 이동 로컬 상태)

`setStep`이 모든 단계 이동에서 inline error와 함께 뜻 확인 체크 및 고치기 경고를 먼저 초기화하도록 수정했습니다. `resetEventView`의 초기화는 그대로 유지해 명시적 reset 경로도 보존했습니다.

```text
npm test             exit 0  (도메인 14/14, 렌더/UI 계약 13/13 통과)
npm run lint         exit 0
npm run typecheck    exit 0
npm run validate     exit 0  (콘텐츠 검증 완료: 11개 사건)
npm run build        exit 0
```

### 브라우저 검증 항목 (root 실행)

후보 → 까닭 → 뜻 → 뜻 확인 → `repair-intent`에서 체크 → `뜻 판단으로 돌아가기` → 다시 `repair-intent` 순서로 이동했을 때, 뜻 확인 체크가 해제되어 있는지 확인합니다. 이전 고치기 경고도 함께 남아 있지 않아야 합니다.

## Browser Dogfood Fix RED

실사용에서 발견한 중복 표기를 먼저 도메인 회귀 테스트로 고정했습니다.

```text
npm run test:domain  exit 1
  - 인용문을 포함한 서술 문장에 speaker가 남아 "선생님선생님이..."가 될 수 있음
  - 안내 문제 targetDescription이 badge/target과 같은 말을 반복함
```

## Browser Dogfood Fix GREEN

- 문장이 인용부호로 시작하는 직접 발화에만 speaker를 붙여, 서술 문장 속 인용문에는 화자 이름이 중복되지 않게 했습니다.
- 안내 문제 설명을 `앞뒤 내용에서 무엇을 가리키는지 살펴봐요.`로 바꿨습니다.
- 직접 인용의 speaker 유지와 서술 인용문 speaker 제거를 모두 회귀 테스트로 확인했습니다.

```text
npm run test:domain  exit 0  (15/15 통과)
npm test             exit 0  (도메인 15/15, 렌더/UI 계약 13/13 통과)
npm run lint         exit 0
npm run typecheck    exit 0
npm run validate     exit 0  (콘텐츠 검증 완료: 11개 사건)
npm run build        exit 0
```
