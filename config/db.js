const oracledb = require('oracledb');
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
require('dotenv').config();

// Switch to Thick mode to support Oracle 11g
try {
  oracledb.initOracleClient({ libDir: 'C:\\oraclexe\\instantclient_23_0' });
  console.log('✅ Thick mode enabled');
} catch (err) {
  console.error('Thick mode init error:', err);
}

async function getConnection() {
  return await oracledb.getConnection({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectString: process.env.DB_CONNECTION
  });
}

module.exports = { getConnection };