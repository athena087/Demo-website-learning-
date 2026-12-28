# How this website works, step by step

Keep the code open beside this guide. Each step names the file to read.

1. [The big picture](#1-the-big-picture)
2. [Follow one click](#2-follow-one-click)
3. [Set up the project](#3-set-up-the-project)
4. [Store the data](#4-store-the-data)
5. [Build the REST API](#5-build-the-rest-api)
6. [Assemble and start the server](#6-assemble-and-start-the-server)
7. [Write the HTML](#7-write-the-html)
8. [Style it with CSS](#8-style-it-with-css)
9. [Fetch data with AJAX](#9-fetch-data-with-ajax)
10. [Update the page with the DOM](#10-update-the-page-with-the-dom)
11. [Connect events](#11-connect-events)
12. [Test it](#12-test-it)
13. [Common mistakes](#13-common-mistakes)
14. [Exercises](#14-exercises)
15. [Glossary](#15-glossary)

## 1. The big picture

A **static** site sends everyone the same finished files. A **dynamic** site shows
data that can change. Here the HTML file never changes, but JavaScript fills it with
data from the server.

```
 BROWSER (client)                               SERVER (Node.js)

 index.html   structure                         app.js       sorts requests
 style.css    appearance       HTTP request     routes/      answer requests
 main.js      events         ---------------->  validate.js  checks input
 api.js       network        <----------------  data/store.js
 render.js    DOM updates      JSON response         |
                                                library.json (saved data)
```

- **The client** runs on the visitor's computer. They can read and change its code,
  so it can never be trusted.
- **The server** runs on your computer. It holds the data and enforces the rules.
- **HTTP** is how they talk: the client sends a request, the server sends a response.

Both sides are JavaScript, but they have different abilities. Only the browser has
`document`. Only Node can read files. They share nothing except HTTP messages.

## 2. Follow one click

This is the most important section. When you click "Frankenstein":

1. `main.js` hears the click and reads the book's id, `2`, from the button.
2. `main.js` calls `getBook(2)` in `api.js`.
3. `api.js` sends `GET /api/books/2` using `fetch`.
4. `app.js` passes the request to `routes/books.js`.
5. The route asks `store.js` for book 2 and its reviews.
6. The route replies with status `200` and JSON.
7. `api.js` turns the JSON text back into an object.
8. `render.js` puts the object's values on the page.

The page never reloads. Every feature here is a variation on these eight steps.

**See it yourself:** run `npm start`, open the page, open the developer tools
(F12, or Cmd+Option+I on a Mac), choose **Network**, and click a book.

## 3. Set up the project

*Read: `package.json`*

```
npm init -y                       # create package.json
npm install express               # needed to run the site
npm install -D jest supertest     # needed only for development
```

- **npm** downloads packages (other people's code) into `node_modules`.
- **`package.json`** records what you need. **`package-lock.json`** records the exact
  versions, so everyone gets the same ones.
- **`scripts`** are shortcuts: `npm start` runs `node server.js`.

Never share `node_modules`. Anyone can recreate it with `npm install`.

## 4. Store the data

*Read: `data/seed.json`, then `data/store.js`*

Start with the data, because everything else depends on its shape. This site has two
**entities**: books and reviews. One book has many reviews, so each review stores the
id of its book:

```json
{ "id": 3, "bookId": 2, "reviewer": "Alex", "rating": 5, "text": "..." }
```

**JSON** is a text format for data. It looks like JavaScript, but it is only text, so
you must convert it:

| Function | Converts |
|---|---|
| `JSON.parse(text)` | JSON text to a JavaScript value |
| `JSON.stringify(value)` | JavaScript value to JSON text |

`store.js` is the only file that knows data lives in a file. Hiding that detail is
called **abstraction**: you could switch to a database without rewriting the routes.

## 5. Build the REST API

*Read: `routes/books.js`, `routes/reviews.js`, `validate.js`*

An **API** is a set of requests that a program accepts. **REST** is a popular style for
designing one: addresses name *things*, and HTTP methods say what to *do* to them.

| Instead of | REST uses |
|---|---|
| `/getBook?id=2` | `GET /api/books/2` |
| `/createBook` | `POST /api/books` |
| `/removeReview?id=3` | `DELETE /api/reviews/3` |

A route in Express joins a method and a path to a function:

```js
router.get('/:id', (req, res) => {
  const book = store.getBook(Number(req.params.id));
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json({ ...book, reviews: store.listReviews(book.id) });
});
```

`req` is the incoming request and `res` is your response. Data reaches you in three ways:

| Where | Example | Used for |
|---|---|---|
| `req.params` | `/api/books/2` | Which item |
| `req.query` | `/api/books?search=mary` | Filtering a list |
| `req.body` | JSON sent with a POST | New data |

**Status codes** say what happened:

| Code | Meaning | Here |
|---|---|---|
| 200 | OK | Data returned |
| 201 | Created | Book or review added |
| 204 | No content | Review deleted |
| 400 | Bad request | Invalid input |
| 404 | Not found | No such book |
| 500 | Server error | A bug or fault on our side |

Codes from 400 to 499 mean the client made a mistake; 500 and above mean the server did.
You may also meet 401 (not logged in) and 403 (logged in, but not allowed).

**Always validate on the server.** The checks in an HTML form help honest users, but
anyone can skip the form and send a request directly.

## 6. Assemble and start the server

*Read: `app.js`, then `server.js`*

**Middleware** is a function that handles a request on its way through the app. Express
works from top to bottom, so order matters:

1. `express.json()` reads JSON bodies into `req.body`.
2. `express.static('public')` sends the HTML, CSS and browser JavaScript.
3. The routers answer `/api/...` requests.
4. The 404 handler catches whatever is left.
5. The error handler catches anything that went wrong.

If the 404 handler came first, every request would get a 404.

Only files in `public` are sent to browsers. Your server code and data stay private.

`server.js` is separate because it opens a **port**, a numbered door that programs use
to receive network traffic. Tests import `app.js` alone, so they need no port.

## 7. Write the HTML

*Read: `public/index.html`*

HTML describes structure and meaning. Three things to notice:

- `<ul id="book-list"></ul>` is empty. JavaScript finds it by its `id` and fills it.
- Each input's `name` becomes a property in the data we send.
- Every input has a `<label>`, and clickable things are real `<button>`s. This makes the
  page work with keyboards and screen readers (**accessibility**).

## 8. Style it with CSS

*Read: `public/css/style.css`*

- **Custom properties** such as `--accent` keep each colour in one place.
- **Grid** arranges the two sections.
- **Mobile first** means the basic styles suit a phone, and a **media query** adds a
  second column on wider screens. Adapting to screen size is **responsive design**.

```css
@media (min-width: 45rem) {
  main { grid-template-columns: 20rem 1fr; }
}
```

Try it: make your browser window narrower and watch the columns stack.

## 9. Fetch data with AJAX

*Read: `public/js/api.js`*

**AJAX** means requesting data in the background without reloading the page. The name
stands for "Asynchronous JavaScript and XML", but today people use JSON and `fetch`.

```js
const response = await fetch('/api/books/2');
const book = await response.json();
```

Network requests take time. JavaScript does not stop and wait, because that would freeze
the page. Instead, `fetch` immediately returns a **Promise**, which stands for a result
that will arrive later. `await` pauses *this function* until it does, while the rest of
the page keeps working. You can only use `await` inside an `async` function or at the
top level of a module.

There are two kinds of failure, and you must handle both:

| Failure | What `fetch` does | What we do |
|---|---|---|
| No reply (server is down) | Throws an error | Catch it, and retry every 3 seconds |
| Reply is 400, 404 or 500 | **Does not throw** | Check `response.ok` and throw ourselves |

## 10. Update the page with the DOM

*Read: `public/js/render.js`*

The **DOM** (Document Object Model) is the browser's live copy of the page, made of
JavaScript objects. Change an object and the screen changes.

| Code | Does |
|---|---|
| `document.getElementById('book-list')` | Finds an element |
| `document.createElement('li')` | Makes a new one |
| `element.textContent = 'Hello'` | Sets its text |
| `list.replaceChildren(...items)` | Swaps its contents |

**Use `textContent` for users' text, not `innerHTML`.** `innerHTML` treats text as code.
A review containing `<img src=x onerror="...">` would run its script in every visitor's
browser. This is **cross-site scripting (XSS)**. Try posting one here: it appears as
harmless text.

## 11. Connect events

*Read: `public/js/main.js`*

An **event** is something that happens, such as a click. You register a function to run
when it does:

```js
form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the browser reloading the page
});
```

Patterns worth learning from this file:

- **State:** `selectedId` remembers which book is open.
- **Event delegation:** book buttons are replaced whenever the list updates, so one
  listener on their parent handles them all.
- **Debouncing:** search waits for a pause in typing, not a request for every letter.
- **Ignoring old replies:** a slow reply may arrive after a newer one. We check that it
  still matches what the user wants before showing it.
- **One place for errors:** every action goes through `run()`.

## 12. Test it

*Read: `test/app.test.js`*

**Jest** runs the tests. **Supertest** sends requests to the app.

```js
const res = await request(app).get('/api/books/999');
expect(res.status).toBe(404);
```

Test failures as well as successes: missing items, invalid input, broken JSON. Each test
uses its own temporary file, so tests never affect each other or your data.

`npm test` also reports **coverage**, the share of your code that the tests ran. High
coverage shows the code ran, not that it is correct. These tests cover the server only;
check the page by using it.

## 13. Common mistakes

| Symptom | Likely cause |
|---|---|
| `req.body` is undefined | No `express.json()`, or no `Content-Type: application/json` header |
| Page reloads when you submit a form | Missing `event.preventDefault()` |
| You see `[object Promise]` | Missing `await` |
| An id never matches | URL and form values are strings: `'2' !== 2`. Use `Number()` |
| Errors are silently ignored | `response.ok` is not checked |
| `Cannot set headers after they are sent` | Missing `return` after sending an error response |
| `EADDRINUSE` | The port is taken. Stop the other server, or run `PORT=4000 npm start` |
| Server changes do nothing | Restart it, or use `npm run dev` |
| `import` fails in a server file | The server uses `require`; the browser files use `import` |

That last row is because JavaScript has two module systems: **CommonJS** (`require`), the
older Node style, and **ES modules** (`import`), the only one browsers support.

## 14. Exercises

Easiest first. Try each before looking anything up.

1. Change the site's accent colour with one edit.
2. Show the number of reviews beside the "Reviews" heading.
3. Add a `genre` field to books. Which files need to change, and why?
4. Show each book's average rating. Should the client or the server calculate it?
5. Add `DELETE /api/books/:id`, with tests. What should happen to the book's reviews?
6. Add `PUT /api/reviews/:id` and an edit form.

## 15. Glossary

| Term | Meaning |
|---|---|
| API | A set of requests one program accepts from another |
| Asynchronous | Finishing later, without blocking other work |
| CRUD | Create, Read, Update, Delete: POST, GET, PUT/PATCH, DELETE |
| Dependency injection | Passing a function what it needs, as in `createApp(store)` |
| Endpoint | One method and path, such as `GET /api/books` |
| Frontend / backend | The code in the browser / the code on the server |
| Header | Extra information on a request or response, such as `Content-Type` |
| Idempotent | Repeating it has the same effect as doing it once. GET and DELETE are; POST is not |
| localhost | Your own computer |
| Resource | A thing the API offers, such as a book |
| Router | Express's way of grouping related routes |
| Single-page app | A site that updates one page instead of loading new ones |
| Stateless | Each request contains everything needed to answer it |
