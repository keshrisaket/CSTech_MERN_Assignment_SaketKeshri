const API_BASE = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api';

export async function apiFetch(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 10000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      ...options,
      signal: controller.signal,
    });
    if (!res.ok) {
      let message = 'Request failed';
      try {
        const data = await res.json();
        message = data.message || message;
      } catch (e) {}
      throw new Error(message);
    }
    const data = await res.json();
    // Unwrap backend variants if wrapped under responseBody
    if (data && typeof data === 'object' && data.responseBody) return data.responseBody;
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Network timeout. Check server availability.');
    }
    if (err instanceof TypeError) {
      throw new Error('Network error. Ensure API server is running and CORS allows this origin.');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}


