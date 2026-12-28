// The data layer: the only file that knows how data is saved.
// To move to a real database, you would rewrite this file and little else.
  
const fs = require('node:fs');    //loads the file system module, which allows reading and writing files
const path = require('node:path'); //loads the path module, which provides utilities for working with file and directory paths

const SEED_FILE = path.join(__dirname, 'seed.json');

function createStore(filePath) {
  // On the first run there is no saved file, so begin with the example data.
  const startFile = fs.existsSync(filePath) ? filePath : SEED_FILE;
  // JSON.parse: JSON text -> JavaScript object. JSON.stringify does the reverse.
  const data = JSON.parse(fs.readFileSync(startFile, 'utf8'));

  function save() {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }

  return {
    listBooks(search = '') {
      const term = search.toLowerCase();
      return data.books.filter((book) =>
        book.title.toLowerCase().includes(term) || book.author.toLowerCase().includes(term));
    },

    getBook(id) {
      return data.books.find((book) => book.id === id);
    },

    addBook({ title, author, year }) {
      const book = { id: data.nextBookId++, title: title.trim(), author: author.trim(), year };
      data.books.push(book);
      save();
      return book;
    },

    // A review stores its book's id. This is how the two entities are related
    // (in a database, bookId would be called a "foreign key").
    listReviews(bookId) {
      return data.reviews.filter((review) => bookId === undefined || review.bookId === bookId);
    },

    getReview(id) {
      return data.reviews.find((review) => review.id === id);
    },

    addReview({ bookId, reviewer, rating, text }) {
      const review = {
        id: data.nextReviewId++, bookId, reviewer: reviewer.trim(), rating, text: text.trim(),
      };
      data.reviews.push(review);
      save();
      return review;
    },

    // Returns true if a review was deleted, false if the id did not exist.
    deleteReview(id) {
      const index = data.reviews.findIndex((review) => review.id === id);
      if (index === -1) return false;
      data.reviews.splice(index, 1);
      save();
      return true;
    },
  };
}

module.exports = createStore;
