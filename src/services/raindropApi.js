import { clearStoredToken } from './storage';

const API_BASE = 'https://api.raindrop.io/rest/v1';

async function apiRequest(path, { method = 'GET', token, body } = {}) {
  if (!token) {
    throw new Error('Raindrop API Token is required');
  }

  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    if (response.status === 401) {
      clearStoredToken();
      throw new Error('Unauthorized: API token is invalid or expired.');
    }
    const data = await response.json().catch(() => ({}));
    throw new Error(data.errorMessage || `API error (${response.status})`);
  }

  return await response.json();
}

export async function saveBookmark({ url, title, token }) {
  if (!url) throw new Error('No URL provided');

  let normalizedUrl = url.trim();
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    if (normalizedUrl.includes('.') && !normalizedUrl.includes(' ')) {
      normalizedUrl = 'https://' + normalizedUrl;
    } else {
      throw new Error('Invalid URL format');
    }
  }

  return apiRequest('/raindrop', {
    method: 'POST',
    token,
    body: {
      link: normalizedUrl,
      title: title || normalizedUrl,
      pleaseParse: {},
    },
  });
}

export async function fetchBookmarks({ query = '', page = 0, perPage = 10, token }) {
  if (!token) {
    throw new Error('Please set your Raindrop API token in settings first.');
  }

  // Always exclude the 'xxx' tag from queries
  const trimmed = (query || '').trim();
  let fullSearch = trimmed;
  if (!fullSearch.includes('-#xxx')) {
    fullSearch = fullSearch ? `${fullSearch} -#xxx` : '-#xxx';
  }

  let path = `/raindrops/0?perpage=${perPage}&page=${page}&sort=-created`;
  if (fullSearch) {
    path += `&search=${encodeURIComponent(fullSearch)}`;
  }

  return apiRequest(path, { method: 'GET', token });
}

export async function deleteBookmark({ id, token }) {
  return apiRequest(`/raindrop/${id}`, {
    method: 'DELETE',
    token,
  });
}

export async function deleteBookmarks({ ids, token }) {
  return apiRequest('/raindrops/0', {
    method: 'DELETE',
    token,
    body: { ids },
  });
}

export async function updateBookmark({ id, data, token }) {
  return apiRequest(`/raindrop/${id}`, {
    method: 'PUT',
    token,
    body: data,
  });
}

export async function updateBookmarkTags({ id, tags, token }) {
  return updateBookmark({ id, data: { tags }, token });
}

export async function updateBookmarkNote({ id, note, token }) {
  return updateBookmark({ id, data: { note }, token });
}

export async function bulkAddTags({ ids, tags, token }) {
  return apiRequest('/raindrops/0', {
    method: 'PUT',
    token,
    body: { ids, tags },
  });
}

export function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffSeconds = Math.floor((now - date) / 1000);

  if (diffSeconds < 60) return 'just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
