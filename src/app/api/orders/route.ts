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

    const isWrongQuantity = body.items.some(
      (item) => !Number.isInteger(item.quantity) || item.quantity < 1
    )

    if (isWrongQuantity) {
      return NextResponse.json({ error: '수량 올바르지 않음' }, { status: 400 })
    }

    const order = await createOrder(body)
    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    console.error('Order creation failed:', error) // 서버 터미널 (Log)
    const message = error instanceof Error ? error.message : '주문 처리 중 오류'
    // error가 Error면, error.message이고 아니면 기본 메시지 (안전하게 .message를 꺼내는 타입 가이드)
    return NextResponse.json({ error: message }, { status: 500 }) // 브라우저
  }
}
