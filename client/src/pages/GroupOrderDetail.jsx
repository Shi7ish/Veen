import React, { useCallback, useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { ShopContext } from "../context/ShopContext";
import Title from "../components/Title";

const money = (n) => (Number.isInteger(n) ? n : n.toFixed(2));

// Organizer page for one group order: share the link, watch sizes come in,
// remove entries, close the sheet.
const GroupOrderDetail = () => {
  const { groupId } = useParams();
  const { token, backendURL, currency, navigate, deliveryEstimate } = useContext(ShopContext);
  const [group, setGroup] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [acceptedNoReturn, setAcceptedNoReturn] = useState(false);
  const [address, setAddress] = useState({
    firstName: "", lastName: "", email: "", street: "", city: "", state: "", zipcode: "", country: "India", phone: ""
  });

  const call = useCallback(
    (path, body) => axios.post(backendURL + "/api/group/" + path, { groupId, ...body }, { headers: { token } }),
    [backendURL, token, groupId]
  );

  const load = useCallback(async () => {
    try {
      const res = await call("get", {});
      if (res.data.success) {
        setGroup(res.data.group);
        setError("");
      } else {
        setError(res.data.message);
      }
    } catch (e) {
      setError(e.message);
    }
  }, [call]);

  useEffect(() => {
    if (!token) return;
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [token, load]);

  if (!token) {
    return (
      <div className="border-t pt-14 text-center">
        <p className="text-gray-600">Please log in to see your group order.</p>
        <Link to="/login" className="inline-block mt-4 px-8 py-3 bg-black text-white text-sm">LOGIN / SIGN UP</Link>
      </div>
    );
  }
  if (error) {
    return (
      <div className="border-t pt-14 text-center">
        <p className="text-gray-600">{error}</p>
        <Link to="/group-order" className="inline-block mt-4 underline text-sm">Back to your group orders</Link>
      </div>
    );
  }
  if (!group) return <div className="border-t pt-14 text-center text-gray-400">Loading...</div>;

  const link = `${window.location.origin}/size-sheet/${group.shareToken}`;
  const open = group.status === "collecting";
  const enough = group.pieces >= group.rules.minPieces;
  const percent = Math.min(100, Math.round((group.pieces / group.rules.minPieces) * 100));
  const counts = {};
  group.entries.forEach((e) => { counts[e.size] = (counts[e.size] || 0) + 1; });
  const design = group.design || {};

  const act = async (path, body, okMessage, confirmText) => {
    if (busy) return;
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const res = await call(path, body);
      if (res.data.success) {
        if (okMessage) toast.success(okMessage);
        if (path === "delete") navigate("/group-order");
        else await load();
      } else {
        toast.error(res.data.message);
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const setField = (e) => setAddress((a) => ({ ...a, [e.target.name]: e.target.value }));

  const placeOrder = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!acceptedNoReturn) return toast.error("Please confirm that customized items cannot be returned");
    setBusy(true);
    try {
      const res = await call("place", { address, acceptedNoReturn });
      if (res.data.success) {
        toast.success("Order placed. Pay the 50% advance to confirm it.");
        navigate("/order");
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied");
    } catch {
      window.prompt("Copy this link", link);
    }
  };
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${group.title}: please add your name and size for our tee here: ${link}`)}`;

  return (
    <div className="border-t pt-14 max-w-3xl">
      <Link to="/group-order" className="text-xs underline text-gray-500">← Your group orders</Link>
      <div className="text-2xl mt-2 mb-1"><Title text1="GROUP" text2="ORDER" /></div>
      <h1 className="text-xl font-semibold text-gray-900">{group.title}</h1>
      <p className="text-sm text-gray-600 mt-1">{group.productName} · {group.colour}</p>
      <div className="text-xs text-gray-600 mt-2 space-y-0.5 break-words">
        {design.designType === "ready" ? (
          <p>VEEN design: <span className="text-gray-900">{design.readyDesign}</span></p>
        ) : (
          <>
            {design.text && <p>Text: <span className="text-gray-900">{design.text}</span></p>}
            {design.idea && <p>Idea: <span className="text-gray-900">{design.idea}</span></p>}
          </>
        )}
      </div>
      {design.images && design.images.length > 0 && (
        <div className="flex gap-2 mt-2">
          {design.images.map((img) => (
            <a key={img.publicId} href={img.url} target="_blank" rel="noopener noreferrer">
              <img src={img.url} alt="Reference" className="w-12 h-12 object-cover rounded border" />
            </a>
          ))}
        </div>
      )}

      {open ? (
        <div className="mt-6 border rounded-lg p-4 bg-gray-50">
          <p className="text-sm font-medium text-gray-900">Share this link with your group</p>
          <p className="text-xs text-gray-500 mt-1">Anyone with the link can add their name and size. They don't need to log in.</p>
          <p className="mt-2 text-xs break-all bg-white border rounded px-3 py-2 text-gray-700">{link}</p>
          <div className="flex gap-2 mt-3">
            <button type="button" onClick={copy} className="px-4 py-2 text-xs rounded border border-gray-400 hover:bg-gray-100 cursor-pointer">Copy link</button>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="px-4 py-2 text-xs rounded bg-emerald-600 text-white hover:bg-emerald-700">Share on WhatsApp</a>
          </div>
        </div>
      ) : (
        <p className="mt-6 text-sm px-4 py-3 rounded bg-amber-50 border border-amber-200 text-amber-800">
          {group.status === "ordered" ? "This group order has been placed." : "The size sheet is closed. Reopen it if someone still needs to add a size."}
        </p>
      )}

      <div className="mt-6">
        <div className="flex justify-between text-sm">
          <p className="font-medium text-gray-900">{group.pieces} pieces</p>
          <p className="text-gray-500">Minimum {group.rules.minPieces}</p>
        </div>
        <div className="h-2 bg-gray-200 rounded mt-1">
          <div className={`h-2 rounded ${enough ? "bg-emerald-500" : "bg-black"}`} style={{ width: percent + "%" }} />
        </div>
        <div className="mt-3 text-sm text-gray-700 space-y-0.5">
          <p>
            {currency}{money(group.unitPrice)} per tee
            <span className="text-gray-400"> ({group.rules.discountPercent}% off {currency}{group.normalPrice})</span>
          </p>
          <p className="font-semibold text-gray-900">Total for {group.pieces} pieces: {currency}{money(group.total)}</p>
          <p className="text-xs text-gray-400">Delivery ({currency}{group.deliveryCharge}) is added when you place the order.</p>
        </div>
      </div>

      {group.pieces > 0 && (
        <div className="mt-6">
          <p className="text-sm font-medium text-gray-900 mb-2">Sizes so far</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(counts).map(([size, n]) => (
              <span key={size} className="px-3 py-1 border rounded text-xs bg-white">{size} × {n}</span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="text-sm font-medium text-gray-900 mb-2">Size sheet</p>
        {group.entries.length === 0 ? (
          <p className="text-sm text-gray-500">Nobody has added a size yet.</p>
        ) : (
          <div className="border rounded-lg divide-y">
            {group.entries.map((e, i) => (
              <div key={e.entryId} className="flex items-center justify-between px-4 py-2 text-sm">
                <p className="text-gray-800"><span className="text-gray-400 mr-3">{i + 1}</span>{e.name}</p>
                <div className="flex items-center gap-4">
                  <span className="px-2 py-0.5 border rounded text-xs bg-gray-50">{e.size}</span>
                  {open && (
                    <button
                      type="button" disabled={busy}
                      onClick={() => act("remove-entry", { entryId: e.entryId }, "", `Remove ${e.name} from the sheet?`)}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >Remove</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {group.status !== "ordered" && (
        <div className="mt-8 flex flex-wrap gap-3">
          {open ? (
            <button
              type="button" disabled={busy || !enough}
              onClick={() => act("lock", { action: "lock" }, "Size sheet closed", "Close the size sheet? Nobody will be able to add or change sizes.")}
              className="px-6 py-3 text-sm font-semibold rounded bg-black text-white hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer"
            >
              {enough ? "CLOSE THE SIZE SHEET" : `NEED ${group.rules.minPieces - group.pieces} MORE TO CLOSE`}
            </button>
          ) : (
            <button
              type="button" disabled={busy}
              onClick={() => act("lock", { action: "unlock" }, "Size sheet reopened")}
              className="px-6 py-3 text-sm rounded border border-gray-400 hover:bg-gray-100 cursor-pointer"
            >
              REOPEN THE SIZE SHEET
            </button>
          )}
          <button
            type="button" disabled={busy}
            onClick={() => act("delete", {}, "Group order deleted", "Delete this group order? The size sheet link will stop working.")}
            className="px-6 py-3 text-sm rounded border border-red-300 text-red-600 hover:bg-red-50 cursor-pointer"
          >
            DELETE
          </button>
        </div>
      )}

      {group.status === "locked" && (
        <form onSubmit={placeOrder} className="mt-8 border border-gray-200 rounded-lg p-5 bg-gray-50 flex flex-col gap-3">
          <p className="text-lg font-semibold text-gray-900">Place the order</p>
          <div className="text-sm text-gray-700 space-y-0.5">
            <p>{group.pieces} pieces × {currency}{money(group.unitPrice)} + {currency}{group.deliveryCharge} delivery = <span className="font-semibold">{currency}{money(group.total + group.deliveryCharge)}</span></p>
            <p>Pay <span className="font-semibold">{currency}{money(group.advance)}</span> (50%) now. Pay the balance of {currency}{money(group.balance)} before we dispatch.</p>
            <p className="text-xs text-gray-500">We send you a design preview after the advance is paid. Printing starts only after you approve it. Estimated delivery: {deliveryEstimate} after approval.</p>
          </div>
          <p className="text-sm font-medium text-gray-800 mt-2">Delivery address</p>
          <div className="flex gap-3">
            <input required name="firstName" value={address.firstName} onChange={setField} placeholder="First name" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
            <input name="lastName" value={address.lastName} onChange={setField} placeholder="Last name" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
          </div>
          <input required type="email" name="email" value={address.email} onChange={setField} placeholder="Email address" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
          <input required name="street" value={address.street} onChange={setField} placeholder="Street" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
          <div className="flex gap-3">
            <input required name="city" value={address.city} onChange={setField} placeholder="City" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
            <input required name="state" value={address.state} onChange={setField} placeholder="State" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
          </div>
          <div className="flex gap-3">
            <input required name="zipcode" value={address.zipcode} onChange={setField} placeholder="Zipcode" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
            <input required name="country" value={address.country} onChange={setField} placeholder="Country" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
          </div>
          <input required type="tel" name="phone" value={address.phone} onChange={setField} placeholder="Phone" className="border border-gray-300 rounded py-2 px-3 w-full text-sm bg-white" />
          <label className="flex items-start gap-2 mt-2 text-sm text-gray-700 cursor-pointer">
            <input type="checkbox" checked={acceptedNoReturn} onChange={(e) => setAcceptedNoReturn(e.target.checked)} className="mt-1 accent-black" />
            <span>I understand that customized and personalized items are made for me and cannot be returned or exchanged.</span>
          </label>
          <button type="submit" disabled={busy} className="mt-2 px-8 py-3 text-sm font-semibold rounded bg-black text-white hover:bg-gray-800 disabled:bg-gray-400 cursor-pointer">
            {busy ? "PLEASE WAIT..." : `PLACE ORDER (PAY ${currency}${money(group.advance)} NOW)`}
          </button>
        </form>
      )}

      {group.status === "ordered" && (
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/order" className="px-6 py-3 text-sm font-semibold rounded bg-black text-white hover:bg-gray-800">GO TO MY ORDERS</Link>
          <button
            type="button" disabled={busy}
            onClick={() => act("cancel-order", {}, "Order cancelled. The sheet is closed again.", "Cancel this order? This works only if the advance is not paid yet.")}
            className="px-6 py-3 text-sm rounded border border-gray-400 hover:bg-gray-100 cursor-pointer"
          >
            CANCEL UNPAID ORDER
          </button>
        </div>
      )}
    </div>
  );
};

export default GroupOrderDetail;
