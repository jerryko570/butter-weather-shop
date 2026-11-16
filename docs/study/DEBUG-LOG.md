# 🐛 디버깅 스터디 로그 (Debugging Log)

> 매일 디버깅 미니 1개를 **실제 코드로 해보고** 여기 누적. "암기"가 아니라 "한 번 써봄"이 목표.
> 깊어진 주제는 번호 노트로 **승격**(예: [[40-console-log-debugging]]).
> 추적 대시보드는 [GROWTH.md] ⑥독립디버깅 축 참조. 최종 지향: **혼자 원인 추적·해결 + 이해한 디버깅 원리를 다른 버그에도 재사용.**

---

## 🔁 일일 커리큘럼 (로테이션 — 하루 1개)

> 🌐브라우저 디버깅 ↔ 📝VS Code(코드) 디버깅을 번갈아. 전날 약점에 맞춰 코치가 제안.

1. **Console** — 에러 메시지 끝까지 읽기 (대충 넘기지 말기)
2. **Network 탭** — 요청/응답·상태코드·payload 확인 (fetch가 뭘 보냈나)
3. **React DevTools (Components)** — props·state 들여다보기
4. **React DevTools (Profiler)** — 리렌더 측정 (왜 다시 그려지나)
5. **React Query DevTools** — 캐시·쿼리·mutation 상태
6. **이분 탐색** — 범위 반씩 좁히기 (어디서 터지나)
7. **console.log / breakpoint 전략** — 어디에 찍나
8. **"최근 바뀐 것부터 의심"** — git diff로 범위 좁히기
9. **에러 메시지 역추적** — "A인데 B 왔다" 읽는 법
10. **타입 에러 디버깅** — hover로 추론 확인

→ 돌면서 반복. 실제 코드에서 한 번씩 써보면 손에 붙음.

---

## 📒 실습 로그 (점진적 누적)

- **2026-11-03 · #10 타입에러 읽기(hover)** — route.ts에서 글자 지워 빨간 밑줄 → hover로 메시지 읽기 체험. 오늘 타이핑 버그(이름 `CreateInputPurchase`·괄호 `{{}}`·`?`)가 전부 squiggle로 잡히는 것 확인. 교훈: **채점 전 "빨간 밑줄 hover"로 셀프 채점**
- **2026-11-03 · #7 console.log 사용법** — 전용 노트 작성([[40-console-log-debugging]]). 핵심: 라벨 붙이기 / `{변수}` shorthand / ⭐**서버(route·service)=터미널 · 클라(usePurchase·page)=브라우저 콘솔** / 흐름추적 `console.log('① ', 값)` / 커밋 전 삭제
- **2026-11-04 · #2 Network 탭 왕복 + console.log 계측** — route.ts(`api/purchases`)에 받·확·넘·결 4단계 로그 **실제 삽입**(📥받 payload / 🚫확 400 / 📤결 201). ⭐"**서버=터미널 / 브라우저=Network 탭**" 양쪽 대조 설계 이해(터미널 📥받 = Network **Payload**, 📤결 = **Response**). Payload **5칸**(product_id·name·quantity·price_krw·price_usd) = `CreatePurchaseInput`과 정확히 일치함을 코드로 확인. ⚠️라이브 클릭 확인은 과제로 남김. 교훈: **"코드로 그린 왕복 ↔ 실제 도는 왕복"을 눈으로 대조**
- **2026-11-06 · #7 console.log로 await 버그 before/after 재현·증명 ⭐독립디버깅 1승** — 증상(5칸 다 보냈는데 무조건 400)에서 **스스로 가설("받는 길 범인")→재현(await 일부러 뺌)→관찰(console.log)→증명**. `const body = request.json()`(await X) 시 터미널에 `📥 받은 body: Promise { <pending> }` **눈으로 확인** → `body.product_id`=undefined → 무조건 400. await 복구 후 **실제 주문 버튼으로** 성공(키링 블루 ₩15,500) → Network **Response 탭에서 12칸 완전체** 확인([[42-network-payload-response-input-output-type]] 실물 검증: id·payment_id·status:'pending'·created_at·total_price = 서버/DB가 채운 칸). 부수 습득: **상태코드로 범위 좁히기(400=service 안 감)** / **위치로그 vs 값로그** / **"안 찍힘=실행 안 됨"** / **터미널 옛날에러(스크롤백) 착각** / **`in 200ms`=시간≠상태코드** / **`as`로 타입단언 시 빨간밑줄로 await 누락 잡힘** / **curl로 버튼 없이 route 직접 테스트**. 교훈: **"그럴 것 같다"가 아니라 "내 눈으로 봤다"**

- **2026-11-07 · 디버깅 도구 3종 세팅 + ⭐멘탈모델 "창 구경 X, 질문 좁히기 O"** — RQ DevTools(이미 배선됨, 꽃🌸)·Network(Fetch/XHR 필터)·React DevTools(Next16+React19 궁합으로 Components 트리 로딩 멈춤 → **토끼굴 자제, 보류**) 손에 익힘. `/products`에서 `['products']` 쿼리를 **Network(방금 날아온 순간) ↔ RQ DevTools(캐시 저장 상태)** 두 창으로 대조. ⭐핵심: 데이터흐름 디버깅의 기본 = 창 2개 구경이 아니라 **도구마다 다른 질문에 답한다** → ①**Console**(터졌나?어디서?·제일 먼저) → ②**Network**(보낸값·받은값·Status=클라vs서버 범인가르기) → ③**RQ DevTools**(그 뒤 상태·캐시 맞게 흘렀나). 이게 로드맵 "이분탐색=범위 반씩 좁히기"의 실제 모습. 교훈: **"어느 창 보냐"가 아니라 "지금 내 질문이 뭐냐 → 그 질문에 답하는 창"** = 추측→추적 전환

- **2026-11-07 · 🔦 도구 불 켜보기 — 첫 라이브 mutation 6경계 완주** — CartDrawer "주문하기"를 `usePurchase`에 임시 배선(`onClick={() => purchase.mutate(items[0]→5칸)}`, **단일경로=버릴 테스트용**). 담기→클릭 한 번으로 **세팅한 도구 3종이 실제로 반응**: ②RQ DevTools **Mutations 탭**(Queries 아님) `pending→success` · ③Network **Payload**(보낸 `CreatePurchaseInput` 5칸) · ④**Response+Status 201**(돌아온 13칸) · ⑤Supabase Table Editor `purchases` 새 행 `status:'pending'`. ⚠️함정 복습: `CreatePurchaseInput`은 Omit이지만 **product_id는 남김**(안 뺌) → `items[0].id`를 `product_id`로 매핑(cart는 `id`, purchase는 `product_id`). 교훈: **"한 요청을 여러 창으로" = 이론→실측.** 읽기(Queries)·쓰기(Mutations)가 같은 꽃 다른 탭.

- **2026-11-09 · #9 에러 역추적 — "NaN이 저장된다" (독립디버깅 시도)** — 증상(total_krw가 항상 `NaN`) → **혼자 범인 짚음**: `input.price_at_purchase`(범인 `input` 정확), 수정도 `item.`으로 자력. 못 푼 건 **"왜 NaN"** 메커니즘 → 배움: `input`(주문 전체)엔 `price_at_purchase` 칸 없음 → **`undefined`** → `undefined * undefined = NaN`("Not a Number", 숫자 아닌 것 곱하기) → ⭐**NaN 전염**(`sum + NaN = NaN`, 한 번 섞이면 끝까지 NaN) → 총액 통째 NaN. ⭐증거 교훈: 결과(NaN)만 찍지 말고 **원인 한 단계 앞(의심 값)을 찍어라** — `console.log('input.price', input.price_at_purchase)` → `undefined` 눈으로 확인 = 범인 등장. "NaN 봤으면 → 뭐가 숫자가 아니지? → 그 값을 로그." 연결: 전체🧾 vs 줄📄([[46-createorder-service-insert-two-steps]] input vs item 함정)

- **2026-11-11 · 🔦 생성왕복 console.log 추적 완성 — 두 창(브라우저+터미널) + 3파일 실행순서 조립** — 어제 ①⑤(클라, 브라우저)만 봤던 걸 오늘 **②③④를 서버 파일(route·service)에 심어 터미널에서 확인** → 왕복 전체를 **두 창**으로 추적. ⭐**입력5칸→출력13칸 "변신"이 서버(③④)에서 일어나는 걸 터미널에서 눈으로**(② 받은 body 5칸 → ④ DB저장 13칸, +id·payment_id·status·total_price·created_at·buyer_*null = 서버·DB가 채운 8칸). paymentId **③생성('18f28f09..') → ④저장 payment_id 같은값** 흐름 추적(값 따라가기=디버깅). 깊이 판 개념: ⭐**경계=파일 단위**(클라 파일 usePurchase=①⑤ / 서버 파일 route·service=②③④), **fetch 후도 클라**(res 처리=응답 받는 쪽, 서버 아님), **res/request=봉투 vs .json()=알맹이**(클라 res.json()=purchase13칸 / 서버 request.json()=body5칸, 대칭!), **input=mutate에 넣은 것 한정**(DB 전체 아님, product에서 5칸만 골라 보냄=CreatePurchaseInput). ⚠️**함정: `return` 다음 줄=죽은 코드**(④를 return 아래 두니 안 찍힘 → `.single()` 아래·throw/return 위로 = 노트40 "throw/return보다 위" 재확인). ⭐**3파일 실행순서 스스로 조립**: ①보냄→`await fetch`로 클라 ⏸멈춤→②받음·검증→createPurchase(③생성→④저장→return)→201→네트워크→⑤받음, **return이 거슬러 올라옴**(service→route→네트워크→클라), **React Query(useMutation)=①~⑤ 감싸는 클라 바깥층**(서버 중간 아님, ⑤끝난 뒤 onSuccess·리렌더). 부수: **PortOne 결제창 에러(`iamport.co`)는 2단계(결제사)라 우리 추적(1단계)과 무관** → "에러 출처부터 확인"(어디 거냐)=범위 좁히기 + "결제창 뜸=1단계 성공 증거". 교훈: **파일 3개 넘나드는 왕복을 두 창으로 보고 실행순서까지 스스로 그림 = "전체 흐름 읽기" 체득.** 노트40에 2.5(경계=파일단위)·3.5(위치=타이밍) / 노트47에 8(input=mutate한정) 추가. ⚠️미완: Network 탭 / console.log 삭제(purchase 3파일+Cart 2파일)

- **2026-11-16 · 🏆 주문 세로완성 + 독립 디버깅 완주 + 에러 메시지 체인 구축** — 주문(order) 쓰기 왕복(type→service→route→hook→page)을 **첫 끝까지 완성**하고, 실패를 **혼자 추적해 첫 주문을 DB에 저장**. ⭐**독립 디버깅**: POST `/api/orders` **500** → (PostHog 'Failed to fetch' 노이즈는 무관이라 무시) → 터미널 `Order creation failed: Error: 로그인 필요` 줄에서 범인 발견 → 로그인(관리자 계정) 후 재시도 → **201 + Supabase `orders`·`order_items` 새 행**(합구매: 주문1 + 아이템2). 스택(`at createOrder service:12 → at POST route:17`)으로 **throw 경로**(service→route) 읽음. ⭐**에러 메시지 체인 구축**: 처음엔 화면에 고정 문구만 떠서 → **메시지가 2곳에서 뭉개짐** 발견(route catch가 '크리티컬 이슈'로 덮음 + hook이 '에러나염' 고정) → **4단계 다 통과**: ①service `throw new Error('로그인이 필요합니다')` → ②route `const message = error instanceof Error ? error.message : '기본'` + `json({ error: message })` → ③hook `const { error } = await res.json(); throw new Error(error ?? '...')` → ④page `{createOrder.error && <Text>{createOrder.error.message}</Text>}` → 손님 화면에 진짜 이유 표시. ⭐개념 다수: **`console.log` 위치=보내기 "전"**(mutate 위, 결과는 onSuccess) · **🤔로그 안 뜸=throw가 그 전에 터져 catch로 점프**(정상) · **catch는 "못 오는" 게 아니라 service throw가 위로 전파돼 route catch가 잡음**([[39-throw-vs-trycatch-who-catches-error-chain]]) · **`??` vs `&&`**(??=값대체"없으면", &&=조건렌더"있으면"→에러표시엔 &&) · **`error` 선언 순서**(`const { error } = res.json()` 먼저, 안 그럼 `error is not defined`) · **`instanceof Error`=타입가드**(catch의 error는 unknown) · **payload 타입 명시**(`const payload: CreateInputOrder`=변수로 빼면 `'KRW'`가 string으로 widening→명시로 좁힘) · **key `error`=route↔hook 약속 이름** · **`.message`=`new Error('글자')`의 글자** · **page 메시지는 "route 응답"에서 옴**(터진 에러마다 다름, 고정 아님). ⚠️PostHog 네트워크 에러=분석도구 무관(에러 출처부터 확인=범위 좁히기). 교훈: **"500→터미널 범인→로그인→성공" 혼자 완주 + 에러를 손님 화면까지 흐르게 직접 배선 = 디버깅·에러핸들링을 "구현"까지.**

<!-- 아래에 매일 1개씩 누적 -->
