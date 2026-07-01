const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const closeConn = async (conn) => {
  if (conn) {
    try { await conn.close(); }
    catch (e) { console.error('Connection close error:', e); }
  }
};

const isValidId = (id) => /^\d+$/.test(String(id));

/* --------------------------------------------------------------- */
/* GET all doctors */
/* --------------------------------------------------------------- */
const getAllDoctors = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();

    const result = await conn.execute(
      `SELECT
         D.DOCTOR_ID,
         D.NAME,
         D.EMAIL,
         D.CONTACT_NO,
         D.SPECIALIZATION,
         D.SALARY,
         D.HOURSPERWEEK,
         D.HIREDATE,
         D.SHELTER_ID,
         S.SHELTER_NAME,
         D.COORDINATOR_ID,
         C.COORDINATOR_NAME
       FROM DOCTOR D
       LEFT JOIN SHELTER S ON D.SHELTER_ID = S.SHELTER_ID
       LEFT JOIN COORDINATOR C ON D.COORDINATOR_ID = C.COORDINATOR_ID
       ORDER BY D.DOCTOR_ID DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows);

  } catch (e) {
    console.error('Error fetching doctors:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

/* --------------------------------------------------------------- */
/* GET doctor by ID */
/* --------------------------------------------------------------- */
const getDoctorById = async (req, res) => {
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid doctor id' });

  let conn;
  try {
    conn = await getConnection();

    const result = await conn.execute(
      `SELECT
         D.DOCTOR_ID,
         D.NAME,
         D.EMAIL,
         D.CONTACT_NO,
         D.SPECIALIZATION,
         D.SALARY,
         D.HOURSPERWEEK,
         D.HIREDATE,
         D.SHELTER_ID,
         S.SHELTER_NAME,
         D.COORDINATOR_ID,
         C.COORDINATOR_NAME
       FROM DOCTOR D
       LEFT JOIN SHELTER S ON D.SHELTER_ID = S.SHELTER_ID
       LEFT JOIN COORDINATOR C ON D.COORDINATOR_ID = C.COORDINATOR_ID
       WHERE D.DOCTOR_ID = :id`,
      { id: Number(id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (!result.rows.length)
      return res.status(404).json({ error: 'Doctor not found' });

    res.json(result.rows[0]);

  } catch (e) {
    console.error('Error fetching doctor by id:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

/* --------------------------------------------------------------- */
/* CREATE doctor */
/* --------------------------------------------------------------- */
const createDoctor = async (req, res) => {
  let {
    name,
    email,
    contact_no,
    specialization,
    salary,
    hoursperweek,
    shelter_id,
    coordinator_id
  } = req.body;

  if (!name) return res.status(400).json({ error: 'Name is required' });

  let conn;
  try {
    conn = await getConnection();

    const result = await conn.execute(
      `INSERT INTO DOCTOR
        (NAME, EMAIL, CONTACT_NO, SPECIALIZATION, SALARY, HOURSPERWEEK, SHELTER_ID, COORDINATOR_ID)
       VALUES
        (:name, :email, :contact_no, :specialization, :salary, :hoursperweek, :shelter_id, :coordinator_id)
       RETURNING DOCTOR_ID INTO :id`,
      {
        name,
        email: email || null,
        contact_no: contact_no || null,
        specialization: specialization || null,
        salary: salary || null,
        hoursperweek: hoursperweek || null,
        shelter_id: shelter_id || null,
        coordinator_id: coordinator_id || null,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    res.status(201).json({
      message: "Doctor added successfully",
      doctor_id: result.outBinds.id[0]
    });

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  } finally {
    await closeConn(conn);
  }
};

/* --------------------------------------------------------------- */
/* UPDATE doctor */
/* --------------------------------------------------------------- */
const updateDoctor = async (req, res) => {
  const id = req.params.id;

  let {
    name,
    email,
    contact_no,
    specialization,
    salary,
    hoursperweek,
    shelter_id,
    coordinator_id
  } = req.body;

  if (!name) return res.status(400).json({ error: "Name is required" });

  let conn;
  try {
    conn = await getConnection();

    const result = await conn.execute(
      `UPDATE DOCTOR SET
        NAME = :name,
        EMAIL = :email,
        CONTACT_NO = :contact_no,
        SPECIALIZATION = :specialization,
        SALARY = :salary,
        HOURSPERWEEK = :hoursperweek,
        SHELTER_ID = :shelter_id,
        COORDINATOR_ID = :coordinator_id
       WHERE DOCTOR_ID = :id`,
      {
        name,
        email: email || null,
        contact_no: contact_no || null,
        specialization: specialization || null,
        salary: salary || null,
        hoursperweek: hoursperweek || null,
        shelter_id: shelter_id || null,
        coordinator_id: coordinator_id || null,
        id: Number(id)
      },
      { autoCommit: true }
    );

    if (!result.rowsAffected)
      return res.status(404).json({ error: "Doctor not found" });

    res.json({ message: "Doctor updated successfully" });

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  } finally {
    await closeConn(conn);
  }
};
/* --------------------------------------------------------------- */
/* DELETE doctor */
/* --------------------------------------------------------------- */
const deleteDoctor = async (req, res) => {
  const id = req.params.id;

  if (!isValidId(id))
    return res.status(400).json({ error: 'Invalid doctor id' });

  let conn;
  try {
    conn = await getConnection();

    const result = await conn.execute(
      `DELETE FROM DOCTOR WHERE DOCTOR_ID = :id`,
      { id: Number(id) },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0)
      return res.status(404).json({ error: 'Doctor not found' });

    res.json({ message: 'Doctor deleted successfully' });

  } catch (e) {
    console.error('Error deleting doctor:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

module.exports = {
  getAllDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor
};