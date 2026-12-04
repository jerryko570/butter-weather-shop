# 사례#1 주문 금액 클라이언트 신뢰 — 증거 스크린샷

> 브랜치: `fix/order-price-server-verify` · 일지: [DEBUG-LOG.md](../../DEBUG-LOG.md) · 계획: [TROUBLESHOOTING-DAILY.md](../../TROUBLESHOOTING-DAILY.md)

**원인 (한 문장):** 주문 금액의 기준이 localStorage에 있는 가격이고, 서버는 그 가격이 진짜인지 확인하지 않고 총액을 계산한다. 그래서 손님이 localStorage에서 가격을 바꾸면 그 가격이 그대로 DB에 저장된다.

## Before (수정 전)

| # | 파일 | 무엇을 보여주나 |
| --- | --- | --- |
| 1 | `before-01-product-page-real-price-1000.png` | 상품 페이지: DB의 진짜 가격 **₩1,000** |
| 2 | `before-02-cart-tampered-1won-x8.png` | localStorage에서 1원으로 조작 → 장바구니 **₩1 × 8 = ₩8** (+ 곁가지 버그 `body stream already read`) |
| 3 | `before-03-browser-sent-6-saved-total6-201.png` | 브라우저 콘솔: 📤 보냄 `[6]` → 📮 **201** → 📥 `total_krw: 6` |
| 4 | `before-04-browser-response-total12.png` | 브라우저 콘솔: 저장된 주문 `total_krw: 12` (1원 × 12개) |
| 5 | `before-05-terminal-server-received-1-total12.png` | 터미널(서버): 바코드 `ec25e407…` · 받은 가격 `[1]` · 계산한 총액 `12` · `POST /api/orders 201` |
| 6 | `before-06-terminal-db-26000-vs-received-1.png` | ⭐ 터미널: **DB 진짜 가격 `26000`** vs **받은 가격 `1`** 이 한 화면에 — 서버는 DB 가격을 알 수 있는데도 받은 값으로 `12` 계산 |

## 중간 (수정 도중)

| # | 파일 | 무엇을 보여주나 |
| --- | --- | --- |
| 1 | `mid-01-terminal-verified-15500-but-total-still-8.png` | `verifiedItems`에는 진짜 가격 `15500`이 들어갔지만, `reduce`가 아직 `input.items`를 써서 총액 `8` — **바꿔 끼운 값을 아래 계산·저장에 연결해야 한다**는 걸 보여줌 |

## After (수정 후) ✅

| # | 파일 | 무엇을 보여주나 |
| --- | --- | --- |
| 1 | `after-01-terminal-received-1-total-201500.png` | ⭐ 터미널: 받은 가격은 여전히 `[1]`(조작 그대로)인데, 서버가 DB 가격 `15500`으로 바꿔 끼워 **총액 `201500` (15,500 × 13)** · `201` |
| 2 | `after-02-supabase-orders-8-vs-201500.png` | ⭐ Supabase `orders`: 같은 조작으로 **수정 전 행 `8` → 수정 후 행 `201500`** 이 위아래로 나란히 |

## 수정 내용 (`src/services/order.service.ts`)

1. `productIds = input.items.map((item) => item.product_id)` — 바코드만 모으기
2. `supabase.from('products').select('id, price_krw').in('id', productIds)` — DB에서 진짜 가격 읽기
3. `verifiedItems = input.items.map(...)` — 줄마다 `find`로 상품을 찾아 `price_at_purchase`를 `product.price_krw`로 교체 (없으면 에러)
4. `reduce`(총액)와 `rows`(order_items)를 `input.items` → **`verifiedItems`** 로 변경

## 참고

- `ref-schema-order-items-orders-fk.png` — `order_items.order_id → orders.id`, `order_items.product_id → products.id` 관계 (Supabase 스키마)
