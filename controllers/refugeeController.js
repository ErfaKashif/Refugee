const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const ALLOWED_STATUS = new Set(['ACTIVE', 'RELOCATED', 'DEPARTED']);

const normalizeGender = (value) => {
  if (!value) return null;
  const v = String(value).trim().toUpperCase();
  if (v === 'M' || v === 'MALE') return 'M';
  if (v === 'F' || v === 'FEMALE') return 'F';
  if (v === 'O' || v === 'OTHER') return 'O';
  return null;
};

const normalizeStatus = (value) => {
  if (!value) return 'ACTIVE';
  const v = String(value).trim().toUpperCase();
  return ALLOWED_STATUS.has(v) ? v : 'ACTIVE';
};

const normalizeFamily = (value) => {
  if (!value) return 'N';
  const v = String(value).trim().toUpperCase();
  return v === 'Y' ? 'Y' : 'N';
};

// helper: safe ID
const getValidId = (id) => {
  const num = parseInt(id);
  return isNaN(num) ? null : num;
};

const closeConn = async (conn) => {
  if (conn) {
    try {
      await conn.close();
    } catch (e) {
      console.error('Connection close error:', e);
    }
  }
};

// GET all refugees
const getAllRefugees = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();

    const result = await conn.execute(
      `SELECT r.Refugee_id, r.name, TO_CHAR(r.DOB, 'YYYY-MM-DD') AS DOB, r.Gender, r.Nationality,
              r.In_date, r.Vulnerability, r.Status, r.Has_Family,
              r.Shelter_id, r.Camp_id,
              s.Shelter_name, c.Camp_name
       FROM Refugee r
       LEFT JOIN Shelter s ON r.Shelter_id = s.Shelter_id
       LEFT JOIN Camp    c ON r.Camp_id    = c.Camp_id
       ORDER BY r.Refugee_id DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows);

  } catch (err) {
    console.error('getAllRefugees error:', err);
    res.status(500).json({ error: 'Failed to fetch refugees' });
  } finally {
    if (conn) await conn.close();
  }
};

// GET single refugee
const getRefugeeById = async (req, res) => {
  let conn;
  try {
    const id = getValidId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    conn = await getConnection();

    const result = await conn.execute(
      `SELECT r.Refugee_id, r.name, TO_CHAR(r.DOB, 'YYYY-MM-DD') AS DOB, r.Gender, r.Nationality,
              r.In_date, r.Vulnerability, r.Status, r.Has_Family,
              r.Shelter_id, r.Camp_id,
              s.Shelter_name, c.Camp_name
       FROM Refugee r
       LEFT JOIN Shelter s ON r.Shelter_id = s.Shelter_id
       LEFT JOIN Camp    c ON r.Camp_id    = c.Camp_id
       WHERE r.Refugee_id = :id`,
      { id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Refugee not found' });
    }

    res.json(result.rows[0]);

  } catch (err) {
    console.error('getRefugeeById error:', err);
    res.status(500).json({ error: 'Failed to fetch refugee' });
  } finally {
    if (conn) await conn.close();
  }
};

// ADD refugee
const addRefugee = async (req, res) => {
  let conn;

  const {
    name, dob, gender, nationality,
    vulnerability, has_family, shelter_id, camp_id
  } = req.body;

  if (!name || !nationality) {
    return res.status(400).json({ error: 'Name and Nationality required' });
  }

  try {
    conn = await getConnection();

    const result = await conn.execute(
      `INSERT INTO Refugee 
        (name, DOB, Gender, Nationality, Vulnerability, Has_Family, Shelter_id, Camp_id)
       VALUES 
        (:name, TO_DATE(:dob, 'YYYY-MM-DD'), :gender, :nationality,
         :vulnerability, :has_family, :shelter_id, :camp_id)
       RETURNING Refugee_id INTO :refugee_id`,
      {
        name,
        dob: dob || null,
        gender: normalizeGender(gender),
        nationality,
        vulnerability: vulnerability || null,
        has_family: normalizeFamily(has_family),
        shelter_id: getValidId(shelter_id) || null,
        camp_id: getValidId(camp_id),
        refugee_id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    res.status(201).json({
      message: 'Refugee added',
      refugee_id: result.outBinds.refugee_id[0]
    });

  } catch (err) {
    console.error('addRefugee error:', err);
    if (err.errorNum === 1400) {
      return res.status(500).json({ error: 'Missing required fields' });
    }
    if (err.errorNum === 2291) {
      return res.status(500).json({ error: 'Shelter or Camp not found.' });
    }
    res.status(500).json({ error: 'Failed to add refugee' });

  } finally {
    if (conn) await conn.close();
  }
};

// UPDATE refugee
const updateRefugee = async (req, res) => {
  let conn;

  const id = getValidId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid ID' });
  }

  const {
    name, dob, gender, nationality,
    vulnerability, status, has_family, shelter_id, camp_id
  } = req.body;

  try {
    conn = await getConnection();

    const result = await conn.execute(
      `UPDATE Refugee SET
        name = :name,
        DOB = TO_DATE(:dob, 'YYYY-MM-DD'),
        Gender = :gender,
        Nationality = :nationality,
        Vulnerability = :vulnerability,
        Status = :status,
        Has_Family = :has_family,
        Shelter_id = :shelter_id,
        Camp_id = :camp_id
       WHERE Refugee_id = :id`,
      {
        name,
        dob: dob || null,
        gender: normalizeGender(gender),
        nationality,
        vulnerability: vulnerability || null,
        status: normalizeStatus(status),
        has_family: normalizeFamily(has_family),
        shelter_id: getValidId(shelter_id),
        camp_id: getValidId(camp_id),
        id
      },
      { autoCommit: true }
    );

    if (!result.rowsAffected) {
      return res.status(404).json({ error: 'Refugee not found' });
    }

    res.json({ message: 'Updated successfully' });

  } catch (err) {
    console.error('updateRefugee error:', err);
    res.status(500).json({ error: 'Update failed' });
  } finally {
    if (conn) await conn.close();
  }
};

// DELETE refugee
const deleteRefugee = async (req, res) => {
  let conn;

  const id = getValidId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid ID' });
  }

  try {
    conn = await getConnection();

    await conn.execute(
      `DELETE FROM Refugee WHERE Refugee_id = :id`,
      { id },
      { autoCommit: true }
    );

    res.json({ message: 'Deleted successfully' });

  } catch (err) {
    console.error('deleteRefugee error:', err);
    res.status(500).json({ error: 'Delete failed' });
  } finally {
    if (conn) await conn.close();
  }
};

// SEARCH
const searchRefugees = async (req, res) => {
  let conn;
  const { q } = req.query;

  try {
    conn = await getConnection();

    const result = await conn.execute(
      `SELECT r.Refugee_id, r.name, TO_CHAR(r.DOB, 'YYYY-MM-DD') AS DOB, r.Gender, r.Nationality,
              r.Vulnerability, r.Status, r.Has_Family,
              s.Shelter_name, c.Camp_name
       FROM Refugee r
       LEFT JOIN Shelter s ON r.Shelter_id = s.Shelter_id
       LEFT JOIN Camp c ON r.Camp_id = c.Camp_id
       WHERE LOWER(r.name) LIKE LOWER(:q)
          OR LOWER(r.Nationality) LIKE LOWER(:q)`,
      { q: `%${q}%` },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows);

  } catch (err) {
    console.error('search error:', err);
    res.status(500).json({ error: 'Search failed' });
  } finally {
    if (conn) await conn.close();
  }
};

const getRefugeesByVulnerability = async (req, res) => {
  let conn;
  const shelterId      = req.params.shelterId;
  const vulnerability  = req.params.vulnerability;

  if (!getValidId(shelterId)) {
    return res.status(400).json({ error: 'Invalid shelter id' });
  }

  if (!vulnerability) {
    return res.status(400).json({ error: 'Vulnerability parameter is required' });
  }

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT R.Refugee_id, R.name, R.DOB, R.Gender, R.Nationality,
              R.In_date, R.Vulnerability, R.Status, R.Has_Family,
              C.Camp_id, C.Camp_name
       FROM Refugee R
       INNER JOIN Camp C ON R.Camp_id = C.Camp_id
       WHERE R.Shelter_id = :shelterId
       AND UPPER(R.Vulnerability) = UPPER(:vulnerability)
       ORDER BY R.Refugee_id DESC`,
      { shelterId: Number(shelterId), vulnerability },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getRefugeesByVulnerability error:', err);
    return res.status(500).json({ error: 'Failed to fetch refugees by vulnerability' });
  } finally {
    await closeConn(conn);
  }
};

const getRefugeesByStatus = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  const status    = req.params.status;

  if (!getValidId(shelterId)) {
    return res.status(400).json({ error: 'Invalid shelter id' });
  }

  if (!status) {
    return res.status(400).json({ error: 'Status parameter is required' });
  }

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT R.Refugee_id, R.name, R.DOB, R.Gender, R.Nationality,
              R.In_date, R.Vulnerability, R.Status, R.Has_Family,
              C.Camp_id, C.Camp_name
       FROM Refugee R
       INNER JOIN Camp C ON R.Camp_id = C.Camp_id
       WHERE R.Shelter_id = :shelterId
       AND UPPER(R.Status) = UPPER(:status)
       ORDER BY R.Refugee_id DESC`,
      { shelterId: Number(shelterId), status },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getRefugeesByStatus error:', err);
    return res.status(500).json({ error: 'Failed to fetch refugees by status' });
  } finally {
    await closeConn(conn);
  }
};

// ✅ FIXED: Get Critical Patients - queries actual tables with proper JOINs
const getCriticalPatients = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();

    const result = await conn.execute(
      `SELECT 
         R.Refugee_id,
         R.name,
         R.Nationality,
         R.Shelter_id,
         S.Shelter_name,
         MR.Diagnosis,
         MR.Treatment,
         MR.Record_date,
         D.name AS DOCTOR_NAME,
         D.Specialization
       FROM Refugee R
       INNER JOIN Medical_Record MR ON R.Refugee_id = MR.Refugee_id
       LEFT JOIN Shelter S ON R.Shelter_id = S.Shelter_id
       LEFT JOIN Doctor D ON MR.Doctor_id = D.Doctor_id
       WHERE MR.Is_Critical = 'Y'
       ORDER BY MR.Record_date DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows);

  } catch (err) {
    console.error("getCriticalPatients error:", err);
    res.status(500).json({
      error: "Internal server error",
      details: err.message
    });
  } finally {
    if (conn) await conn.close();
  }
};
const assignShelter = async (req, res) => {
  let conn;

  try {
    const { id } = req.params;
    const { shelter_id } = req.body;

    conn = await getConnection();

    await conn.execute(
      `BEGIN
          ASSIGN_SHELTER_TO_REFUGEE(:ref_id, :r_ShelterID);
       END;`,
      {
        ref_id: Number(id),
        r_ShelterID: Number(shelter_id)
      },
      { autoCommit: true }
    );

    res.status(200).json({
      message: "Shelter assigned successfully"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: err.message
    });

  } finally {
    if (conn) {
      await conn.close();
    }
  }
};

module.exports = {
  getAllRefugees,
  getRefugeeById,
  addRefugee,
  updateRefugee,
  deleteRefugee,
  searchRefugees,
  getRefugeesByVulnerability,
  getRefugeesByStatus,
  getCriticalPatients,
  assignShelter 
};
