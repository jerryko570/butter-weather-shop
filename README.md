# 🧈 Butter Weather Shop

> 디자이너가 만드는 디자인 편집샵 — 키링, 비즈 악세사리부터 브랜드 굿즈까지

## 소개

14년차 프로덕트 디자이너가 Supabase DB 스키마와 아키텍처를 직접 설계하고, 디자인 컴포넌트부터 프론트엔드·결제·데이터 분석까지 구축하는 글로벌 디자인 편집샵입니다.
상품 기획 · UX 설계 · 프론트엔드 개발 · 결제 시스템 · 데이터 분석까지 비즈니스 전 과정을 직접 만드는 과정을 담았습니다.

**한국 먼저 → 미국·중국 확장**을 목표로, 사이트는 처음부터 다국가 대응 구조로 짓되 마케팅은 한 시장씩 순차로 진행합니다.

---

## 기술 스택

| 분류            | 기술                                               |
| --------------- | -------------------------------------------------- |
| Framework       | Next.js 16 (App Router, Turbopack)                 |
| Language        | TypeScript                                         |
| Styling         | Tailwind CSS v4 + CVA                              |
| 서버 상태       | TanStack Query                                     |
| 클라이언트 상태 | Zustand                                            |
| Animation       | Framer Motion                                      |
| Backend / DB    | Supabase (PostgreSQL + Auth + Storage)             |
| 결제            | PortOne (국내 카드·카카오페이·네이버페이 / 해외 PSP 확장) |
| 다국어          | 가벼운 KR / EN 토글 (클라이언트 i18n)              |
| Deploy          | Vercel                                             |

---

## 프로젝트 구조

```
src/
├── app/
│   ├── styles/theme.css        # 브랜드 디자인 토큰
│   ├── (shop)/                 # 손님용 쇼핑 라우트 (좌측 사이드바 레이아웃)
│   │   ├── page.tsx            # 홈
│   │   ├── about/             # 브랜드 소개
│   │   └── products/          # 상품 목록 / 상세([slug])
│   ├── admin/                  # 어드민 (proxy로 보호)
│   │   ├── login/             # 관리자 로그인
│   │   └── products/          # 상품 CRUD (new · [id]/edit)
│   └── api/                    # Route Handlers
│       ├── payments/          # 결제 complete · cancel
│       └── purchases/         # 주문 기록
├── components/
│   ├── layout/                 # Sidebar · Header(모바일) · Footer
│   ├── admin/                  # ProductForm · AdminNav
│   └── ui/                     # Text 등 공통 컴포넌트 (CVA)
├── lib/
│   ├── supabase/               # client / server 분리
│   ├── queries/                # TanStack Query 훅 (useProducts · useAdminProducts)
│   ├── i18n/                   # 다국어 사전 (dictionary)
│   ├── portone/                # 결제 설정
│   └── utils/                  # cn · formatPrice · analytics
├── store/                      # Zustand (cart · ui · locale)
├── hooks/                      # usePurchase · usePayment · useT 등
├── services/                   # payment · purchase 서비스
├── types/                      # TypeScript 타입 정의
└── proxy.ts                    # 인증 보호 라우트 (Next.js 16)
```

---

## 주요 학습 포인트

- **데이터 흐름 설계** — 어드민(write)과 사이트(read)가 같은 Supabase DB를 공유, 별도 API 없이 `supabase-js` + RLS로 연결
- **API 설계** — Supabase RLS + Next.js Route Handlers (시크릿 키가 필요한 결제·주문만 서버)
- **서버/클라이언트 상태 분리** — TanStack Query(서버) + Zustand(클라이언트)
- **결제 연동** — PortOne 결제 / 검증 / 취소 플로우, 중복 결제 방지(idempotency)
- **다국어** — 가벼운 클라이언트 토글로 KR/EN 전환, 상품명·설명 자동 현지화
- **성능 최적화** — next/image, 무한 스크롤(IntersectionObserver)
- **데이터 분석** — 커스텀 `analytics_events` 테이블로 직접 퍼널 분석

---

## 디자인 시스템

### 컬러

- **Butter** `#F5C842` — 메인 브랜드 컬러
- **Sky** `#A8D8EA` — 서브 포인트
- **Cloud** `#F7F7F7` — 배경
- **Ink** `#1A1A1A` — 기본 텍스트

### 폰트

- **Pretendard** — 국문 UI 전반
- **Inter** — 영문 / 숫자

### 레이아웃

- 데스크톱: 좌측 세로 사이드바 + 우측 콘텐츠
- 모바일: 상단바 + 햄버거 메뉴 (반응형)

---

## 커밋 컨벤션

| 타입        | 설명             |
| ----------- | ---------------- |
| ✨ Feature  | 새 기능 추가     |
| ♻️ Refactor | 코드 구조 개선   |
| 🐛 Fix      | 버그 수정        |
| ⚙️ Chore    | 설정, 환경 변경  |
| 🖼️ Assets   | 에셋 / 데이터    |
| 🎨 Style    | UI / 스타일 변경 |
| 📝 Docs     | 문서 작업        |
| ⚽️ Troubleshooting | 트러블슈팅 사례 (재현 · 원인 · 수정 · Before/After 증거) |

형식: `<emoji><Type>: <설명>` · PR 제목: `[<emoji><Type>/<issue>] <title>`

### ⚽️ 트러블슈팅 컨벤션

> 사례 하나 = 브랜치 하나 = PR 하나. **PR 자체가 트러블슈팅 기록**이 되도록 정리합니다.

| 구분 | 규칙 | 예시 |
| --- | --- | --- |
| 브랜치 | `troubleshoot/<사례번호>-<요약>` | `troubleshoot/02-order-double-submit` |
| 커밋 | `⚽️Troubleshooting: <설명>` (코드 수정은 기존처럼 `🐛Fix`, 증거·카드는 `⚽️Troubleshooting`) | `⚽️Troubleshooting: 사례#2 연타 재현 증거 + 카드` |
| PR 제목 | `[⚽️Troubleshooting/#사례번호] <요약>` | `[⚽️Troubleshooting/#2] 주문 버튼 연타 시 중복 주문` |
| PR 본문 | [트러블슈팅 PR 템플릿](.github/PULL_REQUEST_TEMPLATE/troubleshooting.md) — 증상 · 재현 · 가설(AI/직접) · 확인 · 원인 · 해결 · Before/After · 배운 것 | |
| 라벨 | `⚽️Troubleshooting` | |
| 증거 | `docs/study/evidence/caseNN-<요약>/` | [`case01-order-price`](docs/study/evidence/case01-order-price/) |

---

## 시작하기

```bash
# 설치
npm install

# 환경변수 설정
cp .env.local.example .env.local
# .env.local에 Supabase · PortOne 키 입력

# 개발 서버
npm run dev
```

---

## 로드맵

### 완료

- [x] 프로젝트 초기 세팅 (컨벤션 · 린트 · 디자인 토큰)
- [x] Supabase 스키마 · RLS · Storage
- [x] 어드민 — 로그인 · 상품 CRUD · 이미지 업로드
- [x] 상품 목록 / 상세 페이지 (썸네일 갤러리 · 상세 탭)
- [x] nutats 레이아웃 — 좌측 사이드바 · 모바일 반응형
- [x] 다국어 KR / EN 토글
- [x] PostHog 분석 연동 (페이지뷰 · product_view · purchase)
- [x] PortOne 결제 모듈 (결제창 · 서버 검증 · 취소 API) — ⚠️ 코드는 완성, 주문 버튼 연결만 남음

### 다음 (우선순위 순)

- [ ] 🐛 결제 배선 — 주문 버튼에 PortOne 결제창 연결 (현재 주문 레코드만 만들고 미결제 상태로 성공 팝업)
- [ ] 회원가입 / 로그인 — Google OAuth (Supabase Auth)
- [ ] 마이페이지 — 주문 · 결제 내역 + 결제 취소(환불) (회원가입 선행 필요: 주문을 사용자에 연결)
- [ ] 장바구니 → 체크아웃 정식 흐름
- [ ] Vercel 배포

### 이후 (글로벌 확장)

- [ ] 해외 결제 PSP 확장 (미국 · 중국)
- [ ] 커스텀 분석 대시보드

---

## 📚 학습 로드맵 (스터디)

> 이 레포는 제품을 만드는 과정이자, **바이브코딩을 넘어 코드를 이해하고 직접 운전하는 개발자**가 되는 성장 기록입니다.
> 최종 목표: 깊이 있는 개발자 → 전체 흐름을 보는 **아키텍트 + 솔로빌더** (Vercel → AWS).
> 상세: [`docs/study/ROADMAP.md`](docs/study/ROADMAP.md) · 학습 노트 [`docs/study/`](docs/study/) (01~54)

### 진행 상황

| Phase | 내용                                                                   | 상태      |
| ----- | ---------------------------------------------------------------------- | --------- |
| 0     | 토대 — Supabase·RLS·Zustand(cartStore)·useCart·CartDrawer·디자인 토큰  | ✅ 완료   |
| 1     | 체크아웃 + 결제 — useMutation·API 계층·service 레이어·낙관적 업데이트·폼 | 🔵 진행 중 |
| 2     | 상품 목록 + 무한 스크롤                                                 | ⬜        |
| 3     | ⭐ 성능 최적화 — memo/useMemo/useCallback·코드 분할·측정 기반 최적화    | ⬜        |
| 4     | 어드민 CRUD 심화                                                        | ⬜        |
| 5     | TypeScript 심화 — 제네릭·Utility Types·타입 설계                        | ⬜        |
| 6     | 테스트 — Jest·RTL·E2E                                                    | ⬜        |
| 7     | 배포·인프라 — Vercel → AWS                                               | ⬜        |

### 공부 방식

- **데이터 흐름 순으로** 파일을 펼쳐놓고 레이어별로 — 읽기: `DB → 훅 → UI` / 쓰기: `UI → 훅 → API → service → DB`
- **3단계 반복**: ① 이해(읽기) → ② 백지 재현(타이핑) → ③ "왜 이렇게? 다르게 하면?"(설계·트레이드오프 사고)
- 디버깅·성능은 별도 챕터가 아니라 **매 기능에 관통**시켜 체득 (느려도 깊게, 내 것으로)

### 🔧 트러블슈팅 스터디 (2026-12 진행 중)

> **"AI와 함께 분석하되, 측정과 검증으로 결론 낸다."**
> 버그를 일부러 만들지 않고, 버터웨더 코드에 **실제로 있는 문제**를 찾아 하루에 한 단계씩 증명합니다.
> 상세: [`docs/study/TROUBLESHOOTING-DAILY.md`](docs/study/TROUBLESHOOTING-DAILY.md) · 기록: [`DEBUG-LOG.md`](docs/study/DEBUG-LOG.md) · [`PERF-LOG.md`](docs/study/PERF-LOG.md)

**매일 루틴 (60~90분):** 어제 기록 복습 → **AI 없이 혼자 가설 1개** → 증거로 확인 (Console · Network · React Profiler · Lighthouse · 실제 DB) → 일지 3줄 + AI 개입 횟수 기록

**사례 하나 = 브랜치 하나 = PR 하나:** 재현 → 원인 → 수정 → before/after 재측정 → 트러블슈팅 카드

| 사례 | 분류 | 상태 |
| --- | --- | --- |
| 주문 API 500 에러 — 서버 터미널 로그로 원인(로그인 세션 없음) 추적 | 디버깅 | ✅ 해결 |
| ⭐ 주문 금액을 클라이언트(localStorage) 값으로 계산하던 문제 — 서버가 DB 가격으로 재검증하도록 수정 (조작 시 `total_krw` 8 → 201,500) · [증거](docs/study/evidence/case01-order-price/) | 보안 · 서버 검증 | ✅ 해결 |
| 느린 네트워크에서 주문 버튼 연타 시 중복 주문 여부 | 중복 방지 | ⬜ 재현 예정 |
| 장바구니 store 전체 구독으로 인한 불필요한 리렌더 측정 · 셀렉터 개선 | 성능 | 🔶 증거 수집 |
| 어드민 상품 공개 토글에 낙관적 업데이트 + 실패 시 롤백 검증 | 서버 상태 | ⬜ 예정 |

---

## About

- 🧈 브랜드: Butter Weather
- 📦 현재 판매: 키링, 비즈 악세사리
- 🎯 목표: 디자인 기반 라이프스타일 브랜드 (한국 → 글로벌)
- ✉️ [email.jerry.narae@gmail.com](mailto:email.jerry.narae@gmail.com)
