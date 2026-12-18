```ts
import { CreateInputOrder, Orders } from '@'
import { createClient } from '@'

export async function createOrder(input: CreateInpotOrder): Promise<Orders> {
  // supabase 연결
  const supabase = await createCleint()

  // supabase 통해 로그인 체크
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('로그인하세염')

  // localStorage 조작 방지를 위한 input에서 넘어오는 데이터 중 바로 체크 할 수 있는 product_id 수집
  // ✏️ ['abc','def',...]

  const productIds = input.items.map((item) => item.product_id)

  // products DB 테이블에서 비교할 데이터 가지고 오기
  const { data: products, error: productsError } = await supabase
    .from('products')
    .select('id, price_krw')
    .in('id', productIds)

  if (productsError) throw productsError

  // 데이터 갈아끼우기
  // verifiedItems = {product_id: '', product.name:'', ...}
  const verifiedItems = input.items.map((item) => {
    const productsCheck = products.find(
      (product) => product.id === item.product_id
      if (!productsCheck) throw new Error('제품없음여')
    )

    return {
      // 화이트 리스트 적용
      product_id: product.id,
      product_name: product.name,
      quantity: item.quantity,
      price_at_purchase: product.price_krw,
    }
  })

  // 총액 계산하기
  const total_krw = verifiedItems.reduce((sum, item)=>
    sum + item.price_at_purchase * item.quantity, 0
  )

 // order

}
```
