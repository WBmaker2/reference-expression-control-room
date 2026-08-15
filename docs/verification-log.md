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
