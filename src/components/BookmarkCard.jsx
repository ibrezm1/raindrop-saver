import React, { useState, useEffect } from 'react';
import { Trash2, Plus, Check, X, StickyNote, Copy, QrCode } from 'lucide-react';
import { formatRelativeTime } from '../services/raindropApi';
import { QrModal } from './QrModal';

export function parseTags(input) {
  return input
    .split(',')
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean);
}

export function BookmarkCard({
  item,
  isSelected,
  onToggleSelect,
  onDelete,
  onUpdateTags,
  onUpdateNote,
}) {
  const [imgError, setImgError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingTag, setAddingTag] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [savingTags, setSavingTags] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteInput, setNoteInput] = useState(item.note || '');
  const [savingNote, setSavingNote] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    setNoteInput(item.note || '');
  }, [item.note]);

  useEffect(() => {
    if (!confirmDelete) return;
    const timer = setTimeout(() => setConfirmDelete(false), 3000);
    return () => clearTimeout(timer);
  }, [confirmDelete]);

  const timeStr = formatRelativeTime(item.created);
  const domainStr = item.domain || '';
  const tags = item.tags || [];

  const handleDeleteClick = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await onDelete(item._id);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleAddTagsSubmit = async (e) => {
    e.preventDefault();
    const parsed = parseTags(tagInput);
    if (parsed.length === 0) {
      setAddingTag(false);
      return;
    }
    const merged = Array.from(new Set([...tags, ...parsed]));
    setSavingTags(true);
    try {
      await onUpdateTags(item._id, merged);
      setTagInput('');
      setAddingTag(false);
    } finally {
      setSavingTags(false);
    }
  };

  const handleRemoveTag = async (tagToRemove) => {
    const next = tags.filter((t) => t !== tagToRemove);
    setSavingTags(true);
    try {
      await onUpdateTags(item._id, next);
    } finally {
      setSavingTags(false);
    }
  };

  const handleSaveNoteSubmit = async (e) => {
    e.preventDefault();
    setSavingNote(true);
    try {
      await onUpdateNote(item._id, noteInput.trim());
      setEditingNote(false);
    } finally {
      setSavingNote(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(item.link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className={`bookmark-card ${isSelected ? 'selected' : ''}`}>
      <input
        type="checkbox"
        className="bookmark-checkbox"
        checked={isSelected}
        onChange={() => onToggleSelect(item._id)}
        aria-label={`Select ${item.title || item.link}`}
      />

      {item.cover && !imgError ? (
        <img
          src={item.cover}
          alt=""
          className="bookmark-thumb"
          onError={() => setImgError(true)}
          loading="lazy"
        />
      ) : (
        <div className="bookmark-fallback-thumb">🔗</div>
      )}

      <div style={styles.content}>
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          style={styles.title}
        >
          {item.title || item.link}
        </a>

        {item.excerpt ? (
          <div style={styles.excerpt}>{item.excerpt}</div>
        ) : null}

        {item.note && !editingNote ? (
          <div style={styles.noteBox} onClick={() => setEditingNote(true)} title="Click to edit note">
            📝 {item.note}
          </div>
        ) : null}

        <div style={styles.meta}>
          {domainStr ? <span style={styles.domain}>{domainStr}</span> : null}
          <span>{timeStr}</span>

          {tags.map((t) => (
            <span key={t} style={styles.tag}>
              #{t}
              <button
                type="button"
                className="tag-remove-btn"
                onClick={() => handleRemoveTag(t)}
                disabled={savingTags}
                title={`Remove #${t}`}
                aria-label={`Remove tag ${t}`}
              >
                ×
              </button>
            </span>
          ))}

          <button
            type="button"
            className="add-tag-pill"
            onClick={() => setAddingTag(!addingTag)}
            title="Quick add tags"
          >
            <Plus size={10} style={{ verticalAlign: 'middle' }} /> Tag
          </button>

          <button
            type="button"
            className="add-tag-pill"
            onClick={() => setEditingNote(!editingNote)}
            title={item.note ? 'Edit note' : 'Add note'}
          >
            <StickyNote size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />
            {item.note ? 'Edit Note' : 'Note'}
          </button>

          <div style={styles.rightActions}>
            <button
              type="button"
              className="card-icon-btn"
              onClick={handleCopyLink}
              title="Copy link"
              style={copiedLink ? { color: '#3fb950' } : undefined}
            >
              {copiedLink ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedLink ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              className="card-icon-btn"
              onClick={() => setShowQr(true)}
              title="Show QR code"
            >
              <QrCode size={13} />
            </button>
            <a
              href={`https://app.raindrop.io/my/0/item/${item._id}`}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.raindropLink}
              title="Open in Raindrop App"
            >
              Raindrop ↗
            </a>
            <button
              type="button"
              className={`card-icon-btn ${confirmDelete ? 'confirming' : ''}`}
              onClick={handleDeleteClick}
              disabled={deleting}
              title={confirmDelete ? 'Tap again to delete' : 'Delete bookmark'}
            >
              <Trash2 size={13} />
              {confirmDelete ? (deleting ? '...' : 'Confirm?') : null}
            </button>
          </div>
        </div>

        {addingTag ? (
          <form onSubmit={handleAddTagsSubmit} style={styles.inlineTagForm}>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="tag1, tag2..."
              autoFocus
              disabled={savingTags}
              style={{ padding: '5px 8px', fontSize: 12, minHeight: 30 }}
            />
            <button
              type="submit"
              className="btn btn-green"
              disabled={savingTags}
              style={{ padding: '4px 10px', minHeight: 30, fontSize: 12 }}
            >
              <Check size={12} />
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setAddingTag(false);
                setTagInput('');
              }}
              style={{ padding: '4px 8px', minHeight: 30, fontSize: 12 }}
            >
              <X size={12} />
            </button>
          </form>
        ) : null}

        {editingNote ? (
          <form onSubmit={handleSaveNoteSubmit} style={styles.inlineNoteForm}>
            <textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Write a note..."
              rows={2}
              autoFocus
              disabled={savingNote}
              style={styles.noteTextarea}
            />
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
              <button
                type="submit"
                className="btn btn-green"
                disabled={savingNote}
                style={{ padding: '4px 10px', minHeight: 28, fontSize: 12 }}
              >
                <Check size={12} /> Save Note
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setEditingNote(false);
                  setNoteInput(item.note || '');
                }}
                style={{ padding: '4px 8px', minHeight: 28, fontSize: 12 }}
              >
                <X size={12} />
              </button>
            </div>
          </form>
        ) : null}
      </div>

      {showQr ? (
        <QrModal
          url={item.link}
          title={item.title}
          onClose={() => setShowQr(false)}
        />
      ) : null}
    </div>
  );
}

const styles = {
  content: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--accent-blue-text)',
    textDecoration: 'none',
    display: 'block',
    marginBottom: '4px',
    lineHeight: 1.35,
    wordBreak: 'break-word',
    overflowWrap: 'anywhere',
  },
  excerpt: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    lineHeight: 1.4,
    marginBottom: '6px',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    wordBreak: 'break-word',
    overflowWrap: 'anywhere',
  },
  meta: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '11px',
    color: '#7d8590',
    flexWrap: 'wrap',
  },
  domain: {
    background: 'var(--bg-tertiary)',
    padding: '2px 6px',
    borderRadius: '4px',
    color: 'var(--text-secondary)',
  },
  tag: {
    background: 'rgba(31, 111, 235, 0.15)',
    color: 'var(--accent-blue-text)',
    border: '1px solid rgba(31, 111, 235, 0.3)',
    padding: '1px 6px',
    borderRadius: '10px',
    fontSize: '10px',
    display: 'inline-flex',
    alignItems: 'center',
  },
  rightActions: {
    marginLeft: 'auto',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
  },
  raindropLink: {
    color: 'var(--text-muted)',
    textDecoration: 'none',
    fontSize: '11px',
    whiteSpace: 'nowrap',
  },
  inlineTagForm: {
    display: 'flex',
    gap: '6px',
    marginTop: '8px',
    alignItems: 'center',
  },
  noteBox: {
    fontSize: '12px',
    color: '#d2a8ff',
    background: 'rgba(163, 113, 247, 0.1)',
    border: '1px solid rgba(163, 113, 247, 0.25)',
    borderRadius: '6px',
    padding: '5px 8px',
    marginBottom: '6px',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    cursor: 'pointer',
  },
  inlineNoteForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginTop: '8px',
  },
  noteTextarea: {
    width: '100%',
    background: 'var(--bg-primary)',
    border: '1px solid var(--border-default)',
    color: 'var(--text-primary)',
    padding: '6px 8px',
    borderRadius: '6px',
    fontSize: '12px',
    fontFamily: 'inherit',
    resize: 'vertical',
    outline: 'none',
  },
};
