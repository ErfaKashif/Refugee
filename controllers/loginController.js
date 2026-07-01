// controllers/loginController.js
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const closeConn = async (conn) => {
  if (conn) {
    try {
      await conn.close();
    } catch (e) {
      console.error('Connection close error:', e);
    }
  }
};

const login = async (req, res) => {
  let conn;

  // ✅ Accept 'identifier' from frontend (username OR numeric ID)
  const { identifier, password } = req.body;

  console.log('=== LOGIN ATTEMPT ===');
  console.log('identifier:', identifier);
  console.log('password provided:', password ? 'YES' : 'NO');
  console.log('body received:', req.body);

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Username/ID and password are required' });
  }

  try {
    conn = await getConnection();

    // ✅ Check if identifier is numeric (login by ID) or string (login by username)
    const isNumericId = /^\d+$/.test(String(identifier).trim());

    let userResult;

    if (isNumericId) {
      console.log('Querying by USER_ID:', identifier);
      userResult = await conn.execute(
        `SELECT USER_ID, USERNAME, PASSWORD, ROLE,
                COORDINATOR_ID, DOCTOR_ID, VOLUNTEER_ID, EMAIL
         FROM USERS
         WHERE USER_ID = :id`,
        { id: Number(identifier) },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
    } else {
      console.log('Querying by USERNAME:', identifier);
      userResult = await conn.execute(
        `SELECT USER_ID, USERNAME, PASSWORD, ROLE,
                COORDINATOR_ID, DOCTOR_ID, VOLUNTEER_ID, EMAIL
         FROM USERS
         WHERE LOWER(USERNAME) = LOWER(:username)`,
        { username: identifier.trim() },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
    }

    if (userResult.rows.length === 0) {
      console.log('❌ No user found for identifier:', identifier);
      return res.status(401).json({ error: 'Invalid username/ID or password' });
    }

    const user = userResult.rows[0];

    console.log('✅ User found:', user.USERNAME, '| Role:', user.ROLE);
    console.log('DB password (first 10):', user.PASSWORD?.substring(0, 10));

    // ✅ Verify password with bcrypt
    const passwordMatch = await bcrypt.compare(password, user.PASSWORD);

    console.log('Password match:', passwordMatch);

    if (!passwordMatch) {
      console.log('❌ Password mismatch');
      return res.status(401).json({ error: 'Invalid username/ID or password' });
    }

    // Build token payload
    let tokenPayload = {
      userId:   user.USER_ID,
      username: user.USERNAME,
      email:    user.EMAIL,
      role:     user.ROLE,
    };

    // Role-specific data
    // Role-specific data
if (user.ROLE?.toLowerCase() === 'coordinator') {
  if (!user.COORDINATOR_ID) {
    return res.status(403).json({
      error: 'No coordinator profile linked to this account'
    });
  }

  const shelterResult = await conn.execute(
    `SELECT SHELTER_ID, SHELTER_NAME
     FROM SHELTER
     WHERE COORDINATOR_ID = :coordId`,
    { coordId: user.COORDINATOR_ID },
    { outFormat: oracledb.OUT_FORMAT_OBJECT }
  );

  const shelter = shelterResult.rows[0] ?? null;
  tokenPayload.coordinatorId = user.COORDINATOR_ID;
  tokenPayload.shelterId     = shelter ? shelter.SHELTER_ID   : null;
  tokenPayload.shelterName   = shelter ? shelter.SHELTER_NAME : null;
}

if (user.ROLE?.toLowerCase() === 'doctor') {
  if (!user.DOCTOR_ID) {
    return res.status(403).json({
      error: 'No doctor profile linked to this account'
    });
  }
  tokenPayload.doctorId = user.DOCTOR_ID;
}

if (user.ROLE?.toLowerCase() === 'volunteer') {
  if (!user.VOLUNTEER_ID) {
    return res.status(403).json({
      error: 'No volunteer profile linked to this account'
    });
  }
  tokenPayload.volunteerId = user.VOLUNTEER_ID;
}


if (user.ROLE?.toLowerCase() === 'admin') {
  tokenPayload.isAdmin = true;
}
    // Sign JWT
    const token = jwt.sign(
      tokenPayload,
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    console.log('✅ Login successful:', user.USERNAME);

    return res.json({
  message: 'Login successful',
  token,
  user: {
    userId:        user.USER_ID,
    username:      user.USERNAME,
    email:         user.EMAIL,
    role:          user.ROLE?.toLowerCase(),
    coordinatorId: tokenPayload.coordinatorId ?? null,
    shelterId:     tokenPayload.shelterId     ?? null,
    shelterName:   tokenPayload.shelterName   ?? null,
    doctorId:      tokenPayload.doctorId      ?? null,
    volunteerId:   tokenPayload.volunteerId   ?? null,
    isAdmin:       tokenPayload.isAdmin       ?? false,
  }
});

  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

module.exports = { login };