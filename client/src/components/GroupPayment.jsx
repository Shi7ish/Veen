import React, { useContext, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { ShopContext } from "../context/ShopContext";

const money = (n) => (Number.isInteger(n) ? n : Number(n).toFixed(2));

// Shown on the customer's Orders page for a group order:
// 50% advance now, the balance before dispatch (Razorpay).
const GroupPayment = ({ item, onPaid }) => {
  const { backendURL, token, currency } = useContext(ShopContext);
  const [busy, setBusy] = useState(false);

  const stage = !item.advancePaid ? "advance" : !item.balancePaid ? "balance" : "";
  const due = stage === "advance" ? item.advanceAmount : item.balanceAmount;

  const pay = async () => {
    if (busy || !stage) return;
    if (typeof window.Razorpay === "undefined") {
      toast.error("Razorpay is not loaded. Please refresh the page.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await axios.post(backendURL + "/api/order/group-pay", { orderId: item.orderId, stage }, { headers: { token } });
      if (!data.success) {
        toast.error(data.message);
        setBusy(false);
        return;
      }
      const rzp = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.order.amount,
        currency: data.order.currency,
        name: "VEEN group order",
        description: stage === "advance" ? "50% advance" : "Balance payment",
        order_id: data.order.id,
        handler: async (response) => {
          try {
            const check = await axios.post(backendURL + "/api/order/group-verify", response, { headers: { token } });
            if (check.data.success && check.data.manufacturingNotification === "failed") {
              toast.warn("Payment received, but the manufacturing email could not be sent. Please contact the store.");
            } else if (check.data.success) toast.success(check.data.message);
            else toast.error(check.data.message || "Payment verification failed");
          } catch (error) {
            toast.error(error.message);
          } finally {
            setBusy(false);
            if (onPaid) onPaid();
          }
        },
        modal: { ondismiss: () => setBusy(false) }
      });
      rzp.open();
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 border rounded-lg p-3 bg-gray-50 text-xs text-gray-700 max-w-md">
      <p className="font-semibold text-gray-900 mb-1">Group order payment</p>
      <p>
        50% advance ({currency}{money(item.advanceAmount)}):{" "}
        <span className={item.advancePaid ? "text-emerald-700 font-medium" : "text-amber-700 font-medium"}>{item.advancePaid ? "Paid" : "Pending"}</span>
      </p>
      <p>
        Balance ({currency}{money(item.balanceAmount)}):{" "}
        <span className={item.balancePaid ? "text-emerald-700 font-medium" : "text-amber-700 font-medium"}>{item.balancePaid ? "Paid" : "Pending"}</span>
      </p>
      {!item.advancePaid && <p className="mt-1 text-gray-500">We start your design after the advance is paid.</p>}
      {item.advancePaid && !item.balancePaid && <p className="mt-1 text-gray-500">Please pay the balance before we dispatch your order.</p>}
      {stage && (
        <button
          type="button" onClick={pay} disabled={busy}
          className="mt-2 px-4 py-2 rounded bg-black text-white font-medium hover:bg-gray-800 disabled:bg-gray-400 cursor-pointer"
        >
          {busy ? "Please wait..." : `Pay ${stage === "advance" ? "advance" : "balance"} ${currency}${money(due)}`}
        </button>
      )}
    </div>
  );
};

export default GroupPayment;
