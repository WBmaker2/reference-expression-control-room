# 검증 기록

## 2026-07-17 최종 결과

- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm run validate:content`: PASS (11개 사건)
- `npm test`: PASS (domain 8개 + rendered/UI 5개)
- `npm run build`: PASS
- `curl -I http://localhost:3000/`: HTTP 200

이번 요청에서는 브라우저 수동 점검을 실행하지 않았습니다. 다음 항목은 남은 확인입니다.

- 320px 너비와 200% 확대 화면
- 키보드 완주와 대화상자 초점 이동
- reduced-motion 및 forced-colors
- E2E 및 axe 접근성 검사

## 검증 명령

- `npm run typecheck`: 앱과 콘텐츠 타입 검사
- `npm run validate:content`: 11개 사건의 참조와 상태별 불변조건 검사
- `npm test`: 도메인 테스트와 서버 렌더링 핵심 문구 검사
- `npm run build`: 정적 배포용 빌드 확인

브라우저 수동 점검은 320px 너비, 200% 확대, 키보드 탭·Escape, reduced-motion, forced-colors에서 진행합니다.

## 2026-08-15 초등학생 실사용 재점검 및 안내 개선

- 첫 화면에서 `활동 시작하기 → 개념 안내 → 연습 문제` 흐름을 다시 확인했습니다.
- 각 학습 단계에 `지금 할 일` 표지를 추가했습니다: 앞뒤 읽기, 가리킬 것 고르기, 까닭 고르기, 뜻 고르기, 문장 고치기.
- 도움말을 5단계 쉬운 문장 목록으로 바꾸고, 막힐 때 `앞뒤 내용 다시 보기`를 누를 수 있다는 회복 안내를 추가했습니다.
- `활동 시작하기`, 활동 선택, 단계별 다음 버튼에 `gi-pulse` 아우라 강조를 적용했습니다. `prefers-reduced-motion`에서는 애니메이션이 꺼집니다.
- 개발 서버에서 첫 화면을 브라우저 요청으로 확인했습니다: `curl http://localhost:3000/` HTTP 200, 제목·활동 시작 문구·업데이트 내역 포함.
- 작은 화면에서는 기존 모바일 진행표와 하단 고정 다음 영역을 유지하고, 안내 문장이 버튼과 함께 보이도록 했습니다.

검증 명령 결과:

- `npm run lint`: PASS
- `npm run typecheck`: PASS
- `npm run validate`: PASS (11개 사건)
- `npm run test:domain`: PASS (15/15)
- `node --test tests/ui-contract.test.mjs`: PASS (14/14)
- `npm test`: PASS (domain 15/15 + rendered/UI 14/14)
- `npm run build`: PASS (Vinext build complete)

최종 브라우저 재검증:

- Playwright CLI로 로컬 앱 `http://localhost:3014/`를 375×812와 1280×720에서 확인했습니다.
- `활동 시작하기 → 연습 문제 → 대상 → 까닭 → 뜻 → 문장 고치기 → 연습 끝내기`를 실제로 완주했습니다.
- 각 단계에서 `지금 할 일` 안내가 보이고, 핵심 다음 버튼의 실제 클래스가 `primary gi-pulse`인지 확인했습니다.
- 도움말을 열어 `앞뒤 읽기 → 가리킬 것 고르기 → 까닭 고르기 → 뜻 고르기 → 문장 고치기` 5단계가 쉬운 문장으로 표시되는지 확인했습니다.
- 브라우저 콘솔은 모바일·데스크톱 모두 오류 0, 경고 0이었습니다.

남은 범위:

- 실제 iPhone/Safari와 Android Chrome 물리 기기 검증은 아직 하지 않았습니다.
- 키보드 완주, 200% 확대, forced-colors는 기존 자동 계약과 CSS 대응까지만 확인했습니다.


## 2026-09-02 초등학생 학습자 관점 재점검 및 문구 개선

- 공개 기준선에서 320×800 화면의 기초 활동을 실제로 진행했습니다. 생략 문제인 `돌려준 사인펜`에서 기존 단계 안내가 빠진 자리를 가리키는 말처럼 설명하는 문제를 확인했습니다.
- 근거 카드의 `이어지는 것`은 `이 문장과 맞는 선택`으로, 연결 대상이 없을 때는 `이 문장만으로는 정하기 어려워요`로 바꿨습니다.
- `전하려던 뜻`, `이름 지우`처럼 추상적이거나 끊긴 표현을 `말하고 싶었던 뜻`, `지우라고 써서 누구인지 알 수 있어요`처럼 어린이 문장으로 바꿨습니다.
- 완료 요약에 `이번 활동에서 배운 점`을 추가해 앞뒤 내용을 살펴보는 핵심 방법을 한 문장으로 되짚게 했습니다.
- 단계별 안내와 주요 다음 버튼의 `gi-pulse`를 유지하고, `prefers-reduced-motion`에서 애니메이션이 꺼지는 기존 계약을 유지했습니다.
- 이미지 생성은 사용하지 않았습니다. 이 앱의 학습 목표가 문장·상황표 비교라서 이미지를 추가하면 핵심 과제보다 장식에 시선이 갈 수 있습니다.
- Canvas/WebGL 시뮬레이션은 필요하지 않아 DOM 기반 실제 흐름 검증으로 진행했습니다.

최종 확인 결과:

- npm run lint: PASS
- npm run typecheck: PASS
- npm run validate:content: PASS (11개 사건)
- npm run test:domain: PASS (15/15)
- node --test tests/ui-contract.test.mjs tests/rendered-html.test.mjs: PASS (15/15)
- npm test: PASS
- npm run build: PASS
- npm run build:pages: PASS

로컬 Playwright CLI에서 http://localhost:3016/를 확인했습니다.

- 320×800에서 scrollWidth = 320으로 가로 넘침이 없고, 시작·활동 선택 버튼의 실제 클래스가 primary gi-pulse였습니다.
- 첫 문제에서 문장을 천천히 읽어요, 가리키는 것을 골라요, 그렇게 생각한 까닭을 골라요 안내와 이 문장과 맞는 선택 문장이 실제로 보였습니다.
- 잘못된 대상을 고른 뒤 대상부터 다시 고르기가 primary gi-pulse로, 문장 고치러 가기가 보조 버튼으로 보였고, 전자를 누르면 대상 선택으로 돌아갔습니다.
- 무슨 뜻을 전하려고 했나요?, 뜻이 잘 보이는 문장을 골라요, 완전한 선택 이유 문장을 실제로 확인했습니다.
- 5단계 진행표와 모바일 진행 점은 활동 중 계속 보였습니다.

생략 문제의 최종 클릭 완주와 완료 요약 추가 캡처는 브라우저 안전장치가 동일 클릭 명령을 세 번 연속 차단해 재시도하지 않았습니다. 해당 분기와 이번 활동에서 배운 점은 UI 계약 테스트·정적 코드 검사로 확인했으며, 실제 학생 사용성 완료 증거로 과장하지 않습니다. 실제 iPhone/Android, 200% 확대, forced-colors, VoiceOver는 이번 범위에서 수행하지 않았습니다. VoiceOver는 프로젝트 규칙에 따라 제외했습니다.


## 2026-09-02 GitHub Pages 릴리스

- 코드 커밋 80a11383976610c971b9dfc773fbfe53d487f73c를 origin/main에 푸시했습니다.
- Actions 33572991599의 build와 deploy job이 모두 성공했습니다.
- 공개 주소 https://wbmaker2.github.io/reference-expression-control-room/에서 HTTP 200, 제목, 해시 JavaScript/CSS/favicon 자산을 확인했습니다.
- 공개 학습자 흐름 활동 시작하기 → 활동 바로 고르기 → 기초 활동 시작 → 첫 문제를 실제 브라우저에서 확인했습니다.
- 320×800, 375×812, 1280×900 모두 가로 넘침 없이 viewport와 scrollWidth가 일치했습니다.
- 공개 브라우저 콘솔은 오류 0, 경고 0이었습니다.
- Actions의 Node.js 20 지원 중단 표시는 실패가 아닌 유지보수 경고입니다.
