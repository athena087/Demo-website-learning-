// Entry point: `npm start` runs this file.
// It only starts the server. The app itself is built in app.js, so the tests
// can use the app without opening a real port.

const path = require('node:path');
const createApp = require('./app');
const createStore = require('./data/store');

const PORT = process.env.PORT || 3000;

const store = createStore(path.join(__dirname, 'data', 'library.json'));
const app = createApp(store);

app.listen(PORT, (error) => {
  if (error) throw error; // e.g. the port is already in use
  console.log(`Server running at http://localhost:${PORT}`);
});
