```ts
import { CreateInputOrder, Order } from '@/types/order'
import { createClient } from '@/lib/supabase/server'

export async function createOrder(input: CreateInputOrder): Promise<Order> {
  const supabase = await createClient()
  const paymentId = crypto.randomUUID()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('로그인 하세염')

  const totalKrw = input.items.reduce(
    (sum, item) => sum + item.price_at_purchase * item.quantity,
    0
  )

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert(
      {
        currency: input.currency,
        payment_id: paymentId,
        shipping_info: input.shipping_input,
        total_krw: totalKrw,
      }
        .select()
        .single()
    )

  if (orderError) throw new Error(orderError)

  // order id 주입 하기
  const rows = input.items.map((item) => ({ order_id: orders.id, ...item }))

  const { data: orderItem, error: OrderItemError } = await supabase
    .from('order_items')
    .insert('rows')

  return order as Order
}
```
