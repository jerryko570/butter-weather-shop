# 52. 빌드 방향 & "쓰기 왕복" 패턴 전이 — 이해는 위에서, 건설은 아래서

> 한 줄: **이해 방향(이야기: page→DB)과 짓는 방향(건설: DB→page)은 반대라서 거꾸로 지으면 어색한 게 당연하다.** 토대부터 짓는 이유는 "없는 걸 못 부르니까". 그리고 이 흐름(UI→hook→route→service→DB)은 **모든 "쓰기(mutation)" 기능의 공통 뼈대** — 하나 깊게 파면 상품등록·리뷰·댓글이 이름만 바뀐 같은 구조다(전이).
> 이어보기: route [[49-orders-route-validation-server-vs-browser-console]] · 훅 [[50-usecreateorder-hook-worker-vs-hook-naming-url]] · service [[46-createorder-service-insert-two-steps]] · 로드맵 [[project_study_roadmap]]

---

## 1. ⭐⭐ 이해 방향 ≠ 짓는 방향 (거꾸로라 어색한 게 정상)

```
📖 이야기 순서 (이해 쉬움):  page → hook → route → service → DB
                             (버튼 클릭 → ... → 저장, 사용자 행동 따라감)

🔨 짓는 순서 (실제 작업):     DB → service → route → hook → page
                             (토대부터, 반대 방향!)
```
- "page부터면 이해됐는데 반대로 하니 어렵다" = **이해 방향과 건설 방향이 반대**라서. 당연한 혼란.
- 오히려 이 어색함을 느낀다 = **데이터 흐름 모델이 이미 머리에 있다는 증거**(강점).

### 왜 토대(아래)부터 짓나
```
route가 createOrder를 부르려면 → createOrder가 "먼저 있어야" 함 (없는 걸 못 부름)
page가 useCreateOrder를 부르려면 → 훅이 "먼저 있어야" 함
```
→ 밑 layer가 없으면 윗 layer가 "존재 안 하는 걸 호출"(빨간줄). 그래서 **밑부터** 쌓아 올림.

### 비유 🏠
```
집: 이해는 위에서(지붕·방 — 내가 사는 곳) / 건설은 아래서(기초→벽→지붕)
```
→ 이해 방향과 건설 방향이 반대인 건 집도 똑같다.

### 꿀팁
- 하위 layer 짤 때 **머리는 page에서 내려다보기**: "이걸 누가 부르지? page에서 이렇게." → 짓는 순서여도 이야기가 안 끊김.

---

## 2. ⭐⭐ "쓰기 왕복" 패턴 — 모든 mutation의 공통 뼈대

```
UI(page) → hook → API route → service → DB
(사용자 행동)        (각 layer가 책임 하나씩)
```
이 뼈대가 **데이터를 만들/바꾸는 모든 기능**에 반복된다. 이름만 바뀜:

| 기능 | page | hook | route | service |
| --- | --- | --- | --- | --- |
| **주문**(지금) | 주문버튼 | useCreateOrder | /api/orders | createOrder |
| 상품 등록 | 등록폼 | useCreateProduct | /api/products | createProduct |
| 리뷰 작성 | 리뷰폼 | useCreateReview | /api/reviews | createReview |
| 댓글·좋아요 | 버튼 | useCreateComment | /api/comments | createComment |
| 회원가입 | 가입폼 | useSignup | /api/auth | signup |

→ **구조 100% 동일, 이름·필드만 교체.** "하나 깊게 = 비슷한 거 10개 거저" = 북극성 **전이(transfer)**.

---

## 3. "모든 코드"는 아님 — 근데 거의 (변주)

- 다른 패턴도 있음: **읽기(read)**(page←hook←select←DB, 방향 반대), 인증, 실시간(채팅), 파일 업로드, 백그라운드 작업.
- 근데 전부 **같은 원리의 변주**: "데이터가 layer를 넘나들고, 각 layer가 책임 하나씩."
- 공유 뼈대: 층 나누기 · 입력≠출력 · 경계=파일단위 · 서버/클라 구분 → 새 패턴도 "layer 넘나듦"으로 빨리 읽힘.

---

## 4. 그래서 주문 하나를 끝까지 = "쓰기 템플릿" 획득
- 주문 왕복(page까지) 1개 완성 = 기능 1개가 아니라 **쓰기 패턴 템플릿**을 손에 쥐는 것.
- 다음 기능부턴 이 템플릿에 **이름만 갈아끼움.**
- "조각 암기 → 패턴으로 보기"로 넘어가는 순간 = **아키텍트 사고의 시작.**

---

## 한 줄 정리 모음
1. **이해 방향(page→DB) ≠ 짓는 방향(DB→page)** — 거꾸로 지으면 어색한 게 정상. 집처럼(이해는 위, 건설은 아래).
2. 토대부터 짓는 이유: **없는 걸 못 부름**(route는 createOrder가 먼저 있어야). 머리는 page에서 내려다보며 짜기.
3. **쓰기 왕복(UI→hook→route→service→DB)은 모든 mutation의 공통 뼈대** — 상품·리뷰·댓글이 이름만 다른 같은 구조.
4. "하나 깊게 = 10개 거저" = **전이**. 주문 하나 완주 = 쓰기 템플릿 획득 = 아키텍트 사고의 시작.
5. 다른 패턴(읽기·인증·실시간)도 "layer 넘나듦+책임분리"의 변주 → 뼈대 공유라 빨리 읽힘.
