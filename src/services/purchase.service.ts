import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { CreatePurchaseInput, Purchase } from '@/types/purchase'

/**
 주문 1건을 DB에 'pending'(결제대기)으로 저장한다.
 - 이때 payment_id(결제 고유번호)를 새로 만들어 같이 저장한다.
   -> 이 값을 PortOne 결제창에 넘기고, 결제가 끝난 뒤 "이 결제가 그 주문 맞아?"를 매칭하는 열쇠로 쓴다.
 - 아직 돈은 안 받은 상태. 실제 결제 성공은 verifyPayment 후 markPurchasePaid에서 확정된다.
*/
export async function createPurchase(
  input: CreatePurchaseInput
): Promise<Purchase> {
  const supabase = await createClient()
  //  createClient가 async 함수

  const paymentId = crypto.randomUUID()
  // 세상에 하나뿐인 랜던 ID 만들어줘
  // 실행하는 순간 생성 (서버생성)

  const { data, error } = await supabase
    .from('purchases')
    .insert({
      payment_id: paymentId,
      product_id: input.product_id, // 클라가 보냄
      product_name: input.product_name,
      quantity: input.quantity,
      price_krw: input.price_krw,
      price_usd: input.price_usd,
      total_price: input.price_krw,
      status: 'pending', // 직접 고정시킴
    })

    .select()
    .single()

  if (error) throw error
  return data as Purchase
}

/**
 payment_id로 주문 1건을 찾아온다.
 - 결제 검증 단계에서 "사용자가 결제한 금액"과 "우리가 저장해둔 주문 금액"이 같은지 비교하려고 꺼내온다.
*/
export async function getPurchaseByPaymentId(
  paymentId: string
): Promise<Purchase | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('purchases')
    .select()
    .eq('payment_id', paymentId)
    .single()

  if (error) return null
  return data as Purchase
}

/**
 결제가 진짜로 확인된 주문을 'paid'(결제완료)로 바꾼다.
 - 반드시 서버에서 PortOne 검증을 통과한 뒤에만 호출할 것. (프론트 말만 믿고 바꾸면 안 됨)
 - ⚠️ service role로 쓴다: purchases RLS가 UPDATE를 막아서, anon으로 하면
   에러 없이 0건만 바뀌어 상태가 pending에 그대로 묶인다. (이미 검증을 통과한
   신뢰된 서버 작업이므로 RLS 우회가 안전하다)
*/
export async function markPurchasePaid(paymentId: string): Promise<void> {
  const admin = createAdminClient()
  const { error } = await admin
    .from('purchases')
    .update({ status: 'paid' })
    .eq('payment_id', paymentId)

  if (error) throw error
}

/**
 결제가 취소된 주문을 'cancelled'(취소)로 바꾼다.
 - 반드시 서버에서 PortOne 취소가 성공한 뒤에만 호출할 것.
 - markPurchasePaid와 같은 이유로 service role 사용 (RLS UPDATE 차단 우회).
*/
export async function markPurchaseCancelled(paymentId: string): Promise<void> {
  const admin = createAdminClient()
  const { error } = await admin
    .from('purchases')
    .update({ status: 'cancelled' })
    .eq('payment_id', paymentId)

  if (error) throw error
}
