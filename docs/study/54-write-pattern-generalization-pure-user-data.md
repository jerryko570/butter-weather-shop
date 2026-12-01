# 54. 쓰기 패턴 일반화 + 입력타입 = "순수 손님 데이터"

> 한 줄: **입력 타입(CreateInputOrder) = 완성본(Order)에서 🖥️서버·🗄️DB가 채울 칸을 Omit으로 다 뺀 "순수 손님 데이터"(+ items).** 그리고 이 쓰기 왕복(UI→hook→route→service→DB)은 **POST의 보편 패턴** — 백엔드가 Supabase든 아니든 같고, **비밀키·검증이 필요하면 라우트 핸들러가 중간에 낀다.**
> 이어보기: Omit [[44-omit-intersection-server-vs-client-fields]] · 누가채우나 [[45-who-fills-the-column-nullable-vs-default]] · 쓰기 패턴 전이 [[52-build-direction-write-pattern-transfer]] · page map [[53-page-mutate-items-map-cart-to-order]]

---

## 1. ⭐⭐ 입력 타입 = "순수 손님 데이터" (서버/DB 몫 다 뺌)

```
Order (완성본, 11칸)
  ─ 🗄️ DB가 채움:   id · created_at · updated_at                       → Omit
  ─ 🖥️ 서버가 채움:  user_id · status · total_krw · total_usd
                    · payment_method · payment_id                      → Omit
  ═ 🙋 손님이 채움:  currency · shipping_info                          → 남음!
  ＋ items (손님이 담은 장바구니)                                        → & 추가
= CreateInputOrder  ← "손님이 보내는 것"만
```
- **Omit = "서버/DB 몫 솎아내기"** → 남는 건 손님이 아는 것뿐.
- **왜?** 손님은 **자기가 아는 것만** 보냄(통화·배송지·장바구니). id·총액·결제번호는 **모르거나 조작 위험** → 서버/DB가 채움.
- 비유: 신청서(input)엔 손님 칸만. 장부 번호·도장(id·총액)은 은행(서버)이 채움.

> ⭐ 스스로 내린 결론(2026-11-16): *"내가 만든 타입에서 서버·DB 다 뺀 순수 사용자 데이터를 입히는 것."* = 입력 타입의 존재 이유 정답.

---

## 2. ⭐⭐ 쓰기 왕복 = POST의 보편 패턴 (백엔드 무관)

```
UI(page) → hook → 라우트 핸들러(서버층) → service → DB
```
- Supabase든 MySQL·Mongo·자체 API든 **뼈대는 같다.** 바뀌는 건 **service가 "어디에·어떻게 저장하냐"**뿐.

| | 같음 (뼈대) | 다름 (속) |
| --- | --- | --- |
| client→서버층→저장 | ✅ | — |
| 저장소 | — | Supabase / MySQL / Mongo / 자체 API |
| service가 말 거는 법 | — | supabase-js / Prisma / raw SQL / HTTP |

---

## 3. ⭐ 라우트 핸들러가 "왜" 중간에 끼나 = 보안

```
브라우저에 두면 안 되는 것: 비밀키(결제·DB 크레덴셜) · 서버 검증 · 총액 계산
→ 필요하면 → "서버층(라우트 핸들러)"을 거친다
```
- **핵심 원칙(백엔드 무관):** *"브라우저에 두면 안 되는 것(비밀키·검증) → 서버층을 거친다."*
- ⭐ 뉘앙스: 라우트가 **항상** 필요한 건 아님.
  - 안전한 단순 읽기(Supabase + **RLS**가 DB에서 보안) → 라우트 없이 **client→DB 직접** (예: 상품 목록).
  - 비밀키·서버로직 필요(총액 계산·결제) → **라우트 거침** (예: createOrder).
  - RLS 없는 백엔드 → 쓰기 거의 다 서버 거쳐야 안전.

---

## 4. purchase ≠ order (별개 기능, 섞이지 않음)

```
purchase (옛 기능, 상품 1개): 자기 타입(CreatePurchaseInput)·테이블(purchases)
order    (지금, 장바구니 전체): 자기 타입(CreateInputOrder)·테이블(orders+order_items)
```
- 둘은 **별개.** order 만들 때 purchase 안 봄.
- `product_id`가 **둘 다** 있어서 "섞였나?" 싶지만 → **이름만 같고 서로 다른 타입**(둘 다 상품을 다뤄서 겹칠 뿐).

---

## 5. route 안에서도 입력≠출력 — body ≠ order

```ts
const body = await request.json()      // 입력(들어옴) = CreateInputOrder (작음)
const order = await createOrder(body)  // 출력(나감) = Order (완성본, 큼)
return NextResponse.json(order, { status: 201 })
```
- **body** = 손님이 **보낸** 것(request.json). **order** = service가 **만든** 완성본. **반대 지점.**

---

## 한 줄 정리 모음
1. **입력 타입 = 완성본에서 🖥️서버·🗄️DB 칸을 Omit한 "순수 손님 데이터"(+items).** Omit=손님 몫만 남기기.
2. 왜: 손님은 **아는 것만**(통화·배송·장바구니), 나머진 서버/DB(모르거나 조작 위험).
3. **쓰기 왕복(UI→hook→route→service→DB)은 POST 보편 패턴** — 백엔드 무관, service 속만 바뀜.
4. **라우트 핸들러 = 보안(비밀키·검증) 필요할 때 중간에 낌.** 원칙: "브라우저에 두면 안 되는 것 → 서버층."
5. Supabase RLS면 안전한 읽기는 직접 / 비밀키·서버로직은 라우트. purchase≠order(별개). route에서도 body(입력)≠order(출력).
