require('dotenv').config();
const bcrypt = require('bcryptjs');
const fs = require('node:fs');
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
      if (key === '\u0003') return finish(new Error('Password reset cancelled.'));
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
  let username;
  let password;
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    const [usernameLine, passwordLine] = fs.readFileSync(0, 'utf8').split(/\r?\n/);
    username = (usernameLine || '').trim();
    password = passwordLine || '';
  } else {
    const rl = readline.createInterface({ input, output });
    username = (await rl.question('Admin username: ')).trim();
    rl.close();
    password = await readSecret('New admin password (minimum 12 characters): ');
  }

  if (!username || password.length < 12) {
    throw new Error('Username is required and password must contain at least 12 characters.');
  }
  if (!process.env.DB_NAME || !process.env.DB_USER || !process.env.DB_HOST) {
    throw new Error('Configure database settings in backend/.env before resetting an admin password.');
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
  });
  try {
    const [admins] = await connection.execute(
      `SELECT credential_id FROM sys_credential
       WHERE login_username = ? AND user_level_type = 'ADMIN_UPTD_PPA' LIMIT 1`,
      [username],
    );
    if (!admins.length) {
      throw new Error('Admin account not found; no password was changed.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await connection.execute(
      `UPDATE sys_credential SET hashed_secret_key = ?
       WHERE credential_id = ? AND user_level_type = 'ADMIN_UPTD_PPA'`,
      [passwordHash, admins[0].credential_id],
    );
    console.log(`Password for admin "${username}" updated.`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(`Admin password reset failed: ${error.message}`);
  process.exitCode = 1;
});
