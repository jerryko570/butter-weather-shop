import { CreateInputOrder, Order } from '@/types/order'
import { createClient } from '@/lib/supabase/server'

export async function createOrder(input: CreateInputOrder): Promise<Order> {
  const supabase = await createClient()

  const paymentId = crypto.randomUUID()

  const {
    data: { user }, // getUser() 함수 리턴 결과 값이고 KEY
  } = await supabase.auth.getUser() // 로그인 한 사람 누구?
  if (!user) throw new Error('로그인이 필요합니다.')

  // 🛡️ 가격 방어: 손님이 보낸 price_at_purchase(localStorage 값)는 믿지 않고
  //    product_id(바코드)로 DB의 진짜 가격을 다시 조회해 바꿔 끼운다. (트러블슈팅 사례#1)
  /**
   * 1. createOrder 시작
   * 2. productIds 생김 (메모리 잠깐)
   * 3. DB 물어볼 때 씀 (.in('id', productIds))
   * 4. 주문 저장
   * 5. createOrder 끝
   * 6. productIds 사라짐
   */

  // ① 바코드만 모으기
  const productIds = input.items.map((item) => item.product_id)

  // ② DB에서 진짜 가격 읽기 (select)
  const { data: products, error: productError } = await supabase
    .from('products')
    .select('id, price_krw') // products의 id랑 price_krw 칸 꺼내라
    .in('id', productIds) // 이 목록에 있는 것만 찾아줘

  if (productError) throw productError

  // ③ 줄마다 진짜 가격으로 바꿔 끼우기
  const verifiedItems = input.items.map((item) => {
    const product = products.find((p) => p.id === item.product_id)
    if (!product) throw new Error('판매안하는 제품있음')
    return { ...item, price_at_purchase: product.price_krw }
  })

  // 가격 총액 계산 (검증된 가격으로)
  const total_krw = verifiedItems.reduce(
    (sum, item) => sum + item.price_at_purchase * item.quantity,
    0
  )

  // 헤더 저장 쓰기 (insert)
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

  if (orderError) throw orderError

  // 서비스 map : orders.id(PK)와 order_items(FK) 잇는 것
  const rows = verifiedItems.map((item) => ({ order_id: order.id, ...item }))

  // 쓰기 (insert)
  const { error: itemsError } = await supabase.from('order_items').insert(rows)
  if (itemsError) throw itemsError

  return order as Order
}
