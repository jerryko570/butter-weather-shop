# 43. 타이핑 함정 체크리스트 (최종본) — 치기 전/올리기 전 셀프채점용

> 한 줄: **백지 타이핑 후 "올리기 전"에 이 7개로 셀프채점.** 구조는 이미 수렴했고(졸업), 남은 건 미세 함정뿐 → 체크리스트로 관리하며 반복 중 자연 소멸시킨다. 치기 전에 손에 쥐고, 친 뒤 한 줄씩 훑고, VS Code **빨간 밑줄 hover**로 2차 확인.
> 왜 이 함정들인가(생성흐름) [[35-creation-flow-full-promise-json-client-server]] · route 왕복 [[38-route-handler-flow-nextresponse-vs-resok-roundtrip]] · 빨간밑줄 hover 셀프채점 [[40-console-log-debugging]] · 성장추적 [docs/study/GROWTH.md]

---

## 📋 체크리스트 7 (프린트해서 옆에 두기)

```
□ 1. 응답은 전부 NextResponse.json(본문, {status})
     → 인자 '순서': 본문(error/purchase) 먼저, {status} 나중!

□ 2. { } 는 '묶을 때만'
     → 넣기: fetch 2번째 인자 { method, headers, body } · useMutation({ mutationFn })
     → 빼기: return NextResponse.json(...)  ← { } 씌우지 말 것

□ 3. await — Promise 앞에
     → request.json() · res.json() · createClient()

□ 4. () — 함수는 호출해야 실행
     → crypto.randomUUID() · createClient()  (괄호 빠지면 "요리법"만 쥠)

□ 5. 상태코드
     → 검증실패 400 · 성공(생성) 201 · 서버사고 500
     → (401=로그인안됨 / 501=구현안됨 — 헷갈리지 말 것)

□ 6. ?? vs ?
     → "있으면 그거, 없으면 기본값" = ??  (nullish)
     → 삼항 ? 는 반드시 : 뒷부분이 있어야 함

□ 7. 단복수 · 오타
     → .from('purchases') 복수 s
     → buyer_address · CreatePurchaseInput · product_id  철자/언더스코어
```

---

## 🧠 각 함정 "왜" 한 줄 (까먹을 때)

| # | 왜 틀리나 | 핵심 |
| --- | --- | --- |
| 1 | `NextResponse.json(본문, 옵션)` 순서 역전 | 본문 먼저, status 나중 |
| 2 | `{}`를 거꾸로 — 묶을 데선 빼고, 값에는 넣음 | `{}` = 여러 개를 객체로 묶을 때만 |
| 3 | async가 준 "약속 쪽지"를 await 안 하고 씀 | Promise면 await → 진짜 값 |
| 4 | 함수 이름만 쓰고 `()` 안 붙임 | `()` = 실행. 없으면 함수 자체(요리법) |
| 5 | 상황별 코드 혼동 | 400검증 / 201생성 / 500서버 |
| 6 | `?`(삼항)과 `??`(nullish) 혼동 | 기본값 fallback = `??` |
| 7 | 단수·철자 미끄러짐 | DB 테이블명·타입명 정확히 |

---

## 🔁 쓰는 법 (습관 루틴)

1. **치기 전:** 이 7개를 눈으로 1회 훑고 시작
2. **친 후:** 위→아래로 코드 읽으며 7개 체크
3. **올리기 전:** VS Code 🔴빨간 밑줄 전부 hover로 메시지 읽기 (1·2·3·5·7 상당수 여기서 잡힘)
4. 통과하면 제출 → 코치 교정 횟수가 0에 수렴하는 순간 = "빨라진" 지점

---

## 한 줄 정리 모음

1. **구조는 졸업, 남은 건 미세 함정** → 무한반복 대신 체크리스트로 관리.
2. 7개 핵심: ①응답순서 ②`{}`묶을때만 ③await ④`()`호출 ⑤상태코드 ⑥`??` ⑦단복수.
3. 루틴: 치기 전 훑기 → 친 후 체크 → 올리기 전 hover. 교정 0 수렴 = 속도 붙은 신호.
4. 이거 넘으면 다음 성장축은 ②타이핑이 아니라 ③**넓이**(새 패턴 얕게).
