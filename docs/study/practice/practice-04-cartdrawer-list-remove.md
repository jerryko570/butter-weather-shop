```ts
// api 커스텀 훅

async function postPurchase(input: CreatePurchaseInput) : Promise<Purchase> {

  const res = await fetch('api/purchases', {
    method: 'POST',
    headers: {'Content-Type', 'application:json'},
    body: JSON.stringify(input)
  })

  if(!res.ok) {
    const {error} = res.json()
    throw new Error (error ? '입력해리')
  }

  return res.json()
}

export const usePurchase = () => {
  return useMutation({
    mutationFn: postPurchase
  })
}


export async function POST(request: Request) {
  try {
    const body = await request.json()

    if(
      !body.product_id ||
      !body.product_name ||
      !body.qudntity ||
      !body.price_krw
    ) {
      return NextResponse.json(
        {error: '입력해라'}
        {status: 400}
        )
    }

    const purchase = await createPurchase(body)
    // 위임의 실제 매커니즘

      return NextResponse.json(purchase, {
        {status: 201}
      })


  catch (error) {
    console.error('히히에러남')

    return NextResponse.json(
      {error: '주문중 오류발생'}
      {status: 500}
    )
  }
}
}

export async function createPurchase(input: CreatePurchaseInput): Promise<Purchase>
 {
const supabase = await creatClient()
const paymentId = crypto.randomUUid()

const { data, error } = await supabase
.from('purchases')
.insert({
      payment_id: paymentId,
      product_id: input.product_id,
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
