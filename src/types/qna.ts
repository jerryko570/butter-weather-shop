export type StatusQnA = 'pending' | 'answered'

export interface QnA {
  id: string // DB
  user_id: string // SERVER
  product_id: string // USER
  content: string // USER
  answer: string | null // SELLER
  status: StatusQnA // DB -> SELLER
  created_at: string // DB
}

// ✏️ 쓰기(질문 등록) 타입 — 여기서부터 다시 설계
export type CreateInputQnA = Pick<QnA, 'product_id' | 'content'>
