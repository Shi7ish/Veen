// Rules the admin must follow before moving an order forward.
const DISPATCH_STATUSES = ["Shipped", "Out for delivery", "Delivered"]

// Returns a message when the status change is not allowed, or "" when it is.
export const statusBlock = (order, status) => {
    if (status === "Order Placed") return ""
    if (order.isGroup && !order.advancePaid) {
        return "The customer has not paid the 50% advance yet"
    }
    if (order.hasCustom && order.designStatus !== "approved") {
        return "Printing can start only after the customer approves every design"
    }
    if (order.isGroup && DISPATCH_STATUSES.includes(status) && !order.balancePaid) {
        return "The balance payment is pending. This order can be dispatched only after it is paid"
    }
    return ""
}

// Splits a total (in paise) into the advance (rounded up) and the balance.
export const splitPayment = (totalPaise) => {
    const advance = Math.ceil(totalPaise / 2)
    return { advance, balance: totalPaise - advance }
}
