import React, { useState } from 'react';
import { Clipboard, Link2, ChevronDown, ChevronUp, Send } from 'lucide-react';

export function QuickSave({ onSaveUrl }) {
  const [urlInput, setUrlInput] = useState('');
  const [showManual, setShowManual] = useState(false);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (trimmed) {
      onSaveUrl(trimmed, trimmed);
      setUrlInput('');
      setShowManual(false);
    }
  };

  const handleClipboardClick = async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        throw new Error('Clipboard API not supported in this browser.');
      }
      const text = (await navigator.clipboard.readText() || '').trim();
      if (!text) {
        alert('Clipboard is empty!');
        return;
      }
      onSaveUrl(text, text);
    } catch (err) {
      setShowManual(true);
      alert(`Could not access clipboard: ${err.message}\nPlease paste the URL below.`);
    }
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="btn btn-primary"
          style={{ flex: 1 }}
          onClick={handleClipboardClick}
        >
          <Clipboard size={14} /> Save from Clipboard
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setShowManual((prev) => !prev)}
          aria-expanded={showManual}
          title="Paste a URL manually"
        >
          <Link2 size={14} /> Paste URL
          {showManual ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {showManual ? (
        <form onSubmit={handleManualSubmit} className="input-group" style={{ marginTop: 8, marginBottom: 0 }}>
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/article"
            autoFocus
          />
          <button type="submit" className="btn btn-green">
            <Send size={14} /> Save
          </button>
        </form>
      ) : null}
    </div>
  );
}
