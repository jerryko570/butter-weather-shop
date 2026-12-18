# ⚽️ 트러블슈팅 #5 — 장바구니에 담고 새로고침하면 hydration mismatch가 나던 문제

> **발견:** 사례#9(수량) 재검증 스크린샷에 찍힌 에러를 AI가 짚음 · **원인 설명 · 수정 방향:** AI
> **직접:** 반쪽 수정을 넣어보고 장바구니가 비는 것을 확인, 나머지 코드 타이핑, "왜 `cartStore.ts`에 안 쓰나" 질문으로 시점 문제 정리
> **기간:** 2026-12-09 (1일) · **분류:** SSR / CSR · 상태 복원 시점

---

## 🔴 증상

장바구니에 상품이 담긴 채로 새로고침하면 터미널과 콘솔에 `hydration-mismatch` 에러가 찍혔다. 장바구니가 비어 있을 때는 나지 않아서 그동안 드러나지 않았다.

## 🔬 재현

1. 상품을 장바구니에 담기
2. 새로고침
3. 터미널(Next dev 서버의 `[browser]` 로그) 또는 브라우저 콘솔 확인

## 🔍 확인 (증거)

에러가 가리킨 곳은 `CartDrawer.tsx`의 `Cart ({totalCount})`였고, 두 그림의 차이가 그대로 찍혔다.

```
<CartDrawer>
  <Text as="span" variant="label" ...>
+   -1      ← 브라우저가 그린 값 (localStorage에서 읽은 장바구니)
-   0       ← 서버가 그린 값 (서버는 localStorage를 볼 수 없다)

at Text (src/components/ui/Text/Text.tsx:25:5)
at CartDrawer (src/components/layout/CartDrawer.tsx:64:11)
at ShopLayout (src/app/(shop)/layout.tsx:37:7)
```

![hydration mismatch: 서버 0 / 브라우저 -1](before-01-terminal-mismatch-server-0-client-minus1.png)

> 값이 `-1`인 건 사례#9(수량 음수 조작)를 테스트하던 장바구니였기 때문이다. 수량과 무관하게 **장바구니에 뭔가 담겨 있으면** 서버(0)와 달라진다.

## 🧠 원인 (한 문장)

> ⚠️ 아래 문장은 **AI 초안**이다. 직접 쓴 문장으로 바꿀 예정.

zustand `persist`가 스토어를 만들자마자 localStorage를 읽기 때문에, 브라우저는 **첫 그림부터** 장바구니가 채워져 있고 서버는 빈 장바구니로 그린다. React는 두 그림이 같다고 믿고 겹쳐 붙이므로 숫자가 다르면 에러가 난다.

## 🔧 해결 — 두 파일이 한 쌍

문제는 "읽느냐 마느냐"가 아니라 **"언제 읽느냐"**였다. 브라우저도 첫 그림은 빈 장바구니로 그리고, 화면이 붙은 뒤에 읽게 순서를 바꿨다.

**① `src/store/cartStore.ts` — 자동으로 읽지 않기**

```ts
{ name: 'butter-weather-cart', skipHydration: true }
```

**② `src/components/layout/CartDrawer.tsx` — 화면이 붙은 뒤에 읽기**

```tsx
useEffect(() => {
  useCartStore.persist.rehydrate()
}, [])
```

| 파일 | 맡은 일 |
| --- | --- |
| `cartStore.ts` | **어떻게** 저장하고 꺼내나 (자동 복원은 끔) |
| `CartDrawer.tsx` | **언제** 꺼내나 (`useEffect` = 화면이 붙은 뒤, 브라우저에서만) |

### ⭐ 중간 함정 — "에러가 사라졌다 ≠ 고쳐졌다"

처음에는 ①만 넣었다. **에러는 사라졌다.** 그런데 상품을 담고 새로고침하니 **장바구니가 비어 있었다** (localStorage에는 값이 남아 있는데 화면에는 없음).

| 상태 | hydration 에러 | 새로고침 후 장바구니 |
| --- | --- | --- |
| 수정 전 | ❌ 난다 | ✅ 남아 있다 |
| ①만 (`skipHydration`) | ✅ 안 난다 | ❌ **비어 있다** ← 에러만 보면 고쳐진 줄 안다 |
| ① + ② (`rehydrate`) | ✅ 안 난다 | ✅ 다시 남아 있다 |

①만 있으면 "자동으로 꺼내지 마"만 말하고 "꺼내와"는 아무도 하지 않는다. 서버도 0, 브라우저도 0이라 숫자가 맞았을 뿐이다. **증상(에러) 하나만 보고 끝냈다면 장바구니가 사라지는 더 큰 버그를 배포할 뻔했다.**

### 왜 `rehydrate()`를 `cartStore.ts`에 쓰지 않나

`cartStore.ts`는 파일이 불려오는 즉시(화면을 그리기 전) 실행된다. 거기서 `rehydrate()`를 부르면 자동 복원을 끈 의미가 없어지고 원래 문제로 돌아간다. "화면이 붙은 뒤"라는 시점을 알려주는 `useEffect`는 컴포넌트 안에서만 쓸 수 있다. 서버에는 localStorage가 없다는 문제도 `useEffect`(브라우저 전용)가 같이 피한다.

## ✅ 결과

| | Before | After |
| --- | --- | --- |
| 담고 새로고침 → 장바구니 | 남아 있음 | 남아 있음 (직접 확인) |
| 담고 새로고침 → hydration 에러 | 난다 (`+ -1` / `- 0`) | **안 난다** (새로고침 `GET 200` 뒤 빨간 에러 없음) |

![after: 새로고침 뒤 hydration 에러 없음](after-01-terminal-refresh-no-hydration-error.png)

> 노란 글씨는 이미지 LCP 경고로 이 사례와 무관하다 (이미지 성능은 사례#6 후보).
> 이 스크린샷은 터미널만 보여준다. 장바구니가 담긴 상태에서 새로고침했다는 조건은 화면에 찍혀 있지 않고, 같은 작업 중 장바구니 복원을 직접 확인한 것에 근거한다.

## 💡 배운 것

- **증상이 사라진 것과 고쳐진 것은 다르다.** 수정 후에는 에러가 없어졌는지만이 아니라 **원래 되던 기능이 그대로 되는지**도 본다.
- Next.js는 화면을 서버에서 한 번, 브라우저에서 한 번 그린다. localStorage처럼 **브라우저에만 있는 값**은 첫 그림에 쓰면 안 된다.
- 같은 코드라도 **어디에 쓰느냐가 곧 언제 실행되느냐**다 (모듈 최상단 = 즉시 / `useEffect` = 화면이 붙은 뒤).

## 📊 지표

- **걸린 날 수:** 1일
- **AI 개입:** 에러 발견, 원인 설명, 수정 코드 제시, 코드 위치 안내, import 순서 · 주석 정리
- **직접:** ①만 적용 → 장바구니 빈 것 확인, ② 타이핑, 장바구니 복원 확인, "왜 `cartStore.ts`에 안 쓰나" 질문

## 🔜 후속

- [x] ① + ② 상태에서 hydration 에러가 없는지 after 스크린샷
- [ ] 장바구니 화면과 터미널이 한 장에 같이 보이는 after 스크린샷 (조건까지 증거로)
- [ ] 중간 함정(①만 → 장바구니 빔) 재현 스크린샷 — 이번엔 찍지 못함
- [ ] 원인 한 문장을 직접 쓴 문장으로 교체
- [ ] 새로고침 직후 `Cart (0)` → 실제 개수로 바뀌는 깜빡임이 거슬리는지 확인
- [ ] `CartButton`의 로딩 중 `null` 처리가 여전히 필요한지 확인
- [ ] 샵 레이아웃 밖에서 장바구니를 쓰게 되면 `rehydrate()`를 전용 컴포넌트로 옮기기 (지금은 `CartDrawer`가 샵 전체에 항상 붙어 있어서 충분)

---

<details>
<summary>📁 이 폴더의 파일</summary>

| 파일 | 내용 |
| --- | --- |
| `before-01-terminal-mismatch-server-0-client-minus1.png` | ⭐ 터미널: 서버 `0` / 브라우저 `-1`, `CartDrawer.tsx:64` |
| `after-01-terminal-refresh-no-hydration-error.png` | 터미널: 새로고침(`GET 200`) 뒤 hydration 에러 없음 |

</details>
