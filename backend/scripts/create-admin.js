require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const readline = require('node:readline/promises');
const { stdin: input, stdout: output } = require('node:process');

function readSecret(prompt) {
  output.write(prompt);
  input.setRawMode(true);
  input.resume();
  return new Promise((resolve, reject) => {
    let secret = '';
    const finish = (error) => {
      input.removeListener('data', onData);
      input.setRawMode(false);
      input.pause();
      output.write('\n');
      if (error) reject(error);
      else resolve(secret);
    };
    const onData = (chunk) => {
      const key = chunk.toString('utf8');
      if (key === '\u0003') return finish(new Error('Admin creation cancelled.'));
      if (key === '\r' || key === '\n') return finish();
      if (key === '\u007f' || key === '\b') {
        secret = secret.slice(0, -1);
        return;
      }
      secret += key;
    };
    input.on('data', onData);
  });
}

async function main() {
  const rl = readline.createInterface({ input, output });
  const username = (await rl.question('Admin username: ')).trim();
  const fullName = (await rl.question('Admin display name: ')).trim();
  const phone = (await rl.question('Phone (optional, press Enter to skip): ')).trim();
  let password;
  if (input.isTTY && typeof input.setRawMode === 'function') {
    rl.close();
    password = await readSecret('Admin password (minimum 12 characters): ');
  } else {
    password = await rl.question('Admin password (minimum 12 characters): ');
    rl.close();
  }

  if (!username || !fullName || password.length < 12) {
    throw new Error('Username/name are required and password must contain at least 12 characters.');
  }
  if (!process.env.DB_NAME || !process.env.DB_USER || !process.env.DB_HOST) {
    throw new Error('Configure database settings in backend/.env before creating an admin.');
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
  });
  try {
    const [existing] = await connection.execute(
      'SELECT credential_id FROM sys_credential WHERE user_level_type = ? LIMIT 1',
      ['ADMIN_UPTD_PPA'],
    );
    if (existing.length) {
      throw new Error('An admin account already exists; refusing to create another bootstrap admin.');
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await connection.execute(
      `INSERT INTO sys_credential
        (login_username, hashed_secret_key, user_level_type, account_status, full_name, phone_number)
       VALUES (?, ?, 'ADMIN_UPTD_PPA', 'ACTIVE', ?, ?)`,
      [username, passwordHash, fullName, phone || null],
    );
    console.log(`Admin account "${username}" created.`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(`Admin creation failed: ${error.message}`);
  process.exitCode = 1;
});

