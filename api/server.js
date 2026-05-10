require('dotenv').config();
console.log("Current Working Directory:", process.cwd());
console.log("Loading .env from:", require('path').resolve(process.cwd(), '.env'));
const app = require('./index');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
