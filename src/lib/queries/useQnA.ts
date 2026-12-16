// QnA 읽기 전용
// 이 훅은 데이터를 가져와서 돌려주는 데까지만
import { QnA } from '@/types/qna'
import { createClient } from '@/lib/supabase/client'
import { useQuery } from '@tanstack/react-query'

export const useQnA = ({ productId }: { productId: string }) => {
  const supabase = createClient()
  return useQuery({
    queryKey: ['qna', productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('qna')
        .select('*')
        .eq('product_id', productId)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data as QnA[]
    },
  })
}
