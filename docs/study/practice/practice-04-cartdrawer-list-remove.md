// order

```ts
export type StatusOrder =
    'pending' | 'paind' | 'shipped' | 'done' | 'cancelled'


export type PaymentMetodOrder =
    'toss' | 'stripe'


epxport type CurrencyOrder =
    'KRW' | 'USD'


export interface Order {
    id: string
    user_id: string | null
    status: StatusOrder | null
    total_krw: number | null
    total_usd: number | null
    currency: CurrencyOrder
    payment_method: PaymentMetodOrder
    payment_id: string | null
    shipping_info: string | null
    created_at: string
    updated_at: string
}

export type CreateInputOrder = Omit <Order,
    'id' | 'user_id' | 'status' | 'payment_method' | 'payment_id' | 'created_at' | 'updated_at'
> & {items: CreateInputOrderItem[]}

export interface OrderItem {
    id: string
    order_id: string | null
    product_id: string | null
    product_name: string
    quantity: number
    price_at_pruchase: number
    created_at: string
}

export type CreateInputOrderItem = Omit <OrderItem,
    'id' | 'order_id' | 'price_at_purchase' | 'created_at'
>


```

```ts
// supabase에서 DB 불러오는 훅
import { createClient } from '@'
import { Order, CreateInputOrder } from '@'

export async function createOrder(input: CreateInputOrder): Promise<Order> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('님 로그인 안함여')

  const paymentId = crypto.random.uuid()

  const totalPrice = input.items.reduce(
    (sum, item) => sum + item.price_at_purchase * item.quantity,
    0
  )

  // order에 header 저장
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      total_krw: totalPrice,
      shipping_info: input.shipping_info,
      status: 'pending',
      currency: 'KRW',
    })
    .select()
    .single()

  if (OrderError) throw orderError

  const rows = input.items.map((item) => ({ order_id: order.id, ...item }))

  const { data: orderItem, error: orderItemError } = await supabase
    .from('order_items')
    .insert(rows)

  if (orderItemError) throw orderItemError
  return order as Order
}
```

```ts
// route hander

export async function POST(request: Request) {
  try {
    const body = await request.json()

    if (!body.items || body.items.length === 0) {
      return NextResponse.json({ error: '장바구니 비워있음' }, { status: 400 })
    }

    const order = await createOrder(body)
    return NextResponse.json(order, { status: 201 })
  } catch {
    return NextResponse.json({ error: '크리티컬 이슈' }, { status: 500 })
  }
}
```

```ts
// 배선 hook

export async function postOrder {
    const res = await fetch('api/orders',
       { method: 'POST',
        headers:{'Content-Type' : 'application/json'},
        body: JSON.stringify()}
    )

    if (!res.ok) {
        const { error } = await res.json()
        throw new Error(error)
    }

    return res.json()
}


export const useOrder {
    return useMutation({
        mutationFn: postOrder
    })
}
```
