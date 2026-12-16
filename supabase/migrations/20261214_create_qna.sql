-- 상품 문의(Q&A) 테이블
-- 카드 한 장 = 한 줄. 윗칸(질문)은 구매자, 아랫칸(answer)은 판매자가 나중에 채운다.
-- 타입 거울: src/types/qna.ts (QnA / CreateInputQnA)

create table public.qna (
  id          uuid primary key default gen_random_uuid(),                       -- 🗄️ DB
  user_id     uuid not null references auth.users (id) on delete cascade,       -- 🖥️ 서버 (getUser)
  product_id  uuid not null references public.products (id) on delete cascade, -- 🙋 구매자
  content     text not null check (char_length(content) > 0),                   -- 🙋 구매자
  answer      text,                                                             -- 👩‍💼 판매자 (등록 직후 null)
  status      text not null default 'pending'
              check (status in ('pending', 'answered')),                        -- 🗄️ DB 기본값 → 답변 시 판매자가 변경
  created_at  timestamptz not null default now()                                -- 🗄️ DB
);

-- 상품 상세에서 "이 상품의 문의 목록"을 자주 읽으니까 product_id로 빨리 찾게
create index idx_qna_product_id on public.qna (product_id);

alter table public.qna enable row level security;

-- 1) 읽기: 누구나 (상품 상세에서 문의 목록 보기)
create policy "qna public read"
on public.qna for select
using (true);

-- 2) 질문 쓰기: 로그인한 본인만, 그리고 "답변 칸은 비운 채로"만
--    → 구매자가 supabase로 직접 answer·status를 채워 보내는 조작을 DB에서 막는다
create policy "qna insert own question"
on public.qna for insert
to authenticated
with check (
  auth.uid() = user_id
  and answer is null
  and status = 'pending'
);

-- 3) 답변 달기: 관리자 이메일만 (ADMIN_EMAIL_HERE → 실제 관리자 이메일로 교체)
create policy "qna admin answer"
on public.qna for update
to authenticated
using      ((auth.jwt() ->> 'email') = 'ADMIN_EMAIL_HERE')
with check ((auth.jwt() ->> 'email') = 'ADMIN_EMAIL_HERE');

-- 삭제 정책은 일부러 만들지 않음 → 아무도 삭제 불가 (v1 범위 밖)
