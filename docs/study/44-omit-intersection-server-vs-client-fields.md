# 노트44 — 입력타입 설계: Omit(빼기) · &(더하기) · 누가 칸을 채우나

> 한 줄: **DB의 한 줄(row)은 세 손이 나눠 채운다.** 입력타입은 그중 "손님 손" 칸만 추린 것.
> 관련: [[42-network-payload-response-input-output-type]](입력≠출력) · [[28-reduce-immutability-module-syntax]](reduce 총액) · [[04-join]](박제·테이블 분리)

---

## 1. 심장 개념 — 한 row는 "세 손"이 나눠 채운다

`Order` 12칸을 **누가 채우나**로 나누면:

| 손 | 채우는 칸 | 언제 |
| --- | --- | --- |
| ✍️ **손님(브라우저)** | currency · shipping_info · agree_privacy · agree_marketing · items | 주문 폼에서 |
| 🖥️ **서버(service.ts)** | user_id(세션) · total_krw(계산) · payment_id(생성) · status('pending') | 주문 처리할 때 |
| 🗄️ **DB(Postgres)** | id · created_at | insert 되는 순간 자동 |

→ 손님은 12칸 중 **4~5칸만** 채운다. 나머지는 **몰라도 되고, 믿어서도 안 된다**(위조 방지).

---

## 2. 그래서 타입이 2개로 갈린다 (입력 ≠ 출력)

```
Order            = 다 채워진 완성 영수증 (12칸 전부)   ← 출력(서버/DB → 손님), 크다
CreateOrderInput = 손님이 연필로 쓸 칸만 그린 빈 양식  ← 입력(손님 → 서버), 작다
```

- **입력**(보내는 것) = 작다 (손님 몫만)
- **출력**(받는 것) = 크다 (전부 채워짐)
- Purchase 때랑 동일: `CreatePurchaseInput`(5칸) vs `Purchase`(13칸). [[42-...]]

---

## 3. Omit = "Order 복사해서 지우개로 몇 칸 지우기"

손님용 타입을 처음부터 새로 타이핑할 수도 있지만, 이미 `Order`에 똑같은 칸을 다 써놨다.
그래서 **"Order를 복사하고, 서버·DB가 채울 칸만 지워"** = `Omit`.

```ts
Omit<Order, 'id' | 'user_id' | 'status' | 'total_krw' | 'total_usd'
          | 'payment_method' | 'payment_id' | 'created_at'>
//    ↑틀        ↑ 이 칸들을 지움
```

**Omit의 이득 2개:**
1. 안 겹침 — shipping_info 타입을 Order에 한 번만 씀 (DRY)
2. 자동 따라감 — Order에 칸 추가되면 input도 자동 반영(지운 것만 빼고)

---

## 4. & = "지우고 남은 것에 밖에서 한 칸 더 붙이기" ⭐왜 items?

**문제:** 손님은 `items`(장바구니)도 보내는데, `Order`엔 items 칸이 **없다.**
**왜 없나?** DB에서 주문/상품줄이 **두 테이블로 쪼개져** 있어서:

```
orders (표지)        ← items 칸 없음 (user·총액·배송지만)
order_items (줄들)   ← 상품 줄은 여기 따로. order_id로 연결
```

`Order` 타입은 `orders` 테이블을 비춘 것 → items 칸이 없다.

**근데 손님은 한 봉투에 같이 보낸다:** `{ 배송지, 동의, 통화, items[] }` 한 번에.
그래서 입력타입이 둘을 **합쳐야** 한다:

```ts
export type CreateOrderInput =
  Omit<Order, 서버칸>            // 표지 양식 (orders에서 깎음)
  & { items: CreateOrderItemInput[] }   // 상품 줄목록 (orders엔 없던 것 — 밖에서 더함)
```

**핵심:** `Omit`은 **있는 칸을 빼기**만 한다 → 없던 items는 못 만든다 → **밖에서 `&`로 더한다.**

- **Omit = 빼기(안에서) 🔪**
- **& = 더하기(밖에서) ➕**

비유: `Order`는 "영수증 **표지** 양식"이라 줄 칸이 없다. 손님은 표지 + **줄목록 종이**를 한 봉투에 같이 보낸다. Omit은 표지를 깎는 도구라 줄목록을 못 만든다 → `&`로 줄목록 한 장을 봉투에 끼워넣는다.

그리고 서버(service.ts)가 이 한 봉투를 받아 **다시 둘로 쪼개** insert: 표지→`orders`, items→`order_items`(map으로 order_id 붙여서).

---

## 5. 실전 규칙 (service.ts에서 바로 쓰임)

```
input.XXX      = 손님이 보낸 칸 (Omit에서 안 깎은 것)
서버가 만든 변수 = 깎은 칸 (user.id · paymentTotal · paymentId)
```

> 깎은 건 input에 **없으니** 서버 변수로, 안 깎은 건 input에서.

```ts
.from('orders')
.insert({
  user_id: user.id,          // 서버(getUser) — 깎음
  total_krw: paymentTotal,   // 서버(reduce) — 깎음
  payment_id: paymentId,     // 서버(randomUUID) — 깎음
  status: 'pending',         // 서버 고정 — 깎음
  currency: input.currency,            // 손님 — 안 깎음 ✅
  shipping_info: input.shipping_info,  // 손님 — 안 깎음 ✅
  agree_privacy: input.agree_privacy,
  agree_marketing: input.agree_marketing,
})
```

**버그 패턴:** `input.user_id`·`input.payment_id`·`input.total_krw`는 **깎은 칸이라 input에 없다** → "그런 거 없는데?" 에러. 서버 변수를 넣어야 함.

---

## 6. 그림 한 장

```
        ┌──────── CreateOrderInput (손님이 보냄, 작다) ────────┐
손님 ──▶ │ currency · shipping_info · agree_* · items[]        │
        └───────────────────────┬─────────────────────────────┘
                                │ service.ts가 받아서
                                ▼
         서버가 빈칸 채움:  user.id · paymentTotal · paymentId · status
                                │ insert
                                ▼
         DB가 자동 채움:    id · created_at
                                ▼
        ┌────────── Order (완성 영수증, 12칸, 크다) ───────────┐
        │ 손님칸 + 서버칸 + DB칸 = 전부 채워짐                 │ ──▶ 돌려받음
        └──────────────────────────────────────────────────────┘
```

입력(작음) → 서버·DB가 빈칸 채움 → 출력(완성, 큼). **Omit=입력 양식을 Order에서 깎는 도구, &=items 한 칸 덧붙이는 도구.**
