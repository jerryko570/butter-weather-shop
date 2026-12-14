# ⚡ 성능 최적화 스터디 로그 (Performance Log)

> 매일 성능/최적화 개념 1개를 **실제 코드·도구로 확인**하고 여기 누적. 지금은 "넓이 얕게"로 지도 깔기 → 나중에 깊이.
> 깊어진 주제는 번호 노트로 **승격**. 추적 대시보드는 [GROWTH.md] ⑧프로덕션운영 축 참조.
> 제1원칙: **"측정 먼저, 추측 금지"** — 느린 걸 눈으로 재고 나서 고친다.

---

## 🔁 토픽 로테이션 (하루 1개 · 얕게 → 점점 깊게)

> 전날 배운 것과 **연결**해서 하나씩. (디버깅 도구가 성능 도구로 확장되는 지점이 많음)

1. **측정 먼저** — 추측 말고 재기 (Network Timing·Profiler·Lighthouse)
2. **Network Timing** — 요청이 몇 ms, 어디서 기다렸나 (TTFB·대기·다운로드) ← 디버깅 #2 확장
3. **리렌더 줄이기** — React DevTools Profiler, 왜 다시 그려지나 (memo·key)
4. **React Query 캐싱** — 중복 요청 안 하기 (staleStale·캐시 재사용)
5. **번들 크기** — 뭐가 무겁나 (코드 스플리팅·dynamic import)
6. **이미지 최적화** — next/image, 포맷·사이즈 (커머스는 사진이 전부)
7. **DB 쿼리** — N+1·인덱스·select 칸 줄이기 (Supabase)
8. **로딩 UX** — 스켈레톤·낙관적 업데이트 (체감 속도)
9. **관측성(운영)** — 로그·에러추적·모니터링 (프로덕션에서 느린 거 잡기)
10. **캐싱 계층** — 브라우저·CDN·서버 (Vercel→AWS)

→ 돌면서 반복. "측정 → 병목 1개 → 고침 → 재측정"이 성능의 본 사이클.

---

## 📒 실습 로그 (점진적 누적)

- **2026-11-07 · #2 Network Timing — 성능 측정 입문 (⭐측정 먼저)** — 오늘 디버깅에서 쓴 Network 탭의 **Payload/Response 옆 `Timing` 탭**으로 `/products` 상품 요청을 **실제 측정**. 같은 요청·새 렌즈: **Waiting(TTFB=서버 생각시간, DB쿼리 포함)** vs **Content Download(받는 시간)** 구분. 핵심 전환: **느낌("느린 듯") → 숫자("몇 ms, 그중 Waiting 몇")**. = 제1원칙 "측정 먼저, 추측 금지"의 첫 실측. 나중에 DB쿼리 최적화(#7) 때 **고치기 전 숫자 ↔ 고친 후 숫자** 비교가 성능의 본 사이클. 📌연결: 디버깅 Network 탭이 **성능 도구로 확장**된 지점. (리렌더 측정 #3=Profiler는 Next16+React19 궁합으로 보류 → Timing이 지금 딱.) 📌담아둠(안 고침): CartDrawer가 `useCart()`로 스토어 **전체 구독** → 나중 Zustand 셀렉터 패턴 자리. 체감 0이라 측정 증거 나올 때 손댐.

- **2026-11-11 · ⚡ CartButton 불필요 리렌더 — 측정→원인→개선→재측정 완주 (셀렉터) + 아키텍처 선택** — ⭐**"측정 먼저" 사이클 처음 완주.** Profiler가 Next16+React19로 안 떠서 → **console.log 렌더카운터**로 측정(어제 디버깅 스킬 재활용). ①**측정(전):** 장바구니 **닫기(isOpen만 바뀜, totalCount 그대로)**에 🔴 CartButton 리렌더 = **낭비 증거**(눈으로). ②**원인:** `useCart`가 `const store = useCartStore()` **셀렉터 없이 store 전체 구독** → isOpen 바뀌어도 반응. ③**개선:** `useCartCount = () => useCartStore((s) => s.totalCount())` **셀렉터 훅** → totalCount만 구독. ④**재측정(후):** 닫기에 🔴 **안 뜸**(isOpen 무시) ✅ / 수량+1(totalCount 진짜 바뀜)엔 🔴 **뜸**(정당) — 둘 다 확인 = **"무조건 안 함이 아니라 필요할 때만."** ⭐**아키텍처 선택:** 직접 `useCartStore` 셀렉터(추상화 깨짐) vs **작은 셀렉터 훅**(`useCartCount`/`useCartOpen`을 useCart.ts에, CartButton은 `@/hooks/useCart`에서 가져옴=추상화 유지+성능) → **후자 선택**(본인이 "추상화 아쉽다" 감지→더 나은 길 골름, ⑦아키텍처 사고). 깊이 판 개념: **구독(지켜보기) vs 리렌더(소비)** — 구독 안 한 isOpen 바뀌면 리렌더 X. **셀렉터는 useCartStore만 받음**(useCart는 전체구독 고정). ⚠️함정 교훈: **console.log가 `if(!user) return null` "위"**라 비로그인(버튼 안 보임)에도 🔴 찍힘 → ⭐**"렌더(함수 실행) ≠ 화면에 보임"**(null 반환해도 함수는 돎=리렌더=측정됨) / **중복 export**(`useCartCount` 2번 정의=Build Error "multiple times") 에러메시지로 위치 짚어 해결 / 한 동작씩 **Cmd+K 격리**(새로고침·PostHog 노이즈 제거). 교훈: **측정→원인→개선→재측정 = "추측 금지, 증거로."** 구독 좁히기(셀렉터)가 렌더 성능의 핵심. ※실험 console.log·주석처리 복구함(커밋 클린).


- **🔜 2026-12-13 예정 · #4 CartButton 리렌더 — 숫자로 다시 재고 PR까지 (취업 트랙 성능 1건)** — 11-11 사이클은 "🔴 뜸/안 뜸"만 있고 숫자가 없으며, 실험 코드를 되돌려서 `src/hooks/useCart.ts`는 아직 `useCartStore()` 전체 구독이다. 이번엔 **before 숫자 → 셀렉터 훅 → after 숫자 → PR + 카드**까지 간다.
  1. `CartButton.tsx`의 `useCart()` 바로 아래(⚠️ `if (!user) return null` **위**)에 `console.count('🔴 CartButton 렌더')`
  2. 로그인 + 장바구니 1개 상태에서 동작마다 `Cmd+K`로 콘솔 비우고 횟수 세기 (Strict Mode로 2배로 찍혀도 before/after 같은 조건이면 공정)
  3. **먼저 예측 적기** (열기·닫기에 다시 그려질까? 이유 한 줄)

  | # | 동작 | 바뀌는 것 | 다시 그려져야? | 예측 | before | after |
  | --- | --- | --- | --- | --- | --- | --- |
  | 1 | 장바구니 열기 | `isOpen` | ❌ | | | |
  | 2 | 장바구니 닫기 | `isOpen` | ❌ | | | |
  | 3 | 수량 +1 | `items` | ✅ | | | |
  | 4 | 수량 −1 | `items` | ✅ | | | |

  4. 개선: `useCart.ts`에 작은 셀렉터 훅(`useCartCount` 등) 추가 → CartButton이 그것만 구독 (11-11에 고른 "추상화 유지" 방식)
  5. after 재측정 → 브랜치 `perf/04-cartbutton-selector` · PR · GROWTH 증거표 `___회 → ___회` 채우기

<!-- 아래에 매일 1개씩 누적 -->
