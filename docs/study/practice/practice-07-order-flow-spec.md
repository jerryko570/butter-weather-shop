# 연습07 — 주문 전체흐름 "문장 설계도" 📝→⌨️

> 목표: **코드 안 보고, 문장만 읽고 처음부터 끝까지 타이핑.**
> 순서: ① 타입 → ② api 훅 → ③ route → ④ service → ⑤ 페이지
> 방식: 각 문장을 코드로 "번역". 다 치면 hover 셀프채점 → "됐어" 하면 대조.
> ※ 타입은 **실제 DB 기준**(agree\_\* 없음 · updated_at 있음).

---

## ① 타입 (`src/types/order.ts`)

1. 주문 상태 유니온 타입 `StatusOrder`를 만든다. 값 5개: 대기(pending)·결제됨(paid)·배송중(shipped)·완료(done)·취소(cancelled).

```ts
export type StatusOrder = 'pending' | 'paid' ' | 'shipped' | 'done' ' | 'cancelled'
```

2. 통화 유니온 `CurrencyOrder` — 'KRW'와 'USD' (**대문자**).

```ts
export type CurrencyOrder = 'KRW' | 'USD'
```

3. 결제수단 유니온 `PaymentMethodOrder` — 'toss'와 'stripe'.

```ts
export type PaymentMethodOrder = 'toss' | 'stripe'
```

4. 배송지 묶음 인터페이스 `ShippingInfo`를 만든다. 이름·전화·주소·우편번호는 각각 문자열. 배송메모(memo)는 **선택**이라 물음표(`?`)를 붙인 문자열.

```ts
export interface ShippingInfo {
  name: string
  phone_number: string
  address: string
  zipcode: string
  memo?: string
}
```

5. `Order` 인터페이스(= DB가 돌려주는 완성본, 실제 orders 컬럼대로):
   - id는 문자열.
   - user_id는 문자열인데 **비어있을 수 있음**(`| null`).
   - status는 StatusOrder.
   - total_krw·total_usd는 숫자인데 비어있을 수 있음.
   - currency는 CurrencyOrder.
   - payment_method는 PaymentMethodOrder인데 비어있을 수 있음.
   - payment_id는 문자열인데 비어있을 수 있음.
   - shipping_info는 ShippingInfo인데 비어있을 수 있음.
   - created_at·updated_at은 문자열.
   - ※ agree_privacy·agree_marketing 칸은 **없다.**

```ts
export interface Order {
  id: string // DB PK
  user_id: string
  status: StatusOrder
  total_krw: number | null
  total_usd: number | null
  currency: CurrencyOrder
  payment_method: PaymentMethodOrder | null
  payment_id: string | null
  shipping_info: ShippingInfo | null
  created_at: string
  updated_at: string
  agree_privacy: boolean
  agree_marketing: string
}
```

6. `OrderItem` 인터페이스(상품 줄 완성본): id·order_id는 문자열. product_id는 문자열인데 비어있을 수 있음. product_name은 문자열. option은 문자열인데 비어있을 수 있음. quantity·price_at_purchase는 숫자. created_at은 문자열.

```ts
export interface OrderItem {
  id: string // DB
  order_id: string // FK 서버
  product_id: string | null // 유저
  product_name: string // 유저 - snapshot
  option: string | null // 유저
  quantity: number // 유저
  price_at_purchase: number // 서버 - snapshot
  created_at: string // DB
}
```

7. `CreateOrderItemInput` — OrderItem에서 서버·DB가 채우는 3칸(id·order_id·created_at)을 **Omit으로 깎은** 타입. 8. `CreateOrderInput` — Order에서 서버·DB가 채우는 칸을 전부 **Omit으로 깎고**(id·user_id·status·total_krw·total_usd·payment_method·payment_id·created_at·updated_at), 거기에 **`&`로** `items`(CreateOrderItemInput **배열**)를 더한 타입. → 남는 손님 칸은 currency·shipping_info뿐.

```ts
export type CreateOrderItemInput = Omit<
  OrderItem,
  'id' | 'order_id' | 'created_at'
>

export type CreateOrderInput = Omit<
  Order,
  | 'id'
  | 'user_id'
  | 'status'
  | 'total_krw'
  | 'total_usd'
  | 'payment_method'
  | 'payment_id'
  | 'created_at'
  | 'updated_at'
> & { items: CreateOrderItemInput[] }
```

---

## ② api 훅 (`src/hooks/useCreateOrder.ts`)

1. tanstack react-query에서 `useMutation`을 import.
2. 방금 만든 `CreateOrderInput`·`Order`를 타입으로 import.
3. `postOrder`라는 async 함수를 만든다. 입력은 CreateOrderInput, 반환은 `Promise<Order>`.
   - 안에서 fetch로 `/api/orders`에 요청. **두 번째 인자는 객체** `{ }`: method는 'POST', headers에 Content-Type을 application/json, body는 input을 JSON.stringify.
   - 응답(res)이 ok가 **아니면**: 응답 json에서 error를 꺼내 `Error`를 throw.
   - ok면 `res.json()`을 return.

4. `useCreateOrder` 훅을 `export const`로. 안에서 `useMutation`을 return하되 mutationFn에 postOrder를 넣는다.

```ts
import { useMutation } from '@'
import { CreateOrderInput, Order } from '@'

async function postOrder(input: CreateOrderInput): Promise<Order> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!res.ok) {
    const { error } = await res.json()
    throw new Error(error ?? '주문실패')
  }

  return res.json()
}

export const useCreateOrder = () => {
  return useMutation({
    mutationFn: postOrder,
  })
}
```

---

## ③ route (`src/app/api/orders/route.ts`)

1. next/server에서 `NextResponse`를 import. service에서 `createOrder`를 import.
2. `POST`라는 async 함수를 export. 인자는 request(Request 타입).
3. **try** 안에서:
   - body = await request.json()
   - **검증**: 손님이 꼭 보내야 하는 게 없으면 거부 — currency가 없거나 · shipping_info가 없거나 · items가 비었으면(길이 0) → NextResponse.json으로 에러 응답. 본문엔 error 메시지, **두 번째 인자**로 `{ status: 400 }`. 그리고 return. ⚠️ **return은 같은 줄에** (줄바꿈하면 undefined 반환).
   - order = await createOrder(body)
   - **성공**: `NextResponse.json(order, { status: 201 })`를 return.
4. **catch**: 본문에 에러 메시지, `{ status: 500 }`로 NextResponse.json을 return.

```ts
import { NextResponse } from '@'
import { createOrder } from '@'

export async function POST(request: Request) {
   try {
      const body = await request.json()

      if (
         !body.currency ||
         !body.shipping_info
   ){

      return NextResponse.json(
         {error: '님 전부 입력하셈'}
         {status: 400}
      )
   }
      const order = await createOrder(body)
      return NextResponse.json(
         order, {status: 201}
      )
   } catch {
      return NextResponse.json(
         {error: '님 크리티컬 이슈입니다.'}
         {status: 500}
      )
   }
}


```

---

## ④ service (`src/services/order.service.ts`)

1. `@/lib/supabase/server`에서 `createClient`, 그리고 타입 2개를 import.
2. `createOrder` async 함수를 export. 입력 CreateOrderInput, 반환 `Promise<Order>`.
3. supabase = await createClient().
4. **로그인 확인**: supabase.auth.getUser()를 await하고 **`{ data: { user } }`로 구조분해**. user가 없으면 Error throw.
5. **총액 계산**: input.items를 reduce. `(sum, item) => sum + item.price_at_purchase * item.quantity`, 시작값은 **0**. 결과를 변수(예: total_krw)에.
6. paymentId = crypto.randomUUID().
7. **orders 표지 1개 insert**:
   - `supabase.from('orders').insert({ ... })` 뒤에 **`.select().single()`**을 붙이고 await.
   - 넣을 칸: user_id엔 **user.id**, status엔 'pending', total_krw엔 **계산한 총액**, currency엔 input.currency, payment_id엔 **paymentId**, shipping_info엔 input.shipping_info.
   - 결과를 **`{ data: order, error: orderError }`**로 받기. orderError 있으면 throw.
8. **줄 변환**: input.items.**map**으로 각 item을 insert할 모양으로. 각 객체에 **order_id엔 order.id**(방금 만든 표지 번호), product_id·product_name·option·quantity·price_at_purchase는 item에서. → rows 변수에.
9. **order_items에 rows(배열) 통째 insert**. `{ error: itemsError }`로 받고 있으면 throw.
10. `return order as Order`.

```ts
import { createClient } from '@'

export async function  createOrder(input: createOrder): Promise<Order> {
   const supabase = await createClient()
   conat { data: {user}} = await supabase.auth.getUser()
   // supabase에서 꺼냄-> 세션 = 쿠키에 저장
   // 나중에 주문할 때 서버가 물어봄 -> supabase.auth.getUser()
   // 지금 로그인한 사람 누구? - { data: {user: {id~~}} }
   // 그 user.id를 orders.user_id에 넣음
   // 로그인 -> supabase에서 발급 하고 쿠키에 보관
   // getUser() -> 이 출입증 누구임  ???

   const orderSum = input.items.reduce((sum, item) =>
      sum + item.price_at_purchase * item.quantity, 0
   )

   const paymentId = crypto.randomUUID()

   const { data: order, error: orderError } = await supabase
   .from('orders')
   .insert({
      // 지금 값이 있고 orders 테이블 칸에고 DB가 자동 안 만드는것 안넣는다
      // 이 줄을 urder에 넣어라
      user_id: user.id,
      status: 'pending',
      total_krw: orderSum,
      currency: input.currency,
      payment_id: paymentId,
      shipping_info: input.shipping_info,
   })
   .select() // await select 기다려야 map 가능.. 이 줄 돌려줘
   .single() // 객체 1개로

   const row = input.items.map((item) =>
     ({
      order_id: order.id,
      product_id


     })
   )

/8. **줄 변환**: input.items.**map**으로 각 item을 insert할 모양으로. 각 객체에 **order_id엔 order.id**(방금 만든 표지 번호), product_id·product_name·option·quantity·price_at_purchase는 item에서. → rows 변수에.

}


```

---

## ⑤ 페이지 배선 (`CartDrawer` 주문하기)

1. useCreateOrder를 불러 createOrder 변수에.
2. 주문하기 버튼 onClick에 **화살표 함수**로 `createOrder.mutate(...)`를 호출.
3. mutate에 넘길 객체: currency는 'KRW', shipping_info는 폼 값, items는 장바구니 items를 **map**으로 CreateOrderItemInput 모양으로 변환.
   - map 안에서: product_id엔 cart item의 **id**, product_name엔 name, option엔 option(없으면 null), quantity엔 quantity, price_at_purchase엔 cart의 **price_krw**.

---

## ✅ 타이핑 후 hover 셀프채점 (함정)

- [ ] fetch(url, **{ }**) 객체 래퍼 · body: JSON.stringify
- [ ] NextResponse.json(본문, **{ status }**) = 2인자 (중첩 금지)
- [ ] return **같은 줄**에 (ASI 주의)
- [ ] **await** createClient() (async)
- [ ] **crypto** 오타
- [ ] reduce 안은 **item.** (input 아님) + 초깃값 **0**
- [ ] getUser는 **{ data: { user } }** 구조분해
- [ ] **.select().single()** 빠뜨리지 말기 (order.id 받으려고)
- [ ] map 안에 **order_id: order.id**
- [ ] rows는 **배열 그대로** insert (map 금지)
- [ ] 단수 CreateOrderItemInput vs 복수 **[]**
- [ ] 오타: stiring→string · iser_id→user_id · option은 string|null
