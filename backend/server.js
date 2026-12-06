require('dotenv').config();
const app = require('./app');

const port = Number(process.env.PORT || 4000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET harus diatur dengan minimal 32 karakter di backend/.env.');
}

app.listen(port, () => {
  console.log(`INANG SAFE API listening at http://localhost:${port}`);
});
