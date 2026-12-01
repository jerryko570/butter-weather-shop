# 50. useCreateOrder 훅 — 일꾼(postOrder) vs 훅(useCreateOrder) · use 규칙 · fetch URL=폴더경로

> 한 줄: **훅 파일엔 조각 2개 — fetch 하는 "일꾼"(postOrder, 훅 아님)과 useMutation에 연결하는 "배선"(useCreateOrder, 훅).** `useMutation`을 쓰면 그 함수는 훅 → 이름 반드시 `use`로 시작(React 규칙). 훅은 `() => { return useMutation(...) }` 화살표로 감쌈. fetch URL은 **route 폴더 경로와 똑같이**(`/api/orders`).
> 이어보기: usePurchase 거울 [[35-creation-flow-full-promise-json-client-server]] · fetch 구조 [[34-fetch-structure-error-handling-nullish]] · route [[49-orders-route-validation-server-vs-browser-console]] · 패턴 전이 [[52-build-direction-write-pattern-transfer]]
> 상태(2026-11-13): 백지 타이핑 2회 → 완성. fetch 몸통 1발 자력. 이름 스왑·use누락 교정.

---

## 1. 완성본

```ts
import { useMutation } from '@tanstack/react-query'
import type { CreateInputOrder, Order } from '@/types/order'

// ① 일꾼 — 실제로 서버에 쏘는 함수 (훅 아님 → use 안 붙임)
async function postOrder(input: CreateInputOrder): Promise<Order> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!res.ok) {
    const { error } = await res.json()
    throw new Error(error ?? '주문에 실패했습니다.')
  }

  return res.json()
}

// ② 배선 — useMutation에 연결하는 훅 (use로 시작)
export const useCreateOrder = () => {
  return useMutation({ mutationFn: postOrder })   // 괄호 X = 등록만
}
```

---

## 2. ⭐⭐ 이름 2개 — 자리 바뀌면 안 됨 (스왑 함정)

| 조각 | 하는 일 | 훅인가? | 이름 |
| --- | --- | --- | --- |
| `postOrder` | fetch만 함 | ❌ 아님 | **`post`~**(동사, use 금지) |
| `useCreateOrder` | `useMutation` 씀 | ✅ 훅 | **`use`~**(필수) |

### ⭐ React 규칙 — "훅을 쓰면 그 함수도 훅 → 이름 use로 시작"
```
useMutation(훅)을 안에서 쓴다 → useCreateOrder도 "훅" → use 필수
fetch만 한다(훅 안 씀)       → postOrder는 "그냥 함수" → use 붙이면 안 됨
```
- `CreateOrder`(use 없음)면 React/ESLint가 "이거 훅인 줄 모름" → 훅 규칙 위반.
- 흔한 실수: 두 이름을 **서로 바꿔** 붙임(fetch에 use, 훅에 post). 반대다!

---

## 3. ⭐ 훅은 화살표 함수로 감싼다

```ts
// 🔴 문법 에러:
export const useCreateOrder =
return useMutation({...})          // const = 다음 바로 return 못 옴

// ✅ 맞게:
export const useCreateOrder = () => {
  return useMutation({ mutationFn: postOrder })
}
// (짧게: export const useCreateOrder = () => useMutation({ mutationFn: postOrder }))
```
- `() => { ... }`로 감싸야 "호출하면 꾸러미 돌려주는 훅"이 됨. (usePurchase도 같은 구조)
- `mutationFn: postOrder` — **괄호 없음** = 함수 "등록"만. 실행은 나중에 `mutate()`가.

---

## 4. ⭐⭐ fetch URL = route 폴더 경로 (파일 기반 라우팅)

```
src/app/api/orders/route.ts
└──┬──┘ └───┬────┘ └──┬──┘
 루트      URL 경로    핸들러 표시
(안 보임)   ↓         (파일명 URL에 안 붙음)
         /api/orders   ← fetch 여기로!
```

- Next.js는 **`app/` 아래 폴더 경로가 곧 URL.** 폴더 `api/orders` → URL `/api/orders`.
- `route.ts` = "이 폴더는 API 엔드포인트"라는 표시(파일명은 URL에 안 나옴).
- **fetch URL이 폴더 경로와 똑같아야** 그 route를 찾음. 안 맞으면 404.

### URL 함정 2개
```ts
'api/order'   // 🔴 ① 맨 앞 / 없음 = 상대경로 → 현재주소 뒤에 붙어 404
              //    ② order(단수) ≠ orders(폴더)
'/api/orders' // ✅ / = 절대경로(도메인 루트부터) + 복수(폴더와 일치)
```
- 비유 🏠📦: 폴더 경로=집 주소 / fetch URL=택배. 주소 틀리면(슬래시·단복수) 반송(404).

---

## 5. 조각 역할 (usePurchase와 동일)
- `postOrder`(일꾼): fetch로 보내고 응답 돌려주기까지. `!res.ok`면 throw(React Query가 실패로 인식).
- `useCreateOrder`(배선): `useMutation`에 일꾼 연결만. 꾸러미(`mutate`·`isPending`·`isError`·`error`·`data`) 돌려줌.
- 실행은 page에서 `const order = useCreateOrder(); order.mutate(주문데이터)`.

---

## 한 줄 정리 모음
1. 훅 파일 = 조각 2개: **일꾼(postOrder, fetch, 훅 아님)** + **배선(useCreateOrder, useMutation, 훅)**.
2. ⭐ **useMutation 쓰면 훅 → 이름 `use` 필수**(React 규칙). fetch만 하는 함수는 `use` 금지. (스왑 주의)
3. 훅은 `() => { return useMutation(...) }` **화살표로 감쌈.** `mutationFn: postOrder`(괄호X=등록).
4. ⭐ **fetch URL = route 폴더 경로**(`/api/orders`). `app/` 아래 폴더가 곧 URL(파일 기반 라우팅).
5. URL 함정: 맨 앞 `/`(절대경로, 없으면 404) + 복수(폴더와 일치).
