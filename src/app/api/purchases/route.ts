import { NextResponse } from 'next/server'
import { createPurchase } from '@/services/purchase.service'
import type { CreatePurchaseInput } from '@/types/purchase'

// next.js가 호출 해야되서 export 사용함
export async function POST(request: Request) {
  //                               -------- 웹표준 내장 타입

  try {
    const body = (await request.json()) as CreatePurchaseInput // purchase.servise.ts로 위임

    console.log('📥 [받] payload 도착:', body) // 브라우저가 보낸 5칸이 여기 찍힘

    if (
      !body.product_id ||
      !body.product_name ||
      !body.quantity ||
      !body.price_krw
    ) {
      console.log('🚫 [확] 필수값 누락 → 400') // 확인에서 걸러지면 여기
      return NextResponse.json(
        { error: '필수 항목을 모두 입력해주세요.' },
        { status: 400 }
      )
    }

    const purchase = await createPurchase(body) // 넘: service로 위임

    console.log('📤 [결] DB 저장 완료 → 201:', purchase) // 돌려줄 13칸이 여기 찍힘

    return NextResponse.json(purchase, { status: 201 })
  } catch (error) {
    console.error('Purchase creation failed:', error)
    return NextResponse.json(
      { error: '주문 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
