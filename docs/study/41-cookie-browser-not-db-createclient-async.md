# 41. 쿠키는 어디 있나? — 쿠키(브라우저)≠DB(창고) + createClient가 async인 이유

> 한 줄: **쿠키 = 손님이 "브라우저(지갑)"에 들고 다니는 로그인 신분증. Supabase DB(창고)랑은 다른 곳.** 서버는 요청에 딸려온 쿠키를 `cookies()`로 "읽기만" 하지, 이건 DB 통신이 아니다. 서버용 `createClient`가 `async`인 건 안에서 `await cookies()`로 그 신분증을 먼저 읽기 때문이고, Next.js 16에서 `cookies()`가 비동기라서 → 이걸 품은 `createClient`도 async → 그걸 쓰는 나도 `await` 필요. **비동기는 전염된다.**
> createClient 통로 [[25-supabase-read-query-chain]] · async/await·Promise [[33-type-apply-generics-hook-kinds-promise]] · service 생성흐름 [[35-creation-flow-full-promise-json-client-server]] · 서버/클라 분리 [[30-reading-unfamiliar-code-route-service-type-design]]

---

## 1. ⭐⭐ 제일 큰 오해 깨기 — "쿠키를 DB에서 읽어?" → ❌ 아니다

쿠키는 **손님 브라우저**에 있다. Supabase DB랑은 완전히 다른 곳.

```
[손님 브라우저]  ← 쿠키(로그인 증표)가 여기 저장돼 있음
      │
      │  요청 보낼 때 쿠키가 '자동으로' 같이 따라옴
      ▼
[서버 (route/service)]  ← cookies()로 그 쿠키를 꺼내 '읽기만' 함  ❗DB 안 건드림
      │
      │  그 다음에야
      ▼
[Supabase DB]  ← .from().insert() 할 때 '비로소' DB랑 통신
```

| 질문 | 답 |
| --- | --- |
| 쿠키를 DB에서 읽어? | ❌ 아니. **브라우저 요청**에서 읽어 |
| 쿠키 읽기 = DB 통신? | ❌ 아니. 손님이 들고 온 **신분증 확인**일 뿐 |
| 그럼 언제 DB랑 통신? | `.from().insert()` 하는 **그 순간** |

---

## 2. ⭐ 카페 스탬프 카드 비유 ☕

1. **회원가입(= 로그인)** → 카페가 **스탬프 카드(쿠키)**를 줌
2. 그 카드는 **네 지갑(= 브라우저)** 속에 있음
3. 다음에 올 때 → 카드를 **자동으로** 들고 옴 (요청마다 쿠키 자동 첨부)
4. 점원이 "카드 주세요~" 하고 **받아서 봄** → "아, 단골 나래님!" = **쿠키 읽기**

→ 4번은 그냥 **카드 확인**이지, 점원이 **창고(DB)까지 뛰어가는 게 아님.**
**카드 확인(쿠키 읽기)** 과 **창고에서 원두 꺼내기(DB 작업)** 는 완전히 다른 일.

---

## 3. ⭐⭐ 그래서 createClient가 왜 async인가 (server.ts)

```ts
export const createClient = async () => {        // ← async!
  const cookieStore = await cookies()            // ← 쿠키(신분증) 읽기. Next16에선 비동기
  return createServerClient(URL, KEY, {
    cookies: { getAll, setAll },                 // ← 그 쿠키를 Supabase 통로에 쥐어줌
  })
}
```

- 서버에서 통로를 만들 때 **"이 통로 쓰는 사람이 누구인지"** 를 Supabase에 알려줘야 함 → 그래서 쿠키를 먼저 챙김.
- 이걸 알아야 **RLS(권한 규칙)**가 "이 사람 관리자네 / 그냥 손님이네" 판단함.
- `cookies()`가 Next.js 16에서 **비동기** → `await` 필요 → 품은 `createClient`도 `async` → 쓰는 나도 `await`.

### 🔗 비동기는 전염된다
```
cookies() 가 async  →  createClient 도 async  →  나도 await createClient()
```

---

## 4. ⭐ await 안 하면? — "약속 쪽지"를 쥐게 됨

```ts
const supabase = createClient()      // ❌ await 없음
supabase.from('purchases')           // ❌ "약속 쪽지엔 from이 없는데?" → 에러

const supabase = await createClient() // ✅ 쪽지 → 진짜 통로로 '교환'
supabase.from('purchases')            // ✅ 통로엔 from이 있음
```

- `async` 함수는 결과를 **즉시** 안 주고 **Promise(약속 쪽지)** 를 먼저 줌.
- `await` = "쪽지를 **진짜 완성품**으로 바꿀 때까지 기다려."
- 언제 붙이나? → **그 함수가 async면(Promise 반환) `await`.** 서버 `createClient`=async(await 필요), 브라우저 `createClient`=보통 동기(불필요).

---

## 한 줄 정리 모음

1. **쿠키 = 브라우저(지갑) 속 로그인 신분증. DB(창고)랑 다른 곳.** "쿠키를 DB에서 읽나?" → ❌ 요청에서 읽는다.
2. `cookies()`로 쿠키 읽기는 **신분증 확인**일 뿐 DB 통신 아님. DB 통신은 `.from().insert()` 그 순간.
3. 서버용 `createClient`가 `async`인 이유 = 안에서 `await cookies()`로 신분증을 먼저 읽어서. (Next16에서 cookies()가 비동기)
4. 쿠키를 통로에 쥐어주는 이유 = Supabase에 "쓰는 사람이 누구"인지 알려 **RLS 권한 판단**하게 하려고.
5. **비동기는 전염:** cookies() async → createClient async → 나도 await. 안 하면 통로 대신 "약속 쪽지"를 쥔다.
