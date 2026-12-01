# 39. try/catch는 왜 route.ts에서만? — throw(떠넘김) vs catch(최종처리) + 에러 처리 체인

> 한 줄: **에러 처리 방식은 "내 위에 에러 받아줄 상위가 있나?"로 갈린다. 있으면 `throw`(떠넘김), 없으면(=끝단) `try/catch`(최종처리). usePurchase가 try/catch를 안 하는 건 에러를 안 다뤄서가 아니라 `throw`로 React Query(useMutation)에게 떠넘기기 때문. route.ts는 서버 요청의 "끝"이라 더 떠넘길 데가 없어서 자기가 잡아 반드시 HTTP 응답(500)으로 변환해야 함. 체인: service(throw)→route(catch→500)→(응답)→usePurchase(throw)→React Query/page(catch→화면).**
> try/catch 기본·throw↔catch 짝 [[36-route-handler-structure-export-async-request]] · route 받·확·넘·결 [[38-route-handler-flow-nextresponse-vs-resok-roundtrip]] · usePurchase 보내고받기 [[35-usepurchase-client-api-hook-fetch-json]]

---

## 1. ⭐⭐ 기준 한 줄 — "내 위에 에러 받아줄 사람이 있나?"

| 파일 | 에러 처리 | 왜 |
| --- | --- | --- |
| **service** (createPurchase) | `throw` (떠넘김) | 위에 **route**가 받아줌 |
| **route.ts** (POST) | `try/catch` (최종처리) | **서버의 끝.** 받아줄 데 없음 → 직접 잡아 **500 응답** 필수 |
| **usePurchase** (postPurchase) | `throw` (떠넘김) | 위에 **React Query(useMutation)**가 받아줌 |
| **React Query / page** | `catch` (onError·isError) | **UI의 끝.** 잡아서 화면에 표시 |

- **중간층**(service·usePurchase) = `throw`로 위에 떠넘김.
- **끝단**(route=서버 끝 / React Query=UI 끝) = `try/catch`로 최종 처리.

---

## 2. ⭐ throw(떠넘김) vs try/catch(최종처리)

- **`throw`** = "나 문제 생겼어!" 하고 **위로 떠넘기기.** 받아줄 상위가 있을 때.
- **`try/catch`** = **내가 최종적으로 잡아서 처리.** 더 떠넘길 데가 없을 때.

```ts
// usePurchase — throw만 (catch 안 함)
if (!res.ok) {
  const { error } = await res.json()
  throw new Error(error ?? '주문에 실패했습니다.')  // ← React Query가 받아줌
}

// route.ts — try/catch (서버 끝이라 직접 잡음)
try {
  const purchase = await createPurchase(body)
  return NextResponse.json(purchase, { status: 201 })
} catch (error) {
  console.error('Purchase creation failed:', error)
  return NextResponse.json({ error: '...' }, { status: 500 })  // ← 반드시 응답으로 변환
}
```

- **usePurchase가 catch 안 하는 건** 에러를 안 다뤄서가 아니라, **React Query에게 떠넘기기 때문.** `useMutation`이 그 throw를 받아 `mutation.isError`·`onError`에 담아줌.
- **route가 catch 하는 건** 안 잡으면 손님(클라)에게 깨진 응답이 가서. 끝단은 반드시 잡아야 함.

---

## 2.5 ⭐ throw 메시지 — `error ?? fallback` vs 고정 메시지 (2026-11-12)

> `??`는 **"대체할 값(error)이 존재할 때"**만 쓴다. error 변수가 없으면 그냥 고정 메시지.

```ts
// ① error 변수 "있음" → error ?? fallback
const { error } = await res.json()              // 서버가 준 에러 메시지
throw new Error(error ?? '주문에 실패했습니다.')  // 서버 메시지 있으면 그거, 없으면 기본

// ② error 변수 "없음" → 고정 메시지
const { data: { user } } = await supabase.auth.getUser()  // user만 꺼냄 (error 안 꺼냄)
if (!user) throw new Error('로그인 필요')          // 넣을 error 없음 → 고정
```

- **`error ?? '기본'`** = "서버가 준 메시지(error)가 **있으면** 그거, **없으면(null/undefined)** 기본." → 보여줄 값이 있을 때.
- **`throw new Error('로그인 필요')`** = error 변수가 **아예 없고**, "user 없음"이라는 **조건**만 확인 → 고정 메시지.
- 왜 user엔 `??`를 못 쓰나: `const { data: { user } }`로 **user만** 꺼내서 `error` 변수가 없음. (꺼냈으면 쓸 수 있지만, "로그인 안 함"은 error가 아니라 조건이라 고정이 명확)

> 비유: `error ?? '기본'`="상대가 쪽지(error) 줬으면 읽고, 안 줬으면 기본말" / `if(!user) '...'`="쪽지고 뭐고 없음. 조건 보고 바로 말."
> **핵심: `??`는 "앞 값이 있을 때 그걸 우선"이라, 앞에 넣을 값(error)이 없으면 못 씀.**

---

## 3. ⭐⭐ 전체 에러 처리 체인

```
service(createPurchase): if (error) throw      ← 떠넘김 (위에 route 있음)
        ↓
route.ts: try { service } catch → 500           ← 잡음 (서버 끝, 받을 데 없음)
        ↓ (500 응답이 네트워크 타고 클라로)
usePurchase: if (!res.ok) throw                 ← 떠넘김 (위에 React Query 있음)
        ↓
React Query / page onError: 잡아서 화면에        ← 잡음 (UI 끝)
```

- 🏢 비유: **말단(service)·심부름꾼(usePurchase)은 "문제요!" 상사에게 보고(throw).** **창구 책임자(route)·매니저(React Query)는 더 보고할 데 없으니 직접 처리(catch).**
- service도 `catch` 안 하고 `throw`만 함 — route가 받아주니까. (service = 이 체인의 **맨 윗단 throw 출발점**)

---

## 한 줄 정리 모음

1. 에러 처리 갈림: **"내 위에 받아줄 상위 있나?"** → 있으면 `throw`(떠넘김) / 없으면(끝단) `try/catch`(최종처리).
2. usePurchase가 try/catch 안 함 = 에러 무시가 아니라 **React Query에게 throw로 떠넘김**(useMutation이 isError/onError로 받음).
3. route.ts가 try/catch 함 = **서버 요청의 끝**이라 안 잡으면 통제불능 → 반드시 `NextResponse.json(500)`으로 변환.
4. 체인: service(throw) → route(catch→500) → usePurchase(throw) → React Query/page(catch→화면). 중간층=throw, 끝단=catch.
5. service도 `if(error) throw`만 — route가 받아줘서. service = 체인의 맨 윗단 출발점.
