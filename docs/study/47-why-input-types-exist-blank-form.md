# 노트47 — 입력 타입은 왜 필요한가 (빈 신청서 개념)

> 한 줄: **완성 서류(Order)를 손님한테 통째로 주면 안 되니까 → 손님 칸만 추린 "빈 신청서"(CreateOrderInput)를 따로 만든다.**
> 이어보기: [[44-omit-intersection-server-vs-client-fields]] · [[45-who-fills-the-column-nullable-vs-default]] · [[46-createorder-service-insert-two-steps]] · [[42-network-payload-response-input-output-type]]

---

## 1. 핵심 질문 — "Order 하나로 다 쓰면 안 돼?"

안 됨. **만약 `createOrder(input: Order)`로 Order 전체를 손님이 채워 보내게 하면:**

```ts
createOrder.mutate({
  id: ???,          // 😵 손님이 모름 (DB에 아직 없음)
  user_id: ???,     // 😈 남의 id 넣으면? (도용)
  total_krw: ???,   // 😈 1원 넣으면? (가격 위조)
  payment_id: ???,  // 😵 아직 결제 안 함
  status: ???,      // 😈 'paid' 넣어 공짜 주문?!
  created_at: ???,  // 😵 저장 안 됨
  currency: 'KRW',  // 🙋 ← 이것만 손님이 아는 거
  shipping_info: {...},
})
```

**두 문제가 동시에:**
1. 😵 손님이 **모르는 칸**(id·payment_id·created_at)을 억지로 채워야 함 → **못 채움**
2. 😈 **조작하면 안 되는 칸**(total·status·user_id)을 손님이 보낼 수 있음 → **보안 구멍**

---

## 2. 입력 타입이 둘 다 해결

```ts
createOrder.mutate({
  currency: 'KRW',      // 손님이 아는 것만
  shipping_info: {...},
  items: [...],
})
```
- 손님이 **아는 것만** 보냄 (모르는 칸 없음)
- 위험한 칸(total·status·id)은 **TypeScript가 아예 못 넣게 막음** (타입에 없으니까 = 게이트)

---

## 3. 왜 필요한가 = 3가지

> **CreateOrderInput = "손님이 보낼 수 있고, 보내도 되는 칸만 추린 안전한 입력 양식"**

1. **못 채움** — 손님은 id·payment_id 등을 **모름** (아직 안 생김)
2. **안전** — total·status 등 **조작 위험 칸을 막음** (타입이 게이트)
3. **계약** — "딱 이 칸들만 주세요"라는 **명확한 약속**

---

## 4. 비유 — 신청서 vs 완성 서류

```
🧾 Order            = 완성된 서류 (번호·도장·날짜 다 찍힘)
📝 CreateOrderInput = 손님이 작성하는 빈 신청서 (손님 쓸 칸만)
```
은행에서 **완성 서류를 주며 "채우세요"** 안 함. **빈 신청서**(이름·주소 칸만)를 주고, 나머지(계좌번호·날짜·도장)는 **은행(서버·DB)**이 채움. → CreateOrderInput = 그 빈 신청서.

---

## 5. CreateOrderItemInput도 같은 이유 (줄 레벨)

상품 줄 하나도 똑같다. 손님은 `id`·`order_id`(아직 주문 없음)·`created_at`을 **모름.**
→ 줄도 손님이 아는 칸만(product_id·name·option·quantity·price) 추린 양식 필요 → `CreateOrderItemInput`.

---

## 6. 최종 표 (4타입 한눈)

| 타입 | 뭐냐 | 왜 |
| --- | --- | --- |
| `Order` | 완성 서류 (DB+서버+손님 전체) | DB가 돌려주는 **결과** |
| `CreateOrderInput` | 빈 신청서 (손님 칸 + items) | 손님이 **보낼 것만** (못 채움·조작 방지) |
| `OrderItem` | 완성된 상품 줄 1개 | DB가 돌려주는 **결과** |
| `CreateOrderItemInput` | 상품 줄 신청 양식 | 손님이 줄에서 **보낼 것만** |

> **완성 서류(Order)에서 손님 칸만 추린 게 입력 양식(CreateInput).**
> 추리는 도구 = **`Omit`**(결과에서 서버·DB칸 깎기) · 줄 추가 도구 = **`& { items }`**.
> 즉 **"누가 채우나" 분류([[45]]) → 손님 칸만 남기면 입력 타입.** 분류가 Omit을 낳는다.

---

## 7. 📌 이 개념이 풀어준 것
- Omit을 **왜** 하는지 (손님이 모르는/위험한 칸을 뺀다)
- `&`를 **왜** 하는지 (Order에 없는 items를 더한다)
- 입력≠출력인 **이유** (손님은 완성 서류를 못/안 만든다)

---

## 8. 실전 확인 — 클라가 보내는 건 "mutate에 넣은 것 한정" (DB 전체 아님) (2026-11-11)

> console.log 디버깅(① input)에서 확인: **클라가 서버로 보내는 데이터 = `mutate`에 넣은 작은 input뿐.** Supabase DB 전체가 아니다.

```
클라가 보냄 (input)  =  mutate에 넣은 5칸만
                       { product_id, product_name, quantity, price_krw, price_usd }
Supabase DB 전체     =  모든 상품·주문·유저 (창고) — 클라가 안 보냄! 서버(service)가 접근
```

- **클라(브라우저)** = 자기가 정한 **작은 input만** 보냄 → `console.log('①', input)`로 확인
- **DB 전체** = 클라가 만지지도·보내지도 않음 → **서버가** input 받아 DB에 insert

### 그 5칸도 "골라서" 보낸 것
```ts
// page handlePurchase — product는 DB에서 왔지만, 그중 5칸만 골라 mutate에 넣음
purchase.mutate({
  product_id: product.id,                     // product의 일부만
  product_name: product.name,
  quantity,
  price_krw: product.price_krw * quantity,
  price_usd: ...,
})
```
→ product 전체(DB에서 온 것)에서 **필요한 5칸만 골라** 보냄. **클라는 작게, DB는 크게.**

### 연결
```
클라가 보냄:  CreatePurchaseInput (5칸)   ← input = mutate에 넣은 것 한정
DB에 저장됨:  Purchase (13칸)             ← 서버·DB가 나머지 채움
```
> `input` = `CreatePurchaseInput`(5칸) = "손님이 보내는 것만". **mutate에 넣은 것 한정, DB 전체 아님.**
> 입력(작음)은 손님이 고른 소수, 출력(큼)은 서버·DB가 완성. ([[42-network-payload-response-input-output-type]])
