# Book reviews: a demo dynamic website

A small site for learning how a browser and a server work together.
Stack: HTML, CSS, JavaScript (DOM), AJAX with `fetch`, Node.js, Express, REST and JSON.

**New here? Read [TUTORIAL.md](TUTORIAL.md).**

## Run it

Needs Node.js 20 or newer.

```
npm install     # download the packages (first time only)
npm start       # then open http://localhost:3000
npm run dev     # like start, but restarts when a server file changes
npm test        # run the API tests
```

Press Ctrl+C to stop the server. Data is saved in `data/library.json`. To go back
to the example data, stop the server, delete that file and start again.

## API

Request and response bodies are JSON. Errors look like `{ "error": "Book not found" }`.

| Method and path | Does | Success | Errors |
|---|---|---|---|
| `GET /api/books?search=text` | List books; `search` is optional | 200 | |
| `GET /api/books/:id` | One book with its reviews | 200 | 404 |
| `POST /api/books` | Add a book | 201 | 400 |
| `POST /api/books/:id/reviews` | Add a review to a book | 201 | 400, 404 |
| `GET /api/reviews` | List reviews | 200 | |
| `GET /api/reviews/:id` | One review with its book | 200 | 404 |
| `DELETE /api/reviews/:id` | Delete a review | 204 | 404 |

### Fields to send

| Entity | Field | Type | Rule |
|---|---|---|---|
| Book | `title` | string | Required, up to 200 characters |
| | `author` | string | Required, up to 100 characters |
| | `year` | number | Whole number from 0 to the current year |
| Review | `reviewer` | string | Required, up to 100 characters |
| | `rating` | number | Whole number from 1 to 5 |
| | `text` | string | Required, up to 1000 characters |

### Example

```
curl -i -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Emma","author":"Jane Austen","year":1815}'
```

```
HTTP/1.1 201 Created
Location: /api/books/4
Content-Type: application/json; charset=utf-8

{"id":4,"title":"Emma","author":"Jane Austen","year":1815}
```

## Limits of this demo

There are no user accounts, so anyone who can reach the site can add books and
delete reviews. Saving to one JSON file suits a demo; a real site would use a database.
