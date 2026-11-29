import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, X, ExternalLink } from 'lucide-react';

export function QrModal({ url, title, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="qr-modal-backdrop" onClick={onClose}>
      <div className="qr-modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <span style={styles.heading}>Scan to open on phone</span>
          <button
            type="button"
            className="card-icon-btn"
            onClick={onClose}
            aria-label="Close QR modal"
          >
            <X size={16} />
          </button>
        </div>

        <div style={styles.qrWrapper}>
          <QRCodeSVG
            value={url}
            size={200}
            level="M"
            bgColor="#ffffff"
            fgColor="#0d1117"
          />
        </div>

        {title && title !== url ? (
          <div style={styles.title}>{title}</div>
        ) : null}

        <div className="saving-url-box" style={{ marginTop: 8, textAlign: 'center' }}>
          {url}
        </div>

        <div style={styles.actions}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={handleCopy}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ flex: 1 }}
          >
            <ExternalLink size={14} /> Open
          </a>
        </div>
      </div>
    </div>
  );
}

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heading: {
    fontSize: 15,
    fontWeight: 600,
    color: 'var(--text-primary)',
  },
  qrWrapper: {
    background: '#ffffff',
    padding: 16,
    borderRadius: 12,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 12px auto',
  },
  title: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-secondary)',
    wordBreak: 'break-word',
    overflowWrap: 'anywhere',
  },
  actions: {
    display: 'flex',
    gap: 8,
    marginTop: 14,
  },
};
