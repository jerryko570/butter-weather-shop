# 노트46 — service `createOrder`: insert 2번 (표지 1 + 줄 N)

> 한 줄: 합구매 저장 = **orders 1개 insert → 받은 id를 order_items N개에 도장 → 배열 통째 insert.**
> 이어보기: [[44-omit-intersection-server-vs-client-fields]] · [[45-who-fills-the-column-nullable-vs-default]] · [[28-reduce-immutability-module-syntax]](reduce) · [[31-entry-point-mutate-chain-createdpurchase]](단일 createPurchase)
> 상태(2026-11-09): **이해 완료. 내일 백지 타이핑 재도전.**

---

## 1. purchase(단일)와 뭐가 다른가 — 새 패턴 3개

| | createPurchase (단일) | createOrder (합구매) |
| --- | --- | --- |
| insert | 1번 (purchases) | **2번** (orders → order_items) |
| 연결 | 없음 | ⭐ **order.id를 각 줄에 붙임** |
| 줄 수 | 상품 1개 | 상품 N개 (배열) |

**새 패턴 3개 (이게 오늘의 핵심):**
1. **표지 먼저 insert → `.select().single()`로 `order` 받기** (id를 얻으려고)
2. **`map`으로 `order_id: order.id` 도장** — 받은 id를 줄마다 붙여 insert 모양으로 변환
3. **배열 통째 `insert(rows)`** — N줄이 DB 왕복 1번에

---

## 2. 완성본 (기준 코드)

```ts
import { createClient } from '@/lib/supabase/server'
import type { CreateOrderInput, Order } from '@/types/order'

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const supabase = await createClient()

  // 0) 로그인 확인 — { data: { user } } 구조분해 + 없으면 throw
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('로그인이 필요합니다.')

  // 1) 총액 서버 계산 — reduce 안에선 item. (input 아님!)
  const total_krw = input.items.reduce(
    (sum, item) => sum + item.price_at_purchase * item.quantity,
    0
  )

  // 2) 결제번호 생성
  const paymentId = crypto.randomUUID()

  // 3) ⭐ orders 표지 1개 insert → order 받기
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,                   // 🖥️서버(세션)
      status: 'pending',                  // 🖥️서버
      total_krw,                          // 🖥️서버(계산)
      currency: input.currency,           // 🙋손님
      payment_id: paymentId,              // 🖥️서버(생성)
      shipping_info: input.shipping_info, // 🙋손님
    })
    .select()
    .single()
  if (orderError) throw orderError

  // 4) ⭐ map으로 order.id 도장 → insert할 rows[] 만들기
  const rows = input.items.map((item) => ({
    order_id: order.id,                   // ⭐ 연결고리
    product_id: item.product_id,
    product_name: item.product_name,
    option: item.option,
    quantity: item.quantity,
    price_at_purchase: item.price_at_purchase,
  }))

  // 5) ⭐ order_items 배열 통째 insert
  const { error: itemsError } = await supabase.from('order_items').insert(rows)
  if (itemsError) throw itemsError

  // 6) 완성된 Order 돌려줌
  return order as Order
}
```

---

## 3. ⭐ 오늘 틀린 함정 (내일 체크리스트)

- **`input.` vs `item.`** — reduce 콜백 안에선 **`item`**(지금 그 줄). `input`은 주문 전체라 `price_at_purchase` 없음! (노트: 전체🧾 vs 줄📄)
- **`getUser()` 구조분해** — `const { data: { user } } = await supabase.auth.getUser()`. 통째로 담으면 안 됨. `if (!user) throw`.
- **`crypto`** 오타(`crpto`) 주의.
- **3번 insert**: 칸 다 채우고 + **`.select().single()`** + **`data: order`**로 받아야 4번에서 `order.id` 씀.
- **4번 map / 5번 배열 insert** — 자주 통째로 빼먹음. map으로 빚고(order_id 붙이고) → 배열 그대로 insert(map 금지).
- **깎은 칸(input에 없음) vs 서버 변수** — `user.id`·`total_krw`·`paymentId`는 서버 변수. `input.user_id` ❌ (노트45).

---

## 4. 왜 각 칸이 그 값인가 (노트45 "누가 채우나" 적용)

```
🙋 손님(input.XX):  currency · shipping_info · (items의 product_id·name·option·quantity·price)
🖥️ 서버(변수):      user.id · 'pending' · total_krw(reduce) · paymentId · order_id(map)
🗄️ DB(자동):        id · created_at · updated_at  ← insert에 안 씀(default/trigger)
```

> insert에 쓰는 건 🙋손님 + 🖥️서버 칸만. 🗄️DB 칸은 안 씀(DB가 알아서).

---

## 5. ⚠️ 남은 구멍 (나중에)
- 표지는 들어갔는데 줄 insert 실패 → **미아 주문**. 진짜는 **트랜잭션(rpc)**으로 묶어야. 로드맵 "정합성" 단계.
- 총액을 손님 단가로 계산 중 → 진짜 안전은 `product_id`로 **products에서 실제가 조회**. (보안, 나중)

---

## 📌 내일 할 것
1. 이 `createOrder`를 **백지 타이핑 재도전** (위 체크리스트 쥐고 1발 교정)
2. 그다음: **route(`POST /api/orders`) → 훅(`useCreateOrder`) → 페이지 배선** (practice-06 문제 2·1·4)
3. 타입 마지막 손질: `phone: string`·`option: string`·실DB대로 `agree_*` 빼고 `updated_at` 추가
