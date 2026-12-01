# 38. route.ts 받·확·넘·결 + NextResponse(서버 만듦) vs res.ok(클라 판단) + 컴파일≠실행 + 생성 왕복 전체

> 한 줄: **route.ts(라우트 핸들러, 서버)의 역할 4단계 = 받·확·넘·결. ①받기(request.json) ②확인(필수값 없으면 400) ③넘기기(createPurchase=service에 위임 — 직접 저장 X, 이게 핵심) ④결과(성공 201 / try-catch로 터지면 500). `NextResponse.json(내용,{status})`는 "서버가 응답을 만들어 보내는" 도구(주는 쪽) / `res.ok`·`res.json()`·`throw`는 "클라(usePurchase)가 그 응답을 받아 판단하는" 코드 — 둘은 한 쌍이지 같은 곳 아님(fetch가 경계). `const purchase = await createPurchase(body)`는 컴파일이 아니라 "실행(런타임)"됨.**
> 접수창구 받·확·넘·결 원형 [[36-route-handler-receive-validate-delegate-respond]] · usePurchase 보내고받기 [[35-usepurchase-client-api-hook-fetch-json]] · 타입 공유계약·Promise [[33-type-apply-generics-hook-kinds-promise]] · 입구→mutate 체인 [[31-entry-point-mutate-chain-createdpurchase]]

---

## 1. ⭐⭐ route.ts = 받·확·넘·결 (4단계)

```ts
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreatePurchaseInput   // ① 받기
    if (!body.product_id || !body.product_name ||                // ② 확인(검증)
        !body.quantity || !body.price_krw) {
      return NextResponse.json({ error: '필수 항목...' }, { status: 400 })
    }
    const purchase = await createPurchase(body)                  // ③ 넘기기 ★
    return NextResponse.json(purchase, { status: 201 })          // ④ 결과(성공)
  } catch (error) {
    console.error('Purchase creation failed:', error)
    return NextResponse.json({ error: '주문 처리 중...' }, { status: 500 }) // ④ 결과(사고)
  }
}
```

| 단계 | 코드 | 하는 일 |
| --- | --- | --- |
| ① 받기 | `request.json()` | 봉투 열어 body 꺼냄(문자열→객체) |
| ② 확인 | `if(필수 없음) 400` | 2차 방어선. 없으면 즉시 거절 |
| **③ 넘기기** | `createPurchase(body)` | **service에 위임** — 직접 DB 저장 X |
| ④ 결과 | `201` / catch `500` | 위임 성공→201 / 터짐→catch 500 |

---

## 2. ⭐⭐ ③ 넘기기 = route의 핵심 (자주 빠뜨림)

```ts
const purchase = await createPurchase(body)   // ← service에 위임!
```
- **route는 직접 DB 저장을 안 한다.** `createPurchase`(**service**)에 **넘긴다(위임).**
- 🏢 접수 창구(route) = **받고·검증하고·주방(service)에 넘기고·결과만 응답.** 요리(저장)는 주방(service) 몫.
- "route = 그냥 검증하고 성공/실패 판단"으로 요약하면 **가운데 '넘기기'가 빠짐** → 그게 알맹이.

### ④는 "검증"이 아니라 try/catch
- `createPurchase` **무사히 되면** → `201`(try 끝까지)
- 중간에 **터지면** → `catch`가 잡아 `500`
- → 2차 검증이 아니라, **위임 작업의 성공/실패**를 try/catch로 처리.

---

## 3. ⭐⭐ NextResponse(서버 만듦) ↔ res.ok(클라 판단) — 한 쌍, 다른 곳

```
[서버: route.ts]                         [클라: usePurchase]
NextResponse.json(..., {status})    →    const res = await fetch(...)
  성공 → 201                               res.ok?  (201→true / 400·500→false)
  검증실패 → 400                              ✅ true  → return res.json()  (13칸 꺼냄)
  catch → 500                                ❌ false → throw new Error(...) (에러 꺼내 던짐)
──────────────────── fetch 경계 ────────────────────
```

| | 서버(route.ts) | 클라(usePurchase) |
| --- | --- | --- |
| 응답 **만들기** | `NextResponse.json(..., {status})` | — |
| 응답 **판단** | — | `res.ok` → `res.json()` / `throw` |

- **서버 = 응답 만들어 보냄**(201/400/500) / **클라 = 받아서 성공·실패 처리**.
- `if (!res.ok) { throw }` 블록은 **클라(usePurchase)에 있다** — route.ts 안이 아님!
- 서버가 201 보내면 → 클라 `res.ok=true` → `res.json()`. 서버 400/500 → `res.ok=false` → `throw`.
- `request`(Request) = 받는 쪽(Next.js가 채움) / `NextResponse` = 주는 쪽(내가 만들어 돌려줌).

---

## 4. ⭐ 컴파일 ≠ 실행(런타임)

```ts
const purchase = await createPurchase(body)
```
- 이 줄은 **컴파일(개발 중 타입 체크)이 아니라 "실행(런타임)"** 된다.
- 버튼 눌러 요청이 실제로 올 때 **실행**돼서 service를 호출.
- (타입 `<Purchase>`는 컴파일 때 체크하고 실행 땐 사라짐 — [[33-type-apply-generics-hook-kinds-promise]])

---

## 5. ⭐⭐ 생성 "왕복" 전체 (page → 서버 → DB → 클라)

```
[클라] page: purchase.mutate({5칸})
     → usePurchase postPurchase: fetch로 서버에 POST (JSON 문자열)
─────── fetch 경계 ───────
[서버] route.ts: ① 받기 ② 확인 ③ createPurchase 위임
[서버] service: payment_id=crypto.randomUUID() · status:'pending' · total_price
                → supabase insert → .select().single() → "13칸 Purchase" 반환  ★완성
[서버] route.ts: ④ NextResponse.json(purchase, 201)  (실패면 400/500)
─────── fetch 경계 ───────
[클라] postPurchase: res 받음 → res.ok?
         ✅ return res.json()  (13칸 받기/꺼내기)
         ❌ throw new Error     (실패 처리)
```

- **13칸 "완성" = 서버 service**(payment_id·status·DB가 id·created_at 채움). `res.json()`은 그 완성본을 **받아서 꺼낼** 뿐(완성 X).
- CreatePurchaseInput(**5칸 입력**) 들어가 → Purchase(**13칸 완성본**) 나옴. 서버가 **8칸을 채운다**(id·payment_id·status·created_at·updated_at·total_price + buyer_*는 결제단계).

---

## 한 줄 정리 모음

1. route.ts = **받·확·넘·결**. ①받기(request.json) ②확인(없으면 400) ③**넘기기(createPurchase=service 위임, 핵심)** ④결과(201/catch 500).
2. ③ 넘기기가 알맹이 — route는 직접 저장 X, 주방(service)에 위임. ④는 "검증"이 아니라 try/catch.
3. `NextResponse`=서버가 응답 **만들어 보냄** / `res.ok`·`res.json`·`throw`=클라가 응답 **받아 판단**. 한 쌍, 다른 곳. `if(!res.ok)`는 클라(usePurchase)에 있음.
4. `const purchase = await createPurchase(body)`는 **실행(런타임)**, 컴파일 아님.
5. 왕복: mutate→fetch→route(받·확·넘)→service(13칸 완성·저장)→route(NextResponse 응답)→클라(res.ok→json/throw). 완성=서버 / 받기=res.json.
