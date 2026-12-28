// API tests. Supertest sends requests to the app without opening a real port.
// Each test follows the same pattern: send a request, then check the response.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const request = require('supertest');
const createApp = require('../app');
const createStore = require('../data/store');

let app;
let folder;
let file;

// Every test gets a fresh app and a temporary data file, so tests cannot affect
// each other or your real data.
beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'book-demo-'));
  file = path.join(folder, 'library.json');
  app = createApp(createStore(file));
});

afterEach(() => {
  fs.rmSync(folder, { recursive: true });
});

const newBook = { title: 'Emma', author: 'Jane Austen', year: 1815 };
const newReview = { reviewer: 'Kim', rating: 4, text: 'Witty.' };

describe('GET /api/books', () => {
  test('lists book summaries as JSON', async () => {
    const res = await request(app).get('/api/books');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toHaveLength(3);
    expect(res.body[0]).toEqual({ id: 1, title: 'The Hobbit', author: 'J.R.R. Tolkien' });
  });

  test('searches title and author, ignoring case', async () => {
    const byTitle = await request(app).get('/api/books?search=HOBBIT');
    const byAuthor = await request(app).get('/api/books?search=shelley');
    expect(byTitle.body.map((book) => book.id)).toEqual([1]);
    expect(byAuthor.body.map((book) => book.id)).toEqual([2]);
  });

  test('returns an empty list when nothing matches', async () => {
    const res = await request(app).get('/api/books?search=zzz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /api/books/:id', () => {
  test('includes the related reviews', async () => {
    const res = await request(app).get('/api/books/1');
    expect(res.status).toBe(200);
    expect(res.body.year).toBe(1937);
    expect(res.body.reviews.map((review) => review.reviewer)).toEqual(['Sam', 'Priya']);
  });

  test.each(['999', 'abc'])('returns 404 for id %s', async (id) => {
    const res = await request(app).get(`/api/books/${id}`);
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
  });
});

describe('POST /api/books', () => {
  test('creates a book and saves it to the file', async () => {
    const res = await request(app).post('/api/books').send(newBook);
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe('/api/books/4');
    expect(res.body).toEqual({ id: 4, ...newBook });

    // A new store reading the same file is like restarting the server.
    expect(createStore(file).getBook(4)).toEqual({ id: 4, ...newBook });
  });

  test.each([
    ['blank title', { ...newBook, title: '  ' }],
    ['missing author', { ...newBook, author: undefined }],
    ['year sent as text', { ...newBook, year: '1815' }],
    ['year in the future', { ...newBook, year: 9999 }],
  ])('rejects a %s with 400', async (name, body) => {
    const res = await request(app).post('/api/books').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  test('rejects a missing body and broken JSON with 400', async () => {
    const missing = await request(app).post('/api/books');
    const broken = await request(app).post('/api/books')
      .set('Content-Type', 'application/json').send('{"title":');
    expect(missing.status).toBe(400);
    expect(broken.status).toBe(400);
    expect(broken.headers['content-type']).toMatch(/application\/json/);
  });
});

describe('reviews', () => {
  test('lists reviews', async () => {
    const res = await request(app).get('/api/reviews');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
  });

  test('gets one review with its book', async () => {
    const res = await request(app).get('/api/reviews/3');
    expect(res.status).toBe(200);
    expect(res.body.book.title).toBe('Frankenstein');
  });

  test('adds a review to a book', async () => {
    const res = await request(app).post('/api/books/2/reviews').send(newReview);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 5, bookId: 2, ...newReview });

    const book = await request(app).get('/api/books/2');
    expect(book.body.reviews).toHaveLength(2);
  });

  test('rejects an invalid review with 400', async () => {
    const res = await request(app).post('/api/books/2/reviews')
      .send({ reviewer: '', rating: 6, text: '' });
    expect(res.status).toBe(400);
  });

  test('cannot review a book that does not exist', async () => {
    const res = await request(app).post('/api/books/999/reviews').send(newReview);
    expect(res.status).toBe(404);
  });

  test('deletes a review once, then returns 404', async () => {
    expect((await request(app).delete('/api/reviews/1')).status).toBe(204);
    expect((await request(app).delete('/api/reviews/1')).status).toBe(404);
    expect((await request(app).get('/api/reviews/1')).status).toBe(404);
  });
});

describe('everything else', () => {
  test('serves the web page', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
  });

  test('unknown addresses return a JSON 404', async () => {
    const res = await request(app).get('/api/nonsense');
    expect(res.status).toBe(404);
    expect(res.body.error).toContain('/api/nonsense');
  });

  test('unexpected errors return 500 without leaking details', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const brokenStore = { listBooks() { throw new Error('secret detail'); } };
    const res = await request(createApp(brokenStore)).get('/api/books');
    log.mockRestore();
    expect(res.status).toBe(500);
    expect(res.text).not.toContain('secret detail');
  });
});
