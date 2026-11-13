import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { ShopContext } from "../context/ShopContext";
import Title from "../components/Title";

const MAX_IMAGES = 3;
const MAX_IMAGE_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const STATUS = {
  collecting: { text: "Collecting sizes", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  locked: { text: "Sheet closed", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  ordered: { text: "Ordered", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" }
};

const money = (n) => (Number.isInteger(n) ? n : n.toFixed(2));

// Organizer page: list your group orders and start a new one.
const GroupOrders = () => {
  const { token, backendURL, products, currency, navigate } = useContext(ShopContext);
  const [groups, setGroups] = useState([]);
  const [rules, setRules] = useState({ minPieces: 5, discountPercent: 10 });
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [productId, setProductId] = useState("");
  const [colour, setColour] = useState("");
  const [designType, setDesignType] = useState("own");
  const [text, setText] = useState("");
  const [idea, setIdea] = useState("");
  const [readyDesign, setReadyDesign] = useState("");
  const [images, setImages] = useState([]);

  const tees = products.filter((p) => p.customizable && !p.setType && p.garment === "tee");
  const product = tees.find((p) => p._id === productId);
  const colours = product && Array.isArray(product.colors) ? product.colors : [];

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    axios
      .post(backendURL + "/api/group/mine", {}, { headers: { token } })
      .then((res) => {
        if (res.data.success) {
          setGroups(res.data.groups);
          setRules(res.data.rules);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token, backendURL]);

  useEffect(() => {
    const urls = images.map((i) => i.preview);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [images]);

  const pickImages = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    const ok = [];
    for (const file of picked) {
      if (!ALLOWED_TYPES.includes(file.type)) toast.error(`${file.name}: only jpg, png or webp images are allowed`);
      else if (file.size > MAX_IMAGE_MB * 1024 * 1024) toast.error(`${file.name}: image must be under ${MAX_IMAGE_MB} MB`);
      else ok.push({ file, preview: URL.createObjectURL(file) });
    }
    setImages((prev) => {
      const room = MAX_IMAGES - prev.length;
      if (ok.length > room) {
        toast.error(`You can upload up to ${MAX_IMAGES} images`);
        ok.slice(room).forEach((o) => URL.revokeObjectURL(o.preview));
      }
      return [...prev, ...ok.slice(0, Math.max(room, 0))];
    });
  };

  const create = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!title.trim()) return toast.error("Give your group order a name, like 'Ganeshotsav 2026'");
    if (!product) return toast.error("Please choose a tee");
    if (!colour.trim()) return toast.error("Please choose a colour");
    if (designType === "own" && !text.trim() && !idea.trim() && images.length === 0) {
      return toast.error("Add the text to print, describe your idea, or upload your logo");
    }
    if (designType === "ready" && !readyDesign.trim()) return toast.error("Tell us which VEEN design you want");

    setBusy(true);
    try {
      let uploaded = [];
      if (designType === "own" && images.length > 0) {
        const formData = new FormData();
        images.forEach((i) => formData.append("images", i.file));
        const up = await axios.post(backendURL + "/api/custom/upload", formData, { headers: { token } });
        if (!up.data.success) return toast.error(up.data.message || "Image upload failed");
        uploaded = up.data.images;
      }
      const res = await axios.post(
        backendURL + "/api/group/create",
        {
          title: title.trim(),
          productId,
          colour: colour.trim(),
          designType,
          text: designType === "own" ? text.trim() : "",
          idea: designType === "own" ? idea.trim() : "",
          readyDesign: designType === "ready" ? readyDesign.trim() : "",
          images: uploaded
        },
        { headers: { token } }
      );
      if (res.data.success) {
        toast.success("Group order created. Now share the size sheet link.");
        navigate("/group-order/" + res.data.groupId);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <div className="border-t pt-14 text-center">
        <div className="text-2xl"><Title text1="GROUP" text2="ORDERS" /></div>
        <p className="text-gray-600 mt-4">Please log in to start a group order.</p>
        <Link to="/login" className="inline-block mt-4 px-8 py-3 bg-black text-white text-sm">LOGIN / SIGN UP</Link>
      </div>
    );
  }

  return (
    <div className="border-t pt-14 max-w-3xl">
      <div className="text-2xl mb-3"><Title text1="GROUP" text2="ORDERS" /></div>
      <p className="text-sm text-gray-600">
        Matching tees for a society festival, cricket team, wedding group, school event or trip.
        Minimum {rules.minPieces} pieces and {rules.discountPercent}% off the customized tee price.
        You share one link, and everyone adds their own name and size.
      </p>

      {!showForm && (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="mt-5 px-8 py-3 bg-black text-white text-sm cursor-pointer active:scale-95 transition"
        >
          START A GROUP ORDER
        </button>
      )}

      {showForm && (
        <form onSubmit={create} className="mt-6 border border-gray-200 rounded-lg p-5 bg-gray-50 flex flex-col gap-5">
          <div>
            <p className="text-sm font-medium text-gray-800 mb-1">Event or group name</p>
            <input
              type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60}
              placeholder="e.g. Ganeshotsav 2026, Sunrise Cricket Club"
              className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
            />
          </div>

          <div>
            <p className="text-sm font-medium text-gray-800 mb-1">Tee</p>
            <select
              value={productId}
              onChange={(e) => { setProductId(e.target.value); setColour(""); }}
              className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
            >
              <option value="">Choose a tee</option>
              {tees.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({currency}{money(Math.round((p.customPrice ?? p.price) * (100 - rules.discountPercent)) / 100)} each in a group)
                </option>
              ))}
            </select>
          </div>

          {product && (
            <div>
              <p className="text-sm font-medium text-gray-800 mb-2">Colour</p>
              {colours.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {colours.map((c) => (
                    <button
                      type="button" key={c} onClick={() => setColour(c)}
                      className={`border py-1.5 px-3 rounded text-sm cursor-pointer ${colour === c ? "bg-black text-white border-black font-semibold" : "bg-white hover:bg-gray-100 border-gray-300"}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="text" value={colour} onChange={(e) => setColour(e.target.value)} maxLength={40}
                  placeholder="Type the colour you want, e.g. Maroon"
                  className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
                />
              )}
            </div>
          )}

          <div>
            <p className="text-sm font-medium text-gray-800 mb-2">Design</p>
            <div className="flex flex-wrap gap-4 text-sm text-gray-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="gdesign" className="accent-black" checked={designType === "own"} onChange={() => setDesignType("own")} />
                Our own text / idea / logo
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="gdesign" className="accent-black" checked={designType === "ready"} onChange={() => setDesignType("ready")} />
                A VEEN design adapted for us
              </label>
            </div>
          </div>

          {designType === "own" ? (
            <>
              <input
                type="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={60}
                placeholder="Text to print, e.g. Shivaji Nagar Ganeshotsav"
                className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
              />
              <textarea
                value={idea} onChange={(e) => setIdea(e.target.value)} maxLength={500} rows={3}
                placeholder="Describe your idea: style, fonts, Devanagari calligraphy, where it goes on the tee"
                className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
              />
              <div>
                <p className="text-sm font-medium text-gray-800 mb-1">
                  Logo or reference image <span className="text-gray-400 font-normal">(optional)</span>
                </p>
                <p className="text-[11px] text-gray-500 mb-2">Up to {MAX_IMAGES} images. jpg, png or webp, {MAX_IMAGE_MB} MB each.</p>
                <div className="flex flex-wrap gap-3 items-start">
                  {images.map((img, i) => (
                    <div key={img.preview} className="relative">
                      <img src={img.preview} alt={`Reference ${i + 1}`} className="w-20 h-20 object-cover rounded border bg-white" />
                      <button
                        type="button" aria-label="Remove image"
                        onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                        className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-black text-white text-xs leading-5 text-center cursor-pointer"
                      >×</button>
                    </div>
                  ))}
                  {images.length < MAX_IMAGES && (
                    <label className="w-20 h-20 flex items-center justify-center text-center text-[11px] text-gray-500 border-2 border-dashed border-gray-300 rounded bg-white cursor-pointer hover:border-black">
                      + Add image
                      <input type="file" hidden multiple accept={ALLOWED_TYPES.join(",")} onChange={pickImages} />
                    </label>
                  )}
                </div>
              </div>
            </>
          ) : (
            <input
              type="text" value={readyDesign} onChange={(e) => setReadyDesign(e.target.value)} maxLength={100}
              placeholder="Design name or number from the VEEN collection"
              className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
            />
          )}

          <p className="text-xs text-gray-500">
            Personalization has no extra cost. We send you a design preview, and printing starts only after you approve it.
          </p>

          <div className="flex gap-3">
            <button
              type="submit" disabled={busy}
              className="px-8 py-3 text-sm font-semibold rounded bg-black text-white hover:bg-gray-800 disabled:bg-gray-400 cursor-pointer"
            >
              {busy ? "PLEASE WAIT..." : "CREATE GROUP ORDER"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-6 py-3 text-sm rounded border border-gray-400 hover:bg-gray-100 cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-10">
        <p className="text-lg font-semibold text-gray-900 mb-3">Your group orders</p>
        {loading && <p className="text-gray-400 text-sm">Loading...</p>}
        {!loading && groups.length === 0 && <p className="text-gray-500 text-sm">You have no group orders yet.</p>}
        <div className="flex flex-col gap-3">
          {groups.map((g) => {
            const st = STATUS[g.status] || STATUS.collecting;
            return (
              <Link
                key={g._id} to={"/group-order/" + g._id}
                className="border rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-gray-50"
              >
                <div>
                  <p className="font-medium text-gray-900">{g.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{g.productName} · {g.colour}</p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-gray-700">{g.pieces} of {rules.minPieces}+ pieces</span>
                  <span className={`px-2 py-0.5 rounded border font-medium ${st.tone}`}>{st.text}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default GroupOrders;
