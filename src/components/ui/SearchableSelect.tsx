import { ChevronDown, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  subLabel?: string;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  error?: boolean;
  id?: string;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'પસંદ કરો...',
  searchPlaceholder = 'શોધો...',
  emptyText = 'કોઈ વિકલ્પ મળ્યો નથી',
  disabled = false,
  error = false,
  id,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subLabel && o.subLabel.toLowerCase().includes(q)) ||
        o.value.toLowerCase().includes(q)
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => searchRef.current?.focus(), 20);
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div className="ss-wrap" ref={wrapRef}>
      <button
        type="button"
        id={id}
        disabled={disabled}
        className={`ss-trigger ${error ? 'form-control error' : ''}`}
        style={error ? { borderColor: 'var(--danger)' } : undefined}
        onClick={() => !disabled && setOpen((prev) => !prev)}
      >
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: selected ? 'var(--text)' : 'var(--text-muted)',
          }}
        >
          {selected ? selected.label : placeholder}
        </span>
      </button>
      <ChevronDown size={16} className="ss-chevron" />

      {open && (
        <div className="ss-dropdown">
          <div className="ss-search-wrap">
            <div className="search-box" style={{ maxWidth: 'none' }}>
              <Search size={15} />
              <input
                ref={searchRef}
                type="text"
                className="form-control"
                style={{ minHeight: 36, fontSize: '0.88rem' }}
                placeholder={searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="ss-list">
            {filtered.length === 0 ? (
              <div className="text-muted text-sm" style={{ padding: 12, textAlign: 'center' }}>
                {emptyText}
              </div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`ss-option ${opt.value === value ? 'selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery('');
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{opt.label}</span>
                  {opt.subLabel && <span className="ss-option-sub">{opt.subLabel}</span>}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
