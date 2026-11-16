import { CreateInputOrder, Order } from '@/types/order'
import { createClient } from '@/lib/supabase/server'

export async function createOrder(input: CreateInputOrder): Promise<Order> {
  const supabase = await createClient()

  const paymentId = crypto.randomUUID()

  const {
    data: { user }, // getUser() 함수 리턴 결과 값이고 KEY
  } = await supabase.auth.getUser() // 로그인 한 사람 누구?
  if (!user) throw new Error('로그인이 필요합니다.')

  const total_krw = input.items.reduce(
    (sum, item) => sum + item.price_at_purchase * item.quantity,
    0
  )

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id, // 서버가 채운다 (DB 저장)
      total_krw,
      status: 'pending',
      payment_id: paymentId,
      currency: input.currency,
      shipping_info: input.shipping_info,
    })
    .select()
    .single()

  console.log('supabase에서 데이터 데리고 왔어요', order)

  if (orderError) throw orderError

  // 서비스 map : orders.id(PK)와 order_items(FK) 잇는 것
  const rows = input.items.map((item) => ({ order_id: order.id, ...item }))

  const { error: itemsError } = await supabase.from('order_items').insert(rows)
  if (itemsError) throw itemsError

  return order as Order
}
