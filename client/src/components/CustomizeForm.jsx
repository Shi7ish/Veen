import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { ShopContext } from "../context/ShopContext";

const MAX_IMAGES = 3;
const MAX_IMAGE_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Customization form shown on the product page for customizable products.
// Collects and validates the customization, uploads reference images, and
// saves the item to the customized cart.
const CustomizeForm = ({ product, size, backendURL, currency, token, onAdded }) => {
  const { addCustomToCart } = useContext(ShopContext);
  const [colour, setColour] = useState("");
  const [designType, setDesignType] = useState("own");
  const [text, setText] = useState("");
  const [idea, setIdea] = useState("");
  const [readyDesign, setReadyDesign] = useState("");
  const [images, setImages] = useState([]);
  const [charts, setCharts] = useState(null);
  const [showChart, setShowChart] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [setConfig, setSetConfig] = useState(null);
  const [members, setMembers] = useState([]);

  const isSet = Boolean(product.setType);
  const memberDefs = isSet && setConfig ? setConfig.types?.[product.setType]?.members || [] : [];
  const memberSizes = isSet && setConfig ? setConfig.sizes?.[product.garment] || null : null;
  const setMember = (index, patch) =>
    setMembers((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));

  const colours = Array.isArray(product.colors) ? product.colors : [];
  const chart = charts && product.sizeChart ? charts[product.sizeChart] : null;

  useEffect(() => {
    if (!product.sizeChart && !product.setType) return;
    axios
      .get(backendURL + "/api/product/size-chart")
      .then((res) => {
        if (!res.data?.success) return;
        setCharts(res.data.sizeCharts);
        if (product.setType) {
          setSetConfig({ types: res.data.setTypes, sizes: res.data.setSizes });
          const defs = res.data.setTypes?.[product.setType]?.members || [];
          setMembers(defs.map(() => ({ size: "", name: "" })));
        }
      })
      .catch(() => {});
  }, [backendURL, product.sizeChart, product.setType]);

  // Release preview URLs when images change or the form closes
  useEffect(() => {
    const urls = images.map((img) => img.preview);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [images]);

  const handleImages = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    const accepted = [];
    for (const file of picked) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: only jpg, png or webp images are allowed`);
        continue;
      }
      if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
        toast.error(`${file.name}: image must be under ${MAX_IMAGE_MB} MB`);
        continue;
      }
      accepted.push({ file, preview: URL.createObjectURL(file) });
    }
    setImages((prev) => {
      const room = MAX_IMAGES - prev.length;
      if (accepted.length > room) {
        toast.error(`You can upload up to ${MAX_IMAGES} images`);
        accepted.slice(room).forEach((a) => URL.revokeObjectURL(a.preview));
      }
      return [...prev, ...accepted.slice(0, Math.max(room, 0))];
    });
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (uploading) return;

    if (!token) {
      toast.error("Please log in to add a customized item");
      return;
    }
    if (isSet) {
      if (!memberSizes) {
        toast.error("Sizes are still loading. Please try again in a moment.");
        return;
      }
      const missing = memberDefs.findIndex((_, i) => !members[i]?.size);
      if (missing !== -1) {
        toast.error(`Please choose a size for ${memberDefs[missing].label}`);
        return;
      }
    } else if (!size) {
      toast.error("Please select a size above");
      return;
    }
    if (!colour.trim()) {
      toast.error("Please choose a colour");
      return;
    }
    if (
      designType === "own" &&
      !text.trim() &&
      !idea.trim() &&
      images.length === 0 &&
      !members.some((m) => m.name.trim())
    ) {
      toast.error("Add a name/text, describe your idea, or upload a reference image");
      return;
    }
    if (designType === "ready" && !readyDesign.trim()) {
      toast.error("Tell us which VEEN design you want");
      return;
    }

    // Upload reference images (own-design only) before capturing the customization
    let uploadedImages = [];
    if (designType === "own" && images.length > 0) {
      setUploading(true);
      try {
        const formData = new FormData();
        images.forEach((img) => formData.append("images", img.file));
        const res = await axios.post(backendURL + "/api/custom/upload", formData, {
          headers: { token }
        });
        if (!res.data?.success) {
          toast.error(res.data?.message || "Image upload failed");
          return;
        }
        uploadedImages = res.data.images;
      } catch (error) {
        toast.error(error.message || "Image upload failed");
        return;
      } finally {
        setUploading(false);
      }
    }

    const customization = {
      productId: product._id,
      size,
      ...(isSet ? { members: members.map((m) => ({ size: m.size, name: m.name.trim() })) } : {}),
      colour: colour.trim(),
      designType,
      text: designType === "own" ? text.trim() : "",
      idea: designType === "own" ? idea.trim() : "",
      readyDesign: designType === "ready" ? readyDesign.trim() : "",
      images: uploadedImages
    };
    setUploading(true);
    const added = await addCustomToCart(customization);
    setUploading(false);
    if (added && onAdded) onAdded();
  };

  const chosenRow = chart ? chart.find((r) => r.size === size) : null;

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 border border-gray-200 rounded-lg p-5 bg-gray-50 flex flex-col gap-5 sm:w-4/5"
    >
      <div>
        <p className="text-base font-semibold text-gray-900">
          {isSet ? "Customize this set" : "Customize this"}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          We send you a design preview, and printing starts only after you approve it.
        </p>
        <p className="text-sm font-bold text-gray-900 mt-2">
          Customized price: {currency}{product.customPrice ?? product.price}
        </p>
      </div>

      {/* Size for each person (sets only) */}
      {isSet && (
        <div>
          <p className="text-sm font-medium text-gray-800 mb-2">Size for each person :</p>
          {!memberSizes ? (
            <p className="text-xs text-gray-500">Loading sizes...</p>
          ) : (
            <div className="flex flex-col gap-3">
              {memberDefs.map((def, i) => (
                <div key={def.label} className="grid grid-cols-1 sm:grid-cols-[100px_1fr_1fr] gap-2 items-center">
                  <p className="text-sm text-gray-800">
                    {def.label} <span className="text-xs text-gray-400">({def.role})</span>
                  </p>
                  <select
                    value={members[i]?.size || ""}
                    onChange={(e) => setMember(i, { size: e.target.value })}
                    className="px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
                  >
                    <option value="">Select size</option>
                    {memberSizes[def.role].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={members[i]?.name || ""}
                    onChange={(e) => setMember(i, { name: e.target.value })}
                    maxLength={30}
                    placeholder="Name on tee (optional)"
                    className="px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
                  />
                </div>
              ))}
            </div>
          )}
          {charts && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setShowChart((v) => !v)}
                className="text-xs underline text-gray-700 cursor-pointer"
              >
                {showChart ? "Hide size charts" : "View size charts"}
              </button>
              {showChart && (
                <div className="mt-2 bg-white border rounded p-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[["Adult", charts.adult], ["Kids", charts.kids]].map(([title, rows]) => (
                    <div key={title}>
                      <p className="text-xs font-semibold text-gray-800 mb-1">{title}</p>
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="text-gray-500">
                            <th className="py-1 font-medium">Size</th>
                            <th className="py-1 font-medium">Chest (in)</th>
                            <th className="py-1 font-medium">Length (in)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(rows || []).map((row) => (
                            <tr key={row.size} className="border-t">
                              <td className="py-1">{row.size}</td>
                              <td className="py-1">{row.chest}</td>
                              <td className="py-1">{row.length}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                  <p className="text-[11px] text-gray-500 sm:col-span-2">
                    Measure a tee that fits well, laid flat. Chest is armpit to armpit, doubled. Length is shoulder to hem. If you are between sizes, choose the larger one.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Colour */}
      <div>
        <p className="text-sm font-medium text-gray-800 mb-2">Colour :</p>
        {colours.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {colours.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColour(c)}
                className={`border py-1.5 px-3 rounded text-xs sm:text-sm transition cursor-pointer ${
                  colour === c
                    ? "bg-black text-white border-black font-semibold"
                    : "bg-white hover:bg-gray-100 text-gray-800 border-gray-300"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        ) : (
          <input
            type="text"
            value={colour}
            onChange={(e) => setColour(e.target.value)}
            maxLength={40}
            placeholder="Type the colour you want, e.g. Black"
            className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
          />
        )}
      </div>

      {/* Size chart */}
      {chart && (
        <div>
          <button
            type="button"
            onClick={() => setShowChart((v) => !v)}
            className="text-xs underline text-gray-700 cursor-pointer"
          >
            {showChart ? "Hide size chart" : "View size chart"}
          </button>
          {showChart && (
            <div className="mt-2 bg-white border rounded p-3">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="text-gray-500">
                    <th className="py-1 font-medium">Size</th>
                    <th className="py-1 font-medium">Chest (in)</th>
                    <th className="py-1 font-medium">Length (in)</th>
                  </tr>
                </thead>
                <tbody>
                  {chart.map((row) => (
                    <tr
                      key={row.size}
                      className={row.size === size ? "bg-black text-white" : "border-t"}
                    >
                      <td className="py-1 px-1">{row.size}</td>
                      <td className="py-1 px-1">{row.chest}</td>
                      <td className="py-1 px-1">{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[11px] text-gray-500 mt-2">
                Measure a tee that fits you well, laid flat. Chest is armpit to armpit, doubled. Length is shoulder to hem. If you are between sizes, choose the larger one.
              </p>
              {size && !chosenRow && (
                <p className="text-[11px] text-amber-700 mt-1">
                  Measurements for {size} are not listed yet. Message us on WhatsApp if you need them.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Design source */}
      <div>
        <p className="text-sm font-medium text-gray-800 mb-2">Design :</p>
        <div className="flex flex-wrap gap-4 text-sm text-gray-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="designType"
              checked={designType === "own"}
              onChange={() => setDesignType("own")}
              className="accent-black"
            />
            My own name / idea / logo
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="designType"
              checked={designType === "ready"}
              onChange={() => setDesignType("ready")}
              className="accent-black"
            />
            A ready VEEN design
          </label>
        </div>
      </div>

      {designType === "own" ? (
        <>
          <div>
            <p className="text-sm font-medium text-gray-800 mb-1">Name or text to print</p>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={60}
              placeholder="e.g. Aarav, or a short quote"
              className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
            />
          </div>

          <div>
            <p className="text-sm font-medium text-gray-800 mb-1">Describe your idea</p>
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Style, fonts, Devanagari calligraphy, placement on the tee, anything we should know"
              className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
            />
            <p className="text-[11px] text-gray-400 mt-1 text-right">{idea.length}/500</p>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-800 mb-1">
              Reference image or logo <span className="text-gray-400 font-normal">(optional)</span>
            </p>
            <p className="text-[11px] text-gray-500 mb-2">
              Up to {MAX_IMAGES} images. jpg, png or webp, {MAX_IMAGE_MB} MB each.
            </p>
            <div className="flex flex-wrap gap-3 items-start">
              {images.map((img, index) => (
                <div key={img.preview} className="relative">
                  <img
                    src={img.preview}
                    alt={`Reference ${index + 1}`}
                    className="w-20 h-20 object-cover rounded border bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label="Remove image"
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-black text-white text-xs leading-5 text-center cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
              {images.length < MAX_IMAGES && (
                <label className="w-20 h-20 flex items-center justify-center text-center text-[11px] text-gray-500 border-2 border-dashed border-gray-300 rounded bg-white cursor-pointer hover:border-black">
                  + Add image
                  <input
                    type="file"
                    hidden
                    multiple
                    accept={ALLOWED_TYPES.join(",")}
                    onChange={handleImages}
                  />
                </label>
              )}
            </div>
          </div>
        </>
      ) : (
        <div>
          <p className="text-sm font-medium text-gray-800 mb-1">Which VEEN design?</p>
          <input
            type="text"
            value={readyDesign}
            onChange={(e) => setReadyDesign(e.target.value)}
            maxLength={100}
            placeholder="Design name or number from the VEEN collection"
            className="w-full px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
          />
        </div>
      )}

      <button
        type="submit"
        disabled={uploading}
        className="self-start px-8 py-3 text-sm font-semibold rounded bg-black hover:bg-gray-800 text-white cursor-pointer active:scale-95 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {uploading ? "PLEASE WAIT..." : "ADD CUSTOMIZED ITEM TO CART"}
      </button>
    </form>
  );
};

export default CustomizeForm;
