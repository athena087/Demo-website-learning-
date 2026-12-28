// Routes for /api/reviews. New reviews are created through their book,
// with POST /api/books/:id/reviews (see books.js).

const express = require('express');

function createReviewsRouter(store) {
  const router = express.Router();

  // GET /api/reviews -> every review
  router.get('/', (req, res) => {
    res.json(store.listReviews().map(({ id, bookId, reviewer }) => ({ id, bookId, reviewer })));
  });

  // GET /api/reviews/3 -> one review with the book it belongs to
  router.get('/:id', (req, res) => {
    const review = store.getReview(Number(req.params.id));
    if (!review) return res.status(404).json({ error: 'Review not found' });
    res.json({ ...review, book: store.getBook(review.bookId) });
  });

  // DELETE /api/reviews/3
  router.delete('/:id', (req, res) => {
    if (!store.deleteReview(Number(req.params.id))) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.status(204).end(); // 204 = success, with nothing to send back
  });

  return router;
}

module.exports = createReviewsRouter;
