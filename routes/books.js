// Routes for /api/books. Paths here are relative to that address.

const express = require('express');
const { validateBook, validateReview } = require('../validate');

function createBooksRouter(store) {
  const router = express.Router();

  // GET /api/books            -> every book
  // GET /api/books?search=ann -> matching books (a "query parameter")
  router.get('/', (req, res) => {
    // ?search=a&search=b would give an array, so only accept a string.
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    // A list only needs a summary; the full details have their own address.
    res.json(store.listBooks(search).map(({ id, title, author }) => ({ id, title, author })));
  });

  // GET /api/books/2 -> one book with its reviews (":id" is a "route parameter")
  router.get('/:id', (req, res) => {
    const book = store.getBook(Number(req.params.id)); // URL values are always strings
    if (!book) return res.status(404).json({ error: 'Book not found' });
    res.json({ ...book, reviews: store.listReviews(book.id) });
  });

  // POST /api/books -> create a book from the JSON body
  router.post('/', (req, res) => {
    const input = req.body ?? {}; // body is undefined if no JSON was sent
    const problems = validateBook(input);
    if (problems.length > 0) return res.status(400).json({ error: problems.join('; ') });

    const book = store.addBook(input);
    // 201 = Created. Location tells the client where the new resource lives.
    res.status(201).location(`/api/books/${book.id}`).json(book);
  });

  // POST /api/books/2/reviews -> add a review to book 2
  router.post('/:id/reviews', (req, res) => {
    const book = store.getBook(Number(req.params.id));
    if (!book) return res.status(404).json({ error: 'Book not found' });

    const input = req.body ?? {};
    const problems = validateReview(input);
    if (problems.length > 0) return res.status(400).json({ error: problems.join('; ') });

    const review = store.addReview({ ...input, bookId: book.id });
    res.status(201).location(`/api/reviews/${review.id}`).json(review);
  });

  return router;
}

module.exports = createBooksRouter;
