// Starts the page and connects events to actions. The usual cycle is:
//   event -> call the API -> render the result

import * as api from './api.js';
import { highlightBook, renderBook, renderBookList, showMessage } from './render.js';

const RETRY_DELAY = 3000; // milliseconds

const searchInput = document.getElementById('search');
const bookList = document.getElementById('book-list');
const bookForm = document.getElementById('book-form');
const reviewList = document.getElementById('review-list');
const reviewForm = document.getElementById('review-form');

// "State": what the page needs to remember between events.
let selectedId = null;
let retryTimer = null;

// ---------- Loading data ----------

async function loadBooks() {
  const search = searchInput.value;
  const books = await api.getBooks(search);
  // Replies can arrive out of order. Ignore this one if the user has typed since.
  if (search === searchInput.value) renderBookList(books, selectedId);
}

async function loadSelectedBook() {
  const id = selectedId;
  if (id === null) return;
  const book = await api.getBook(id);
  if (id === selectedId) renderBook(book); // ignore it if another book was chosen
}

async function selectBook(id) {
  selectedId = id;
  highlightBook(id);
  await loadSelectedBook();
  // Moves keyboard users, and phone users scrolling one column, to the details.
  if (id === selectedId) document.getElementById('detail-title').focus();
}

// ---------- Error handling ----------

// Every action runs through here, so errors are handled in a single place.
async function run(action) {
  try {
    showMessage('');
    await action();
  } catch (error) {
    showMessage(error.message, true);
    if (error instanceof api.ConnectionError) retryLater();
  }
}

// While the server is down, keep trying to reload until it returns.
// Only loading is retried: repeating a POST could create the same item twice.
function retryLater() {
  clearTimeout(retryTimer); // never have two retries waiting at once
  retryTimer = setTimeout(async () => {
    try {
      await loadBooks();
      await loadSelectedBook();
      showMessage('Connected to the server again.');
    } catch (error) {
      showMessage(error.message, true);
      if (error instanceof api.ConnectionError) retryLater();
    }
  }, RETRY_DELAY);
}

// ---------- Events ----------

// Debouncing: wait for a pause in typing rather than sending a request per key.
let searchTimer = null;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => run(loadBooks), 250);
});

// Event delegation: one listener on the list handles every button inside it,
// including buttons that are created later.
bookList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-book-id]');
  if (button) run(() => selectBook(Number(button.dataset.bookId)));
});

reviewList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-review-id]');
  if (!button) return;
  run(async () => {
    await api.deleteReview(button.dataset.reviewId);
    await loadSelectedBook();
    showMessage('Review deleted.');
  });
});

// Shared by both forms: read the fields, save them, then clear the form.
function handleSubmit(form, save) {
  form.addEventListener('submit', (event) => {
    event.preventDefault(); // stop the browser's default full page reload
    const fields = Object.fromEntries(new FormData(form)); // { title: '...', ... }
    const button = form.querySelector('button[type="submit"]');

    run(async () => {
      button.disabled = true; // prevents a double click from saving twice
      try {
        await save(fields);
      } finally {
        button.disabled = false; // runs whether or not saving worked
      }
    });
  });
}

handleSubmit(bookForm, async (fields) => {
  // Form values are always strings, but the API expects year to be a number.
  const book = await api.addBook({ ...fields, year: Number(fields.year) });
  bookForm.reset(); // only reached on success, so a failure keeps what was typed
  searchInput.value = ''; // make sure the new book is visible in the list
  await loadBooks();
  await selectBook(book.id);
  showMessage(`Added “${book.title}”.`);
});

handleSubmit(reviewForm, async (fields) => {
  await api.addReview(selectedId, { ...fields, rating: Number(fields.rating) });
  reviewForm.reset();
  await loadSelectedBook();
  showMessage('Review posted.');
});

// ---------- Start ----------

run(loadBooks);
