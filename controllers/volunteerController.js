const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const closeConn = async (conn) => {
  if (conn) {
    try { await conn.close(); }
    catch (e) { console.error('Connection close error:', e); }
  }
};

const isValidId = (id) => /^\d+$/.test(String(id));

// ── GET ALL ────────────────────────────────────────────────
const getAllVolunteers = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT 
        V.VOLUNTEER_ID,
        V.NAME,
        V.ORG_ID,
        O.NAME       AS ORG_NAME,
        V.SHELTER_ID,
        S.SHELTER_NAME,
        V.PHONE,
        V.STATUS,
        V.EMERGENCY_CONTACT,
        V.HOURS,
        V.EMAIL
       FROM VOLUNTEER V
       INNER JOIN ORGANIZATION O ON V.ORG_ID    = O.ORG_ID
       LEFT  JOIN SHELTER      S ON V.SHELTER_ID = S.SHELTER_ID
       ORDER BY V.VOLUNTEER_ID DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllVolunteers error:', err);
    return res.status(500).json({ error: 'Failed to fetch volunteers', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── GET BY ID ──────────────────────────────────────────────
const getVolunteerById = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid volunteer id' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT 
        V.VOLUNTEER_ID,
        V.NAME,
        V.ORG_ID,
        O.NAME       AS ORG_NAME,
        V.SHELTER_ID,
        S.SHELTER_NAME,
        V.PHONE,
        V.STATUS,
        V.EMERGENCY_CONTACT,
        V.HOURS,
        V.EMAIL
       FROM VOLUNTEER V
       INNER JOIN ORGANIZATION O ON V.ORG_ID    = O.ORG_ID
       LEFT  JOIN SHELTER      S ON V.SHELTER_ID = S.SHELTER_ID
       WHERE V.VOLUNTEER_ID = :id`,
      { id: Number(id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Volunteer not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getVolunteerById error:', err);
    return res.status(500).json({ error: 'Failed to fetch volunteer', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── ADD ────────────────────────────────────────────────────
// HTML sends: { Name, Phone, Email, emergency_contact, shelter_id, org_id, status, hours }
const addVolunteer = async (req, res) => {
  let conn;
  const {
    Name,
    Phone,
    Email,
    emergency_contact,
    org_id,
    hours,
    status,
    shelter_id
  } = req.body;

  if (!Name || !Phone || !Email || !emergency_contact || !org_id || !status) {
    return res.status(400).json({
      error: 'Missing required fields: Name, Phone, Email, emergency_contact, org_id, status'
    });
  }

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO VOLUNTEER
        (NAME, SHELTER_ID, PHONE, EMAIL, EMERGENCY_CONTACT, ORG_ID, HOURS, STATUS)
       VALUES
        (:Name, :shelter_id, :Phone, :Email, :emergency_contact, :org_id, :hours, :status)
       RETURNING VOLUNTEER_ID INTO :out_id`,
      {
        Name:              Name.trim(),
        shelter_id:        shelter_id ? Number(shelter_id) : null,
        Phone:             Phone.trim(),
        Email:             Email.trim(),
        emergency_contact: emergency_contact.trim(),
        org_id:            Number(org_id),
        hours:             hours ? Number(hours) : 0,
        status:            status.trim().toUpperCase(),
        out_id:            { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    return res.status(201).json({
      message:      'Volunteer added successfully',
      volunteer_id: result.outBinds.out_id[0]
    });
  } catch (err) {
    console.error('addVolunteer error:', err);
    return res.status(500).json({ error: 'Failed to add volunteer', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── UPDATE ─────────────────────────────────────────────────
// Used for both full edit AND shelter reassignment
const updateVolunteer = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid volunteer id' });

  const {
    Name,
    Phone,
    Email,
    emergency_contact,
    org_id,
    hours,
    status,
    shelter_id
  } = req.body;

  // Allow partial update (reassign only sends shelter_id)
  // Build SET clause dynamically
  const setClauses = [];
  const binds = { id: Number(id) };

  if (Name             !== undefined) { setClauses.push('NAME = :Name');                           binds.Name             = Name.trim(); }
  if (Phone            !== undefined) { setClauses.push('PHONE = :Phone');                         binds.Phone            = Phone.trim(); }
  if (Email            !== undefined) { setClauses.push('EMAIL = :Email');                         binds.Email            = Email.trim(); }
  if (emergency_contact!== undefined) { setClauses.push('EMERGENCY_CONTACT = :emergency_contact'); binds.emergency_contact= emergency_contact.trim(); }
  if (org_id           !== undefined) { setClauses.push('ORG_ID = :org_id');                       binds.org_id           = Number(org_id); }
  if (hours            !== undefined) { setClauses.push('HOURS = :hours');                         binds.hours            = Number(hours); }
  if (status           !== undefined) { setClauses.push('STATUS = :status');                       binds.status           = status.trim().toUpperCase(); }
  if (shelter_id       !== undefined) { setClauses.push('SHELTER_ID = :shelter_id');               binds.shelter_id       = shelter_id ? Number(shelter_id) : null; }

  if (setClauses.length === 0) {
    return res.status(400).json({ error: 'No fields provided to update' });
  }

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE VOLUNTEER SET ${setClauses.join(', ')} WHERE VOLUNTEER_ID = :id`,
      binds,
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Volunteer not found' });
    return res.json({ message: 'Volunteer updated successfully' });
  } catch (err) {
    console.error('updateVolunteer error:', err);
    return res.status(500).json({ error: 'Failed to update volunteer', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── DELETE ─────────────────────────────────────────────────
const deleteVolunteer = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid volunteer id' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM VOLUNTEER WHERE VOLUNTEER_ID = :id`,
      { id: Number(id) },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Volunteer not found' });
    return res.json({ message: 'Volunteer deleted successfully' });
  } catch (err) {
    console.error('deleteVolunteer error:', err);
    return res.status(500).json({ error: 'Failed to delete volunteer', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

module.exports = {
  getAllVolunteers,
  getVolunteerById,
  addVolunteer,
  updateVolunteer,
  deleteVolunteer
};