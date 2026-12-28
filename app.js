// Builds the Express app: middleware, then routes, then error handling.
// ORDER MATTERS. Express tries each app.use(...) from top to bottom.

const path = require('node:path');
const express = require('express');
const createBooksRouter = require('./routes/books');
const createReviewsRouter = require('./routes/reviews');

function createApp(store) {
  const app = express();

  // 1. Middleware: runs on requests before they reach a route.
  // Turns a JSON request body into a JavaScript object at req.body.
  app.use(express.json());
  // Sends files from /public, so GET /css/style.css returns public/css/style.css.
  app.use(express.static(path.join(__dirname, 'public')));

  // 2. Routes: the REST API. Each router handles one kind of resource.
  app.use('/api/books', createBooksRouter(store));
  app.use('/api/reviews', createReviewsRouter(store));

  // 3. Nothing above matched, so the address does not exist.
  app.use((req, res) => {
    res.status(404).json({ error: `Nothing found at ${req.method} ${req.path}` });
  });

  // 4. Error handler. Express recognises it by its FOUR parameters, so `next`
  //    must stay even though it is unused. Errors thrown in routes arrive here.
  app.use((err, req, res, next) => {
    // express.json() sets a 4xx status when the client's request was at fault.
    if (err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: 'The request could not be read. Is it valid JSON?' });
    }
    // Log the details for us, but do not reveal them to the client.
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });

  return app;
}

module.exports = createApp;
