// 사용자가 주문한 제품의 전체 영수증
export type StatusOrder = 'pending' | 'paid' | 'shipped' | 'done' | 'cancelled'

export type CurrencyOrder = 'KRW' | 'USD'

export type PaymentMethodOrder = 'toss' | 'stripe'

export interface ShippingInfoOrder {
  name: string
  zipcode: string
  phone: string
  address: string
}
export interface Order {
  id: string
  user_id: string | null
  status: StatusOrder
  total_krw: number | null
  total_usd: number | null
  payment_method: PaymentMethodOrder | null
  currency: CurrencyOrder | null
  payment_id: string | null
  shipping_info: ShippingInfoOrder | null
  created_at: string
  updated_at: string
}

export type CreateInputOrder = Omit<
  Order,
  | 'id'
  | 'user_id'
  | 'status'
  | 'payment_method'
  | 'payment_id'
  | 'total_krw'
  | 'total_usd'
  | 'created_at'
  | 'updated_at'
> & { items: CreateInputOrderItem[] }

// 사용자가 선택한 아이템 1개
export interface OrderItem {
  id: string
  order_id: string | null
  product_id: string | null
  product_name: string
  quantity: number
  price_at_purchase: number // 손님이 보내지만 서버가 DB 가격(products.price_krw)으로 덮어씀 (사례#1)
  created_at: string
}

export type CreateInputOrderItem = Omit<
  OrderItem,
  'id' | 'order_id' | 'created_at'
>
