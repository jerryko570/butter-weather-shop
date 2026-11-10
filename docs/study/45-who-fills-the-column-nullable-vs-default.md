# 노트45 — "누가 채우나" 판별법 · nullable ≠ default · DB SQL 읽는 법

> 한 줄: **입력타입 설계 = "각 칸을 누가 채우나" 판별.** 그 판별이 곧 `Omit` 목록이 된다.
> 이어보기: [[44-omit-intersection-server-vs-client-fields]](Omit·&·입력≠출력) · [[42-network-payload-response-input-output-type]] · [[28-reduce-immutability-module-syntax]]

---

## 1. 한 row는 "세 손"이 나눠 채운다 (3종류)

| 손 | 채우는 칸 (orders 예) | 어떻게 |
| --- | --- | --- |
| 🙋 **손님(클라)** | currency · shipping_info | 주문 폼에서 직접 입력/선택 |
| 🖥️ **서버(service.ts)** | user_id · status · total_* · payment_method · payment_id | 세션/계산/생성 |
| 🗄️ **DB(Postgres)** | id · created_at · updated_at | 컬럼 default / trigger로 자동 |

⚠️ 흔한 실수: db·server **두 종류로만** 나누고 🙋**손님을 빼먹음.** orders 테이블에도 손님 칸(currency·shipping_info)이 있다.

---

## 2. ⭐ 판별 질문 딱 하나 (재사용 가능 — 전이)

각 칸마다:

> **"주문 버튼 누르기 _전에_, 이 값이 손님 손(화면)에 있나?"**

- **있다** → 🙋손님이 보냄 → 입력타입에 **남김**
- **없다** → 서버(세션·계산·생성) or DB(자동) → 입력타입에서 **깎음**(`Omit`)

이 질문은 Purchase·Order·Product 어디든 통한다. 외우지 말고 **매번 이 질문으로 도출.**

---

## 3. DB SQL에서 "DB 자동"을 아는 법 = `default` / `trigger`

```sql
id uuid not null default uuid_generate_v4()   -- default → DB가 uuid 자동
created_at timestamptz not null default now() -- default → DB가 "지금 시각" 자동
updated_at timestamptz not null default now() -- default + 아래 trigger
status text null default 'pending'            -- default → 안 보내면 'pending'
currency text null default 'KRW'              -- default → 안 보내면 'KRW'

create trigger set_orders_updated_at BEFORE update ... handle_updated_at()
-- update 될 때마다 updated_at 자동 갱신 (완전 DB 관리)
```

- **`default` 있음** → DB가 채울 수 있음 → 🗄️db 후보
- **`default` 없음** → DB 자동 X → 누군가(🙋손님/🖥️서버)가 **직접** 넣어야
- **순수 DB 자동** = id · created_at · updated_at (default/trigger로 항상)
- status·currency는 default 있지만 보통 서버/손님이 **명시해서 보냄** (default는 안전망)
- `not null + default` = "안 보내도 DB가 채워서 not null 위반 안 남"

---

## 4. ⚠️ nullable(`null`) ≠ "누가 채우나" — 다른 축!

```sql
shipping_info jsonb null   -- default 없음
```
세 질문을 **따로** 물어야 한다:

| 질문 | 보는 곳 | 답 |
| --- | --- | --- |
| ① DB가 자동 채우나? | `default`/`trigger` | 없음 → DB 안 채움 |
| ② 누가 보내나? | 서버가 아는 값? 손님만 아는 값? | 손님(배송지는 손님만 앎) |
| ③ 비어도 되나? | `null` | 응 (nullable) |

**핵심:**
- `null`(nullable) = "**비워둬도 됨**" = 칸의 **규칙**
- 누가 채우나 = "**채운다면 누가 펜을 드나**" = **흐름**
- → **다른 축이다.** `null`이라서 손님이 아닌 게 아니라, **default가 없어서** 손님이 넣는 것. `null`은 "안 넣어도 통과"란 별개 얘기.

비유: `null` = "이 칸 비워도 접수 가능" 도장 / 누가 채우나 = 채운다면 누가 쓰는가.

---

## 5. 💡 "누가 채우나" = "뭘 깎나" (같은 질문)

판별 결과가 그대로 `Omit` 목록이 된다:

```
🙋 손님:  currency · shipping_info           → 남김 (+ items[] 더함)
🖥️ 서버:  user_id · status · total_krw · total_usd · payment_method · payment_id  → 깎음
🗄️ db:    id · created_at · updated_at        → 깎음
```
```ts
export type CreateOrderInput = Omit<
  Order,
  | 'id' | 'user_id' | 'status' | 'total_krw' | 'total_usd'
  | 'payment_method' | 'payment_id' | 'created_at' | 'updated_at'
> & { items: CreateOrderItemInput[] }
//  남는 건 딱 🙋손님 칸: currency · shipping_info (+ items)
```
> 시각화에 "🙋손님 색" 하나 칠하면 = 그게 입력타입 설계도. 남길 칸=손님색 / 깎을 칸=서버+db색.

---

## 6. 2×2 매트릭스 — 4개 타입이 한 그림

```
                 입력(손님이 보냄, 작다)      출력(DB가 돌려줌, 크다)
  주문 전체 🧾   CreateOrderInput            Order
  상품 한줄 📄   CreateOrderItemInput        OrderItem
                      ▲                          │
                      └──── Omit으로 깎음 ◄───────┘
```
- **가로(방향):** 출력(크다)을 `Omit`으로 깎으면 → 입력(작다). (입력≠출력, [[42]])
- **세로(레벨):** 주문 전체 🧾 ↔ 상품 줄 📄.

### 전체는 줄을 품는다 (nesting)
```
🧾 CreateOrderInput  = 표지정보 & { items: CreateOrderItemInput[] }
                                         ↑ 줄 하나(📄) 모양을 배열로 여러 개
```
- `CreateOrderItemInput` = 줄 **한 개** 📄 (product_id·name·option·quantity·price_at_purchase)
- `CreateOrderInput` = 영수증 **전체** 🧾 (표지 + 줄들 배열)
- **큰 게 작은 걸 품는다.**

---

## 7. 실측 메모 (DB가 진실 — 문서/구타입 신뢰 금지)

2026-11-09 실제 `orders` CREATE TABLE 확인 결과, 예전 설계문서와 **다름**:
- `agree_privacy` · `agree_marketing` 컬럼 **없음** (예전 타입엔 있었음 → 빼야 함)
- `updated_at timestamptz` **있음** (default now() + trigger)
- `user_id uuid null` → **nullable** (`string | null`)
- `total_usd numeric(10,2)` → 소수 가능하지만 TS는 `number`

→ 타입은 **지금 이 테이블**에 맞춘다. [[42]]·[[44]] 원칙: 실DB = 유일한 진실.
