// 振込（精算）の計算ルール。管理画面の振込管理と、サロンの月次CSVで共通して使う。
// 利用規約 第7条と一致させること。
export const PAYOUT_FEE_RATE = 0.05        // 手数料：代金の5%（税込、1円未満切り捨て）
export const PAYOUT_TRANSFER_FEE = 330     // 振込手数料：1回あたり330円（税込、サロン負担）

export const calcPayout = (amount: number) => {
  const fee = Math.floor(amount * PAYOUT_FEE_RATE)
  const transferFee = amount > 0 ? PAYOUT_TRANSFER_FEE : 0
  return { fee, transferFee, payout: amount - fee - transferFee }
}
