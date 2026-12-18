# 56. 가격 검증 배열 흐름: `map → .in → find → 갈아 끼우기 → reduce`

> 한 줄: **장바구니(손님 영수증)는 한 줄씩 `map`으로 돌고, 줄마다 DB 정답지에서 `find`로 카드 한 장을 뽑아 가격만 옮겨 적은 뒤, 고친 영수증을 `reduce`로 합산한다.**
> 이어보기: 서버 함수 5칸 [[55-server-function-5-step-design]] · 누가 채우나 [[45-who-fills-the-column-nullable-vs-default]] · 배열 vs 요소 [[51-input-body-tracing-array-vs-element]] · 사례#1 [[evidence/case01-order-price/README]]
> 만든 날: 2026-12-10 (practice-08 `createOrder` 갈아 끼우기 구간을 한 줄씩 해부)

---

## 0. 🧾 비유: 계산대 영수증 검수

| 이야기 | 코드 |
|---|---|
| 손님이 손으로 쓴 영수증 (가격 조작 가능 😈) | `input.items` |
| 거기서 바코드만 옮겨 적은 메모지 | `productIds` |
| 메모지 들고 창고(DB)에서 받아온 공식 가격표 카드 묶음 | `products` |
| 지금 보고 있는 영수증 **한 줄** | `item` |
| 카드 묶음을 넘기며 **지금 손에 든** 카드 | `product` |
| 찾아서 **옆에 빼둔** 카드 | `productCheck` |
| 가격을 고쳐 쓴 영수증 전체 | `verifiedItems` |
| 영수증 맨 아래 합계 | `total_krw` |

- `item`, `product`는 **지금 손에 든 것** (매 바퀴 바뀜)
- `productCheck`, `verifiedItems`, `total_krw`는 **결과로 남은 것**

---

## 1. ⭐ 전체 흐름 (정답 코드)

```ts
// ① 바코드만 모으기: 객체 배열 → 문자열 배열
const productIds = input.items.map((item) => item.product_id)
// ['1', '2']

// ② DB 정답지 받기: single() 없음 → 배열
const { data: products, error: productsError } = await supabase
  .from('products')            // 어느 표에서
  .select('id, price_krw')     // 어떤 칸(세로)을
  .in('id', productIds)        // 어떤 줄(가로)을
if (productsError) throw productsError   // 받은 에러 객체 → 그대로 던짐 (new 금지)

// ③ 줄마다 갈아 끼우기
const verifiedItems = input.items.map((item) => {        // 바깥: 전부 바꾸기
  const productCheck = products.find(                     // 안쪽: 하나 찾기
    (product) => product.id === item.product_id
  )
  if (!productCheck) throw new Error('제품없어염')        // 새 에러 → new Error
  return { ...item, price_at_purchase: productCheck.price_krw }   // 뒤에 쓴 게 이김
})

// ④ 총액: 가격·수량이 둘 다 있는 배열로, ③ 다음 줄에서
const total_krw = verifiedItems.reduce(
  (sum, item) => sum + item.price_at_purchase * item.quantity,
  0
)
```

---

## 2. 실제 값으로 한 바퀴씩

```ts
input.items = [
  { product_id: '1', product_name: 'hello', quantity: 123, price_at_purchase: 1 },  // 조작된 1원
  { product_id: '2', product_name: 'hihi',  quantity: 456, price_at_purchase: 2 },
]
products = [
  { id: '1', price_krw: 123 },
  { id: '2', price_krw: 456 },
  { id: '3', price_krw: 789 },
]
```

**map 1바퀴**: `item = { product_id: '1', ... }`

| find 순서 | `product`에 들어온 카드 | `product.id === '1'` |
|---|---|---|
| 1번째 | `{ id: '1', price_krw: 123 }` | true 🎯 멈춤 |

→ `productCheck = { id: '1', price_krw: 123 }` → `price_at_purchase: 1` → **123**

**map 2바퀴**: `item = { product_id: '2', ... }`

| find 순서 | `product`에 들어온 카드 | `product.id === '2'` |
|---|---|---|
| 1번째 | `{ id: '1', price_krw: 123 }` | false → 다음 |
| 2번째 | `{ id: '2', price_krw: 456 }` | true 🎯 멈춤 |

→ `productCheck = { id: '2', price_krw: 456 }` → `price_at_purchase: 2` → **456**

`{ id: '3' }`은 아무도 안 찾았으니 그냥 남아요. 들어간 2줄 → 나온 2줄 (map이라 길이 같음).

---

## 3. 배열 메서드: 읽는 건 다 배열, 돌려주는 게 다름

| 메서드 | 돌려주는 것 | 예 결과 | 언제 |
|---|---|---|---|
| `map` | **배열** (같은 개수) | `['1', '2']` | 전부 바꿀 때 |
| `filter` | **배열** (걸러진 개수) | `[{ id: '1', ... }]` | 맞는 것 전부 |
| `find` | **요소 하나** 또는 `undefined` | `{ id: '1', ... }` | 하나만 필요할 때 |
| `some` | `true` / `false` | `true` | 있나 없나만 |
| `reduce` | **값 하나** | `38000` | 합치기 |

- `products.map(p => p.id === x)` → `[true, false]` 😢 가격을 못 꺼냄. 빈 배열 `[]`도 truthy라서 `!결과` 검사도 영원히 안 걸림
- `products.some(...)` → `true` 😢 `true.price_krw`는 undefined
- `products.find(...)` → 카드 한 장 ✅ 검사(`!productCheck`)와 꺼내기(`.price_krw`)를 한 번에

---

## 4. 매개변수(들어옴) vs return(나감)

```ts
input.items.map((item) => { ... return 완성품 })
//               ^^^^                 ^^^^^^
//               들어옴: map이 넣어줌    나감: 이번 바퀴 결과
```

- `item`은 결과가 아니라 **재료**예요. 장바구니 **전체가 아니라 한 줄씩** 들어와요.
- `find`의 `product`도 같아요. **비교 전에** 카드가 들어오고, `true`면 그 카드가 `productCheck`로 **나가요.**

```
product        ← 들어오는 곳 (비교 전, 매번)
productCheck   ← 나가는 곳 (true일 때, 한 번)
```

---

## 5. 스코프: 안쪽 이름은 바깥에서 못 씀

| 이름 | 사는 곳 | 수명 |
|---|---|---|
| `item` | map 괄호 안 전체 | 한 바퀴 |
| `product` | **find 괄호 안에서만** | 카드 한 장 넘길 때마다 |
| `productCheck` | find 밖, map 안 | 한 바퀴 (끝나면 버려짐) |
| `verifiedItems` | map 바깥 | 함수 끝까지 |

```ts
return { ...item, price_at_purchase: product.price_krw }   // ❌ ReferenceError: find 밖
return { ...item, price_at_purchase: price_krw }           // ❌ 누구의 price_krw?
return { ...item, price_at_purchase: productCheck.price_krw } // ✅
```

`productCheck` 객체 자체는 `verifiedItems`에 들어가지 않아요. **가격 숫자만 옮겨 적고 버려져요.**

---

## 6. 스프레드: 같은 키는 뒤에 쓴 게 이김

```ts
{ ...item, price_at_purchase: 123 }
// = { product_id, product_name, quantity, price_at_purchase: 1, price_at_purchase: 123 }
// → price_at_purchase: 123 ✅ (뒤가 이김)
```

⚠️ 그래서 순서가 곧 보안이에요.

```ts
{ ...item, price_at_purchase: 진짜가격 }   // ✅ 서버가 이김
{ order_id: orders.id, ...item }            // ❌ 손님이 order_id를 몰래 보내면 손님이 이김
```

`as CreateInputOrder` / `Omit`은 **런타임에는 아무것도 막지 않아요.** 막으려면 스프레드 대신 칸을 직접 골라 적어야 해요(화이트리스트).

---

## 7. Supabase 쿼리 체인

| 체인 | 역할 | SQL로 |
|---|---|---|
| `.from('products')` | 어느 표 | `FROM products` |
| `.select('id, price_krw')` | 어떤 **칸**(세로) | `SELECT id, price_krw` |
| `.in('id', productIds)` | 어떤 **줄**(가로) | `WHERE id IN ('1','2')` |
| `.single()` | 정확히 1줄 → 객체 | 0줄·2줄이면 에러 |
| `.maybeSingle()` | 1줄 또는 `null` | |

- **비교(`.in`)는 DB에서 끝나고 결과만 와요.** `.select`에 적은 칸만 오니까 꺼낼 수 있는 이름 = `select`에 적은 이름이에요.
- `.in('id', ...)`의 `'id'`는 **DB 칸 이름**이에요. 변수 `products`는 쿼리가 끝난 뒤에야 생겨요.
- 같은 값이라도 테이블마다 이름이 달라요: products는 `id`, order_items는 `product_id`.
- **products 조회는 배열**(장바구니가 여러 개) / **orders insert는 `.single()`**(주문서는 1장).
- `.in`으로 여러 개를 한 번에 받고 메모리에서 `find`하면 DB 왕복이 1번이에요. 줄마다 `.single()`로 물어보면 N번 왕복해요. 이게 **N+1 문제 회피**예요.

---

## 8. 에러는 두 겹, 그리고 두 종류

```ts
if (productsError) throw productsError   // 1겹: 요청이 고장났나? (오타·네트워크·권한)
if (!productCheck) throw new Error(...)  // 2겹: 요청은 됐는데 상품이 없나?
```

- Supabase 응답은 항상 `{ data, error }` 두 칸이고 **한쪽만** 채워져요. `error`는 상품 모양이 아니라 `{ message, code, details, hint }` 또는 `null`이에요.
- **"없다"는 에러가 아니에요.** 없는 id는 조용히 빠지고, 잡는 건 `find` + `throw`예요.
- `productsError`는 **Supabase**가 만들어요. TanStack은 에러를 만들지 않고, 브라우저에서 `throw`된 걸 받아 `isError`, `error`로 **정리해 주는 비서**예요.

```
Supabase error → service throw → route catch → 500 JSON → fetch !res.ok throw → useMutation { isError, error } → 화면
```

---

## 9. 오늘 헷갈렸던 것 (오답 노트)

| 내가 쓴 것 | 정답 | 왜 |
|---|---|---|
| `productIds.map((item) => ...)` | `input.items.map` | productIds는 문자열 배열, `'1'.product_id`는 undefined |
| `products.map(...)` → `.some` → `fubd` | `products.find` | 카드 한 장이 필요 |
| `price_at_purchase: total_krw` | `productCheck.price_krw` | 1개 가격이지 총액이 아님 + 선언 전 사용(TDZ) |
| `products.reduce` | `verifiedItems.reduce` | products엔 quantity가 없음 → NaN |
| `item.total_krw * item.quantity` | `item.price_at_purchase * item.quantity` | 한 줄에 "총액"은 없음 |
| `productCheck..total_krw` / `productIds` / `price_krw` / `product.price_krw` | `productCheck.price_krw` | 점 1개 · select에 적은 이름 · 누구의 것인지 · 스코프 |
| `productIds = items: ['a','b']` | `productIds = ['a','b']` | 이름표 없이 `=` 왼쪽이 이름 |
| `item = [product_id: '', ...]` | `item = { product_id: '', ... }` | 객체는 `{}`, 배열은 `[]` |
| "장바구니 데이터가 products에 들어간다" | products는 DB 정답지 | 섞이면 방어가 안 됨 |
| `products`에 `product_id` 칸이 있다 | `id`, `price_krw`만 | select에 적은 칸만 |
| "find가 배열을 돌려준다" | 객체 하나 | 배열을 **읽고**, 하나를 **돌려줌** |
| `Errror`, `price_at_purchae`, `ordres`, `currencny` | 오타 | 특히 키 오타는 에러 없이 조용히 방어를 뚫음 |
| `throw new ordersError()` | `throw ordersError` | 받은 에러는 객체, 틀이 아님 |

---

## 10. 셀프 체크 (보지 말고 답하기)

1. `productIds`는 어떤 모양이고, 왜 이름표가 없나요?
2. `.select`와 `.in`은 각각 표의 세로·가로 중 무엇을 고르나요?
3. `products` 조회에 `.single()`을 붙이면 왜 안 되나요?
4. `find`의 `product`에는 비교 **전**에 들어오나요, **후**에 들어오나요?
5. `return`에서 `product.price_krw`를 쓰면 왜 에러가 나나요?
6. `{ ...item, price_at_purchase: X }`에서 순서를 바꾸면 무슨 일이 생기나요?
7. 없는 상품 id를 보냈을 때 `productsError`가 생기나요? 누가 잡나요?
8. 총액은 왜 `products`가 아니라 `verifiedItems`로 계산하나요?

---

## 11. 남은 숙제 (practice-08 백지 재현)

- [ ] 함수 중간의 `}` → 맨 끝으로
- [ ] `const supabase = await createClient()` (`src/lib/supabase/server.ts:4`는 async)
- [ ] `price_at_purchase: productCheck.price_krw`
- [ ] orders insert에 `total_krw`, `user_id: user.id`, `status: 'pending'` 추가
- [ ] 오타: `ordres` → `orders`, `currencny` → `currency`, `throw new ordersError()` → `throw ordersError`
- [ ] (다음) `...item` 스프레드 → 칸 직접 지정, `product_name`도 DB `name`으로 (select에 `name` 추가)
- [ ] (메모) 재고·`sold_out` 검사 없음, orders만 저장되고 order_items 실패 시 고아 주문
