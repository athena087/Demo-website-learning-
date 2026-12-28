// All communication with the server (the AJAX part). Nothing here touches the page.

// Thrown when the server could not be reached at all, so that main.js can tell
// "the server is down" apart from "the server refused this request".
export class ConnectionError extends Error {}

async function request(url, options) {
  let response;
  try {
    // fetch returns a Promise. `await` waits for it without freezing the page.
    response = await fetch(url, options);
  } catch {
    throw new ConnectionError('Cannot reach the server. Retrying…');
  }

  if (response.status === 204) return null; // success, but no body to read

  // If the reply is not JSON, use an empty object rather than crash.
  const data = await response.json().catch(() => ({}));

  // IMPORTANT: fetch does not throw for 400, 404 or 500. We must check for them.
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

function postJson(url, data) {
  return request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, // tells Express how to read the body
    body: JSON.stringify(data),
  });
}

// encodeURIComponent makes characters such as & and ? safe inside a URL.
export const getBooks = (search) => request(`/api/books?search=${encodeURIComponent(search)}`);
export const getBook = (id) => request(`/api/books/${id}`);
export const addBook = (book) => postJson('/api/books', book);
export const addReview = (bookId, review) => postJson(`/api/books/${bookId}/reviews`, review);
export const deleteReview = (id) => request(`/api/reviews/${id}`, { method: 'DELETE' });
