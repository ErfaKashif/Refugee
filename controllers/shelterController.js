// controllers/shelterController.js
const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const closeConn = async (conn) => {
  if (conn) {
    try { await conn.close(); }
    catch (e) { console.error('Connection close error:', e); }
  }
};

const isValidId = (id) => /^\d+$/.test(String(id));

/* --------------------------------------------------------------
   Helper – split a free‑text location string into the four parts
   -------------------------------------------------------------- */
const splitLocation = (location) => {
  if (!location) return { country: null, state: null, district: null, city: null };
  const parts = location.split(',').map(p => p.trim());
  return {
    country: parts[0] || null,
    state:   parts[1] || null,
    district:parts[2] || null,
    city:    parts[3] || null
  };
};

/* --------------------------------------------------------------
   GET all shelters (joined with coordinator)
   -------------------------------------------------------------- */
const getAllShelters = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT
         s.SHELTER_ID,
         s.SHELTER_NAME,
         s.TOTAL_CAPACITY,
         s.CURR_CAPACITY,
         s.CRITICAL_PATIENTS,
         s.COORDINATOR_ID,
         c.COORDINATOR_NAME,
         s.COUNTRY,
         s.STATE,
         s.DISTRICT,
         s.CITY,
         s.LATITUDE,
         s.LONGITUDE,
         (NVL(s.COUNTRY,'')||', '||NVL(s.STATE,'')||', '||NVL(s.DISTRICT,'')||', '||NVL(s.CITY,'')) AS LOCATION
       FROM SHELTER s
       LEFT JOIN COORDINATOR c ON s.COORDINATOR_ID = c.COORDINATOR_ID
       ORDER BY s.SHELTER_ID DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    res.json(result.rows);
  } catch (e) {
    console.error('Error fetching shelters:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

/* --------------------------------------------------------------
   GET shelter by ID
   -------------------------------------------------------------- */
const getShelterById = async (req, res) => {
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid shelter id' });

  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT
         s.SHELTER_ID,
         s.SHELTER_NAME,
         s.TOTAL_CAPACITY,
         s.CURR_CAPACITY,
         s.CRITICAL_PATIENTS,
         s.COORDINATOR_ID,
         c.COORDINATOR_NAME,
         s.COUNTRY,
         s.STATE,
         s.DISTRICT,
         s.CITY,
         s.LATITUDE,
         s.LONGITUDE,
         (NVL(s.COUNTRY,'')||', '||NVL(s.STATE,'')||', '||NVL(s.DISTRICT,'')||', '||NVL(s.CITY,'')) AS LOCATION
       FROM SHELTER s
       LEFT JOIN COORDINATOR c ON s.COORDINATOR_ID = c.COORDINATOR_ID
       WHERE s.SHELTER_ID = :id`,
      { id: Number(id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Shelter not found' });
    res.json(result.rows[0]);
  } catch (e) {
    console.error('Error fetching shelter by id:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

/* --------------------------------------------------------------
   SEARCH shelters (by name, location or generic q)
   -------------------------------------------------------------- */
const searchShelters = async (req, res) => {
  const name = (req.query.name || '').trim();
  const location = (req.query.location || '').trim();
  const q = (req.query.q || '').trim();

  let conn;
  try {
    conn = await getConnection();
    let query = `
      SELECT
        s.SHELTER_ID,
        s.SHELTER_NAME,
        s.TOTAL_CAPACITY,
        s.CURR_CAPACITY,
        s.CRITICAL_PATIENTS,
        s.COORDINATOR_ID,
        c.COORDINATOR_NAME,
        s.COUNTRY,
        s.STATE,
        s.DISTRICT,
        s.CITY,
        s.LATITUDE,
        s.LONGITUDE,
        (NVL(s.COUNTRY,'')||', '||NVL(s.STATE,'')||', '||NVL(s.DISTRICT,'')||', '||NVL(s.CITY,'')) AS LOCATION
      FROM SHELTER s
      LEFT JOIN COORDINATOR c ON s.COORDINATOR_ID = c.COORDINATOR_ID
      WHERE 1=1`;
    const binds = {};

    if (name) {
      query += ` AND LOWER(s.SHELTER_NAME) LIKE :name`;
      binds.name = `%${name.toLowerCase()}%`;
    }
    if (location) {
      query += ` AND LOWER(NVL(s.COUNTRY,'')||', '||NVL(s.STATE,'')||', '||NVL(s.DISTRICT,'')||', '||NVL(s.CITY,'')) LIKE :loc`;
      binds.loc = `%${location.toLowerCase()}%`;
    }
    if (q) {
      query += ` AND (
                  LOWER(s.SHELTER_NAME) LIKE :q OR
                  LOWER(NVL(s.COUNTRY,'')||', '||NVL(s.STATE,'')||', '||NVL(s.DISTRICT,'')||', '||NVL(s.CITY,'')) LIKE :q
                )`;
      binds.q = `%${q.toLowerCase()}%`;
    }

    query += ` ORDER BY s.SHELTER_ID DESC`;

    const result = await conn.execute(query, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    res.json(result.rows);
  } catch (e) {
    console.error('Error searching shelters:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

/* --------------------------------------------------------------
   ADD shelter
   -------------------------------------------------------------- */
const addShelter = async (req, res) => {
  const {
    shelter_name,
    total_capacity,
    curr_capacity,
    critical_patients,
    coordinator_id,
    // address fields (optional)
    country,
    state,
    district,
    city,
    latitude,
    longitude,
    // or a single free‑text location string:
    location
  } = req.body;

  // If a free‑text location string is supplied, split it
  let addr = { country, state, district, city };
  if (location) {
    const parsed = splitLocation(location);
    addr = {
      country: country || parsed.country,
      state:   state   || parsed.state,
      district:district|| parsed.district,
      city:    city    || parsed.city
    };
  }

  // Required fields
  if (!shelter_name || total_capacity == null) {
    return res.status(400).json({ error: 'shelter_name and total_capacity are required' });
  }

  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO SHELTER
         (SHELTER_NAME, TOTAL_CAPACITY, CURR_CAPACITY, CRITICAL_PATIENTS,
          COUNTRY, STATE, DISTRICT, CITY, LATITUDE, LONGITUDE, COORDINATOR_ID)
       VALUES
         (:name, :total, :curr, :crit,
          :country, :state, :district, :city, :lat, :lon, :coord)
       RETURNING SHELTER_ID INTO :id`,
      {
        name:    shelter_name,
        total:   Number(total_capacity),
        curr:    curr_capacity == null ? null : Number(curr_capacity),
        crit:    critical_patients == null ? null : Number(critical_patients),
        country: addr.country,
        state:   addr.state,
        district:addr.district,
        city:    addr.city,
        lat:     latitude == null ? null : Number(latitude),
        lon:     longitude == null ? null : Number(longitude),
        coord:   coordinator_id == null ? null : Number(coordinator_id),
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    res.status(201).json({ message: 'Shelter added', shelter_id: result.outBinds.id[0] });
  } catch (e) {
    console.error('Error adding shelter:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

/* --------------------------------------------------------------
   UPDATE shelter
   -------------------------------------------------------------- */
const updateShelter = async (req, res) => {
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid shelter id' });

  const {
    shelter_name,
    total_capacity,
    curr_capacity,
    critical_patients,
    coordinator_id,
    country,
    state,
    district,
    city,
    latitude,
    longitude,
    location
  } = req.body;

  // Merge location if a free‑text string was sent
  let addr = { country, state, district, city };
  if (location) {
    const parsed = splitLocation(location);
    addr = {
      country: country || parsed.country,
      state:   state   || parsed.state,
      district:district|| parsed.district,
      city:    city    || parsed.city
    };
  }

  if (!shelter_name || total_capacity == null) {
    return res.status(400).json({ error: 'shelter_name and total_capacity are required' });
  }

  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE SHELTER
       SET SHELTER_NAME = :name,
           TOTAL_CAPACITY = :total,
           CURR_CAPACITY = :curr,
           CRITICAL_PATIENTS = :crit,
           COUNTRY = :country,
           STATE = :state,
           DISTRICT = :district,
           CITY = :city,
           LATITUDE = :lat,
           LONGITUDE = :lon,
           COORDINATOR_ID = :coord
       WHERE SHELTER_ID = :id`,
      {
        name:    shelter_name,
        total:   Number(total_capacity),
        curr:    curr_capacity == null ? null : Number(curr_capacity),
        crit:    critical_patients == null ? null : Number(critical_patients),
        country: addr.country,
        state:   addr.state,
        district:addr.district,
        city:    addr.city,
        lat:     latitude == null ? null : Number(latitude),
        lon:     longitude == null ? null : Number(longitude),
        coord:   coordinator_id == null ? null : Number(coordinator_id),
        id:      Number(id)
      },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Shelter not found' });
    res.json({ message: 'Shelter updated' });
  } catch (e) {
    console.error('Error updating shelter:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

/* --------------------------------------------------------------
   DELETE shelter
   -------------------------------------------------------------- */
const deleteShelter = async (req, res) => {
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid shelter id' });

  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM SHELTER WHERE SHELTER_ID = :id`,
      { id: Number(id) },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Shelter not found' });
    res.json({ message: 'Shelter deleted' });
  } catch (e) {
    console.error('Error deleting shelter:', e);
    res.status(500).json({ error: 'Internal server error', details: e.message });
  } finally {
    await closeConn(conn);
  }
};

module.exports = {
  getAllShelters,
  getShelterById,
  searchShelters,
  addShelter,
  updateShelter,
  deleteShelter
};
