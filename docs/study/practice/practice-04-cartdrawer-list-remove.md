```ts
export type StatusPurchase = 'paid' | 'cancelled' | 'pending'

export interface Purchase {
  id: string
  product_id: string
  product_name: string
  quantity: number
  total_price: number
  buyer_name: string
  created_at: string
  price_krw: number
  price_usd: number | null
  buyer_phone: string
  byuer_address: string
  status: StatusPurchase
  payment_id: string
}

export type CreatePurchaseInput = Omit<
  Purchase,
  | 'id'
  | 'created_at'
  | 'buyer_phone'
  | 'buyer_address'
  | 'status'
  | 'payment_id'
>

// api 커스텀 비동기 훅
import { CreatePurchasInput, Purchase } from '@'
import { useMutation } from '@'

async function postPurchase(input: CreatePurchaseInput) : Promise<Purchase> {
  const res = await fetch('api/purchases',
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(input)
  )

  if(!res.ok) {
    const { error } = await res.json()
    throw new Error(error ? '에러염')
  }

  return res.json()
}

export const usePurchase = () => {
  return useMutation(
    mutationFn: postPurchase
  )
}



// route.ts 로 전달 (POST)
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    if (
      !body.product_id ||
      !body.product_name ||
      !body.quantity ||
      !body.price_krw
    )
    return {
      NextResponse.json(
        {status: 401},
        {error: '입력 뭐 안했어? 에러났어'}
      )
    }

    const purchase = await createPurchase(body)
    return {
      NextResponse.json(purchase, {status: 201})
    } catch (error) {
      return {NextResponse.json(
        {error: '크리티컬 이슈'},
        {status: 501}
        )
      }
    }
  }
}


import { CreatePurchasInput, Purchase } from '@'
import { createClient } from '@/lib/supabase/server'

export async function createPurchase(input: CreatePurchaseInput): Promise<Purchase> {
  const supabase = await createClient()
  const paymentId = crypto.randomUUID

  const { error, data } = await supabase
  .from ('purchases')

       .insert({
      payment_id: paymentId,
      product_id: input.product_id, // 클라가 보냄
      product_name: input.product_name,
      quantity: input.quantity,
      price_krw: input.price_krw,
      price_usd: input.price_usd,
      total_price: input.price_krw,
      status: 'pending',
    })

  .select()
  .single()

  if (error) throw error
  return data as Purchase

}


```
