// Group order rules (from the VEEN catalogue): minimum 5 pieces,
// 10% additional discount on the customized tee price.
export const GROUP_MIN_PIECES = 5
export const GROUP_DISCOUNT_PERCENT = 10
export const GROUP_MAX_PIECES = 200

// Price of one tee in a group order, rounded to paise
export const groupUnitPrice = (price) => Math.round(price * (100 - GROUP_DISCOUNT_PERCENT)) / 100

export const groupTotal = (price, pieces) => Math.round(groupUnitPrice(price) * pieces * 100) / 100
