// 🧮 practice-09 — 가격 방어 백지 재현 (2026-12-08)
// 실행: node docs/study/practice/practice-09-price-verify-drill.mjs
// 목표: 맨 아래에 "총액: 32000" 이 찍히면 성공.
// 규칙: order.service.ts 와 practice-08 은 닫고 친다. 한 단계 치고 → 실행해서 종이 값과 비교.

// ── 재료 (건드리지 않는다) ─────────────────────────────
// 손님이 보낸 것. A의 가격은 1원으로 조작됨
const input = {
  items: [
    { product_id: 'A', product_name: '버터 키링', quantity: 2, price_at_purchase: 1 },
    { product_id: 'B', product_name: '스카이 팔찌', quantity: 1, price_at_purchase: 8000 },
  ],
}

// DB(products) 창고. 실제로는 supabase 가 돌려주지만 여기선 가짜 창고로 연습
const warehouse = [
  { id: 'B', price_krw: 8000 },
  { id: 'A', price_krw: 12000 },
  { id: 'C', price_krw: 15000 },
]

// ── 여기부터 내가 친다 ─────────────────────────────────

// STEP 0. 아래 4칸에 "할 일"을 한국어 주석으로 먼저 적는다 (코드 금지)
// ①
// ②
// ③
// ④

// STEP 1. ① 을 코드로 → 기대값: [ 'A', 'B' ]

// console.log('①', productIds)

// STEP 2. ② 실제 코드는 supabase 쿼리 체인이다. 주석으로 한 번 쳐본다 (from / select / in)
//
//
// 이 파일에서는 아래 한 줄이 그 역할을 대신한다 (창고에서 명단에 있는 것만 꺼내기)
// const products = warehouse.filter((p) => productIds.includes(p.id))
// console.log('②', products)

// STEP 3. ③ 을 코드로 → 기대값: A 줄의 price_at_purchase 가 12000

// console.log('③', verifiedItems)

// STEP 4. ④ 를 코드로 → 기대값: 32000

// console.log('총액:', total_krw)

// ── 다 치고 나서 자가 점검 (오늘 실제로 틀렸던 곳) ─────────
// [ ] ③ 은 productIds 가 아니라 input.items 를 map 했나
// [ ] find 안에서 productIds.product_id 가 아니라 item.product_id 를 썼나
// [ ] return 줄에서 p 가 아니라 product.price_krw 를 썼나
// [ ] ...product 가 아니라 ...item 을 펼쳤나
// [ ] ④ 는 input.items 가 아니라 verifiedItems 를 reduce 했나
// [ ] 가격 × 가격이 아니라 가격 × 수량인가
// [ ] product.id (점) 가 아니라 product_id (밑줄) 인가
