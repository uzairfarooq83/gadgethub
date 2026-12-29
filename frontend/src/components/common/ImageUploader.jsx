import { useRef, useState } from 'react';
import { ImagePlus, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { errMsg } from '../../utils/format';

/** images: [{url, publicId}]. Uploads go to Cloudinary through the secured backend endpoint. */
export default function ImageUploader({ images = [], onChange, max = 6, endpoint = '/upload/product-images', field = 'images', label = 'Add images' }) {
  const input = useRef();
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const files = [...e.target.files].slice(0, max - images.length);
    e.target.value = '';
    if (!files.length) return;
    for (const f of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return toast.error('Only JPG, PNG or WEBP images are allowed.');
      if (f.size > 5 * 1024 * 1024) return toast.error(`${f.name} is larger than 5MB.`);
    }
    const fd = new FormData();
    files.forEach((f) => fd.append(field, f));
    setBusy(true);
    try {
      const { data } = await api.post(endpoint, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      onChange([...images, ...data.images].slice(0, max));
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-wrap gap-3">
      {images.map((img, i) => (
        <div key={img.publicId || img.url} className="relative h-24 w-24 overflow-hidden rounded-lg border border-gray-200">
          <img src={img.url} alt={`Upload ${i + 1}`} className="h-full w-full object-cover" />
          <button type="button" onClick={() => onChange(images.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded-full bg-navy/80 p-0.5 text-white hover:bg-red-600" aria-label="Remove image"><X size={14} /></button>
          {i === 0 && max > 1 && <span className="absolute bottom-0 left-0 right-0 bg-navy/70 text-center text-[10px] font-semibold text-white">Main</span>}
        </div>
      ))}
      {images.length < max && (
        <button type="button" onClick={() => input.current.click()} disabled={busy} className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-xs font-semibold text-gray-500 transition hover:border-brand hover:text-brand disabled:opacity-60">
          {busy ? <Loader2 className="animate-spin" size={20} /> : <ImagePlus size={20} />}{busy ? 'Uploading…' : label}
        </button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} hidden onChange={pick} />
    </div>
  );
}
