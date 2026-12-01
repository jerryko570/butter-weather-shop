# 42. Network 탭 Payload↔Response = input타입(5칸)↔output타입(12칸) 눈으로 대조

> 한 줄: **Payload = 내가 보낸 몸통(`mutate` 객체 = `CreatePurchaseInput` 5칸). Response = 서버가 돌려준 몸통(`return data as Purchase` = Purchase 12칸 완전체).** 두 탭의 칸 수 차이(5→12)가 곧 "서버(payment_id·status)+DB(id·created_at)가 채운 양". 입력에서 **Omit했던 칸이 Response엔 채워져 돌아온다** = "작은 거 보내고 큰 거 돌려받는다"가 Network 탭에서 눈에 보이는 순간.
> input↔output 타입설계 [[29-type-design-usemutation-write-flow]] · 생성흐름 전체 [[35-creation-flow-full-promise-json-client-server]] · route 왕복 받·확·넘·결 [[38-route-handler-flow-nextresponse-vs-resok-roundtrip]] · console.log로 왕복 보기 [[40-console-log-debugging]]

---

## 1. ⭐⭐ 두 탭의 정체 — 왕복의 양 끝

| 탭 | 뭐가 보이나 | = 무슨 타입 | 칸 수 |
| --- | --- | --- | --- |
| **Payload** | 내가 **보낸** 요청 몸통 | `CreatePurchaseInput` | **5칸** |
| **Response** | 서버가 **돌려준** 응답 몸통 | `Purchase` (완전체) | **12칸** |

- **Payload** = `purchase.mutate({...})` 객체가 `JSON.stringify`로 포장돼 실제 전송된 모습.
- **Response** = service의 `return data as Purchase`가 route의 `NextResponse.json(purchase, {status:201})`로 포장돼 돌아온 모습.

---

## 2. ⭐ Payload의 여정 (보내는 길)

```
page.tsx:  mutate({ product_id, ... })         ← 이 객체 = input (5칸)
   ↓
postPurchase: fetch(url, { body: JSON.stringify(input) })   ← 객체 → JSON 문자열 포장
   ↓ (네트워크)
🌐 Network 탭 Payload = 이 body                 ← "브라우저야 뭐 보냈어?"
   ↓
server: const body = await request.json()       ← JSON → 다시 객체로 풀기
```

- 📌 **계산은 끝난 값이 실린다:** `price_krw: product.price_krw * quantity` → Payload엔 공식이 아니라 **결과(18000)**가 찍힘. 계산은 보내기 전 클라에서 끝남.

---

## 3. ⭐ Response의 여정 (돌아오는 길 — Payload의 반대)

```
service:  return data as Purchase               ← DB에서 되받은 12칸 완전체
   ↓
route:    return NextResponse.json(purchase, {status:201})   ← JSON 응답 포장
   ↓ (네트워크)
🌐 Network 탭 Response = 이 응답 몸통            ← "서버야 뭐 돌려줬어?"
   ↓
usePurchase: return res.json()                  ← useMutation의 data로
```

---

## 4. ⭐⭐ 핵심 대조 — Omit한 칸이 채워져 돌아온다

```jsonc
// Payload (보낸 5칸 = CreatePurchaseInput)
{ product_id, product_name, quantity, price_krw, price_usd }

// Response (받은 12칸 = Purchase 완전체)
{
  id,            // 🗄️ DB가 채움   ← Payload엔 없던 칸
  payment_id,    // 🆕 서버가 채움  ← Omit했던 칸!
  product_id, product_name, quantity, price_krw, price_usd,  // 📦 Payload 5칸 그대로
  status,        // 🔒 서버가 'pending'  ← Omit했던 칸!
  created_at,    // 🗄️ DB가 now()  ← Payload엔 없던 칸
  buyer_name, buyer_phone, buyer_address   // (아직 안 받음, null)
}
```

- **Response의 "추가된 칸" = 입력에서 `Omit`했던 칸들.** 클라가 못 건드리게 막았던(payment_id·status·id·created_at) 걸 **서버·DB가 채워서** 돌려줌.
- 왜 Omit했나 = **보안.** payment_id/status/id를 클라가 정하면 위조 가능 → 입력에서 빼고 서버·DB만 채우게. (📝 "결제 데이터 보안 위해 한번 더 검증"과 연결)

---

## 5. 🎯 그래서 디버깅 #2 (Network 탭)에서 뭘 보나

1. DevTools → **Network** → 필터 `Fetch/XHR` → 주문 클릭
2. `purchases` 요청 → **Payload** 탭: 보낸 **5칸** 확인
3. 같은 요청 → **Response** 탭: 받은 **12칸**(채워진) 확인
4. **Status**: `201`
5. (서버 눈) 터미널 `console.log`: 📥[받] = Payload, 📤[결] = Response

→ **터미널 📥받 ═ Network Payload / 터미널 📤결 ═ Network Response.** 서버·브라우저 두 눈으로 같은 왕복 대조.

---

## 한 줄 정리 모음

1. **Payload = 보낸 몸통(input 5칸, CreatePurchaseInput) / Response = 받은 몸통(output 12칸, Purchase 완전체).**
2. Payload = `mutate({...})` 객체가 JSON 포장돼 전송된 것. 값은 **계산 끝난 결과**가 찍힘(공식 아님).
3. Response = service `return data as Purchase` → route `NextResponse.json(..,201)`로 돌아온 것.
4. **Response의 추가 칸 = Omit했던 칸**(payment_id·status·id·created_at)이 서버·DB에서 채워져 돌아옴 = "작은 거 보내고 큰 거 받는다".
5. Omit 이유 = 보안(클라가 민감칸 위조 못 하게). 두 탭 칸 수 차이(5→12) = 서버·DB가 채운 양.
6. 디버깅: 터미널 📥받=Payload, 📤결=Response. 서버·브라우저 두 눈으로 왕복 대조.
