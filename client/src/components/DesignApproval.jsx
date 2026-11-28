import React, { useContext, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { ShopContext } from "../context/ShopContext";

const LABELS = {
  pending_preview: { text: "Design preview is being prepared", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  preview_sent: { text: "Preview ready: please review", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  changes_requested: { text: "Changes requested: waiting for a new preview", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  approved: { text: "Design approved", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" }
};

// Shown under a customized item on the customer's Orders page.
// Shows what they asked for, the latest design preview, and the
// Approve / Request changes actions.
const DesignApproval = ({ item, onChanged }) => {
  const { backendURL, token } = useContext(ShopContext);
  const [asking, setAsking] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const design = item.design || {};
  const status = design.status || "pending_preview";
  const label = LABELS[status] || LABELS.pending_preview;
  const previews = Array.isArray(design.previews) ? design.previews : [];
  const latest = previews[previews.length - 1];
  const comments = Array.isArray(design.comments) ? design.comments : [];
  const custom = item.customization || {};

  const send = async (action) => {
    if (busy) return;
    if (action === "approve" && !window.confirm("Approve this design? Printing starts after you approve, and personalized items cannot be returned.")) {
      return;
    }
    if (action === "changes" && !comment.trim()) {
      toast.error("Please tell us what to change");
      return;
    }
    setBusy(true);
    try {
      const response = await axios.post(
        backendURL + "/api/order/design/respond",
        { orderId: item.orderId, lineId: item.lineId, action, comment: comment.trim() },
        { headers: { token } }
      );
      if (response.data.success) {
        if (response.data.manufacturingNotification === "failed") {
          toast.warn("Design approved, but the manufacturing email could not be sent. Please contact the store.");
        } else {
          toast.success(response.data.message);
        }
        setAsking(false);
        setComment("");
        if (onChanged) onChanged();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 border rounded-lg p-3 bg-gray-50 text-xs text-gray-700 max-w-md">
      <span className={`inline-block px-2 py-0.5 rounded border font-medium ${label.tone}`}>{label.text}</span>

      <div className="mt-2 space-y-0.5 break-words">
        {custom.designType === "ready" ? (
          <p>Ready VEEN design: <span className="text-gray-900">{custom.readyDesign}</span></p>
        ) : (
          <>
            {custom.text && <p>Name / text: <span className="text-gray-900">{custom.text}</span></p>}
            {custom.idea && <p>Idea: <span className="text-gray-900">{custom.idea}</span></p>}
          </>
        )}
      </div>

      {item.members && item.members.length > 0 && (
        <div className="mt-2 space-y-0.5">
          {item.members.map((m) => (
            <p key={m.label}>
              {m.label}: <span className="text-gray-900">{m.size}</span>
              {m.name ? <span className="text-gray-500"> · {m.name}</span> : null}
            </p>
          ))}
        </div>
      )}

      {item.sizeSheet && item.sizeSheet.length > 0 && (
        <div className="mt-2">
          <p className="font-semibold text-gray-900">Size sheet ({item.sizeSheet.length} pieces)</p>
          <p className="text-gray-600 break-words">{item.sizeSheet.map((e) => `${e.name} (${e.size})`).join(", ")}</p>
        </div>
      )}

      {custom.images && custom.images.length > 0 && (
        <div className="flex gap-2 mt-2">
          {custom.images.map((img) => (
            <a key={img.publicId} href={img.url} target="_blank" rel="noopener noreferrer">
              <img src={img.url} alt="Your reference" className="w-10 h-10 object-cover rounded border" />
            </a>
          ))}
        </div>
      )}

      {latest && (
        <div className="mt-3">
          <p className="font-semibold text-gray-900">
            Design preview{previews.length > 1 ? ` (version ${previews.length})` : ""}
          </p>
          <div className="flex flex-wrap gap-2 mt-1">
            {latest.images.map((img) => (
              <a key={img.publicId} href={img.url} target="_blank" rel="noopener noreferrer">
                <img src={img.url} alt="Design preview" className="w-28 h-28 object-cover rounded border bg-white" />
              </a>
            ))}
          </div>
          {latest.note && <p className="mt-1 text-gray-600 break-words">Note from VEEN: {latest.note}</p>}
          <p className="text-[11px] text-gray-400 mt-1">Sent on {new Date(latest.sentAt).toLocaleDateString()}</p>
        </div>
      )}

      {comments.length > 0 && (
        <div className="mt-3 space-y-1">
          <p className="font-semibold text-gray-900">Your change requests</p>
          {comments.map((c, i) => (
            <p key={i} className="text-gray-600 break-words">
              {new Date(c.at).toLocaleDateString()}: {c.text}
            </p>
          ))}
        </div>
      )}

      {status === "preview_sent" && !asking && (
        <div className="flex gap-2 mt-3">
          <button
            type="button"
            onClick={() => send("approve")}
            disabled={busy}
            className="px-4 py-2 rounded bg-black text-white font-medium hover:bg-gray-800 disabled:bg-gray-400 cursor-pointer"
          >
            Approve design
          </button>
          <button
            type="button"
            onClick={() => setAsking(true)}
            disabled={busy}
            className="px-4 py-2 rounded border border-gray-400 font-medium hover:bg-gray-100 cursor-pointer"
          >
            Request changes
          </button>
        </div>
      )}

      {status === "preview_sent" && asking && (
        <div className="mt-3">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="What should we change?"
            className="w-full px-3 py-2 border rounded bg-white focus:outline-none focus:border-black"
          />
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              onClick={() => send("changes")}
              disabled={busy}
              className="px-4 py-2 rounded bg-black text-white font-medium hover:bg-gray-800 disabled:bg-gray-400 cursor-pointer"
            >
              Send changes
            </button>
            <button
              type="button"
              onClick={() => { setAsking(false); setComment(""); }}
              className="px-4 py-2 rounded border border-gray-400 font-medium hover:bg-gray-100 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DesignApproval;
