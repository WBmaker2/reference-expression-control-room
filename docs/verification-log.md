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
