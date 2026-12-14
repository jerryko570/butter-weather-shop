# 57. 주문서 저장과 `order_id` 붙이기, 그리고 화살표 함수 함정

> 한 줄: **`orders.id`는 DB가 insert 순간 발급하고, `.select()`로 돌려받은 `orders` 변수에서 꺼내 상품 줄마다 `order_id`라는 이름표로 새로 붙인다.** items에도, 스프레드에도 없다.
> 이어보기: 가격 검증 배열 흐름 [[56-price-verify-array-flow-map-find-reduce]] · 서버 함수 5칸 [[55-server-function-5-step-design]] · 누가 채우나 [[45-who-fills-the-column-nullable-vs-default]] · Omit [[44-omit-intersection-server-vs-client-fields]]
> 만든 날: 2026-12-11 (practice-08 `createOrder` 백지 재현 2회차)

---

## 1. ⭐ 이번 회차 정답 흐름 (③ 이후)

```ts
// ③ 총액: 시작값 0 필수
const total_krw = verifiedItem.reduce(
  (sum, item) => sum + item.price_at_purchase * item.quantity,
  0
)

// ④-1 주문서 머리말 저장 → DB가 id 발급 → .select()로 돌려받음
const { data: orders, error: ordersError } = await supabase
  .from('orders')                 // ← 체인은 점(.)으로만. 콤마 금지
  .insert({
    user_id: user.id,             // 🖥️ 서버 (위에서 받은 user 변수)
    total_krw,                    // 🖥️ 서버 (단축 속성 = total_krw: total_krw)
    currency: 'KRW',              // 🖥️ 서버 고정
    payment_method: 'toss',       // 🖥️ 서버 고정
    payment_id: paymentId,        // 🖥️ 서버 (위에서 crypto.randomUUID()로 만들어 둬야 함)
    shipping_info: input.shipping_info,  // 🙋 손님
  })
  .select()
  .single()
if (ordersError) throw ordersError

// ④-2 상품 줄마다 주문번호 이름표 붙이기
const rows = verifiedItem.map((item) => ({ ...item, order_id: orders.id }))

// ④-3 상품 줄 저장 (돌려받아 쓸 데 없으니 select 없음)
const { error: itemsError } = await supabase.from('order_items').insert(rows)
if (itemsError) throw itemsError

// ⑤
return orders
```

---

## 2. ⭐ `order_id`는 어디서 오나

### 이름표(키) vs 값

```ts
{ ...item, order_id: orders.id }
//         ^^^^^^^^  ^^^^^^^^^
//         이름표     값을 가져올 곳
//         (새로 만듦) (위에서 만든 변수)
```

- **콜론 왼쪽** = 새로 붙일 포스트잇 이름. 어디서 꺼내올 필요 없이 그냥 쓰면 생김
- **콜론 오른쪽** = 포스트잇에 적을 내용. 이미 존재하는 변수에서 꺼냄

### 이미 해본 똑같은 모양

| | 이름표 | 값 | 값이 태어난 줄 |
|---|---|---|---|
| 로그인 | `user_id:` | `user.id` | `const { data: { user } } = await supabase.auth.getUser()` |
| 주문번호 | `order_id:` | `orders.id` | `const { data: orders } = await supabase.from('orders').insert().select().single()` |

### 같은 값, 테이블마다 다른 이름

| 값 | 원래 테이블에서 | order_items에서 |
|---|---|---|
| `'a'` | products의 `id` | `product_id` |
| `'9f3c'` | orders의 `id` | `order_id` |

`find`에서는 이름이 다른 두 칸을 **비교**했고, 지금은 **옮겨 적기**예요. `order_id`는 **외래키(FK)**: "이 상품 줄은 저 주문서 소속"이라는 표시. DB는 존재하는 id인지 검사만 하고 **채워주지 않아요.**

### 시간 순서로 보면 답이 하나뿐

```
1. 손님이 장바구니에 담음   → 주문번호 아직 없음 (items에 order_id 없음, Omit)
2. 서버가 orders insert    → 🗄️ DB가 '9f3c' 발급 (default uuid)
3. .select().single()      → orders 변수에 저장
4. rows 만들기             → orders.id 꺼내서 줄마다 적기   ← 여기
5. order_items insert      → 🗄️ 줄마다 order_items.id 따로 발급
```

주문번호는 **2번에서 처음 태어나요.** 그래서 1번에서 온 `items`나 `...item` 스프레드에는 있을 수가 없어요.

### ❌ 내가 세웠던 가설들

| 가설 | 왜 아닌가 |
|---|---|
| `items`(`CreateInputOrderItem[]`)에 이미 있다 | Omit돼서 손님은 안 보냄. 손님은 주문번호를 모름 |
| `...item` 스프레드로 뿌려서 가져온다 | 스프레드는 item에 **원래 있던 칸만** 복사. order_id는 뒤에서 **새로 붙임** |
| `orders.items.map` | orders는 머리말. items 칸 없음 → 도는 건 `verifiedItem` |
| `order_id: item.id` | 장바구니 줄엔 id 없음 → 주문서의 id |

### 주석 단어

- `price_at_purchase`: 원래 있던 값을 **갈아 끼움**
- `order_id`: 원래 없던 칸을 **새로 붙임**

---

## 3. `.insert().select().single()`이 돌려주는 것

| | 범위 |
|---|---|
| 세로(칸) | `.select()` 빈칸 = **모든 칸** (`'*'`) |
| 가로(줄) | **방금 insert한 줄만**. 테이블 전체 아님 |
| 모양 | `.single()` → 객체 하나 `{ }` |

```ts
orders = {
  id: '9f3c...',                 // 🗄️ DB default
  status: 'pending',             // 🗄️ DB default
  created_at, updated_at,        // 🗄️ DB default / trigger
  user_id, payment_method, payment_id, currency, total_krw,   // 🖥️ 서버
  total_usd: null,               // 아무도 안 채움
  shipping_info: {...},          // 🙋 손님
}
```

- `.select()`를 빼면 저장은 되지만 `data = null`. **생기는 것과 받는 것은 별개.**
- 오타(`ordres`, `currencny`)면 `orders = null`, `ordersError = { message, code, details, hint }`
- `total_krw`를 빼먹으면 에러 없이 `null`로 저장. **조용히 틀리는 게 더 위험**
- `status`는 DB default `'pending'`이 있어서 안 보내도 안전 (default = 안전망)

### Omit = "손님이 못 쓰는 칸"이지 "저장 안 되는 칸"이 아님

```ts
createOrder(input: CreateInputOrder): Promise<Orders>
//                 ^^^^^^^^^^^^^^^^           ^^^^^^
//                 들어오는 신청서 (Omit됨)      나가는 완성본 (전체)
```

| | 신청서 `CreateInputOrder` | 완성본 `Orders` |
|---|---|---|
| Omit된 9칸 (id, user_id, status, total_krw…) | ❌ 없음 | ✅ 있음 (서버·DB가 채움) |
| `currency`, `shipping_info` | ✅ | ✅ |
| `items` | ✅ (`&`로 추가) | ❌ **없음** (order_items 테이블로 감) |

---

## 4. ⭐ 화살표 함수 함정 3종

```ts
(item) => item.product_id                    // ✅ 짧게: 자동 return
(item) => { return item.product_id }         // ✅ 길게: 몸통 + 직접 return
(item) => { item.product_id }                // ❌ 몸통인데 return 없음 → undefined
(item) => return item.product_id             // ❌ 몸통 없이 return → 문법 에러

(item) => ({ ...item, order_id: x })         // ✅ 객체 바로 돌려주기: ( )로 감싸기
(item) => { ...item, order_id: x }           // ❌ { }가 몸통으로 읽힘 → 문법 에러
```

> **`=>` 뒤에 `{`가 보이면 `return`을 찾아라. `return`은 `{ }` 몸통 안에서만.**

가장 무서운 건 세 번째 줄이에요. `productIds = [undefined, undefined]`가 돼도 **에러가 안 나요.** `.in`이 빈 결과를 주고, find에서 전부 "상품 없음"이 돼서 원인 찾기가 어려워요.

---

## 5. 그 밖의 함정

### 섀도잉: 안쪽 매개변수 이름을 바깥과 겹치지 않기

```ts
input.items.map((item) => {
  products.find((item) => ...)      // ❌ 안쪽 item이 바깥 item을 가림
  products.find((product) => product.id === item.product_id)   // ✅
})
```

매개변수 이름표와 몸통에서 부르는 이름도 맞아야 해요. `(item) => product.id`는 ReferenceError.

### `return` 아래 줄은 죽은 코드

```ts
return { ...item, price_at_purchase: productCheckItem.price_krw }
if (!productCheckItem) throw ...    // ❌ 절대 실행 안 됨 → undefined.price_krw 💥
```

순서: **찾기 → 없으면 throw → 있으면 return**

### `reduce` 시작값

```ts
verifiedItem.reduce((sum, item) => sum + ..., 0)   // ✅
verifiedItem.reduce((sum, item) => sum + ...)      // ❌ sum = 첫 객체 → "[object Object]456"
```

합계 `0` · 배열 모으기 `[]` · 객체 모으기 `{}`

### 체인은 점으로만

```ts
.from('orders'),   // ❌ 콤마가 체인을 끊음
.from('orders')    // ✅
```

### 만든 적 없는 변수

`paymentId`를 쓰려면 위에서 `const paymentId = crypto.randomUUID()`가 있어야 해요. 백지 재현 때 통째로 빠뜨리기 쉬워요.

### 이름 오타

`productChecItem` (k 누락). VS Code에서 변수를 더블클릭하면 같은 이름이 하이라이트돼요. 안 되는 게 오타예요.

---

## 6. 2회차 백지 재현 결과

| 단계 | 1회차 (12-10) | 2회차 (12-11) |
|---|---|---|
| `await createClient()` | ❌ | ✅ (지적 후) |
| `productIds` | ✅ | ❌ `{ }` return 누락 → ✅ |
| `.select` / `.in` / error | ✅ | ✅ 혼자 |
| find 매개변수 | `p` / `product` 혼동 | `item` 섀도잉 → ✅ |
| throw 위치 | ✅ | ❌ return 뒤 → ✅ |
| `productCheckItem.price_krw` | 여러 번 헤맴 | ✅ (지적 1번) |
| `verifiedItem` 모양 주석 | ❌ 카드 모양 | ❌ 아직 카드 모양 ← **다음에 꼭** |
| reduce | 배열 선택 헤맴 | ✅ 배열 / ❌ 시작값 |
| orders insert | 오타 3개 · total_krw 누락 | 오타 해결 · total_krw ✅ / 콤마 · user_id · paymentId ❌ |
| rows | `orders.map` | `orders.items.map` · `item.id` → 개념 정리 완료 |

배열 메서드 선택은 안정됐어요. 이제 흔들리는 건 **"이 값은 어느 변수에서 오나"** (출처 추적)예요.

---

## 7. 셀프 체크

1. `(item) => { item.product_id }`의 결과는? 왜 에러가 안 나나요?
2. `order_id: orders.id`에서 콜론 왼쪽과 오른쪽은 각각 뭔가요?
3. `user_id: user.id`와 `order_id: orders.id`의 공통점은?
4. 장바구니(`items`)에 `order_id`가 있을 수 없는 이유를 **시간 순서**로 설명해 보세요.
5. `.insert().select().single()`은 테이블 전체를 돌려주나요?
6. `CreateInputOrder`에서 Omit된 `total_krw`는 완성본 `orders`에 있나요?
7. `rows`를 만들 때 도는 배열은? `orders`를 돌면 안 되는 이유는?
8. reduce에 시작값 `0`을 빼먹으면 어떻게 되나요?

---

## 8. 다음 회차 체크리스트

- [ ] `verifiedItem` 주석을 **장바구니 줄 모양**으로: `{ product_id, product_name, quantity, price_at_purchase: 15000 }`
- [ ] `const paymentId = crypto.randomUUID()` 빠뜨리지 않기
- [ ] orders insert에 `user_id: user.id`
- [ ] `.from('orders')` 뒤 콤마 없음
- [ ] `rows`: `verifiedItem.map((item) => ({ ...item, order_id: orders.id }))`
- [ ] order_items insert + `itemsError` 처리 + `return orders`
- [ ] (보안 다음 단계) `...item` 스프레드 → 칸 직접 지정, `product_name`도 DB 값으로
