// Checks data sent by clients. Each function returns a list of problems;
// an empty list means the data is valid.
//
// The HTML form checks input too, but only to help the user. Anyone can send a
// request without using our page, so the server must always check for itself.

function isFilledString(value, maxLength) {
  return typeof value === 'string' && value.trim() !== '' && value.length <= maxLength;
}

function isIntegerBetween(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function validateBook(book) {
  const problems = [];
  const thisYear = new Date().getFullYear();
  if (!isFilledString(book.title, 200)) problems.push('title is required (max 200 characters)');
  if (!isFilledString(book.author, 100)) problems.push('author is required (max 100 characters)');
  if (!isIntegerBetween(book.year, 0, thisYear)) {
    problems.push(`year must be a whole number from 0 to ${thisYear}`);
  }
  return problems;
}

function validateReview(review) {
  const problems = [];
  if (!isFilledString(review.reviewer, 100)) problems.push('reviewer is required (max 100 characters)');
  if (!isIntegerBetween(review.rating, 1, 5)) problems.push('rating must be a whole number from 1 to 5');
  if (!isFilledString(review.text, 1000)) problems.push('text is required (max 1000 characters)');
  return problems;
}

module.exports = { validateBook, validateReview };
