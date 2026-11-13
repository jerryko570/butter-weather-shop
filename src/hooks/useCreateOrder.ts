import { CreateInputOrder, Order } from '@/types/order'
import { useMutation } from '@tanstack/react-query'

async function postOrder(input: CreateInputOrder): Promise<Order> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!res.ok) {
    throw new Error('에러나염')
  }

  return res.json()
}

export const useCreateOrder = () => {
  return useMutation({ mutationFn: postOrder })
}
