# 연습06 — 주문(Order) 전체 흐름 백지 문제 🧩

> 방식: **정답 없음.** 각 문제를 백지로 채우고 "됐어" 하면 대조 채점.
> 흐름: 타입 → api 훅 → route handler → service(DB) → 페이지
> 규칙: 막히면 "힌트 X번만" 요청. 통째로 답 보기 전에 **먼저 손으로.**

---

## 🗺️ 전체 흐름 (머릿속 지도)

```
[페이지] 주문하기 클릭 — 장바구니 items[] + 배송지 모아서
   │  mutate(CreateOrderInput)
[api 훅] useCreateOrder — fetch POST /api/orders 로 쏨
   │
[route] POST /api/orders — body 받아 검증 → createOrder(body) 호출
   │
[service] createOrder — ⭐ orders insert 1 → order.id 받아 → order_items insert N
   │
[DB] orders 1줄 + order_items N줄 저장 → 완성된 Order 돌려줌
```

## 📦 주어진 것 (이미 만든 타입 — 참고만)

`Order` · `OrderItem` · `CreateOrderInput`(= Omit<Order,서버칸> & { items }) · `CreateOrderItemInput`
→ 입력(보냄)=작다 / 출력(받음)=크다. 서버가 채우는 칸: user_id·total·payment_id·status / DB: id·created_at

```ts
export type StatusOrder = 'pending' | 'paid' | 'shipped' | 'done' | 'cancelled'

export type CurrencyOrder = 'KRW' | 'USD'

export type PaymentMethodOrder = 'toss' | 'stripe'

export interface ShippingInfoOrder {
  name: string
  phone: stiring
  address: string
  zipcode: string
  memo?: string
}


// 완성된 DB 데이터
export interface Order {
  id: string
  user_id: string | null
  status: StatusOrder
  total_krw: number | null
  total_usd: number | null
  currency: CurrencyOrder
  payment_method: PaymentMethodOrder | null
  payment_id: string | null
  shipping_info: ShippingInfoOrder | null
  agree_privacy: boolean
  agree_marketing: boolean
  created_at: string
}

// 주문레벨
export interface OrderItem {
  id: string
  order_id: string
  product_id: string | null
  product_name: string
  option: number | null
  quantity: number
  price_at_purchase: number
  created_at: string
}

export type CreateOrderItemInput = Omit<
  OrderItem,
  'id' | 'order_id' | 'created_at'
>

export type CreateOrderInput = Omit <>
```

---

## 문제 1 — api 훅 (`useCreateOrder`) 🟢 쉬움

`usePurchase`를 그대로 본떠 `useMutation`으로. 아래 뼈대 채우기:

```ts
import { useMutation } from '@tanstack/react-query'
import type { CreateOrderInput, Order } from '@/types/order'

async function postOrder(input: CreateOrderInput): Promise<Order> {}

export const useCreateOrder = () => {
  // TODO: return useMutation({ mutationFn: ... })
  return useMutation({
    mutationFn: postOrder,
  })
}
```

**셀프체크:** `fetch(url, { })` 객체 래퍼 · `body: JSON.stringify(input)` · `const { error } = await res.json()`

---

## 문제 2 — route handler (`POST /api/orders`) 🟡 보통

```ts
import { NextResponse } from 'next/server'
// TODO: createOrder import

import { createOrder } from '@'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!body.currency ||
    !body.shipping_info ||
    !body.agree_privacy ||
    !body.agree_marketing ||
    )

    return NextResponse.json(
      {status: 401}
      {error: '다 적으슈'}
    )

    const order = await createOrder(body)
    return NextResponse.json(
      {order, {status: 201}}
      )



    // TODO: body = await request.json()
    // TODO: 검증 — 손님이 꼭 보내야 하는 칸이 없으면 400
    //       (힌트: items 가 비었나? shipping_info 있나? agree_privacy true인가?)
    // TODO: order = await createOrder(body)
    // TODO: return NextResponse.json(???, { status: ??? })  ← 성공 코드?
  } catch {
    // TODO: return NextResponse.json({ error }, { status: ??? })  ← 서버에러 코드?

    return NextResponse.json(
      {error: '님 크리티컬 이슈염'}
      {status: 501}
    )
  }
}
```

**셀프체크:** `json(본문, { status })` = **2인자** · 검증실패=400 · 성공=201 · 서버에러=500 · `return`을 같은 줄에(ASI 주의!)

---

## 문제 3 — service (`createOrder`) 🔴 어려움 (오늘의 핵심)

```ts
import { createClient } from '@/lib/supabase/server'
import type { CreateOrderInput, Order } from '@/types/order'

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const supabase = await createClient()

  // 0) 로그인 확인 — getUser() 구조분해로 user 꺼내고, 없으면 throw

  const { data: {user} } = await supabase.auth.getUser()
  if (!user) throw new Error ('로그인 하셈')

  // 1) 총액 서버 계산 — items.reduce (price_at_purchase × quantity 합, 초깃값 0)

  const paymentSum = input.items.reduce((sum, item) =>
    console.log('input.price_at_purchase:', input.price_at_purchase)
    console.log('item.price_at_purchase:', item.price_at_purchase)
    sum + item.price_at_purchase * item.quantity, 0
  )



  // 2) paymentId = crypto.randomUUID()
  const paymentId = crpto.randomUUID()

  // 3) ⭐ orders insert 1개 → .from('orders').insert({...}).select().single()

  const { data, error } = await supabase
    .from('orders')
    .insert({
      iser_id:
    })
  //    넣을 칸: user.id · 'pending' · 계산한 총액 · input.currency
  //            · paymentId · input.shipping_info · input.agree_*
  //    data를 order 로 받기 / orderError 처리

  // 4) ⭐ rows = input.items.map(item => ({ order_id: order.id, ...item 칸들 }))

  // 5) ⭐ order_items 에 rows(배열) 통째 insert / itemsError 처리

  // 6) return order as Order
}
```

**셀프체크(함정):**

- `input.user_id`·`input.total_krw` 쓰지 마 (깎은 칸=input에 없음 → **서버 변수**)
- 3번 `.select().single()` 빠지면 `order.id` 못 받음
- 4번 map 안에 **`order_id: order.id`** (연결 핵심)
- 5번은 `rows` 배열 그대로 insert (map 금지)
- reduce는 `(sum, item) => sum + ...`, 끝에 `0`

---

## 문제 4 — 페이지 배선 (`CartDrawer` 주문하기) 🟡 보통

```ts
// 장바구니 items[] 를 CreateOrderItemInput[] 로 바꾸고, 배송지·동의 합쳐서 mutate

const createOrder = useCreateOrder()

const handleCreateOrder = () => {
  on
}

// 주문하기 onClick:
// TODO: createOrder.mutate({
//   currency: 'KRW',
//   shipping_info: { ...폼값 },
//   agree_privacy: true,
//   agree_marketing: false,
//   items: items.map(??? → CreateOrderItemInput 모양),
// })
```

**셀프체크:** `onClick={() => ...}` 화살표로 감싸기 · cart의 `item.price_krw` → `price_at_purchase` 로 이름 바뀜 · `product_id`는 cart의 `item.id`

---

## ✅ 커밋 전 공통 함정 체크리스트 (노트43 + 이번 것)

- [ ] `fetch(url, { })` 객체 래퍼
- [ ] `NextResponse.json(본문, { status })` 2인자 (중첩 금지)
- [ ] `return` 줄바꿈 ASI (undefined 반환)
- [ ] `await createClient()` (async)
- [ ] `crypto` 오타
- [ ] 깎은 칸(input.X) vs 서버 변수 구분
- [ ] 단수/복수: `CreateOrderItemInput` vs `[]`
