# ⚽️ 트러블슈팅 #10 — 장바구니 상품명을 바꾸면 조작된 이름이 주문 기록에 저장되던 문제

> **가설 출처:** AI 코드 리뷰 (사례#9 후속 메모 "`...item`으로 손님이 보낸 `product_name`이 그대로 저장된다") · **재현 · 증거 · 재검증:** 직접
> **방어 코드:** AI가 화이트리스트 방식 제시, 직접 타이핑 · **기간:** 2026-12-12 (1일) · **분류:** 보안 · Mass Assignment
> **이어지는 사례:** [#1 주문 금액 클라이언트 신뢰](../case01-order-price/README.md) · #9 수량 음수 (PR #39)

---

## 🔴 증상

사례#1에서 **가격**은 DB 값으로 바꿔 끼우게 고쳤다. 그런데 손님이 장바구니 localStorage(`butter-weather-cart`)의 상품 **이름**을 바꾸고 주문하면, 서버가 그 이름을 그대로 `order_items.product_name`에 저장했다. DB 상품 이름은 `'테스트입니다 어??'`인데 주문 기록에는 `'하이염'`이 남았고, 응답은 `201`이었다.

`order_items.product_name`은 "그때 무엇을 샀는지"를 남기는 기록이다. 어드민 주문 목록, 영수증, 포장 작업이 이 이름을 본다. 결제는 1,000원짜리 상품인데 기록에는 손님이 적은 아무 이름이나 남을 수 있다.

## 🔬 재현

1. 상품을 장바구니에 담기
2. DevTools **Application → Local storage → `butter-weather-cart`** 에서 상품의 `"name"`을 다른 글자로 수정
3. **주문하기** → 서버 터미널에서 DB 정답지(`서버 데이터`)와 실제 저장값(`저장될 rows`)을 나란히 비교

> 저장 직전 값을 보려고 `insert(rows)` 바로 위에 `console.log('저장될 rows', rows)`를 임시로 넣었다. 콘솔에 찍힌 `products`는 **DB에서 읽은 재료**라서 localStorage를 바꿔도 안 바뀐다. 확인해야 할 건 **저장되는 결과**(`rows`)다.

![before 터미널](before-01-terminal-spread-saved-tampered-name.png)

## 🔍 확인 (증거)

| 로그 | 값 | 읽은 것 |
| --- | --- | --- |
| `products[0].name` (DB) | `'테스트입니다 어??'` | DB의 진짜 이름 |
| `rows[0].product_name` (저장값) | **`'하이염'`** | 손님이 조작한 이름이 그대로 저장됨 |
| `rows[0].price_at_purchase` | `1000` | 사례#1 가격 방어는 정상 동작 |
| `POST /api/orders` | `201` | insert 성공. DB도 막지 않음 |

같은 상품(`f888…`)인데 **DB 이름과 저장되는 이름이 다르다.** rows의 칸마다 출처를 따라가면 원인이 보인다.

| rows의 칸 | 출처 | 값 |
| --- | --- | --- |
| `product_id` | 🙋 손님 (`...item`) | `'f888…'` |
| `product_name` | 🙋 **손님 (`...item`)** 😱 | `'하이염'` |
| `quantity` | 🙋 손님 (`...item`) | `3` |
| `price_at_purchase` | 🗄️ DB (덮어씀) | `1000` |
| `order_id` | 🖥️ 서버 (`orders.id`) | `'de42…'` |

## 🧠 원인 (한 문장)

> ⚠️ 아래 문장은 **AI 초안**이다. 직접 쓴 문장으로 바꿀 예정.

`verifiedItems`를 만들 때 손님이 보낸 장바구니 한 줄을 `...item`으로 **통째로 복사**하고 가격 칸 **하나만** DB 값으로 덮어써서, 덮어쓰지 않은 `product_name`은 손님 값이 그대로 저장됐다. (보안 용어로 **Mass Assignment**: 클라이언트 객체를 통째로 저장해서 손님이 정하면 안 되는 칸까지 바뀌는 취약점)

```ts
// src/services/order.service.ts (before)
return { ...item, price_at_purchase: product.price_krw }
//       ^^^^^^^ 손님 값 전부 복사      ^^^^^^^^^^^^^^^^^ 가격만 덮어씀
```

## 🔧 해결 — `src/services/order.service.ts`

손님 객체를 복사하지 않고, **저장할 칸을 직접 골라 새 객체를 만든다(화이트리스트).** 사실(id · 이름 · 가격)은 DB에서, 의도(수량)만 손님에게서 받는다.

```ts
.select('id, price_krw, name') // name까지 꺼낸다

return {
  product_id: product.id, // 🗄️ DB
  product_name: product.name, // 🗄️ DB
  price_at_purchase: product.price_krw, // 🗄️ DB
  quantity: item.quantity, // 🙋 손님 (route.ts에서 1 이상 정수 검사, 사례#9)
}
```

### 왜 "스프레드 + 덮어쓰기"가 아니라 화이트리스트인가

`product_name: product.name`을 한 줄 더 덮어써도 이번 버그는 막힌다. 그래도 화이트리스트를 고른 이유:

| | 방법 1: 스프레드 + 덮어쓰기 | 방법 2: 화이트리스트 ✅ |
| --- | --- | --- |
| 방식 | 손님 객체를 다 받고, 위험한 칸만 골라 덮어씀 | 필요한 칸만 골라 새로 씀 |
| 이번 버그 (`product_name`) | 덮어쓰면 막힘 | 막힘 |
| 손님이 **안 보내야 할 칸**을 끼워 보내면 (`order_id`, `id` 등) | `...item`으로 따라 들어옴 | 들어올 길이 없음 |
| 나중에 칸이 추가되면 | 덮어쓰기를 **깜빡하면 뚫림** (이번 버그가 바로 이 경우) | 안 적은 칸은 **안 들어감** |
| 비유 | 손님 영수증을 지우개로 고쳐 씀 | 새 영수증에 직접 씀 |

- 이번 버그 자체가 "가격은 덮어썼는데 이름은 깜빡한" 경우다. 방법 1은 위험한 칸을 **사람이 전부 기억해야** 안전하다.
- 덤으로 `rows = verifiedItems.map((item) => ({ order_id: orders.id, ...item }))`의 스프레드 순서 문제도 사라진다. `item`에 이제 **서버가 고른 4칸만** 있어서, 손님이 `order_id`를 끼워 보내도 여기까지 오지 못한다. (⚠️ `order_id` 주입은 코드를 읽고 내린 추론이다. 직접 재현하지는 않았다.)

### 중간 과정: 화이트리스트도 "출처"를 잘못 고르면 뚫린다

수정하는 중에 모양은 화이트리스트인데 이름 칸만 `item.product_name`(손님 카드)에서 베낀 상태로 주문해 봤다. DB 이름을 일부러 `'DB에서 온 네이밍 데이터'`로 바꿔 출처를 구분했다.

```ts
product_name: item.product_name, // 🙋 손님 → 여전히 조작된 이름이 저장됨
```

![중간 터미널](mid-01-terminal-whitelist-wrong-source-item-name.png)

`rows[0].product_name`은 `'로컬스토리지에서 조작된 네이밍 데이터'`였다. 화이트리스트는 **어떤 칸을 저장할지(왼쪽)** 를 지켜줄 뿐이고, **누구 값을 믿을지(오른쪽)** 는 직접 골라야 한다. `quantity` 말고 `item.`이 붙은 줄이 있으면 의심한다.

## ✅ 결과 (Before → After)

| 같은 조작 (localStorage 상품명 변경) | Before | After |
| --- | --- | --- |
| DB 상품명 (`products.name`) | `'테스트입니다 어??'` | `'DB에서 온 네이밍 데이터'` |
| 저장되는 상품명 (`rows.product_name`) | 손님 값 `'하이염'` | **DB 값 `'DB에서 온 네이밍 데이터'`** |
| 저장되는 가격 | `1000` (DB) | `1000` (DB) |
| 손님에게서 받는 칸 | 전부 (`...item`) | **`quantity` 하나** |
| 응답 | `201` | `201` (정상 손님은 그대로 주문됨) |

![after 터미널](after-01-terminal-saved-db-name-x2.png)

> 두 번 연속 주문해서 두 번 모두 DB 이름으로 저장되는 걸 확인했다. 객체 칸 순서도 바뀌었다: before는 손님 객체 순서(`product_name → quantity → price_at_purchase`), after는 서버가 적은 순서(`product_name → price_at_purchase → quantity`). **손님 객체를 복사한 게 아니라 새로 만들었다는 흔적**이다.

## 💡 배운 것

- **콘솔에 맞는 값이 보여도, 그게 검증하려던 값인지부터 본다.** DB에서 읽은 `products`는 재료라서 항상 맞게 찍힌다. 저장되는 결과는 `insert` 괄호 안 변수(`rows`)를 insert 바로 위에서 찍어야 보인다.
- **찍는 곳 ≠ 고치는 곳.** 결과는 `rows`에서 확인했지만, 고칠 곳은 `product`(DB 카드)가 살아 있는 `verifiedItems`의 `return`이다(스코프).
- **손님에게서는 "의도"만 받고, "사실"은 전부 DB에서 가져온다.** 무엇을(`product_id`) 몇 개(`quantity`)만 손님이 정한다. 이름 · 가격은 사실이다.
- 보안 기본값은 **블랙리스트(막을 것을 나열)가 아니라 화이트리스트(허용할 것만 나열)**.

## 📊 지표

- **걸린 날 수:** 1일 (재현 · 수정 · 재검증)
- **AI 개입:** 의심 지점 제시, `products`와 `rows` 차이 설명, 화이트리스트 방식 제시와 정답 코드 안내, Mass Assignment 용어
- **직접:** 재현(localStorage 조작 → 주문), 저장 직전 `rows` 로그 추가, DB 상품명을 바꿔 출처 구분, 코드 타이핑, 중간 상태(`item.product_name`)로 비교 실험, 재검증 2회
- **막힘 → 회복:** "`products`와 `rows`가 뭐가 다른지" → 재료(정답지) vs 결과(저장될 영수증)로 구분 / 화이트리스트 칸 이름 매핑(`product_id ← product.id`) → 카드 두 장에서 값을 베끼는 그림으로 이해

## 🔜 후속

- [ ] 원인 한 문장을 직접 쓴 문장으로 교체
- [ ] Supabase `order_items` 테이블에서 저장된 `product_name` 직접 확인 · 캡처 (지금 증거는 저장 직전 로그)
- [ ] `CreateInputOrderItem` 타입을 `product_id` · `quantity`만 받도록 줄이고, `CartDrawer` payload에서 `product_name` · `price_at_purchase` 제거 (손님이 보내지도 않게)
- [ ] 입구 검증을 스키마(Zod 등)로: 모르는 칸은 버리고 모양이 틀리면 400
- [ ] 로컬 작업 트리의 디버깅 `console.log` 3개 정리 (이 PR 코드에는 넣지 않음)
- [ ] Codex 교차 리뷰 (돈 · 보안 관련)

---

<details>
<summary>📁 이 폴더의 파일</summary>

| 파일 | 내용 |
| --- | --- |
| `before-01-terminal-spread-saved-tampered-name.png` | 원래 코드(`...item`): DB `'테스트입니다 어??'` vs 저장 `'하이염'` |
| `mid-01-terminal-whitelist-wrong-source-item-name.png` | 화이트리스트 + `item.product_name`: 여전히 조작된 이름 저장 |
| `after-01-terminal-saved-db-name-x2.png` | ⭐ 최종: 두 번 주문 모두 DB 이름 `'DB에서 온 네이밍 데이터'`로 저장 |

</details>
