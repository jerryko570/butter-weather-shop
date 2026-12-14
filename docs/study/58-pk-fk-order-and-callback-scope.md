# 58. 가격 검증은 왜 `product_id`로 할까 (PK/FK 순서) + map 바퀴마다 새 방(스코프)

> 한 줄: **가격 검증 시점엔 `order_items.id`가 아직 태어나지 않았다. 손에 있는 키는 `product_id` 하나뿐이다.** 그리고 `map` 안의 `const product`는 바퀴마다 새 방에서 새로 태어나서 충돌하지 않는다.
> 이어보기: 주문서 저장·order_id [[57-orders-insert-order-id-arrow-return-traps]] · 가격 검증 배열 흐름 [[56-price-verify-array-flow-map-find-reduce]] · 서버 함수 5칸 [[55-server-function-5-step-design]]
> 만든 날: 2026-12-14 (practice-08 `createOrder` 백지 재현 3회차)

---

## 1. ❓ 질문: `order_items.id`로 체크하면 안 돼?

안 된다. 이유는 두 가지다.

### 이유 1 — 순서상 아직 없다

```
① 장바구니(localStorage) → input.items   ← 가격 검증은 여기서 (product_id 사용)
② orders insert                          → DB가 orders.id(PK) 발급
③ order_items insert                     → DB가 order_items.id(PK) 발급
```

영수증을 출력하기도 전에 영수증 번호로 가격을 확인할 수는 없다.

### 이유 2 — 가리키는 대상이 다르다

| 키 | 가리키는 것 | 비유 |
|---|---|---|
| `products.id` (= `product_id`) | 상품 자체 (진짜 가격이 여기 있음) | 상품 바코드 |
| `order_items.id` | 특정 주문 안의 "한 줄" | 영수증 3번째 줄 번호 |

우리가 알고 싶은 건 "이 상품의 진짜 가격"이다. 그건 `products`에 있으니 바코드(`product_id`)로 찾아야 한다.

---

## 2. ⚠️ 내가 헷갈린 것: `order_items.id`는 FK가 아니라 PK

| 컬럼 | 종류 | 가리키는 곳 | 언제 정해지나 |
|---|---|---|---|
| `order_items.id` | **PK** (자기 번호) | 자기 자신 | ③ insert할 때 DB가 발급 |
| `order_items.order_id` | **FK** | `orders.id` | ②에서 받은 값을 내가 넣음 |
| `order_items.product_id` | **FK** | `products.id` | ① 처음부터 있음 (장바구니) |

- 부모의 PK(`orders.id`)가 먼저 나와야 자식이 그 값을 FK(`order_id`)로 받아 적을 수 있다.
- `order_items.id`는 자식이 태어날 때 받는 자기 주민번호라서 insert할 때 넣지 않는다.

---

## 3. 🐛 백지 재현에서 나온 버그 7개

| # | 전 | 후 | 이유 |
|---|---|---|---|
| 1 | `from '@'` | `'@/types/order'`, `'@/lib/supabase/server'` | 파일 경로를 알려줘야 찾아감 |
| 2 | `CreateInpotOrder` | `CreateInputOrder` | import한 이름과 같아야 함 |
| 3 | `createCleint` | `createClient` | 오타 |
| 4 | `.select('in, price_krw')` | `.select('id, name, price_krw')` | `in` 컬럼은 없음, `name`은 return에서 씀 |
| 5 | `.in('in', productIds)` | `.in('id', productIds)` | 첫 인자 = 비교할 **컬럼** 이름 |
| 6 | `const productsCheck = ...find((product) => ...)` + return에서 `product.id` | `const product = ...find((p) => ...)` | return에서 꺼내는 이름 = find 결과 이름 |
| 7 | `reduce((sum, item) => ...)` | `reduce(..., 0)` | 시작값 없으면 첫 `sum`이 객체 → `"[object Object]10000"` |

### 5번: `.in`이 두 번 나와서 헷갈림

```ts
.in('id', productIds)
 ↑    ↑
 │    └ 첫 번째 인자 = 컬럼 이름 (productIds와 짝인 컬럼)
 └ 메서드 이름 = SQL의 IN 연산자
```

SQL로 바꾸면 `WHERE id IN ('abc', 'def', ...)`. 컬럼이 있는지는 **실제 DB SQL을 열어서 확인**했다.

---

## 4. ⭐ 변수 세 겹 (6번 버그의 진짜 원인)

```ts
const verifiedItems = input.items.map((item) => {   // 🟦 최종 결과 (배열)
  const product = products.find((p) => p.id === item.product_id)
  //    🟨 한 바퀴 동안만      🟥 find가 찾는 동안만
  if (!product) throw new Error('제품없음')
  return {
    product_id: product.id,
    product_name: product.name,
    quantity: item.quantity,           // 🙋 손님 값은 수량만
    price_at_purchase: product.price_krw,  // 🖥️ 가격은 DB 값
  }
})
```

| 변수 | 무엇 | 얼마나 사나 |
|---|---|---|
| 🟥 `p` | DB 상품을 하나씩 집어 보는 손 | `find`가 찾는 동안만 |
| 🟨 `product` | 찾아낸 상품 1개 (바구니) | `map` 한 바퀴 동안만 |
| 🟦 `verifiedItems` | 모든 바퀴의 `return`을 모은 배열 | 함수 끝까지 → **최종값** |

비유: `find`는 진열대를 한 칸씩 도는 직원이다. `p`는 직원이 **잠깐 손에 든 물건**이고, 다 찾으면 바구니(`product`)에 담아서 건네준다. 밖에서는 손이 아니라 바구니에서 꺼내야 한다.

### 2개 담은 장바구니로 따라가기

```
input.items = [ {product_id:'abc', quantity:2}, {product_id:'def', quantity:1} ]

🔁 1바퀴 (abc) → product = {id:'abc', name:'키링', price_krw:5000}
               → return {product_id:'abc', ..., quantity:2, price_at_purchase:5000}
🔁 2바퀴 (def) → product = {id:'def', name:'팔찌', price_krw:8000}   ← 새 product
               → return {product_id:'def', ..., quantity:1, price_at_purchase:8000}

✅ verifiedItems = [1바퀴 return, 2바퀴 return]
```

---

## 5. ❓ 2바퀴에서 `const product`를 또 선언하는데 왜 에러가 안 나?

**`map`이 바퀴마다 화살표 함수를 새로 호출하고, 호출할 때마다 새 방(스코프)이 생기기 때문이다.**

```ts
input.items.map((item) => {   // ← 바퀴마다 이 함수가 "새로 호출"됨
  const product = ...         // ← 그 호출의 방 안에서만 사는 변수
  return {...}
})                            // ← 호출이 끝나면 방도 같이 사라짐
```

```
1바퀴 호출 → 🏠 방1 생성 → const product (방1 거) → return → 방1 철거
2바퀴 호출 → 🏠 방2 생성 → const product (방2 거) → return → 방2 철거
```

- 같은 이름이어도 **서로 다른 방에 있는 다른 변수**라 충돌하지 않는다.
- 에러는 **같은 방 안에서** `const product`를 두 번 쓸 때만 난다.
- `const`는 "이 방 안에서 다시 대입 금지"라는 뜻이지 "영원히 하나"라는 뜻이 아니다.

---

## 6. 🔜 다음

`orders` insert 후 `orders.id`를 돌려받으려면 `.insert({...})` 뒤에 무엇을 붙일까? (힌트: "돌려줘" + "한 줄만") → 정답은 [[57-orders-insert-order-id-arrow-return-traps]] 1번.
