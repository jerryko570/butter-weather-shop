```ts
export interface Review {
  id: string
  product_id: string
  user_id: string | null
  rating: number
  content: string
  created_at: string
}

export type CreateInputReview = Omit<Review, 'id' | 'user_id' | 'created_at'>
```

```ts
import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { Review } from '@/types/reviews'

export async function createReview(input: CreateInputReview): Promise<Review> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // supabase 서버에 쿠키에 있는 로그인 토큰을 보내서 진짜인지 확인하는 것

  if (!user) throw new Error('로그인하셈')

  const { data: review, error: reviewError } = await supabase
    .from('reviews')
    .insert({
      user_id: user.id,
      product_id: input.product_id,
      rating: input.rating,
      content: input.content,
    })
    .select() // 돌려줘! 항상 배열
  // .single() 하나먄! 객체  한개

  if (ReviewError) throw reviewError
  return review as Review
}
```

```ts
export const useCreateReview = () => {
  return useMutation({
    mutationFn: createReview,
  })
}

// 보완이 안중요한 게 아닌 RLS로 충분한 거임
// 브라우저에 맡겨도 되면 일꾼이 supabase로 직행하고
// 맡기면 안되면 (돈, 비밀키) 일꾼이 POST로 서버를 거친다
```
