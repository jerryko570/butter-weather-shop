# 노트48 — SQL 스키마(CREATE TABLE) 읽는 법 · 제약조건 · DB↔TS 거울

> 한 줄: **DB 스키마가 "진실"이고, TS 타입은 그 거울이다.** 컬럼 한 줄 = 이름+타입+null+default / 제약조건 = PK·FK·check(값제한). check=TS 유니온, null=`| null`, default/trigger=DB자동(입력에서 Omit).
> 이어보기: [[45-who-fills-the-column-nullable-vs-default]](누가 채우나·default) · [[44-omit-intersection-server-vs-client-fields]](Omit) · [[01-db-schema]](기초)

---

## 1. 컬럼 한 줄 읽기 — 이름 · 타입 · null · default

```sql
user_id    uuid    null
  │         │       └ null 허용 = 비어있어도 됨 (nullable)
  │         └ 데이터 타입
  └ 칸 이름

status  text  null  default 'pending'::text
                     └ 안 보내면 'pending'으로 자동 채움
```
- `::text` = "이건 text 타입" 캐스팅 표시 → **무시해도 됨**

### SQL 타입 → TS 매핑
```
uuid, text              → string
integer, numeric(10,2)  → number   (numeric=소수 가능하지만 TS는 number)
boolean                 → boolean
timestamptz             → string
jsonb                   → interface (ShippingInfo 같은 객체)
null 허용               → 뒤에 | null
check로 값 목록 있음     → 유니온 ('toss' | 'stripe')
```

---

## 2. ⚠️ nullable(`null`) ≠ default — 다른 축 (별개!)

| | 뜻 | 질문 |
| --- | --- | --- |
| **`null`** | "비워둬도 됨" (규칙) | 비어도 되나? |
| **`default X`** | "안 보내면 X로 자동" (서버/DB가 채움) | 안 보내면? |

→ 둘은 **독립.** `null`이라고 default 있는 거 아니고, default 있다고 못 비우는 거 아님.
(상세: [[45]])

---

## 3. 제약조건(constraint) 읽는 법 — 이름은 무시, 종류만

```
constraint  [이름=라벨, 무시]   [종류](진짜 칸)
                                PK/FK/check ← 여기만!
```
- `constraint orders_pkey ...` → `orders_pkey`는 **이름(라벨)**. 관례 = `테이블_칸_종류`. **진짜 칸은 괄호 `()` 안.**

### 종류 4가지

```sql
-- ① PK: 고유번호 (중복·null 불가)
constraint orders_pkey primary key (id)
  → id 가 기본키

-- ② FK: 다른 테이블 가리킴
constraint orders_user_id_fkey foreign KEY (user_id)
  references profiles (id) on delete set null
  → user_id 가 profiles.id 를 가리킴(references), profiles 삭제되면 null로

-- ③ check: 값 제한 (= TS 유니온의 DB 버전!)
constraint orders_status_check check (status = any (array['pending','paid','shipped','done','cancelled']))
  → status 는 이 5개 중 하나만

-- ④ unique: 중복 불가
```

### `constraint` vs `references` (헷갈림)
- **`constraint`** = "규칙을 **선언**한다" + 이름 (바깥 wrapper)
- **`references`** = FK가 "**어디를 가리키나**" (foreign key 속 조각, 혼자 못 나옴)
- 계층: `constraint`(선언) → `foreign key`(종류) → `references`(대상) → `on delete`(동작)

### `on delete` 동작 ⭐ (부모 삭제되면 자식은?) — 3종

| `on delete` | 부모 삭제 시 → 자식 | 이 프로젝트 실례 |
| --- | --- | --- |
| **`set null`** | 자식 FK를 **null로** (기록 보존) | `orders.user_id → profiles` : 유저 탈퇴해도 **주문은 남기고** user_id만 null |
| **`cascade`** | 자식도 **같이 삭제** | `order_items.order_id → orders` : 주문(표지) 지우면 **상품 줄들도 같이** |
| **`restrict`** | 부모 **삭제를 막음**(거부) | `order_items.product_id → products` : 주문에 쓰인 **상품은 삭제 금지**(기록 보호) |

> ⚠️ **`restrict` = "엄격 삭제"가 아니라 "삭제를 막는다(거부)"!** 제한=금지. 참조 중이면 부모 못 지움.
> 상품 숨기려면 삭제 말고 `is_active=false`(품절/비공개)로.

### order_items 테이블 — FK 3개 한눈 (CASCADE vs RESTRICT)
```sql
constraint order_items_pkey primary key (id)
  → id 가 PK
constraint order_items_order_id_fkey foreign KEY (order_id)
  references orders (id) on delete CASCADE
  → order_id 는 orders.id 가리킴. 주문 삭제되면 이 줄도 같이 삭제
constraint order_items_product_id_fkey foreign KEY (product_id)
  references products (id) on delete RESTRICT
  → product_id 는 products.id 가리킴. 이 상품 주문에 쓰이면 상품 삭제 "막음"
```
**설계 의도 (서로 반대 방향):**
- 주문(order)은 지울 수 있음 → 지우면 줄도 **CASCADE**(통째)
- 상품(product)은 주문에 쓰이면 **RESTRICT**(못 지움) → 주문 기록 보호. 박제(product_name·price_at_purchase)로 "그때 정보"는 이미 order_items에 남아있음

---

## 4. ⭐⭐ check = "DB가 강제하는 유니온 타입"

```ts
// TS (코드 단계 방어)
export type PaymentMethod = 'toss' | 'stripe'
```
```sql
-- DB (저장 단계 방어)
check (payment_method = any(array['toss','stripe']))
```
→ **같은 제한, 두 곳에서.** TS는 코드 쓸 때, DB는 저장할 때 거름 = **이중 방어.**

- `= any (array[...])` = "배열 값 중 **아무거나와 같으면** 통과" = "이 목록만 허용"

⚠️ **check 없으면 제한 없음:** `currency text default 'KRW'`는 check가 없어서 → 아무 text 가능(USD도 OK), KRW는 **기본값일 뿐.** (default=제안 / check=강제) → 설계 불일치 주의.

---

## 5. index · trigger (컬럼 아래 딸린 것들)

```sql
create index idx_orders_user_id on orders using btree (user_id)
  → user_id로 조회 빠르게 (색인). 데이터 아님, "검색 속도" 장치

create trigger set_orders_updated_at BEFORE update on orders
  for each row execute function handle_updated_at()
  → update 될 때마다 updated_at 자동 갱신. 완전 DB가 관리 (손·서버 안 건드림)
```
→ `default`/`trigger` 있는 칸 = **🗄️DB 자동** → 입력타입에서 **Omit** ([[45]])

---

## 6. DB 스키마 → TS 타입 (거울) — orders 예시

| DB 컬럼 | TS |
| --- | --- |
| `id uuid not null default uuid_generate_v4()` | `id: string` (DB자동→Omit) |
| `user_id uuid null` | `user_id: string \| null` |
| `status text + check(5개)` | `status: OrderStatus`(유니온) |
| `total_krw integer null` | `total_krw: number \| null` |
| `currency text default 'KRW'` (check 없음) | `currency: Currency` (앱 의도) |
| `shipping_info jsonb null` | `shipping_info: ShippingInfo \| null` |
| `created_at/updated_at timestamptz default/trigger` | `string` (DB자동→Omit) |

> **핵심 재사용 원리:** DB 스키마 한 줄씩 → TS 타입 한 줄씩. **check=유니온 · null=`|null` · jsonb=interface · default/trigger=DB자동(Omit)**. 이 매핑만 알면 **어느 프로젝트 스키마든** 타입으로 번역 가능. (전이!)

---

## 7. 읽는 순서 요약 (체크리스트)
1. 컬럼: **이름 → 타입 → null? → default?**
2. constraint: **이름 건너뛰고 → 종류(PK/FK/check) → 괄호 안 칸**
3. FK면: **references 대상 + on delete 동작**
4. index/trigger: **조회속도 / 자동갱신** (데이터 아님)
5. → TS 번역: **타입 매핑 + check=유니온 + null=`|null` + 자동칸=Omit**
