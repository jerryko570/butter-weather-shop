'use client'
import { useQnA } from '@/lib/queries/useQnA'

// props는 어디서 오는가? -> page.tsx에서 온다
// 부탁하고 기다리고 받는다
export function QnaSection({ productId }: { productId: string }) {
  const { data } = useQnA({ productId })

  return (
    <div>
      <ul>
        {data?.map((qna) => (
          <li key={qna.id}>
            <p> Q. {qna.content}</p>
            <p> A. {qna.answer ?? '답변 대기중'}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
