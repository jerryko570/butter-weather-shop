# 연습10 — 주문 서버 사이드 최종 타이핑 (service ↔ route ↔ hook) ⌨️

> 목표: **문장만 보고 3개 파일을 백지에서 타이핑.** 코드는 안 보여줌.
> 순서: ① service(DB와 말하는 곳) → ② route(문지기) → ③ hook(브라우저 → 서버 전화)
> 방식: 문장 → 바로 아래 ` ```ts ` 칸에 번역. 다 치면 "됐어" → 실제 파일과 대조.
> 접점 3개를 머릿속에 들고 칠 것:
> - **hook → route**: `fetch('/api/orders', POST)` + `JSON.stringify`
> - **route → service**: `createOrder(body)` 호출 하나
> - **service → Supabase**: `select`(가격 조회) → `insert`(orders) → `insert`(order_items)

---

## ① service — `src/services/order.service.ts`

1. 주문 입력 타입·주문 타입을 types에서, **서버용** Supabase 클라이언트 만드는 함수를 가져온다.

```ts

```

2. `createOrder`라는 비동기 함수를 **내보낸다**. 입력은 주문 입력 타입, 약속(Promise)으로 주문 타입을 돌려준다.

```ts

```

3. 서버 클라이언트를 만든다. (힌트: 서버용은 **기다려야** 나온다)

```ts

```

4. 결제 번호로 쓸 랜덤 UUID를 하나 만든다.

```ts

```

5. "지금 로그인한 사람 누구?"를 Supabase auth에 물어보고, 응답 `data` 안의 `user`를 **구조분해**로 꺼낸다. 없으면 '로그인이 필요합니다.' 에러를 던진다.

```ts

```

6. 🛡️ 가격 방어 ① — 장바구니 줄들에서 **바코드(product_id)만** 모은 배열을 만든다.

```ts

```

7. 🛡️ 가격 방어 ② — products 테이블에서 id·원화가격·이름 칸만, **6번 목록에 있는 것만** 읽어온다. data는 `products`, error는 `productError`로 이름 바꿔 받는다. 에러면 던진다.

```ts

```

8. 🛡️ 가격 방어 ③ — 줄마다 DB에서 같은 id 상품을 **찾고**, 없으면 에러, 있으면 그 줄을 **복사하되 구매가격만 DB 가격으로 덮어쓴** 새 줄을 돌려준다. 결과는 `verifiedItems`.

```ts

```

9. **검증된 줄들**로 총액(`total_krw`)을 계산한다. (힌트: 가격 × 수량을 0부터 쌓기)

```ts

```

10. orders 테이블에 헤더 1줄 **쓰기**: 유저 id·총액·상태 'pending'·결제번호·통화·배송정보. 쓴 결과를 **다시 받아서 1개만**. data는 `orders`, error는 `ordersError`. 에러면 던진다.

```ts

```

11. 검증된 줄마다 앞에 **10번에서 받은 주문 id**를 붙인 `rows`를 만든다. (PK → FK 잇기)

```ts

```

12. order_items 테이블에 rows를 **쓰기**. 에러면 던진다. 마지막에 orders를 주문 타입으로 돌려준다.

```ts

```

---

## ② route — `src/app/api/orders/route.ts`

13. 주문 입력 타입, `createOrder`, Next의 응답 도구를 가져온다.

```ts

```

14. **POST** 요청을 받는 비동기 함수를 내보낸다. 전체를 try/catch로 감싼다.

```ts

```

15. 요청 몸통을 JSON으로 읽어 주문 입력 타입으로 단언한다 → `body`.

```ts

```

16. 문지기 ① — items가 없거나 비었으면 '장바구니가 비었어욤', **400**.

```ts

```

17. 문지기 ② — 줄 중 **하나라도** 수량이 정수가 아니거나 1 미만이면 '수량 올바르지 않음', **400**.

```ts

```

18. 통과하면 service에 넘기고, 결과를 **201**로 돌려준다.

```ts

```

19. catch — 서버 터미널에 로그, error가 Error면 그 message 아니면 '주문 처리 중 오류', **500**으로 돌려준다.

```ts

```

---

## ③ hook — `src/hooks/useCreateOrder.ts`

20. 주문 입력·주문 타입, TanStack의 **쓰기용** 훅을 가져온다.

```ts

```

21. `postOrder` 비동기 함수: `/api/orders`에 POST, 헤더는 JSON, 몸통은 input을 **문자열로**.

```ts

```

22. 응답이 ok가 아니면 JSON에서 `error`를 구조분해해 Error로 던진다. ok면 JSON을 돌려준다.

```ts

```

23. `useCreateOrder` 훅을 내보낸다 — mutationFn으로 postOrder를 연결.

```ts

```

---

## ✅ 셀프 체크 (다 치고 나서)

- [ ] service에서 `price_at_purchase`를 **손님 값 그대로** 쓴 곳이 남아있지 않나? (사례#1)
- [ ] 총액을 `input.items`가 아니라 `verifiedItems`로 계산했나?
- [ ] `.insert(...)` 뒤에 `.select().single()`을 붙인 건 어느 쪽이고, 왜 그쪽만?
- [ ] route가 400 / 201 / 500을 각각 어떤 상황에 쓰는지 한 문장씩 말할 수 있나?
- [ ] hook에서 `throw new Error(error)`의 `error`는 **어디서 온 문자열**인가? (route의 몇 번?)
