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

---

## 💼 취업 증거 트랙 일지 (2026-12-03~) — [TROUBLESHOOTING-DAILY.md]

- **2026-12-03 · D1 · 사례#1 주문 금액 클라이언트 신뢰 — 재현 ✅ (트러블슈팅 트랙 첫 사례)**
  - **증상(가설):** 주문 총액을 서버가 아니라 손님 브라우저(localStorage)의 가격으로 계산하는 것 같다.
  - **재현:** 상품 `misty-morning-keyring-mint`(진짜 가격 **₩1,000**)를 담음 → DevTools **Application → Local storage → `butter-weather-cart`** 에서 `"price_krw"`를 **1**로 수정 → 새로고침 → 장바구니 **₩1 × 8 = ₩8** 표시 → 주문하기
  - **증거(로그 3지점, 직접 심음):**
    - 🛒 출발 `page.tsx` (브라우저 콘솔): 담을 때는 DB 가격 그대로
    - 📤 보냄 `useCreateOrder.ts` (브라우저 콘솔): `[보냄] 가격들: [6]` (단가 1 × 수량 6)
    - 📮 응답 상태: **201** — 서버가 거절하지 않음
    - 📥 받음: `total_krw: 6`, `status: 'pending'` → **6원짜리 주문이 DB에 저장**됨 (orders id `38533e35…`)
  - **원인(한 문장, 잠정):** `CartDrawer`가 localStorage의 `price_krw`를 `price_at_purchase`로 보내고, `order.service`가 그 값을 **검증 없이 `reduce`로 총액 계산**한다. 서버를 거치는 이유가 "돈 계산"인데 정작 가격은 브라우저를 믿고 있음.
  - **배운 것:** ⭐**로그 위치 = "보고 싶은 값이 생긴 직후 + 실패할 수 있는 코드보다 앞"** (보냄=fetch 앞, 상태=res 뒤, 받음=res.ok 뒤). `input`은 `fetch`가 만드는 게 아니라 `mutate(payload)`로 **이미 들고 들어온 것**. 장바구니 화면은 DB가 아니라 **localStorage를 보고 그린다.**
  - **내일(D2):** 원인 확정 + 고치는 방법 설계 — 서버가 `product_id`로 `products.price_krw`를 직접 조회해서 계산. 터미널 `🎯 [서버]` 로그와 Supabase `orders` 행도 캡처해 증거 보강.
  - **지표:** 재현은 혼자 실행(조작·주문·로그 읽기). 코치 개입 = 로그 위치·localStorage 찾는 법 안내 위주.

- **2026-12-03 · 🐛 곁가지 버그: `body stream already read` — 원인 파악 + 수정 ✅**
  - **증상:** 주문하기 → 화면에 빨간 에러 `Failed to execute 'json' on 'Response': body stream already read`. 그런데 콘솔에는 `📥 [받음] total_krw`가 찍힘 → **DB 저장은 성공**했는데 화면은 실패로 보임.
  - **원인:** 로그를 넣으면서 `const data = await res.json()`으로 봉투를 한 번 연 뒤, 아래에서 `return res.json()`으로 **두 번째로 열려고 함.** Response body는 **한 번만** 읽을 수 있다.
  - **해결:** `return res.json()` → **`return data`** (`src/hooks/useCreateOrder.ts`)
  - **배운 것:** ⭐**봉투(`res`)는 한 번만 연다** → 꺼낸 알맹이를 변수에 담아 재사용. ⭐**"서버 성공 + 클라 실패" 엇갈림이 생길 수 있다** → 손님은 실패로 보고 다시 누름 = **중복 주문 위험**(사례#2와 연결).
  - **남은 것:** 수정 후 다시 주문해서 에러가 사라졌는지 재검증.

- **2026-12-04 · D2 · 사례#1 수정 + 재검증 ✅ — 🏆 트러블슈팅 첫 사례 완주**
  - 수정 경로: ① `productIds` 바코드만 모으기 → ② `products`에서 `.select('id, price_krw').in('id', productIds)`로 진짜 가격 읽기 → ③ `verifiedItems`(줄마다 `find`로 상품 찾아 `price_at_purchase` 교체) → ④ `reduce`·`rows`를 `verifiedItems`로 연결
  - 중간 함정: ③까지 하고 터미널에 `15500`이 찍혔는데 총액은 여전히 `8` → **바꿔 끼운 값을 아래 계산·저장에 연결하지 않았기 때문**. "값을 만드는 것 ≠ 그 값을 쓰는 것"
  - After: 똑같이 1원 조작 → 받은 가격 `[1]` → 총액 **`201500`** (15,500 × 13) → Supabase `orders`에 수정 전 행 `8` / 수정 후 행 `201500`이 나란히
  - 배운 것: ⭐`.in('id', 목록)` = 상품 줄마다 `id` 칸을 보고 목록에 있으면 가져옴(출석부) · `.select('칸, 칸')` = 칸 고르기 · `map`은 화살표 오른쪽에 뭘 돌려주느냐로 결과 모양이 갈림(값만 → 글자 배열 / 객체 → 객체 배열) · 여러 문장이면 `=> { … return }` · `return`은 함수를 그 자리에서 끝냄(조회 결과를 return했다가 주문 저장이 통째로 안 될 뻔)
  - 증거: [`evidence/case01-order-price/`](evidence/case01-order-price/) (Before 6 · 중간 1 · After 2)

### ⚽️ 트러블슈팅 카드 #1 — 주문 금액을 클라이언트 가격으로 계산하던 보안 구멍 (2026-12-03~04)

> 📄 **정식 사례 문서(스크린샷 포함):** [`evidence/case01-order-price/README.md`](evidence/case01-order-price/README.md) · 수정 PR #36 · 아래는 요약

- **증상:** 손님이 주문 전에 DevTools에서 localStorage(`butter-weather-cart`)의 `price_krw`를 1로 바꾸고 주문하면, 서버가 그대로 받아 **1원 기준 총액**으로 주문을 저장했다(₩26,000 상품도 ₩1). 응답은 `201`로 정상 처리.
- **재현:** 상품 담기 → Application 탭에서 `price_krw: 1` → 새로고침 → 주문하기 → 브라우저 콘솔(📤보냄 / 📮상태 / 📥받음) + 서버 터미널(🎯받은 가격·계산한 총액) + Supabase `orders` 확인
- **가설:** AI 코드 리뷰에서 "서버가 클라이언트 가격을 그대로 믿는다"는 의심 지점이 나옴 → **재현·증거·수정·재검증은 직접**
- **확인:** 로그 3지점(page 출발 / hook 보냄 / service 도착)으로 가격이 브라우저 → 훅 → route → service → DB까지 **한 번도 검증 없이** 흐르는 것을 확인. 터미널에서 DB 진짜 가격 `26000` vs 받은 가격 `1`을 한 화면에 포착
- **원인:** 주문 금액의 기준이 localStorage에 있는 가격이고, 서버는 그 가격이 진짜인지 확인하지 않고 총액을 계산한다. 그래서 손님이 localStorage에서 가격을 바꾸면 그 가격이 그대로 DB에 저장된다.
- **해결:** `src/services/order.service.ts` — 믿을 수 있는 `product_id`로 `products.price_krw`를 다시 조회해 `price_at_purchase`를 덮어쓰고(`verifiedItems`), 총액 계산과 `order_items` 저장을 검증된 값으로 변경. 모양 검사(빈 장바구니)는 route, 내용 검사(진짜 가격)는 DB를 볼 수 있는 service로 역할 분리.
- **결과:** 같은 1원 조작 → **수정 전 `total_krw: 8` → 수정 후 `201500`(15,500 × 13)**. 조작이 결과에 영향을 주지 않음.
- **배운 것:** "서버를 거친다 ≠ 안전하다". 서버가 **입력을 믿으면** 소용없다. 돈·권한 같은 값은 클라이언트가 보낸 값이 아니라 **서버가 원본(DB)에서 다시 확인**한다. 다음엔 "이 값은 누가 정하나(누가 채우나)"부터 본다.
- **지표:** 2일(재현 1 · 수정·재검증 1) · 코치(AI) 개입: 로그 위치·localStorage 위치 안내, `.in()` 설명, 빈칸 힌트 / 빈칸 채우기·재현·재검증은 직접 · 곁가지 버그 1건(`body stream already read`) 자력 이해
- **남은 것 (다음 사례로):** `CreateInputOrderItem`에서 `price_at_purchase`를 Omit해 손님이 가격을 아예 안 보내게 하는 타입 정리 · 두 번의 insert를 트랜잭션(rpc)으로 묶기(사례#3 미아 주문)
