// 받고 확인하고 넘기고 돌려줌
import { CreateInputOrder } from '@/types/order'
import { createOrder } from '@/services/order.service'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateInputOrder

    if (!body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: '장바구니가 비었어욤' },
        { status: 400 }
      )
    }

    const order = await createOrder(body)
    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    console.error('Order creation failed:', error) // 서버 터미널 (Log)
    return NextResponse.json({ error: '크리티컬 이슈' }, { status: 500 }) // 브라우저
  }
}
