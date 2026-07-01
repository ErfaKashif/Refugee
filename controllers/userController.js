//userController.js                                                                                                                                                                     const bcrypt = require("bcrypt");
const db = require("../config/db");
const oracledb = require("oracledb");
const bcrypt = require ('bcrypt');
const closeConn = async (conn) => {
    if (conn) {
        try {
            await conn.close();
        } catch (e) {
            console.error("Connection close error:", e);
        }
    }
};
const registerUser = async (req, res) => {
  let conn;

  try {
    conn = await db.getConnection(); // ✅ correct usage

    const {
      username,
      email,
      password,
      role,
      doctor_id,
      volunteer_id,
      coordinator_id
    } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    await conn.execute(
      `INSERT INTO USERS 
      (USERNAME, EMAIL, PASSWORD, ROLE, DOCTOR_ID, VOLUNTEER_ID, COORDINATOR_ID)
      VALUES (:1, :2, :3, :4, :5, :6, :7)`,
      [
        username,
        email,
        hashedPassword,
        role,
        doctor_id || null,
        volunteer_id || null,
        coordinator_id || null
      ],
      { autoCommit: true }
    );

    res.status(201).json({ message: "User registered successfully" });

  } catch (error) {
    res.status(500).json({ error: error.message });

  } finally {
    if (conn) {
      try {
        await conn.close();
      } catch (e) {
        console.error("Connection close error:", e);
      }
    }
  }
};

// controller/userController.js   (excerpt you already have)
const loginUser = async (req, res) => {
   // -------------
   // 1️⃣  Figure out *who* we are
   // -------------
   const { userCategory } = req.body;   // **NEW** – may be undefined → treat as SYSTEM
   const isDonor = userCategory === 'DONOR';

   // 2️⃣  Pull the right fields out of the payload
   //    • For donors we receive {loginType:'username', identifier:<email>, password}
   //    • For system users we receive the same shape plus a ‘role’
   const { loginType, identifier, password, role } = req.body;

   // 3️⃣  Build the query exactly as you already had
   let query, params;
   if (loginType === 'id') {
       query  = `SELECT * FROM USERS WHERE USER_ID = :1`;
       params = [identifier];
   } else {                     // username (or email for donors)
       query  = `SELECT * FROM USERS WHERE USERNAME = :1`;
       params = [identifier];
   }

   // 4️⃣  Execute & verify password (your original code)
   // ---------------------------------------------------------
   // (no changes needed – you already return 401 on failure,
   //  200 + user object on success)
   // ---------------------------------------------------------

   // 5️⃣  After a successful login we simply return the
   //     same JSON you already send, the **client** decides where
   //     to go (see the fetch‑handler in the HTML).
   // ---------------------------------------------------------
   // The only thing we add is `userCategory` so the client can
   // read it if it ever needs it (but the UI already knows).
   // ---------------------------------------------------------
};


module.exports = { registerUser, loginUser };