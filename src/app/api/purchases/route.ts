import { NextResponse } from 'next/server'
import { createPurchase } from '@/services/purchase.service'
import type { CreatePurchaseInput } from '@/types/purchase'

// next.js가 호출 해야되서 export 사용함
export async function POST(request: Request) {
  //                               -------- 웹표준 내장 타입

  try {
    const body = (await request.json()) as CreatePurchaseInput

    if (
      !body.product_id ||
      !body.product_name ||
      !body.quantity ||
      !body.price_krw
    ) {
      return NextResponse.json(
        { error: '필수 항목을 모두 입력해주세요.' },
        { status: 400 }
      )
    }

    const purchase = await createPurchase(body)
    // service에 위임하기 (route는 직접 DB 저장 안함)
    // 받고 검증하고 결과만 알려줌 (라우트 핸들러의 핵심 다리 역할)
    // 성공인지 오류인지 검증하기 (try/catch)
    // 위임 작업이 성공/실패 했는지 처리하는 역할

    return NextResponse.json(purchase, { status: 201 })
  } catch (error) {
    console.error('Purchase creation failed:', error)

    return NextResponse.json(
      { error: '주문 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
