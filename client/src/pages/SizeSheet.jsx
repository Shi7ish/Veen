import React, { useCallback, useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { ShopContext } from "../context/ShopContext";

// Public size sheet. Anyone with the link can add their name and size, and
// change or remove their own entry from the same browser. No login needed.
const SizeSheet = () => {
  const { token: shareToken } = useParams();
  const { backendURL } = useContext(ShopContext);
  const storageKey = "veen_sheet_" + shareToken;

  const [sheet, setSheet] = useState(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [size, setSize] = useState("");
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || [];
    } catch {
      return [];
    }
  });

  const saveMine = (list) => {
    setMine(list);
    try {
      localStorage.setItem(storageKey, JSON.stringify(list));
    } catch {
      // storage can be blocked; the entry still saves on the server
    }
  };

  const load = useCallback(async () => {
    try {
      const res = await axios.get(`${backendURL}/api/group/sheet/${shareToken}`);
      if (res.data.success) {
        setSheet(res.data.sheet);
        setError("");
      } else {
        setError(res.data.message);
      }
    } catch (e) {
      setError(e.message);
    }
  }, [backendURL, shareToken]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  const post = (path, body) => axios.post(`${backendURL}/api/group/sheet/${shareToken}/${path}`, body);
  const tokenFor = (entryId) => mine.find((m) => m.entryId === entryId)?.entryToken;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) return toast.error("Please enter your name");
    if (!size) return toast.error("Please choose your size");
    setBusy(true);
    try {
      if (editing) {
        const res = await post("update", { entryId: editing, entryToken: tokenFor(editing), name: name.trim(), size });
        if (!res.data.success) return toast.error(res.data.message);
        toast.success("Your entry was updated");
      } else {
        const res = await post("add", { name: name.trim(), size });
        if (!res.data.success) return toast.error(res.data.message);
        saveMine([...mine, { entryId: res.data.entry.entryId, entryToken: res.data.entryToken }]);
        toast.success("Added. Thank you!");
      }
      setName("");
      setSize("");
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (entry) => {
    setEditing(entry.entryId);
    setName(entry.name);
    setSize(entry.size);
  };

  const remove = async (entry) => {
    if (!window.confirm(`Remove ${entry.name} from the sheet?`)) return;
    try {
      const res = await post("delete", { entryId: entry.entryId, entryToken: tokenFor(entry.entryId) });
      if (res.data.success) {
        saveMine(mine.filter((m) => m.entryId !== entry.entryId));
        if (editing === entry.entryId) {
          setEditing(null);
          setName("");
          setSize("");
        }
        await load();
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (error) {
    return (
      <div className="border-t pt-14 text-center">
        <p className="text-gray-600">{error}</p>
        <p className="text-xs text-gray-400 mt-2">Please check the link you were sent.</p>
      </div>
    );
  }
  if (!sheet) return <div className="border-t pt-14 text-center text-gray-400">Loading...</div>;

  const open = sheet.status === "collecting";

  return (
    <div className="border-t pt-14 max-w-xl mx-auto">
      <p className="text-xs uppercase tracking-wide text-gray-400">VEEN size sheet</p>
      <h1 className="text-2xl font-semibold text-gray-900 mt-1">{sheet.title}</h1>

      <div className="flex gap-4 items-center mt-4 border rounded-lg p-3 bg-gray-50">
        {sheet.productImage && <img src={sheet.productImage} alt={sheet.productName} className="w-20 h-20 object-cover rounded bg-white" />}
        <div className="text-sm text-gray-700">
          <p className="font-medium text-gray-900">{sheet.productName}</p>
          <p>Colour: {sheet.colour}</p>
          {sheet.designText && <p className="break-words">Print: {sheet.designText}</p>}
        </div>
      </div>

      {open ? (
        <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
          <p className="text-sm font-medium text-gray-900">{editing ? "Change your entry" : "Add your name and size"}</p>
          <input
            type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={40}
            placeholder="Your name"
            className="px-3 py-2 border rounded text-sm focus:outline-none focus:border-black"
          />
          <select
            value={size} onChange={(e) => setSize(e.target.value)}
            className="px-3 py-2 border rounded text-sm bg-white focus:outline-none focus:border-black"
          >
            <option value="">Select your size</option>
            {sheet.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <p className="text-[11px] text-gray-500">Measure a tee that fits you well, laid flat. If you are between sizes, choose the larger one.</p>
          <div className="flex gap-2">
            <button
              type="submit" disabled={busy}
              className="px-6 py-3 text-sm font-semibold rounded bg-black text-white hover:bg-gray-800 disabled:bg-gray-400 cursor-pointer"
            >
              {editing ? "SAVE CHANGES" : "ADD MY SIZE"}
            </button>
            {editing && (
              <button
                type="button" onClick={() => { setEditing(null); setName(""); setSize(""); }}
                className="px-6 py-3 text-sm rounded border border-gray-400 hover:bg-gray-100 cursor-pointer"
              >Cancel</button>
            )}
          </div>
        </form>
      ) : (
        <p className="mt-6 text-sm px-4 py-3 rounded bg-amber-50 border border-amber-200 text-amber-800">
          This size sheet is closed. Please ask the organizer if you still need to add your size.
        </p>
      )}

      <div className="mt-8">
        <p className="text-sm font-medium text-gray-900 mb-2">{sheet.pieces} {sheet.pieces === 1 ? "person" : "people"} so far</p>
        {sheet.entries.length === 0 ? (
          <p className="text-sm text-gray-500">Be the first to add your size.</p>
        ) : (
          <div className="border rounded-lg divide-y">
            {sheet.entries.map((entry) => {
              const own = Boolean(tokenFor(entry.entryId));
              return (
                <div key={entry.entryId} className="flex items-center justify-between px-4 py-2 text-sm">
                  <p className="text-gray-800">{entry.name}{own && <span className="ml-2 text-[11px] text-emerald-600">(you)</span>}</p>
                  <div className="flex items-center gap-4">
                    <span className="px-2 py-0.5 border rounded text-xs bg-gray-50">{entry.size}</span>
                    {own && open && (
                      <>
                        <button type="button" onClick={() => startEdit(entry)} className="text-xs underline text-gray-600 cursor-pointer">Edit</button>
                        <button type="button" onClick={() => remove(entry)} className="text-xs text-red-600 hover:underline cursor-pointer">Remove</button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default SizeSheet;
