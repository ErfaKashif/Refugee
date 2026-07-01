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
const getAllOrganizations = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT Org_ID, Name, Phone, Email
       FROM Organization
       ORDER BY Org_ID DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllOrganizations error:', err);
    return res.status(500).json({ error: 'Failed to fetch organizations', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── GET BY ID ──────────────────────────────────────────────
const getOrganizationById = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid organization id' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT Org_ID, Name, Phone, Email
       FROM Organization
       WHERE Org_ID = :id`,
      { id: Number(id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Organization not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getOrganizationById error:', err);
    return res.status(500).json({ error: 'Failed to fetch organization', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── ADD ────────────────────────────────────────────────────
// HTML sends: { name, phone, email }
const addOrganization = async (req, res) => {
  let conn;
  const { name, phone, email } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Organization name is required' });
  }

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO Organization (Name, Phone, Email)
       VALUES (:name, :phone, :email)
       RETURNING Org_ID INTO :out_id`,
      {
        name:   name.trim(),
        phone:  phone  ? phone.trim()  : null,
        email:  email  ? email.trim()  : null,
        out_id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    return res.status(201).json({
      message: 'Organization added successfully',
      org_id:  result.outBinds.out_id[0]
    });
  } catch (err) {
    console.error('addOrganization error:', err);
    return res.status(500).json({ error: 'Failed to add organization', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── UPDATE ─────────────────────────────────────────────────
// HTML sends: { name, phone, email }
const updateOrganization = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid organization id' });

  const { name, phone, email } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Organization name is required' });
  }

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE Organization
       SET Name  = :name,
           Phone = :phone,
           Email = :email
       WHERE Org_ID = :id`,
      {
        name:  name.trim(),
        phone: phone ? phone.trim() : null,
        email: email ? email.trim() : null,
        id:    Number(id)
      },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Organization not found' });
    return res.json({ message: 'Organization updated successfully' });
  } catch (err) {
    console.error('updateOrganization error:', err);
    return res.status(500).json({ error: 'Failed to update organization', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── DELETE ─────────────────────────────────────────────────
const deleteOrganization = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid organization id' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM Organization WHERE Org_ID = :id`,
      { id: Number(id) },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Organization not found' });
    return res.json({ message: 'Organization deleted successfully' });
  } catch (err) {
    console.error('deleteOrganization error:', err);
    return res.status(500).json({ error: 'Failed to delete organization', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ── SEARCH ─────────────────────────────────────────────────
// GET /api/orgs/search?q=term
const searchOrganizations = async (req, res) => {
  let conn;
  const q = (req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q query parameter is required' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT Org_ID, Name, Phone, Email
       FROM Organization
       WHERE LOWER(Name)  LIKE :q
          OR LOWER(Email) LIKE :q
          OR LOWER(Phone) LIKE :q
       ORDER BY Org_ID DESC`,
      { q: `%${q.toLowerCase()}%` },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('searchOrganizations error:', err);
    return res.status(500).json({ error: 'Search failed', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

module.exports = {
  getAllOrganizations,
  getOrganizationById,
  addOrganization,
  updateOrganization,
  deleteOrganization,
  searchOrganizations
};