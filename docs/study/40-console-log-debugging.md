# 40. console.log 디버깅 사용법 — 라벨 · 객체 shorthand · ⭐클라vs서버 콘솔 · 흐름추적

> 한 줄: **console.log는 "여기까지 왔나 / 값이 뭔가"를 눈으로 확인하는 가장 빠른 디버깅. 핵심 3개 — ① 항상 라벨 붙이기(`console.log('body:', body)`) ② 서버(route.ts·service) 로그는 브라우저가 아니라 "터미널(npm run dev 창)"에 뜨고, 클라(usePurchase·컴포넌트) 로그는 "브라우저 콘솔(F12)"에 뜬다 ③ 흐름 추적은 지점마다 `console.log('① 받음', body)`처럼 번호+값. 커밋 전엔 지운다.**
> 타입에러 읽기(hover) [[37-code-navigation-tracing-symbols]] · 에러 체인 [[39-throw-vs-trycatch-who-catches-error-chain]] · 생성 왕복 [[38-route-handler-flow-nextresponse-vs-resok-roundtrip]]

---

## 1. ⭐ 기본 — 항상 "라벨" 붙이기

```ts
console.log(body)             // ❌ 뭐가 찍힌 건지 나중에 헷갈림
console.log('body:', body)    // ✅ 라벨 + 값 → 콘솔에서 "body: {...}" 로 보임
```
- 값만 찍으면 여러 개 찍었을 때 뭐가 뭔지 모름. **"이름표"를 꼭.**

### 객체 shorthand (더 빠름)
```ts
console.log({ body })         // → { body: {...} }  이름+값이 자동으로 같이
console.log({ body, res })    // 여러 개도 한 번에, 각각 이름 붙어서
```
- `{ 변수 }` = "이름: 값" 자동. 라벨 손으로 안 써도 됨.

---

## 2. ⭐⭐ 제일 중요 — 로그가 "어디에" 뜨나 (클라 vs 서버)

| 찍는 위치 | 어디서 실행 | 로그가 뜨는 곳 |
| --- | --- | --- |
| **usePurchase · 컴포넌트(page)** | 브라우저(클라) | **브라우저 콘솔** (F12 → Console) |
| **route.ts · service** | 서버(Node) | **터미널** (`npm run dev` 돌아가는 VS Code 터미널) |

- 🔑 **route.ts에 `console.log` 찍었는데 브라우저 콘솔에 안 뜬다?** → 정상이야. **서버 코드라 터미널에 떠.** (그래서 route.ts의 `console.error('Purchase creation failed:', error)`도 터미널에서 봄)
- 반대로 usePurchase의 로그는 브라우저 콘솔에. → **"내 코드가 클라냐 서버냐"를 알면 어디 볼지 안다.**

---

## 2.5 ⭐ 경계는 어디 — "fetch 전후"가 아니라 "파일 단위" (2026-11-11)

> 흔한 오해: "fetch 이후 코드 = 서버." **아니다.** `fetch` 다음 줄(res 처리)도 **여전히 클라**(응답을 받아서 처리). 서버 코드는 usePurchase 안이 아니라 **route·service라는 다른 파일.**

```
usePurchase.ts  ← 전부 클라 (브라우저)
  ① input                            ← 클라
  const res = await fetch(...)        ← "보냄" (경계 넘는 동작)
       │  ──네트워크──▶ route.ts ②   ← 🖥️서버 (다른 파일!)
       │               service ③④    ← 🖥️서버
       │  ◀──네트워크── 응답
  const x = await res.json()          ← 클라 (응답 "받아서 처리")
  ⑤ console.log(x)                     ← 클라 → 브라우저 콘솔
```

- **`fetch`** = 클라가 서버로 **요청 던지는 동작**(경계 넘는 다리). 보내는 건 fetch가 함.
- **`fetch` 다음 줄**(`res.ok`·`res.json()`) = 서버 아니라 **여전히 클라** — 서버가 돌려준 응답을 **받아서 처리**. → **⑤도 브라우저.**
- **서버 코드**는 usePurchase 안이 아니라 **route.ts(②)·service.ts(③④)라는 별도 파일.**

**경계 = 파일 단위:**
```
🙋 클라 파일: usePurchase.ts(fetch 포함, ①⑤ 다) · page · 컴포넌트 · 훅
🖥️ 서버 파일: route.ts(②) · service.ts(③④)  — app/api·services
```
> ①⑤는 같은 usePurchase(클라)라 **둘 다 브라우저** / ②③④는 서버 파일이라 **터미널.**
> 그래서 ②③④를 **서버 파일에** 심어야 터미널에 뜬다. (클라 파일에 심으면 영영 터미널 안 뜸)

---

## 3. ⭐ 흐름 추적 — "어디까지 왔나 / 어디서 멈췄나"

```ts
export async function POST(request: Request) {
  const body = (await request.json()) as CreatePurchaseInput
  console.log('① 받음:', body)            // 여기까지 왔나 + 5칸 왔나
  if (!body.product_id || ...) { ... }
  console.log('② 검증 통과')               // 검증 통과했나
  const purchase = await createPurchase(body)
  console.log('③ 저장 완료:', purchase)    // service가 13칸 줬나
  return NextResponse.json(purchase, { status: 201 })
}
```
- **번호 + 값**을 지점마다. 터미널에서 **①②③ 중 어디까지 찍히는지** 보면 → **멈춘 지점 = 범인 근처.**
- 예: ①②는 뜨는데 ③이 안 뜨면 → `createPurchase`에서 터진 것.

---

## 3.5 ⭐ 어디에 놓나 — "위치 = 타이밍" (2026-11-10)

> `console.log`는 **위→아래 순서로 실행** → **놓는 위치 = 찍히는 시점.** 아무 데나 놓으면 안 됨.

```ts
console.log('A')   // ← 1번째 찍힘
어떤_동작()
console.log('B')   // ← 2번째 찍힘 (동작 후)
```

**규칙 3개:**
1. **"동작 전"을 보려면 위에, "동작 후"를 보려면 아래.**
2. **값이 생긴 줄보다 아래에** (아직 안 만들어진 값은 못 찍음).
3. **`throw`/`return`보다 위에** (건너뛰면 안 찍힘).

**예시 (생성 왕복):**

| 로그 | 위치 | 왜 |
| --- | --- | --- |
| `① input` | `fetch` **위** | "보내기 직전" + input은 매개변수라 이미 있음 |
| `④ data` | `insert` **아래** + `if(error) throw` **위** | data는 insert 뒤에야 생김(아래) / throw되면 안 찍히니 그 전(위) |

```ts
// ④ 예시
const { data, error } = await supabase...insert().select().single()
console.log('④ DB 저장:', data)   // insert 아래(data 있음) + throw 위(안 건너뛰게)
if (error) throw error
```

> 한 줄: **값 생긴 줄보다 아래 + 보려는 동작 기준 전(위)/후(아래) + throw/return보다 위.**

---

## 4. console 종류 (상황별)

| 함수 | 쓸 때 |
| --- | --- |
| `console.log` | 일반 값 확인 |
| `console.error` | 에러 (빨갛게, catch 안에서) |
| `console.warn` | 경고 (노랗게) |
| `console.table` | 배열·객체를 표로 (상품 목록 등) |

---

## 5. 실전 미션 (다음에 해볼 것)
- route.ts `const body` 다음에 `console.log('body:', body)` 찍고 → 주문 눌러 → **터미널**에서 5칸 왔는지 확인.
- usePurchase `const res` 다음에 `console.log('res.ok:', res.ok)` → **브라우저 콘솔**에서 확인.
- → 같은 흐름인데 **로그가 다른 창**에 뜨는 걸 눈으로 체험.

## 6. ⚠️ 커밋 전 지우기
- 디버깅용 `console.log`는 **커밋 전에 삭제.** (운영 코드에 남으면 콘솔 지저분 + 민감정보 노출 위험)
- 남겨야 할 진짜 로그(`console.error` 등)만 의도적으로.

---

## 한 줄 정리 모음

1. 항상 **라벨**: `console.log('body:', body)` 또는 `console.log({ body })`(이름 자동).
2. ⭐ 로그 위치: **서버(route·service)=터미널 / 클라(usePurchase·page)=브라우저 콘솔(F12).** route 로그가 브라우저에 없는 건 정상.
3. 흐름 추적: 지점마다 `console.log('① ...', 값)` → **어디까지 찍히나 = 멈춘 지점 = 범인 근처.**
4. 종류: log(값)/error(에러)/warn(경고)/table(표).
5. 디버깅 log는 **커밋 전 삭제.**
