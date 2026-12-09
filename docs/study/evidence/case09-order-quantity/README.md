# ⚽️ 트러블슈팅 #9 — 수량을 음수로 바꾸면 총액이 음수인 주문이 만들어지던 문제

> **가설 출처:** AI 코드 리뷰 (사례#1 수정 직후 "가격만 고쳤고 나머지 값은 그대로 믿는다" 지적) · **재현 · 증거 · 재검증:** 직접
> **방어 코드:** AI가 제시, 직접 타이핑하고 한 조각씩 해석 · **기간:** 2026-12-09 (1일) · **분류:** 보안 · 입력 검증
> **이어지는 사례:** [#1 주문 금액 클라이언트 신뢰](../case01-order-price/README.md)

---

## 🔴 증상

사례#1에서 가격은 DB 값으로 바꿔 끼우게 고쳤다. 그런데 손님이 장바구니 localStorage(`butter-weather-cart`)의 `quantity`를 **음수**로 바꾸고 주문하면, 서버가 그 수량으로 총액을 계산해 **음수 금액 주문**을 저장했다. ₩1,000 상품 × `-7` = **₩-7,000**, 응답은 `201`(정상 처리)이었다.

## 🔬 재현

1. 상품을 장바구니에 담기
2. DevTools **Application → Local storage → `butter-weather-cart`** 에서 `"quantity"`를 음수로 수정
3. 바로 새로고침 → 장바구니가 음수 수량 · 음수 금액으로 표시됨
4. **주문하기** → 서버 터미널의 총액 로그와 응답 코드 확인

| 조작된 장바구니 (수량 `-3` → ₩-3,000) | 터미널: 수량 `-7` → 총액 `-7000` → `201` |
| --- | --- |
| ![조작된 장바구니](before-02-cart-tampered-qty-minus3-total-minus3000.png) | ![before 터미널](before-01-terminal-qty-minus7-total-minus7000-201.png) |

> 두 장은 서로 다른 시도다 (장바구니 화면은 `-3`, 터미널은 `-7`로 주문했을 때).

## 🔍 확인 (증거)

| 로그 | 읽은 것 |
| --- | --- |
| `price_krw: 1000` | DB의 진짜 가격. 사례#1의 가격 방어는 정상 동작 |
| `총액 맞아염? -7000` | 1,000 × **-7**. 손님 수량이 그대로 계산에 들어감 |
| `POST /api/orders 201` | `orders` · `order_items` insert가 둘 다 성공 → **DB에도 수량 · 총액을 막는 제약이 없다** |

가격이 지나가는 길은 막았지만, 수량이 지나가는 길은 그대로였다.

```
route.ts                order.service.ts                         DB
빈 장바구니만 확인   →   price_at_purchase = DB 가격 (방어 O)   →  orders.total_krw
                        quantity = 손님 값 그대로 (방어 X)           = 1000 × -7
```

## 🧠 원인 (한 문장)

> ⚠️ 아래 문장은 **AI 초안**이다. 직접 쓴 문장으로 바꿀 예정.

주문 금액 계산에 쓰이는 **수량**이 localStorage에서 온 값이고, 서버는 그 값이 **1 이상의 정수**인지 확인하지 않는다. 그래서 손님이 수량을 음수로 바꾸면 총액이 음수인 주문이 그대로 저장된다.

## 🔧 해결 — `src/app/api/orders/route.ts`

`createOrder`를 부르기 **전에**, 수량이 1 이상의 정수가 아닌 줄이 하나라도 있으면 400으로 돌려보낸다.

```ts
const isWrongQuantity = body.items.some(
  (item) => !Number.isInteger(item.quantity) || item.quantity < 1
)

if (isWrongQuantity) {
  return NextResponse.json({ error: '수량 올바르지 않음' }, { status: 400 })
}
```

- **왜 route인가:** 수량이 정수인지는 DB를 안 봐도 아는 **모양 검사**다. 빈 장바구니 검사와 같은 종류라 접수 창구(route)에 나란히 둔다. `return`으로 함수가 끝나므로 DB까지 가지 않는다.
- **검사가 두 개인 이유:** `< 1`만 있으면 `1.5`개가 통과하고, `isInteger`만 있으면 `-7`(음수도 정수)이 통과한다.

| 보낸 수량 | 정수야? | 1보다 작아? | 결과 |
| --- | --- | --- | --- |
| `3` | true | false | 통과 |
| `-7` | true | true | 거절 |
| `0` | true | true | 거절 |
| `1.5` | false | false | 거절 |
| `"3"` (글자) | false | false | 거절 |

## ✅ 결과 (Before → After)

| 같은 조작 (수량 `-7`) | Before | After |
| --- | --- | --- |
| 응답 | `201` (주문 생성) | **`400`** (거절) |
| 총액 로그 | `-7000` | **찍히지 않음** (`createOrder`가 불리지 않음) |
| 서버 처리 시간 (application-code) | 1,003ms | **4ms** (DB에 가지 않음) |

![after 터미널](after-01-terminal-qty-minus7-rejected-400.png)

> after 화면 위쪽의 빨간 `hydration-mismatch` 에러는 이 사례와 무관한 다른 문제다 (`CartDrawer`의 `Cart ({totalCount})` — 서버는 0, 브라우저는 localStorage 값으로 그림). 사례#5로 따로 다룬다.

## 💡 배운 것

- **가격만 막으면 끝이 아니다.** 총액 = 가격 × 수량이라 한쪽만 서버 값이면 나머지 한쪽으로 뚫린다. "이 값은 누가 정했나"를 **계산에 들어가는 모든 값**에 물어야 한다.
- 총액(결과)을 막는 게 아니라 **수량(원인)을 입구에서** 막는다.
- `find`는 찾은 줄을, `some`은 "하나라도 있어?"의 답(`true`/`false`)을 돌려준다.

## 📊 지표

- **걸린 날 수:** 1일 (재현 · 수정 · 재검증)
- **AI 개입:** 의심 지점 제시, 방어 코드 제시, `some` · `Number.isInteger` · `!` · `||` 설명, 코드 위치 안내
- **직접:** 가설 확인을 위한 재현(localStorage 조작 → 주문), 코드 타이핑, 재검증, 변수 이름 결정

## 🔜 후속

- [ ] 원인 한 문장을 직접 쓴 문장으로 교체
- [ ] 정상 수량(예: 3)으로 주문했을 때 `201`이 그대로 뜨는지 확인 (방어가 정상 손님을 막지 않는지)
- [ ] Supabase `orders` · `order_items`에 남은 음수 테스트 주문 확인 · 정리
- [ ] DB에도 `quantity > 0` CHECK 제약 추가 검토 (API를 건너뛴 직접 insert 대비 → RLS 점검과 함께)
- [ ] 수량 상한 (예: 한 줄 최대 99개) 필요 여부
- [ ] `...item`으로 손님이 보낸 `product_name` · 추가 칸이 그대로 저장되는 문제 (다음 사례 후보)

---

<details>
<summary>📁 이 폴더의 파일</summary>

| 파일 | 내용 |
| --- | --- |
| `before-01-terminal-qty-minus7-total-minus7000-201.png` | 터미널: 수량 `-7` → 총액 `-7000` → 201 |
| `before-02-cart-tampered-qty-minus3-total-minus3000.png` | 조작된 장바구니: 수량 `-3` → ₩-3,000 |
| `after-01-terminal-qty-minus7-rejected-400.png` | ⭐ 터미널: 같은 조작 → 400, 4ms |

</details>
