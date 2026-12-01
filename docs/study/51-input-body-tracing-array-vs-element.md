# 51. 입력 데이터 추적 — body=input · Order(출력)≠CreateInputOrder(입력) · items(배열) vs item(한 줄)

> 한 줄: **"데이터 모르겠으면 그 타입을 읽어라."** route의 `body`와 service의 `input`은 같은 데이터(둘 다 `CreateInputOrder`). `Order`는 입력이 아니라 **출력(완성본)**이고, `input`은 Order를 Omit으로 깎은 것 + `items`. `input.items`는 **배열**이라 `.price_at_purchase` 바로 못 감 — reduce/map이 **한 줄(item)**씩 꺼내야 `item.price_at_purchase` 도달.
> 이어보기: 입력≠출력 [[47-why-input-types-exist-blank-form]] · Omit/누가채우나 [[44-omit-intersection-server-vs-client-fields]][[45-who-fills-the-column-nullable-vs-default]] · service [[46-createorder-service-insert-two-steps]] · route 검증 [[49-orders-route-validation-server-vs-browser-console]]

---

## 1. ⭐ body = input = 같은 데이터

```ts
// route: 손님 데이터를 body로 받음
const body = (await request.json()) as CreateInputOrder
const order = await createOrder(body)      // 그 body를 넘김
// service: 그게 input으로 들어옴
createOrder(input: CreateInputOrder)
```
→ **body(route)와 input(service)은 같은 것.** 둘 다 타입 `CreateInputOrder`.
→ **"body에 뭐 있나?" = `CreateInputOrder`를 읽으면 됨.** (프로가 코드 읽는 법: 데이터 모르면 타입을 본다)

---

## 2. ⭐⭐ Order는 "입력"이 아니라 "출력(완성본)"

```
Order            = DB에서 나온 완성 주문 (11칸, 큼)      ← 출력(output)
CreateInputOrder = Order를 Omit으로 깎은 것 + items     ← 입력(input)  ← 이게 body!
```

Omit 적용 → input에 **남는 칸**:
| Order 칸 | input에? | 누가 채움 |
| --- | --- | --- |
| id, created_at, updated_at | ❌ | 🗄️ DB 자동 |
| user_id, status, total_krw, total_usd | ❌ | 🖥️ 서버 |
| payment_method | ❌ | 나중(결제) |
| **currency, shipping_info** | ✅ | 🙋 손님 |
| **payment_id** | ✅* | ⚠️ 타입엔 남았지만 **서버가 생성**(총액처럼 원래 Omit했어야 — 타입 미스) |
| **+ items** | ✅ | 🙋 손님이 담음 |

→ **input = `{ currency, (payment_id), shipping_info, items }`** (작음). Order = 11칸(큼).
→ `input: CreateInputOrder`="입력은 깎인 것 받음" / `Promise<Order>`="출력은 완성본 뱉음".

> ⚠️ payment_id가 타입엔 남아서 `!body.payment_id` 검증하면 **정상 주문 막힘**(값 없음). → 검증은 `items`로(노트49). 나중에 CreateInputOrder Omit에 payment_id 추가해 정리.

---

## 3. ⭐ input ≠ insert 객체 (헷갈림 주의)

service의 `.insert({...})` 객체는 **input이 아니라 "우리가 새로 만든 것".**
```ts
.insert({
  currency: input.currency,      // input에서 "꺼내서" 넣음 (점 . = 꺼내기)
  payment_id: paymentId,         // 서버가 만든 값 더함
  total_krw: totalKrw, user_id: user.id, ...
})
```
- `input`(원본, 손님이 보냄: currency·shipping_info·**items**) ≠ insert 객체(우리가 input에서 꺼내 + 서버값 더해 만든 새 것).
- `input.items`는 insert(orders) 객체엔 **안 들어감** → 따로 order_items로 감(reduce·map용).

---

## 4. ⭐⭐ items(배열, 복수) vs item(한 줄, 단수)

```ts
input.items              // = 배열 [item1, item2, ...]  (복수)
input.items.price_at_purchase   // ❌ 배열엔 그 칸 없음 (바로 못 감)

input.items.reduce((sum, item) => sum + item.price_at_purchase * item.quantity, 0)
//                         item.                item.          ← 한 줄씩 꺼낸 item에서!
```
경로:
```
input.items (배열) → reduce/map이 한 줄씩 꺼냄 → item (단수) → item.price_at_purchase ✅
```
- `CreateInputOrderItem` = `Omit<OrderItem,'id'|'order_id'|'created_at'>` = `{ product_id, product_name, quantity, price_at_purchase }`.
- `price_at_purchase` = **스냅샷**(구매 당시 가격 박제) — 나중에 제품값 바뀌어도 과거 주문 고정.
- 이게 어제 `input.price_at_purchase`(❌) → `item.price_at_purchase`(✅) 함정의 **진짜 이유**: 가격은 items 배열 "각 줄"에 살아서.

---

## 5. `& { items }`가 하는 일
```
CreateInputOrder = Omit<Order, ...> & { items: CreateInputOrderItem[] }
                 = (Order에서 몇 칸 깎음)  +  아이템 배열 칸 추가
```
- Order엔 원래 `items` 칸 없음(주문 표지라서). 주문 만들 땐 "어떤 아이템들?"이 필요 → `&`로 **items 칸을 덧붙임.**
- 그래서 `input.items`가 가능. service에서 reduce(총액)·map(order_id 도장) 둘 다 이 items를 씀.

---

## 한 줄 정리 모음
1. **body(route) = input(service) = 같은 데이터**(CreateInputOrder). "데이터 모르면 **타입을 읽어라**."
2. `Order` = **출력(완성본 11칸)**, `CreateInputOrder` = **입력(깎인 것 + items)**. 입력≠출력.
3. `input`(원본) ≠ `insert 객체`(input에서 꺼내 + 서버값 더해 만든 새 것). 점 `.` = 꺼내기.
4. ⭐ `items`(배열, 복수)엔 `.price_at_purchase` 바로 X → reduce/map이 **한 줄(item)** 꺼내야 `item.price_at_purchase`.
5. `price_at_purchase` = 스냅샷(구매 당시 가격 박제). `& { items }` = Order에 없던 아이템 배열 칸 덧붙임.
