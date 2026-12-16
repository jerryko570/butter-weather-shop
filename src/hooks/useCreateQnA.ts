// TODO 1. createQnA 함수
//   - 로그인 확인 → user_id는 어디서?
//   - insert에 넣을 칸 / 넣지 말아야 할 칸 (RLS 정책 참고)

import { CreateInputQnA, QnA } from '@/types/qna'
import { createClient } from '@/lib/supabase/client'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export async function createQnA(input: CreateInputQnA): Promise<QnA> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('님 로그인 하세염')

  const { data, error } = await supabase
    .from('qna')
    .insert({
      user_id: user.id,
      product_id: input.product_id,
      content: input.content,
    })
    .select() // 저장된 결과를 이후에 쓸 일이 있는가?
    .single() // 반드시 정확히 1개인가?

  if (error) throw error
  return data as QnA // data는 1장 객체 덩어리임 (배열은 map)
}

export const useCreateQnA = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createQnA,
    onSuccess: ({ product_id }) =>
      // queryClient - 창고 관리자 , invalidateQuery: 유통기한 체크
      queryClient.invalidateQueries({ queryKey: ['qna', product_id] }),
  })
}

// (data) 상자 통째로 -> data.product_id / ({product_id}) -> 상자 열어서 꺼냄
// 매개변수 자리에는 이름이나 구조분해만 올 수 있다. 점표기법 X
