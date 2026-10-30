```ts
const handlePurchase = () => {
  purchase.mutate({
    product_id: product.id,
    product_name: product.name,
    quantity,
    price_krw: product.price_krw * quantity,
    price_usd: product.price_usd ? product.price_usd * quantity : null,
  })
}



export const usePurchase = () => {
  return useMutation({
    MutationFn: postPurchase
  })
}

async function postPurchase(input: CreatPurchaseInput): Promise<Purchase> {

  // 들어가는 것 5칸 (입력) , 나오는 것 13칸 (완성본)
  // Omit <Purchase, 8칸> --> 서버가 나머지 8칸 서바가 채운 완성본

  const res = await fetch('/api/purchases', {
    method: 'POST',
    headers: {'Content-Type', {'application/json'}},
    body: JSON.stringify(input)
  })

  if(!res.ok) {
    const {error} = res.json()
    thorw error New Error(error ?? '에러남')
  }

  return res.json()
}


import { NextResponse } from 'next/server'
import type { CreatePurchaseInput } from '@/types/purchase'

export async function POST(request: Request) {
  try {
    const body = (await request.json() as CreatePurchaseInput)

    if (
            !body.product_id ||
      !body.product_name ||
      !body.quantity ||
      !body.price_krw
    ) {
      return NextResponse.json(
        {error: 'dddd'},
        {status: 400}
      )
    }
  }
}

/**
 * createPurchase는 실행 -> DB에 저장하고 13칸 반환 -> route 서버가 nextResponse 응앋ㅂ 만들어 201/400/500 클라에 보냄 -> 클라가 응답받아 res.ok 보고 res.json() 성공 / throw 실패
 *
 *
 *
*/


```
