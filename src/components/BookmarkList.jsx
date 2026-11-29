import React, { useState } from 'react';
import { Trash2, Tag } from 'lucide-react';
import { BookmarkCard, parseTags } from './BookmarkCard';

export function BookmarkList({
  items,
  totalCount,
  loading,
  error,
  query,
  onLoadMore,
  hasMore,
  onDeleteOne,
  onBulkDelete,
  onUpdateTags,
  onUpdateNote,
  onBulkAddTags,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const loadedSoFar = items.length;
  const visibleIds = items.map((item) => item._id);
  const activeSelected = selectedIds.filter((id) => visibleIds.includes(id));
  const allSelected = items.length > 0 && activeSelected.length === items.length;

  let headerText = 'Top Newly Added Links';
  if (query) {
    headerText = `Found ${totalCount.toLocaleString()} result(s) for "${query}"`;
  } else if (totalCount > 0) {
    headerText = `Top Newly Added Links (${loadedSoFar} of ${totalCount.toLocaleString()})`;
  }

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleIds);
    }
  };

  const handleBulkTagSubmit = async (e) => {
    e.preventDefault();
    const tags = parseTags(bulkTagInput);
    if (tags.length === 0 || activeSelected.length === 0) return;

    setBulkBusy(true);
    try {
      await onBulkAddTags(activeSelected, tags);
      setBulkTagInput('');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDeleteClick = async () => {
    if (activeSelected.length === 0) return;
    if (!confirm(`Delete ${activeSelected.length} selected bookmark(s) to Raindrop Trash?`)) {
      return;
    }
    setBulkBusy(true);
    try {
      await onBulkDelete(activeSelected);
      setSelectedIds([]);
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div>
      <div style={styles.headerRow}>
        <span>{loading && items.length === 0 ? 'Searching...' : headerText}</span>
        {items.length > 0 ? (
          <button
            type="button"
            style={styles.selectAllBtn}
            onClick={toggleSelectAll}
          >
            {allSelected ? 'Deselect All' : 'Select All'}
          </button>
        ) : null}
      </div>

      {activeSelected.length > 0 ? (
        <div className="bulk-bar">
          <div className="bulk-bar-top">
            <strong>{activeSelected.length} selected</strong>
            <button
              type="button"
              style={styles.selectAllBtn}
              onClick={() => setSelectedIds([])}
            >
              Clear selection
            </button>
          </div>
          <form onSubmit={handleBulkTagSubmit} className="bulk-bar-actions">
            <input
              type="text"
              value={bulkTagInput}
              onChange={(e) => setBulkTagInput(e.target.value)}
              placeholder="Add tags (e.g. archive, read-later)"
              disabled={bulkBusy}
              style={{ padding: '7px 10px', fontSize: 13, minHeight: 34 }}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={bulkBusy || !bulkTagInput.trim()}
              style={{ minHeight: 34, padding: '6px 12px' }}
            >
              <Tag size={13} /> Tag ({activeSelected.length})
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={bulkBusy}
              onClick={handleBulkDeleteClick}
              style={{ minHeight: 34, padding: '6px 12px' }}
            >
              <Trash2 size={13} /> Delete ({activeSelected.length})
            </button>
          </form>
        </div>
      ) : null}

      {error ? (
        <div style={styles.errorMsg}>Error: {error}</div>
      ) : null}

      {loading && items.length === 0 ? (
        <div style={styles.statusBox}>
          <div className="spinner" style={{ width: 24, height: 24, marginBottom: 8 }} />
          Loading raindrops...
        </div>
      ) : null}

      {!loading && items.length === 0 && !error ? (
        <div style={styles.statusBox}>
          No bookmarks found matching this search.
        </div>
      ) : null}

      <div style={styles.list}>
        {items.map((item) => (
          <BookmarkCard
            key={item._id}
            item={item}
            isSelected={activeSelected.includes(item._id)}
            onToggleSelect={toggleSelect}
            onDelete={onDeleteOne}
            onUpdateTags={onUpdateTags}
            onUpdateNote={onUpdateNote}
          />
        ))}
      </div>

      {hasMore && !loading ? (
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', padding: '10px' }}
            onClick={onLoadMore}
          >
            Load More ({totalCount - loadedSoFar} remaining)
          </button>
        </div>
      ) : null}

      {loading && items.length > 0 ? (
        <div style={styles.statusBox}>Loading more bookmarks...</div>
      ) : null}
    </div>
  );
}

const styles = {
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
    fontSize: '12px',
    color: 'var(--text-muted)',
  },
  selectAllBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--accent-blue-text)',
    cursor: 'pointer',
    fontSize: '12px',
    padding: 0,
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  statusBox: {
    textAlign: 'center',
    padding: '24px 16px',
    fontSize: '13px',
    color: 'var(--text-muted)',
  },
  errorMsg: {
    background: 'rgba(248, 81, 73, 0.1)',
    border: '1px solid var(--accent-red)',
    color: 'var(--accent-red)',
    padding: '10px 14px',
    borderRadius: '6px',
    fontSize: '13px',
    marginBottom: '12px',
  },
};
