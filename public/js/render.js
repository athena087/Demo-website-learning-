// Turns data into page elements (the DOM part). Nothing here talks to the server.
//
// SECURITY: user-written text is always added with textContent, never innerHTML.
// innerHTML would run any HTML inside a review, letting one visitor attack
// another. That attack is called cross-site scripting (XSS).

const byId = (id) => document.getElementById(id);

// Small helper: create an element and set its text in one step.
function create(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

export function showMessage(text, isError = false) {
  byId('message').textContent = text;
  byId('message').classList.toggle('error', isError);
}

export function renderBookList(books, selectedId) {
  const items = books.map((book) => {
    const button = create('button', book.title);
    button.type = 'button';
    button.dataset.bookId = book.id; // becomes data-book-id="..." in the HTML
    button.append(create('small', book.author));

    const item = create('li');
    item.append(button);
    return item;
  });
  if (items.length === 0) items.push(create('li', 'No books found.'));

  byId('book-list').replaceChildren(...items); // swap the old items for the new ones
  highlightBook(selectedId);
}

export function highlightBook(selectedId) {
  for (const button of byId('book-list').querySelectorAll('button')) {
    button.setAttribute('aria-current', Number(button.dataset.bookId) === selectedId);
  }
}

export function renderBook(book) {
  byId('no-book').hidden = true;
  byId('book-detail').hidden = false;
  byId('detail-title').textContent = book.title;
  byId('detail-info').textContent = `${book.author}, ${book.year}`;

  const items = book.reviews.map(createReviewItem);
  if (items.length === 0) items.push(create('li', 'No reviews yet. Write the first one below.'));
  byId('review-list').replaceChildren(...items);
}

function createReviewItem(review) {
  const stars = create('span', '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating), 'stars');
  stars.setAttribute('role', 'img');
  stars.setAttribute('aria-label', `${review.rating} out of 5`);

  const heading = create('p');
  heading.append(create('strong', review.reviewer), ' ', stars);

  const deleteButton = create('button', 'Delete', 'quiet');
  deleteButton.type = 'button';
  deleteButton.dataset.reviewId = review.id;
  deleteButton.setAttribute('aria-label', `Delete review by ${review.reviewer}`);

  const item = create('li');
  item.append(heading, create('p', review.text), deleteButton);
  return item;
}
