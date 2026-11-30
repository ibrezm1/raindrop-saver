import React, { useEffect, useState, useCallback } from 'react';
import { extractAndStoreUrlToken, getStoredToken, saveToken, clearStoredToken } from './services/storage';
import {
  fetchBookmarks,
  saveBookmark,
  deleteBookmark,
  deleteBookmarks,
  updateBookmarkTags,
  updateBookmarkNote,
  bulkAddTags,
} from './services/raindropApi';
import { SavingView } from './components/SavingView';
import { SearchSection } from './components/SearchSection';
import { BookmarkList } from './components/BookmarkList';
import { QuickSave } from './components/QuickSave';
import { BookmarkletSetup } from './components/BookmarkletSetup';
import { TokenSettings } from './components/TokenSettings';
import { RefreshCw, Search, Settings } from 'lucide-react';

export function App() {
  const [urlParams] = useState(() => new URLSearchParams(window.location.search));
  const [token, setToken] = useState(() => {
    extractAndStoreUrlToken();
    return getStoredToken();
  });
  const [activeTab, setActiveTab] = useState('search'); // 'search' | 'settings'

  // Dashboard search & bookmark list state
  const [bookmarks, setBookmarks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const targetUrl = urlParams.get('url');
  const targetTitle = urlParams.get('title');
  const isClipboardMode = urlParams.get('clipboard') === '1';
  const isSavingMode = Boolean(targetUrl || isClipboardMode);

  // Load bookmarks
  const loadBookmarks = useCallback(
    async (query = '', pageNum = 0, append = false) => {
      const activeToken = getStoredToken();
      if (!activeToken) {
        setBookmarks([]);
        setTotalCount(0);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await fetchBookmarks({
          query,
          page: pageNum,
          perPage: 10,
          token: activeToken,
        });

        const items = data.items || [];
        setTotalCount(data.count || 0);
        setBookmarks((prev) => (append ? [...prev, ...items] : items));
      } catch (err) {
        console.error(err);
        setError(err.message || 'Failed to load bookmarks');
        if (err.message.includes('Unauthorized')) {
          setToken('');
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Load newly added links on start
  useEffect(() => {
    if (!isSavingMode && token) {
      loadBookmarks('', 0, false);
    }
  }, [isSavingMode, token, loadBookmarks]);

  const handleSearch = (newQuery) => {
    setSearchQuery(newQuery);
    setPage(0);
    loadBookmarks(newQuery, 0, false);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    loadBookmarks(searchQuery, nextPage, true);
  };

  const handleRefresh = () => {
    setPage(0);
    loadBookmarks(searchQuery, 0, false);
  };

  const handleSaveToken = (newToken) => {
    saveToken(newToken);
    setToken(newToken);
    loadBookmarks(searchQuery, 0, false);
  };

  const handleClearToken = () => {
    clearStoredToken();
    setToken('');
    setBookmarks([]);
    setTotalCount(0);
  };

  const handleQuickSaveUrl = async (url, title) => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      alert('Please set your Raindrop API token below first.');
      return;
    }

    try {
      await saveBookmark({ url, title, token: activeToken });
      alert('✓ Saved to Raindrop!');
      handleRefresh();
    } catch (err) {
      alert(`Save failed: ${err.message}`);
    }
  };

  const handleDeleteOne = async (id) => {
    const activeToken = getStoredToken();
    try {
      await deleteBookmark({ id, token: activeToken });
      setBookmarks((prev) => prev.filter((item) => item._id !== id));
      setTotalCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleBulkDelete = async (ids) => {
    const activeToken = getStoredToken();
    try {
      await deleteBookmarks({ ids, token: activeToken });
      setBookmarks((prev) => prev.filter((item) => !ids.includes(item._id)));
      setTotalCount((prev) => Math.max(0, prev - ids.length));
    } catch (err) {
      alert(`Bulk delete failed: ${err.message}`);
    }
  };

  const handleUpdateTags = async (id, tags) => {
    const activeToken = getStoredToken();
    try {
      await updateBookmarkTags({ id, tags, token: activeToken });
      setBookmarks((prev) =>
        prev.map((item) => (item._id === id ? { ...item, tags } : item))
      );
    } catch (err) {
      alert(`Failed to update tags: ${err.message}`);
    }
  };

  const handleUpdateNote = async (id, note) => {
    const activeToken = getStoredToken();
    try {
      await updateBookmarkNote({ id, note, token: activeToken });
      setBookmarks((prev) =>
        prev.map((item) => (item._id === id ? { ...item, note } : item))
      );
    } catch (err) {
      alert(`Failed to update note: ${err.message}`);
    }
  };

  const handleBulkAddTags = async (ids, tagsToAdd) => {
    const activeToken = getStoredToken();
    try {
      await bulkAddTags({ ids, tags: tagsToAdd, token: activeToken });
      setBookmarks((prev) =>
        prev.map((item) => {
          if (!ids.includes(item._id)) return item;
          const merged = Array.from(new Set([...(item.tags || []), ...tagsToAdd]));
          return { ...item, tags: merged };
        })
      );
    } catch (err) {
      alert(`Bulk tag failed: ${err.message}`);
    }
  };

  // If invoked via bookmarklet, show the saving view
  if (isSavingMode) {
    return (
      <SavingView
        initialUrl={targetUrl}
        initialTitle={targetTitle}
        isClipboardMode={isClipboardMode}
      />
    );
  }

  return (
    <div className="card">
      {/* App Header */}
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <h1 style={{ fontSize: 22, margin: '0 0 6px 0', color: 'var(--text-primary)' }}>
          Raindrop Saver &amp; Search
        </h1>
        <p className="sub" style={{ margin: '0 0 10px 0' }}>
          Save bookmarks, browse recent links, or search Raindrop
        </p>
        <a
          href="https://app.raindrop.io/my/0/"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary"
          style={{ padding: '5px 12px', minHeight: 30, fontSize: 12 }}
        >
          Open Raindrop App ↗
        </a>
      </div>

      {/* Navigation Tabs */}
      <div className="tabs-nav" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'search'}
          className={`tab-btn ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          <Search size={14} /> Search
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settings'}
          className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={14} /> Settings
          {!token ? <span className="tab-badge-warn" title="No API token saved" /> : null}
        </button>
      </div>

      {activeTab === 'search' ? (
        <>
          {!token ? (
            <div style={{ textAlign: 'center', marginBottom: 12 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => setActiveTab('settings')}
              >
                🔑 Configure Raindrop API Token in Settings
              </button>
            </div>
          ) : null}

          {/* ⚡ Quick Save (Clipboard + Collapsible Paste URL) */}
          <QuickSave onSaveUrl={handleQuickSaveUrl} />

          {/* 🔍 Search & Browse */}
          <div className="section-title" style={{ marginTop: 4 }}>
            <span>🔍 Search &amp; Recent Links</span>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '4px 8px', fontSize: 11 }}
              onClick={handleRefresh}
            >
              <RefreshCw size={12} /> Refresh
            </button>
          </div>

          <SearchSection activeQuery={searchQuery} onSearch={handleSearch} />

          <BookmarkList
            items={bookmarks}
            totalCount={totalCount}
            loading={loading}
            error={error}
            query={searchQuery}
            onLoadMore={handleLoadMore}
            hasMore={bookmarks.length < totalCount}
            onDeleteOne={handleDeleteOne}
            onBulkDelete={handleBulkDelete}
            onUpdateTags={handleUpdateTags}
            onUpdateNote={handleUpdateNote}
            onBulkAddTags={handleBulkAddTags}
          />
        </>
      ) : (
        <>
          {/* 🔖 Bookmarklets */}
          <BookmarkletSetup token={token} />

          {/* 🔑 API Token Settings */}
          <TokenSettings
            token={token}
            onSaveToken={handleSaveToken}
            onClearToken={handleClearToken}
          />
        </>
      )}
    </div>
  );
}
