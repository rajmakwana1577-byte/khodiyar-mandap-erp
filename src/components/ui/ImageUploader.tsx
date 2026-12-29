import { Camera, Trash2 } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { compressImageFile } from '../../utils/image';

interface ImageUploaderProps {
  images: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
  label?: string;
}

export function ImageUploader({
  images,
  onChange,
  multiple = true,
  label = 'ફોટા ઉમેરો',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setBusy(true);
    try {
      const compressed: string[] = [];
      for (const file of files) {
        const dataUrl = await compressImageFile(file);
        compressed.push(dataUrl);
      }
      onChange(multiple ? [...images, ...compressed] : [compressed[0]]);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div className="flex flex-wrap gap-2 items-center">
        {images.map((src, idx) => (
          <div
            key={idx}
            style={{
              position: 'relative',
              width: 72,
              height: 72,
              borderRadius: 9,
              overflow: 'hidden',
              border: '1px solid var(--border-strong)',
            }}
          >
            <img
              src={src}
              alt={`ફોટો ${idx + 1}`}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <button
              type="button"
              onClick={() => onChange(images.filter((_, i) => i !== idx))}
              aria-label="ફોટો દૂર કરો"
              style={{
                position: 'absolute',
                top: 3,
                right: 3,
                width: 22,
                height: 22,
                borderRadius: '50%',
                border: 'none',
                background: 'rgba(180,35,24,0.9)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Trash2 size={12} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          style={{ minHeight: 46 }}
        >
          <Camera size={17} />
          {busy ? 'પ્રક્રિયા...' : 'ફોટો પસંદ કરો'}
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        style={{ display: 'none' }}
        onChange={handleFiles}
      />
    </div>
  );
}
