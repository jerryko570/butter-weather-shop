import { CreateInputOrder, Order } from '@/types/order'
import { useMutation } from '@tanstack/react-query'

async function postOrder(input: CreateInputOrder): Promise<Order> {
  console.log('🟢 mutate(인자) 데이터 받았어요', input)
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!res.ok) {
    const { error } = await res.json()
    throw new Error(error)
  }

  return res.json()
}

export const useCreateOrder = () => {
  return useMutation({ mutationFn: postOrder })
}
// useMutation 함수가 꾸러미 생성
// mutate, isError, error, isPending, data 모두 들어가 있음
