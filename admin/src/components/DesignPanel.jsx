import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { BackendURL } from '../App';
import { DESIGN_LABELS as LABELS } from '../designLabels';

const MAX_IMAGES = 3;
const MAX_IMAGE_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// One customized line of an order: what the customer asked for, the design
// history, and the form to send a new preview.
const DesignPanel = ({ orderId, item, token, onUpdated, canPreview = true }) => {
  const [files, setFiles] = useState([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const design = item.design || {};
  const status = design.status || 'pending_preview';
  const label = LABELS[status] || LABELS.pending_preview;
  const previews = Array.isArray(design.previews) ? design.previews : [];
  const comments = Array.isArray(design.comments) ? design.comments : [];
  const custom = item.customization || {};

  const pickFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    const ok = [];
    for (const file of picked) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: only jpg, png or webp images are allowed`);
      } else if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
        toast.error(`${file.name}: image must be under ${MAX_IMAGE_MB} MB`);
      } else {
        ok.push(file);
      }
    }
    setFiles((prev) => {
      const merged = [...prev, ...ok];
      if (merged.length > MAX_IMAGES) toast.error(`You can send up to ${MAX_IMAGES} images`);
      return merged.slice(0, MAX_IMAGES);
    });
  };

  const sendPreview = async () => {
    if (busy) return;
    if (files.length === 0) {
      toast.error('Choose at least one preview image');
      return;
    }
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('orderId', orderId);
      formData.append('lineId', item.lineId);
      formData.append('note', note.trim());
      files.forEach((file) => formData.append('images', file));
      const response = await axios.post(BackendURL + '/api/order/design/preview', formData, {
        headers: { token }
      });
      if (response.data.success) {
        toast.success(response.data.message);
        setFiles([]);
        setNote('');
        if (onUpdated) await onUpdated();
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
    <div className='border border-gray-200 rounded-lg p-4 bg-gray-50 text-xs text-gray-700'>
      <div className='flex flex-wrap items-center gap-2'>
        <p className='font-semibold text-gray-900 text-sm'>{item.name}</p>
        {!item.sizeSheet && <span className='px-1.5 py-0.5 border rounded bg-white'>Size {item.size}</span>}
        <span className='px-1.5 py-0.5 border rounded bg-white'>Colour {item.colour}</span>
        <span className='px-1.5 py-0.5 border rounded bg-white'>Qty {item.quantity}</span>
        <span className={`px-2 py-0.5 rounded border font-medium ${label.tone}`}>{label.text}</span>
      </div>

      <div className='mt-3 grid grid-cols-1 md:grid-cols-2 gap-4'>
        <div>
          <p className='font-semibold text-gray-900 mb-1'>Customer request</p>
          {custom.designType === 'ready' ? (
            <p>Ready VEEN design: <span className='text-gray-900'>{custom.readyDesign}</span></p>
          ) : (
            <div className='space-y-0.5 break-words'>
              {custom.text && <p>Name / text: <span className='text-gray-900'>{custom.text}</span></p>}
              {custom.idea && <p>Idea: <span className='text-gray-900'>{custom.idea}</span></p>}
            </div>
          )}
          {item.members && item.members.length > 0 && (
            <div className='mt-2 space-y-0.5'>
              <p className='font-semibold text-gray-900'>Sizes for the set</p>
              {item.members.map((m) => (
                <p key={m.label}>
                  {m.label}: <span className='text-gray-900'>{m.size}</span>
                  {m.name ? <span className='text-gray-500'> · name: {m.name}</span> : null}
                </p>
              ))}
            </div>
          )}
          {item.sizeSheet && item.sizeSheet.length > 0 && (
            <div className='mt-2'>
              <p className='font-semibold text-gray-900'>Size sheet ({item.sizeSheet.length} pieces)</p>
              {item.groupTitle && <p className='text-gray-500'>Group: {item.groupTitle}</p>}
              <div className='mt-1 grid grid-cols-1 sm:grid-cols-2 gap-x-4'>
                {item.sizeSheet.map((e, i) => (
                  <p key={i}>{e.name}: <span className='text-gray-900'>{e.size}</span></p>
                ))}
              </div>
            </div>
          )}
          {custom.images && custom.images.length > 0 && (
            <div className='flex flex-wrap gap-2 mt-2'>
              {custom.images.map((img) => (
                <a key={img.publicId} href={img.url} target='_blank' rel='noopener noreferrer'>
                  <img src={img.url} alt='Reference' className='w-20 h-20 object-cover rounded border bg-white' />
                </a>
              ))}
            </div>
          )}

          {comments.length > 0 && (
            <div className='mt-3'>
              <p className='font-semibold text-gray-900 mb-1'>Customer change requests</p>
              {comments.map((c, i) => (
                <p key={i} className='text-red-700 break-words'>
                  {new Date(c.at).toLocaleDateString()}: {c.text}
                </p>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className='font-semibold text-gray-900 mb-1'>Previews sent ({previews.length})</p>
          {previews.length === 0 && <p className='text-gray-400'>None yet.</p>}
          {previews.map((version, i) => (
            <div key={i} className='mb-2'>
              <p className='text-[11px] text-gray-400'>
                Version {i + 1}, {new Date(version.sentAt).toLocaleDateString()}
                {version.note ? `: ${version.note}` : ''}
              </p>
              <div className='flex flex-wrap gap-2 mt-1'>
                {version.images.map((img) => (
                  <a key={img.publicId} href={img.url} target='_blank' rel='noopener noreferrer'>
                    <img src={img.url} alt='Preview' className='w-16 h-16 object-cover rounded border bg-white' />
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {status !== 'approved' && !canPreview ? (
        <p className='mt-3 border-t pt-3 text-amber-700 font-medium'>
          Waiting for the 50% advance. You can send a preview after it is paid.
        </p>
      ) : status !== 'approved' ? (
        <div className='mt-4 border-t pt-3'>
          <p className='font-semibold text-gray-900 mb-2'>
            {previews.length === 0 ? 'Send design preview' : 'Send a new preview'}
          </p>
          <div className='flex flex-wrap items-start gap-3'>
            <label className='px-3 py-2 border rounded bg-white cursor-pointer hover:bg-gray-100'>
              Choose images (up to {MAX_IMAGES})
              <input type='file' hidden multiple accept={ALLOWED_TYPES.join(',')} onChange={pickFiles} />
            </label>
            {files.map((file, i) => (
              <span key={i} className='px-2 py-2 border rounded bg-white'>
                {file.name}{' '}
                <button
                  type='button'
                  className='ml-1 text-gray-500 hover:text-black'
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  aria-label='Remove file'
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder='Optional note for the customer'
            className='mt-2 w-full px-3 py-2 border rounded bg-white focus:outline-none focus:border-black'
          />
          <button
            type='button'
            onClick={sendPreview}
            disabled={busy}
            className='mt-2 px-4 py-2 rounded bg-black text-white font-medium hover:bg-gray-800 disabled:bg-gray-400 cursor-pointer'
          >
            {busy ? 'Sending...' : 'Send preview to customer'}
          </button>
        </div>
      ) : (
        <p className='mt-3 text-emerald-700 font-medium'>
          Approved on {design.approvedAt ? new Date(design.approvedAt).toLocaleDateString() : ''}. Printing can start.
        </p>
      )}
    </div>
  );
};

export default DesignPanel;
