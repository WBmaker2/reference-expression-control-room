# 지시어 관제실

초등 3~6학년이 문맥을 살펴 가리키는 말과 생략된 말의 대상을 찾는 정적 학습 웹앱입니다. 정답 경쟁 대신 한 가지, 여러 가지, 정보 부족이라는 해석 상태와 그 근거를 함께 살핍니다.

## 실행과 검증

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run validate:content
npm test
npm run build
```

`app/`은 화면, `lib/`은 사건 콘텐츠·학습 판정·상태 전환, `docs/`는 수업·검토 문서입니다. 브라우저 저장소, 입력칸, 외부 폰트·분석·이미지 요청을 사용하지 않습니다. 새로고침하면 활동은 초기화됩니다.

## GitHub Pages 배포

정적 학습 화면은 GitHub Pages에서 제공합니다.

배포 주소: https://wbmaker2.github.io/reference-expression-control-room/

```bash
npm run build:pages
```
