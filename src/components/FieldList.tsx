import { useState } from 'react';
import { loadFields } from '@/lib/localStore';
import { getStatus, getStatusDescription } from '@/lib/status';
import { cap } from '@/lib/utils';

interface Props {
  selectedFieldId: string | null;
  onSelect: (id: string) => void;
}

export default function FieldList({ selectedFieldId, onSelect }: Props) {
  const fields = loadFields();
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleFields = normalizedQuery
    ? fields.filter((field) => field.name.toLocaleLowerCase().includes(normalizedQuery))
    : fields;

  if (!fields.length) {
    return (
      <div className="empty-state">
        <p className="empty-msg">No paddocks yet</p>
        <p className="empty-sub">Use Draw to add a paddock</p>
      </div>
    );
  }

  return (
    <div>
      <label className="field-search">
        <span className="sr-only">Search paddocks</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search paddocks" />
      </label>
      {visibleFields.length ? visibleFields.map((f) => {
        const s = getStatus(f);
        return (
          <button
            type="button"
            key={f.id}
            className={`field-item${selectedFieldId === f.id ? ' selected' : ''}`}
            onClick={() => onSelect(f.id)}
            aria-pressed={selectedFieldId === f.id}
          >
            <span className="field-dot" style={{ background: f.color }} />
            <span className="field-item-info">
              <span className="field-item-name">{f.name}</span>
              <span className="field-item-meta">
                {f.areaHa.toFixed(1)} ha · {cap(f.type)}
              </span>
            </span>
            <span
              className={`pill pill-${s.cls}`}
              title={`${s.label}: ${getStatusDescription(f)}`}
              aria-label={`${f.name}: ${s.label}. ${getStatusDescription(f)}`}
            >
              {s.label}
            </span>
          </button>
        );
      }) : <p className="field-search-empty">No paddocks match “{query}”.</p>}
    </div>
  );
}
