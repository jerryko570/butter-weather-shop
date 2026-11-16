# 53. page 배선 — mutate에 items.map (cart 모양 → order 모양 번역)

> 한 줄: **page에서 `mutate`에 넣는 건 `CreateInputOrder`(= `{ currency, shipping_info, items }`)뿐.** 그중 `items`만 **map으로 번역** — cartStore 모양(`id·name·price_krw`)을 order 모양(`product_id·product_name·price_at_purchase`)으로. **key=order 이름(좌변) / value=cart에서 꺼냄(우변).** 타입이 "map이 만들 모양"을 정한다.
> 이어보기: 입력≠출력 [[47-why-input-types-exist-blank-form]] · 입력 추적 [[51-input-body-tracing-array-vs-element]] · 쓰기 패턴 [[54-write-pattern-generalization-pure-user-data]] · 훅 [[50-usecreateorder-hook-worker-vs-hook-naming-url]]

---

## 1. ⭐ mutate에 뭘 넣나 = `CreateInputOrder` (타입을 봐라 — purchase 아님!)

```ts
createOrder.mutate({
  currency: 'KRW',      // 🙋 1층 (주문 전체)
  shipping_info: null,  // 🙋 1층
  items: [...],         // 🙋 1층 (상품 목록 칸)
})
```
- **뭘 넣을지 모르면 → `CreateInputOrder` 타입을 읽는다** (= `{ currency, shipping_info, items }`).
- ⚠️ **purchase 보지 마** — purchase는 "상품 1개" 기능(별개). order는 "장바구니 전체". product_id가 둘 다 있어서 헷갈리지만 **이름만 같고 다른 타입**.

---

## 2. ⭐⭐ 2층 구조 — 1층(주문) vs 2층(각 상품)

```ts
createOrder.mutate({
  currency: 'KRW',               // 1층
  shipping_info: null,           // 1층
  items: items.map((item) => ({  // 1층 (상품 목록 칸)
    product_id: item.id,         // 2층 (각 상품) ★ product_id는 여기!
    product_name: item.name,     // 2층
    price_at_purchase: item.price_krw,  // 2층
    quantity: item.quantity,     // 2층
  })),
})
```
- **1층**(currency·shipping·items) = 주문 전체 / **2층**(product_id·name·price·quantity) = 각 상품(items.map 안).
- 흔한 실수: product_id를 **1층(맨 위)**에 넣음 → 2층(items 안)으로!
- 비유 🧾 영수증: 전체(통화·배송지·품목목록) / 품목 하나(상품명·수량·가격).

---

## 3. ⭐ map은 왜 `items`에만? — 배열 + 이름 번역

```
currency·shipping_info = 값 1개 → 그냥 씀 (map 불필요)
items                  = 배열(여러 상품) + 이름 다름 → map 필요!
```
map이 필요한 이유 2개:
1. **배열**(장바구니 상품 여러 개) → "하나씩" 처리 → map
2. **이름 번역**(cart 이름 ≠ order 이름) → 하나씩 바꿔야 → map

---

## 4. ⭐⭐ key : value — 좌변=order / 우변=cart

```ts
product_id: item.id
//  ↑key(좌변)   ↑value(우변)
// order 칸 이름   cart에서 꺼냄 (★ cart 이름!)
```
- **key(좌변)** = order 타입 이름 (product_id, product_name...). "목적지".
- **value(우변)** = cart(item)에서 꺼낸 값. "재료". **cart의 실제 칸 이름**을 써야 함.

### ⚠️ cart엔 order 이름이 없다 (실측)
```ts
// cartStore CartItem 실제 모양:
{ id, slug, name, price_krw, price_usd, image, quantity }
//  ↑         ↑     ↑                            ↑
product_id←item.id  product_name←item.name  price_at_purchase←item.price_krw  quantity←item.quantity
```
→ cart엔 `product_id`·`product_name`·`price_at_purchase`가 **없음**(그건 order 이름). 우변은 **cart 이름**(`item.id` 등). `item.product_id` ❌.
→ **quantity만 이름이 같아서** 그대로.

---

## 5. ⭐ 타입이 "map이 만들 모양"을 정한다

```ts
items: CreateInputOrderItem[]   ← "이 모양 배열 넣어" (타입이 요구)
   ↑ map이 그 모양으로 만들어 채움
items.map((item) => ({ product_id, product_name, price_at_purchase, quantity }))
                      └ CreateInputOrderItem의 4칸 → 그래서 이 4개!
```
- `CreateInputOrderItem = Omit<OrderItem, 'id'|'order_id'|'created_at'>` = `{ product_id, product_name, quantity, price_at_purchase }`.
- **items 칸이 `CreateInputOrderItem[]`를 요구** → map이 그 4칸을 만들어야 함. **타입이 map 내용을 결정.**

---

## 6. 문법 — `=> ({ })` 괄호 (개념 아니라 문법)

```ts
items.map((item) => product_id: ...)    // 🔴 빨간불 (객체를 코드블록으로 오해)
items.map((item) => ({ product_id: ... }))  // ✅ ({ }) 로 감싸 "객체 돌려주기"
```
→ `=>` 뒤 객체는 **`( )`로 감싸야** JS가 객체로 읽음. (`=> { }`는 코드블록)

---

## 한 줄 정리 모음
1. mutate에 넣을 것 = **`CreateInputOrder`**(`{ currency, shipping_info, items }`). 모르면 **타입을 봐라**(purchase 아님).
2. **2층 구조**: 1층(currency·shipping·items) / 2층(product_id·name·price·quantity = items.map 안).
3. **map은 items에만** — 배열(여러 개) + 이름 번역(cart≠order) 때문. 값 1개(currency)는 그냥.
4. **key(좌변)=order 이름 / value(우변)=cart에서 꺼냄**(item.id·name·price_krw). cart엔 product_id 없음!
5. **타입(items: CreateInputOrderItem[])이 map이 만들 모양(4칸)을 정함.**
6. 문법: `=> ({ ... })` 괄호 (객체 돌려주기).
