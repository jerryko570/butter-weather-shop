/* ════════════════════════════════════════════════════════════════
   연습 05 — CreateOrderInput 타입 설계 (B: orders + order_items 합구매)
   목표: "손님이 보내는 것만 남긴다" 원칙으로 Order/OrderItem을 깎아
         결제 입력 타입을 직접 구성한다.
   방식: 아래 TODO를 백지로 채우고, 빨간 밑줄 뜨면 hover 셀프채점.
   ════════════════════════════════════════════════════════════════ */

// 실제 타입을 가져와서 squiggle이 진짜로 작동하게 함 (@/ = src 별칭)
import type { Order, OrderItem } from '@/types/order'

/* ── 참고: 원본 모양 (src/types/order.ts) ───────────────────────────
   Order (영수증 표지 🧾)
     id · user_id · status · total_krw · total_usd · currency
     · payment_method · payment_id · shipping_info
     · agree_privacy · agree_marketing · created_at

   OrderItem (영수증 줄)
     id · order_id · product_id · product_name · option
     · quantity · price_at_purchase · created_at

   힌트
     · 원칙: "손님이 보내는 것만 남기고, 서버·DB가 채우는 건 뺀다"
     · 서버가 채우는 것 예: id(DB) · user_id(세션) · status('pending')
       · total_*(서버 계산) · payment_*(결제시) · created_at(DB)
       · order_id(서버가 orders 먼저 만들고 그 id를 각 줄에 붙임)
     · 새 문법: Omit = 깎기,  &(교차) = 더하기
   ─────────────────────────────────────────────────────────────── */

// ① 줄 하나의 입력 — OrderItem에서 서버가 채울 칸을 깎기
export type CreateOrderItemInput = Omit<OrderItem /* , '깎을칸' | '깎을칸' ... */>

// ② 주문 전체 입력 — Order 깎기(표지)  &  items 배열 더하기(줄들)
export type CreateOrderInput = Omit<
  Order
  // | '깎을칸'
  // | '깎을칸'
  // ...
> & {
  // items: 여기에 줄 입력 배열 타입
}
