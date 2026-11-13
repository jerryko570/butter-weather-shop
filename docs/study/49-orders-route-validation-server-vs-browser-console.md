# 49. orders route.ts 완성 — 검증(items) · 서버콘솔 vs 브라우저 · route의 역할

> 한 줄: **route = 손님과 service 사이의 "창구/번역가".** 받·확·넘·결(body 받기 → 재검증 → service 넘기기 → HTTP 응답으로 번역). 검증은 "손님이 확실히 보내는 값"으로(=`items` 비었나). `console.error`(나·서버터미널)와 `NextResponse.json`(손님·브라우저)은 받는 사람이 달라 안 겹친다.
> 이어보기: route 구조 [[36-route-handler-structure-export-async-request]] · 받확넘결 [[38-route-handler-flow-nextresponse-vs-resok-roundtrip]] · throw/catch [[39-throw-vs-trycatch-who-catches-error-chain]] · 입력데이터 추적 [[51-input-body-tracing-array-vs-element]]
> 상태(2026-11-13): 백지 타이핑 3회 → 완성. try/catch 짝·POST이름·return 자력 수렴.

---

## 1. 완성본

```ts
import { NextResponse } from 'next/server'
import { createOrder } from '@/services/order.service'
import type { CreateInputOrder } from '@/types/order'

export async function POST(request: Request) {       // ← 이름 반드시 POST
  try {
    const body = (await request.json()) as CreateInputOrder

    if (!body.items || body.items.length === 0) {    // ← 재검증(빈 장바구니)
      return NextResponse.json({ error: '장바구니가 비어있습니다.' }, { status: 400 })
    }

    const order = await createOrder(body)            // ← service에 넘김
    return NextResponse.json(order, { status: 201 }) // ← 성공을 201로 번역
  } catch (error) {
    console.error('Order creation failed:', error)   // → 서버 터미널 (나)
    return NextResponse.json({ error: '주문 처리 중 오류가 발생했습니다.' }, { status: 500 }) // → 브라우저 (손님)
  }
}
```

---

## 2. ⭐ 함수 이름은 반드시 `POST` (+export)

- Next.js는 **export 이름을 HTTP 메서드로 매칭.** POST 요청 → `POST` 함수를 찾음.
- `postOrder` 같은 이름이면 **그 함수를 못 찾아 route가 안 먹힘(405).** 이름이 곧 규칙.
- `export` 없으면 Next.js가 import 못 함.

---

## 3. ⭐⭐ 검증은 "손님이 확실히 보내는 값"으로 = `items`

```ts
if (!body.items || body.items.length === 0) { ...400 }
```
- `A: !body.items` = items 칸 자체가 없음(undefined) / `B: .length === 0` = 있는데 빈 배열 `[]`.
- `A || B` = 둘 중 하나라도 → 빈 장바구니 → 400.
- ⭐ **순서: A를 먼저.** 없는데 바로 `.length` 하면 `undefined.length` 크래시. A가 true면 OR 단락으로 B 안 감(안전).

### 왜 `currency`·`payment_id`·`shipping_info`로 검증하면 안 되나
| 필드 | 문제 |
| --- | --- |
| `!body.payment_id` | payment_id는 **서버가 `randomUUID()`로 생성** → body엔 없음(undefined) → `!undefined=true` → **정상 주문도 400으로 막힘!** |
| `!body.shipping.info` | `body.shipping` 칸 없음(undefined) → `.info` 꺼내다 **런타임 크래시(TypeError)→500.** 이름도 `shipping_info`(점 아님) |

> 핵심: **body에 "실제로 뭐가 있나"**를 알아야 안전하게 검증. (body 정체 = `CreateInputOrder` 타입을 읽으면 됨 → 노트51)
> `as CreateInputOrder` 달면 TS가 `body.shipping` 없는 칸을 **빨간줄로 미리 잡아줌**(런타임 크래시를 컴파일타임에).

---

## 4. ⭐⭐ `console.error` vs `NextResponse.json` — 안 겹친다 (받는 사람이 다름)

| | `console.error(..., error)` | `NextResponse.json(...)` |
| --- | --- | --- |
| 받는 사람 | 나(개발자) | 손님(사용자) |
| 어디로 | **서버 터미널**(로그) | 손님 브라우저 |
| 내용 | **진짜 원인**(error 객체 상세) | **안전한** 안내 메시지 |
| 목적 | 디버깅 | 사용자 안내 |

- 왜 raw error를 손님에게 X: ① **보안**(DB구조·테이블명 노출) ② **UX**(손님은 `PostgrestError...` 못 알아들음).
- 왜 서버에 로그 꼭: 안 남기면 error 증발 → 터졌을 때 **원인을 영영 모름.**
- 비유 🍳: 주방(서버) 혼잣말(console.error)=요리사만 들음 / 손님에겐 "죄송합니다"(응답)만.

### 왜 브라우저엔 console.error가 안 보이나
```
규칙: console은 "코드가 도는 곳"에 뜬다.
  서버 코드(route·service) → 서버 터미널(npm run dev 창)
  브라우저 코드('use client') → 브라우저 F12
```
- route.ts는 **서버(Node)에서 실행** → console.error도 서버 터미널에 찍힘.
- 서버 ↔ 브라우저는 **다른 프로세스**, HTTP(응답)로만 대화 → 서버 속 console은 안 건너옴. 브라우저는 **응답만** 받음.
- (어제 디버깅의 `②③④가 터미널`에 떴던 이유가 정확히 이것 — route=서버)

---

## 5. route의 역할 = 창구 + 번역가 + 재검증

- **번역가:** service가 준 데이터/에러를 **HTTP 응답(상태코드)으로 변환.** order→201, 빈카트→400, throw→500. (service=데이터, route=상태코드를 몇 번으로 말할지)
- **재검증:** 손님(page)도 검증하지만, **서버는 손님을 절대 안 믿음**(우회 가능=보안) → route에서 또 확인. 그래서 "재검증".
- **경계:** 손님은 service를 직접 못 부르고 **route를 통해서만** 닿음.

---

## 한 줄 정리 모음
1. 함수 이름 **반드시 `POST`**(+export) — Next가 메서드 이름으로 찾음. 아니면 405.
2. 검증은 **손님이 확실히 보내는 `items`**로(`!body.items || .length===0`). A를 먼저(크래시 방지).
3. `payment_id`(서버가 생성)·`shipping.info`(크래시)로 검증 X. body 정체는 **타입을 읽어** 확인.
4. `console.error`=나·서버터미널·진짜원인 / `NextResponse.json`=손님·브라우저·안전메시지. **안 겹침**(받는 사람 다름).
5. console은 **코드 도는 곳**에 뜸 — route=서버라 터미널. 브라우저는 응답만 받음(다른 프로세스).
6. route = **창구·번역가·재검증.** 받·확·넘·결 + 상태코드 번역.
