# QnaSection 원본 (12-09, 가짜 데이터 버전) — 처음부터 다시 짜기 전 백업

```tsx
'use client'

/**
 * QnaSection — 상품 상세 Q&A 탭의 "화면만" (데이터 연결 전).
 * · 위: 문의 작성 폼 (내용 + 비밀글 체크)
 * · 아래: 문의 목록 (답변 완료 / 답변 대기 / 비밀글)
 * · 지금 목록은 아래 DUMMY_QUESTIONS를 그린다. 서버·DB와 연결되어 있지 않다.
 *   타입 → service → route → 훅을 만든 뒤 TODO 두 군데를 교체한다.
 */

import { useState, type FormEvent } from 'react'
import Text from '@/components/ui/Text/Text'

const MAX_LENGTH = 500

// TODO(데이터 연결 ①): 훅으로 가져온 목록으로 교체한다.
// 칸 이름은 화면을 그리려고 임시로 붙인 것이다 — 타입을 설계하면서 바꿔도 된다.
const DUMMY_QUESTIONS = [
  {
    id: 'dummy-1',
    content: '체인 길이가 얼마나 되나요? 가방에 달려고 해요.',
    is_secret: false,
    answer: '고리 포함 약 12cm입니다. 대부분의 가방 손잡이에 달 수 있어요.',
    created_at: '2026.12.09',
  },
  {
    id: 'dummy-2',
    content: '비밀글 내용 (화면에는 보이지 않는다)',
    is_secret: true,
    answer: null,
    created_at: '2026.12.08',
  },
  {
    id: 'dummy-3',
    content: '선물 포장도 가능한가요?',
    is_secret: false,
    answer: null,
    created_at: '2026.12.07',
  },
]

export function QnaSection() {
  const [content, setContent] = useState('')
  const [isSecret, setIsSecret] = useState(false)

  const trimmed = content.trim()
  const canSubmit = trimmed.length > 0

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canSubmit) return

    // TODO(데이터 연결 ②): 여기서 문의 등록 훅을 부른다.
    // 지금은 이 화면이 내보내는 값만 콘솔에 찍는다 (연결하면 이 줄은 지운다).
    console.log('문의 폼이 내보내는 값:', { content: trimmed, isSecret })

    setContent('')
    setIsSecret(false)
  }

  return (
    <div>
      {/* 문의 작성 */}
      <form onSubmit={handleSubmit}>
        <label
          htmlFor="qna-content"
          className="mb-3 block text-[11px] tracking-widest text-[#111] uppercase"
        >
          문의하기
        </label>
        <textarea
          id="qna-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={MAX_LENGTH}
          rows={4}
          placeholder="상품에 대해 궁금한 점을 남겨주세요."
          className="w-full resize-none border border-[#e5e5e5] px-4 py-3 text-[13px] leading-relaxed text-[#111] placeholder:text-[#bbb] focus:border-[#111] focus:outline-none"
        />

        <div className="mt-3 flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#777]">
            <input
              type="checkbox"
              checked={isSecret}
              onChange={(e) => setIsSecret(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#111]"
            />
            비밀글
          </label>

          <div className="flex items-center gap-4">
            <Text as="span" className="text-[11px] text-[#bbb]">
              {content.length} / {MAX_LENGTH}
            </Text>
            <button
              type="submit"
              disabled={!canSubmit}
              className="bg-[#111] px-6 py-2.5 text-[11px] tracking-widest text-white uppercase transition-opacity disabled:cursor-not-allowed disabled:opacity-30"
            >
              문의 등록
            </button>
          </div>
        </div>
      </form>

      {/* 문의 목록 */}
      <div className="mt-14">
        <Text
          as="h3"
          className="border-b border-[#111] pb-3 text-[11px] tracking-widest text-[#111] uppercase"
        >
          Q&amp;A ({DUMMY_QUESTIONS.length})
        </Text>

        {DUMMY_QUESTIONS.length === 0 ? (
          <Text as="p" className="py-12 text-center text-[13px] text-[#bbb]">
            아직 등록된 문의가 없습니다.
          </Text>
        ) : (
          <ul>
            {DUMMY_QUESTIONS.map((question) => (
              <li key={question.id} className="border-b border-[#e5e5e5] py-6">
                <div className="flex items-start justify-between gap-6">
                  <div className="flex min-w-0 gap-3">
                    <Text as="span" className="text-[13px] text-[#111]">
                      Q.
                    </Text>
                    <Text
                      as="p"
                      className={`text-[13px] leading-relaxed whitespace-pre-line ${
                        question.is_secret ? 'text-[#bbb]' : 'text-[#111]'
                      }`}
                    >
                      {question.is_secret ? '비밀글입니다.' : question.content}
                    </Text>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <Text
                      as="span"
                      className={`text-[11px] ${
                        question.answer ? 'text-[#111]' : 'text-[#bbb]'
                      }`}
                    >
                      {question.answer ? '답변완료' : '답변대기'}
                    </Text>
                    <Text as="span" className="text-[11px] text-[#bbb]">
                      {question.created_at}
                    </Text>
                  </div>
                </div>

                {!question.is_secret && question.answer && (
                  <div className="mt-4 flex gap-3 bg-[#f7f7f7] px-4 py-4">
                    <Text as="span" className="text-[13px] text-[#777]">
                      A.
                    </Text>
                    <Text
                      as="p"
                      className="text-[13px] leading-relaxed whitespace-pre-line text-[#777]"
                    >
                      {question.answer}
                    </Text>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
```
