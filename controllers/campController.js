// controllers/campController.js
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const closeConn = async (conn) => {
  if (conn) {
    try { await conn.close(); }
    catch (e) { console.error('Connection close error:', e); }
  }
};

const isValidId = (id) => /^\d+$/.test(String(id));

// ---------------------------------------------------------------
// GET all camps
// ---------------------------------------------------------------
const getAllCamps = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT * FROM CAMP ORDER BY CAMP_ID DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    res.json(result.rows);
  } catch (e) {
    console.error('Error fetching camps:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

// ---------------------------------------------------------------
// GET camp by ID
// ---------------------------------------------------------------
const getCampsById = async (req, res) => {
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid camp id' });

  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT * FROM CAMP WHERE CAMP_ID = :id`,
      { id: Number(id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Camp not found' });
    res.json(result.rows[0]);
  } catch (e) {
    console.error('Error fetching camp by id:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

// ---------------------------------------------------------------
// CREATE camp
// ---------------------------------------------------------------
const createCamp = async (req, res) => {
  const {
    Camp_name,
    Block,           // <-- this is the renamed LOCATION column
    Shelter_ID,
    Curr_Capacity,
    Total_Capacity
  } = req.body;

  // Validate required fields
  if (!Camp_name || Block == null || Shelter_ID == null ||
      Curr_Capacity == null || Total_Capacity == null) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO CAMP (Camp_name, Block, Shelter_ID, Curr_Capacity, Total_Capacity)
       VALUES (:name, :block, :shelter, :curr, :total)
       RETURNING Camp_id INTO :id`,
      {
        name:   Camp_name,
        block:  Block,
        shelter: Shelter_ID,
        curr:   Curr_Capacity,
        total:  Total_Capacity,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    res.status(201).json({ message: 'Camp created', Camp_id: result.outBinds.id[0] });
  } catch (e) {
    console.error('Error creating camp:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

// ---------------------------------------------------------------
// UPDATE camp
// ---------------------------------------------------------------
const updateCamp = async (req, res) => {
  const id = req.params.id;
  const {
    Camp_name,
    Block,
    Shelter_ID,
    Curr_Capacity,
    Total_Capacity
  } = req.body;

  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid camp id' });
  if (!Camp_name || Block == null || Shelter_ID == null ||
      Curr_Capacity == null || Total_Capacity == null) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE CAMP
       SET Camp_name = :name,
           Block = :block,
           Shelter_ID = :shelter,
           Curr_Capacity = :curr,
           Total_Capacity = :total
       WHERE Camp_id = :id`,
      {
        name:   Camp_name,
        block:  Block,
        shelter: Shelter_ID,
        curr:   Curr_Capacity,
        total:  Total_Capacity,
        id:     Number(id)
      },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Camp not found' });
    res.json({ message: 'Camp updated successfully' });
  } catch (e) {
    console.error('Error updating camp:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

// ---------------------------------------------------------------
// DELETE camp
// ---------------------------------------------------------------
const deleteCamp = async (req, res) => {
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid camp id' });

  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM CAMP WHERE Camp_id = :id`,
      { id: Number(id) },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Camp not found' });
    res.json({ message: 'Camp deleted successfully' });
  } catch (e) {
    console.error('Error deleting camp:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

module.exports = {
  getAllCamps,
  getCampsById,
  createCamp,
  updateCamp,
  deleteCamp
};
