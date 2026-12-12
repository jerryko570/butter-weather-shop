# ⚽️ 트러블슈팅 #1 — 주문 금액을 클라이언트 가격으로 계산하던 보안 구멍

> **가설 출처:** AI 코드 리뷰 (의심 지점 제시) · **재현 · 증거 · 수정 · 재검증:** 직접
> **기간:** 2026-12-03 ~ 12-04 (2일) · **수정 PR:** [#36](https://github.com/jerryko570/butter-weather-shop/pull/36) · **분류:** 보안 · 서버 검증

---

## 🔴 증상

손님이 주문 전에 DevTools에서 장바구니 localStorage(`butter-weather-cart`)의 `price_krw`를 **1**로 바꾸고 주문하면, 서버가 그 값을 그대로 받아 **1원 기준 총액**으로 주문을 저장했다. ₩26,000짜리 상품도 ₩1로 주문됐고, 응답은 `201`(정상 처리)이었다.

## 🔬 재현

1. 상품 상세에서 **담기** (DB 가격 그대로 장바구니에 들어감)
2. DevTools **Application → Local storage → `butter-weather-cart`** 에서 `"price_krw": 1`로 수정 → Enter
3. **아무것도 건드리지 않고 바로 새로고침** (persist가 localStorage를 다시 읽음) → 장바구니가 ₩1 × 수량으로 표시
4. **주문하기** → 브라우저 콘솔 · 서버 터미널 · Supabase `orders` 확인

| 진짜 가격 ₩1,000 | 조작 후 장바구니 ₩1 × 8 = ₩8 |
| --- | --- |
| ![진짜 가격](before-01-product-page-real-price-1000.png) | ![조작된 장바구니](before-02-cart-tampered-1won-x8.png) |

> ⚠️ 함정: localStorage를 고친 뒤 새로고침 전에 서랍을 열거나 수량을 바꾸면, 메모리의 옛 값이 localStorage를 다시 덮어쓴다.

## 🔍 확인 (증거)

로그 3지점을 직접 심어 가격이 지나가는 길을 추적했다.

| 지점 | 파일 | 어디에 찍히나 | 본 값 |
| --- | --- | --- | --- |
| 🛒 출발 | `products/[slug]/page.tsx` | 브라우저 콘솔 | 담을 때는 DB 가격 그대로 |
| 📤 보냄 / 📮 상태 / 📥 받음 | `hooks/useCreateOrder.ts` | 브라우저 콘솔 | 보낸 가격 `[1]` → **201** → `total_krw` 1원 기준 |
| 🎯 서버 | `services/order.service.ts` | 터미널 | 받은 가격 `[1]` · 계산한 총액 |

| 브라우저: 보냄 `[6]` → 201 → `total_krw: 6` | 브라우저: 저장된 주문 `total_krw: 12` |
| --- | --- |
| ![브라우저 보냄 받음](before-03-browser-sent-6-saved-total6-201.png) | ![브라우저 응답](before-04-browser-response-total12.png) |

| 터미널: 받은 가격 `[1]` · 총액 `12` · 201 |
| --- |
| ![터미널 before](before-05-terminal-server-received-1-total12.png) |

**⭐ 핵심 장면 — 서버는 DB의 진짜 가격(`26000`)을 알 수 있는데도, 받은 값(`1`)으로 계산한다**

![DB 가격 vs 받은 가격](before-06-terminal-db-26000-vs-received-1.png)

가격이 지나가는 길 — **어느 층도 가격을 의심하지 않았다.**

```
CartDrawer          useCreateOrder     route.ts             order.service        DB
price_at_purchase → fetch POST      →  빈 장바구니만 확인  →  reduce(받은 가격)  →  orders.total_krw
   = item.price_krw     1원                1원 (통과)            1원                   1원 × 수량
```

## 🧠 원인 (한 문장)

주문 금액의 기준이 **localStorage에 있는 가격**이고, 서버는 그 가격이 진짜인지 확인하지 않고 총액을 계산한다. 그래서 손님이 localStorage에서 가격을 바꾸면 그 가격이 그대로 DB에 저장된다.

> 타입 설계에도 같은 가정이 있었다: `price_at_purchase: number // 손님이 상품 가격을 보내야 함`

## 🔧 해결 — `src/services/order.service.ts`

손님이 보낸 가격은 버리고, 조작해도 의미 없는 **`product_id`(바코드)** 로 DB의 진짜 가격을 다시 조회해 바꿔 끼운다. (마트 계산대: 손님이 쓴 가격표 대신 바코드를 찍어 시스템 가격으로 계산)

```ts
// ① 바코드만 모으기
const productIds = input.items.map((item) => item.product_id)

// ② DB에서 진짜 가격 읽기 — products의 id·price_krw 칸만, 이 목록에 있는 줄만
const { data: products, error: productError } = await supabase
  .from('products')
  .select('id, price_krw')
  .in('id', productIds)
if (productError) throw productError

// ③ 줄마다 진짜 가격으로 바꿔 끼우기
const verifiedItems = input.items.map((item) => {
  const product = products.find((p) => p.id === item.product_id)
  if (!product) throw new Error('판매안하는 제품있음')
  return { ...item, price_at_purchase: product.price_krw }
})

// ④ 총액 계산과 order_items 저장을 verifiedItems로
const total_krw = verifiedItems.reduce((sum, item) => sum + item.price_at_purchase * item.quantity, 0)
const rows = verifiedItems.map((item) => ({ order_id: order.id, ...item }))
```

- **역할 분리:** route = 꾸러미 **모양** 검사(빈 장바구니 · 수량) / service = DB를 봐야 아는 **내용** 검사(진짜 가격)
- **중간 함정:** ③까지 하고 `verifiedItems`에 `15500`이 들어갔는데 총액은 여전히 `8` → 바꿔 끼운 값을 ④ 계산·저장에 **연결해야** 반영된다. "값을 만드는 것 ≠ 그 값을 쓰는 것"

![중간: 바꿔 끼우기는 됐는데 총액은 그대로](mid-01-terminal-verified-15500-but-total-still-8.png)

## ✅ 결과 (Before → After)

| 같은 1원 조작 | Before | After |
| --- | --- | --- |
| 서버가 받은 가격 | `[1]` | `[1]` (조작은 그대로 들어옴) |
| 계산에 쓴 가격 | `1` | **`15500`** (DB 가격) |
| `orders.total_krw` | `8` | **`201500`** (15,500 × 13) |
| 응답 | 201 | 201 |

| 터미널: 받은 가격 `[1]` → 총액 `201500` | Supabase `orders`: 수정 전 `8` / 수정 후 `201500` |
| --- | --- |
| ![after 터미널](after-01-terminal-received-1-total-201500.png) | ![after DB](after-02-supabase-orders-8-vs-201500.png) |

## 🔁 재검증 (2026-12-08 · 4일 뒤)

방어 로직 4줄(`map` → `.in` → `map`+`find` → `reduce`)을 한 줄씩 다시 해석하고 백지에서 다시 쳐본 뒤, **같은 1원 조작을 한 번 더** 해서 방어가 그대로 동작하는지 확인했다.

| 조작된 장바구니: ₩1 × 13 = ₩13 | 터미널: 서버가 계산한 총액 `201500` → `POST /api/orders 201` |
| --- | --- |
| ![조작된 장바구니 13원](recheck-01-cart-tampered-1won-x13.png) | ![서버 총액 201500](recheck-02-terminal-total-201500-post-201.png) |

| 확인한 곳 | 값 |
| --- | --- |
| 브라우저 장바구니 (localStorage 조작) | 13개 × 1원 = ₩13 |
| DB `products.price_krw` (직접 조회) | 비 오는 날 우산 키링 - 블루 = 15,500원 |
| 서버가 계산한 총액 (터미널) | 201,500 = 15,500 × 13 ✅ |

**다시 치면서 실제로 틀렸던 곳** — 이해한 것과 손으로 치는 것은 다르다는 기록.

| 틀린 코드 | 고친 코드 | 이유 |
| --- | --- | --- |
| `productIds.map(...)` | `input.items.map(...)` | map은 돌린 배열과 같은 모양을 만든다. 수량이 있는 주문 줄을 돌아야 한다. `productIds`는 DB에 물어볼 때 한 번 쓰는 메모지 |
| `productIds.product_id` | `item.product_id` | 배열 전체가 아니라 지금 집은 한 줄 |
| `if` · `return`을 `find( )` 안에 넣음 | `find`는 한 줄에서 열고 닫는다 | `find`는 "같아?"만 묻는다. 갈아끼우기는 그다음 줄 |
| `p.price_krw` (3번 반복) | `product.price_krw` | `p`는 `find( )` 괄호 안에서만 산다 |
| `{ ...product, ... }` | `{ ...item, ... }` | 손님 줄을 복사하고 가격만 바꾼다 |
| `input.items.reduce(...)` | `verifiedItems.reduce(...)` | 고친 값을 만들어 놓고 원본으로 계산하면 방어가 무효 (12-04의 "총액이 그대로 8"과 같은 함정) |
| 가격 × 가격 | 가격 × 수량 | — |

- `.in('id', 명단)`은 명단에 없는 id를 **에러 없이 조용히 뺀다** (실제 DB로 확인: 2개 요청 → 1줄, `error: null`). 그래서 `if (!product) throw`가 필요하다. 형식이 틀린 값(`'Z'`)은 `22P02` 에러가 난다.
- 가설 교정: "RLS가 없어서 뚫렸다"가 아니다. RLS는 **누가 어느 줄을** 건드리는지만 본다. 값이 맞는지는 서버 계산이 막는다. RLS는 API를 건너뛴 직접 insert(뒷문)를 막는 쪽 → 후속 항목.
- 실행되는 연습장: [`practice-09-price-verify-drill.mjs`](../../practice/practice-09-price-verify-drill.mjs) (`총액: 32000`이 찍히면 성공)
- 이번 재검증에서 Supabase `orders` · `order_items` 저장값은 아직 다시 확인하지 않았다 (터미널 로그까지만).

## 💡 배운 것

- **"서버를 거친다 ≠ 안전하다."** 서버가 입력을 그대로 믿으면 소용없다. 돈·권한 같은 값은 클라이언트가 보낸 값이 아니라 **서버가 원본(DB)에서 다시 확인**한다.
- 다음엔 **"이 값은 누가 정하나(누가 채우나)"** 부터 본다. 타입의 주석 한 줄에 구멍이 먼저 들어 있었다.
- 로그 위치 = **"보고 싶은 값이 생긴 직후 + 실패할 수 있는 코드보다 앞."** 보냄은 `fetch` 앞, 받음은 `res.ok` 뒤.
- Response body는 **한 번만** 읽을 수 있다 (곁가지 버그 `body stream already read`). 서버는 저장에 성공했는데 화면은 실패로 보이면, 손님이 다시 눌러 **중복 주문**이 생길 수 있다 → 사례#2로 연결.

## 📊 지표

- **걸린 날 수:** 2일 (D1 재현 · D2 원인 확정 · 수정 · 재검증)
- **AI 개입:** 의심 지점 제시, 로그 위치·localStorage 찾는 법 안내, `.in()` 설명, 빈칸 힌트
- **직접:** 재현, 로그 심기, 원인 한 문장, 방어 로직 빈칸 채우기(`find` · `price_krw` · `{ }` 블록), `verifiedItems` 연결, 재검증
- **막힘 → 회복:** `return products`로 함수를 끝낼 뻔함 → "return은 함수를 그 자리에서 끝낸다"로 교정 / 총액이 그대로 → `input.items` → `verifiedItems` 연결로 해결

## 🔜 후속

- [ ] Supabase `order_items.price_at_purchase`도 진짜 가격으로 저장됐는지 확인
- [ ] `CreateInputOrderItem`에서 `price_at_purchase`를 `Omit` → 손님이 가격을 아예 안 보내게 (누가 채우나: 손님 → 서버)
- [ ] 두 번의 insert(`orders` → `order_items`)를 트랜잭션(rpc)으로 묶기 → 사례#3 미아 주문
- [ ] `orders` · `order_items` 손님용 INSERT RLS 정책 확인 (API를 건너뛴 직접 insert가 막혀 있는지)
- [ ] 수량 검증 (1 이상 정수) — 음수 수량이면 총액이 음수가 된다

---

<details>
<summary>📁 이 폴더의 파일</summary>

| 파일 | 내용 |
| --- | --- |
| `before-01-product-page-real-price-1000.png` | 상품 페이지 진짜 가격 ₩1,000 |
| `before-02-cart-tampered-1won-x8.png` | 조작 후 장바구니 ₩1 × 8 (+ 곁가지 버그 메시지) |
| `before-03-browser-sent-6-saved-total6-201.png` | 브라우저: 보냄 `[6]` → 201 → `total_krw: 6` |
| `before-04-browser-response-total12.png` | 브라우저: `total_krw: 12` |
| `before-05-terminal-server-received-1-total12.png` | 터미널: 받은 가격 `[1]` · 총액 `12` |
| `before-06-terminal-db-26000-vs-received-1.png` | ⭐ 터미널: DB `26000` vs 받은 `1` |
| `mid-01-terminal-verified-15500-but-total-still-8.png` | 중간: `15500` 교체됐지만 총액 `8` |
| `after-01-terminal-received-1-total-201500.png` | ⭐ 터미널: 받은 `[1]` → 총액 `201500` |
| `after-02-supabase-orders-8-vs-201500.png` | ⭐ Supabase: `8` → `201500` |
| `recheck-01-cart-tampered-1won-x13.png` | 재검증(12-08): 조작 후 장바구니 ₩1 × 13 |
| `recheck-02-terminal-total-201500-post-201.png` | 재검증(12-08): 터미널 총액 `201500` · 201 |
| `ref-schema-order-items-orders-fk.png` | 참고: `order_items` ↔ `orders` · `products` FK 관계 |

</details>
