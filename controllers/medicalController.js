const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const closeConn = async (conn) => {
  if (conn) {
    try {
      await conn.close();
    } catch (e) {
      console.error('Connection close error:', e);
    }
  }
};

const isValidId = (id) => /^\d+$/.test(String(id));

const getAllMedicalRecords = async (req, res) => {
  let conn; 
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT 
        M.Record_id,
        M.Refugee_id,
        R.NAME as refugee_name,
        M.Record_date,
        M.Doctor_id,
        D.NAME as doctor_name,
        M.Diagnosis,
        M.Treatment,
        M.Is_Critical
       FROM Medical_Record M
       INNER JOIN Refugee R ON R.Refugee_id = M.Refugee_id
       LEFT JOIN Doctor D ON D.Doctor_id = M.Doctor_id
       ORDER BY M.Record_id DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllMedicalRecords error:', err);
    return res.status(500).json({ error: 'Failed to fetch medical records', details: err.message });
  }
  finally {
    await closeConn(conn);
  }
};

const getMedicalRecordById = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) {
    return res.status(400).json({ error: 'Invalid medical record id' });
  }
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT 
        M.Record_id,
        M.Refugee_id,
        R.NAME as refugee_name,
        R.DOB,
        R.GENDER,
        R.NATIONALITY,
        R.SHELTER_ID,
        R.CAMP_ID,
        M.Record_date,
        M.Doctor_id,
        D.NAME as doctor_name,
        D.EMAIL as doctor_email,
        M.Diagnosis,
        M.Treatment,
        M.Is_Critical
       FROM Medical_Record M
       INNER JOIN Refugee R ON R.Refugee_id = M.Refugee_id
       LEFT JOIN Doctor D ON D.Doctor_id = M.Doctor_id
       WHERE M.Record_id = :id`,
      { id: Number(id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Medical record not found' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getMedicalRecordById error:', err);
    return res.status(500).json({ error: 'Failed to fetch medical record', details: err.message });
  }
  finally {
    await closeConn(conn);
  }
};

const addMedicalRecord = async (req, res) => {
  let conn;
  const { refugee_id, record_date, is_critical, doctor_id, diagnosis, treatment } = req.body;

  if (!isValidId(refugee_id) || (doctor_id && !isValidId(doctor_id))) {
    return res.status(400).json({ error: 'Invalid refugee or doctor id' });
  }

  try {
    conn = await getConnection();

    const result = await conn.execute(
      `INSERT INTO Medical_Record 
        (Record_id, Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) 
       VALUES 
        (
          SEQ_MEDREC.NEXTVAL,
          :refugee_id,
          NVL(TO_DATE(:record_date, 'YYYY-MM-DD'), SYSDATE),
          :doctor_id,
          :diagnosis,
          :treatment,
          :is_critical
        )
       RETURNING Record_id INTO :record_id`,
      {
        refugee_id: Number(refugee_id),
        record_date: record_date ?? null,
        doctor_id: doctor_id ? Number(doctor_id) : null,
        diagnosis: diagnosis ?? null,
        treatment: treatment ?? null,
        is_critical: is_critical === 'Y' ? 'Y' : 'N',
        record_id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    return res.status(201).json({
      message: 'Medical record added',
      record_id: result.outBinds.record_id[0]
    });
  } catch (err) {
    console.error('addMedicalRecord error:', err);
    return res.status(500).json({
      error: 'Failed to add medical record',
      details: err.message
    });
  } finally {
    await closeConn(conn);
  }
};

const editMedicalRecord = async (req, res) => {
  let conn;
  const id = req.params.id;
  const { refugee_id, record_date, is_critical, doctor_id, diagnosis, treatment } = req.body;

  if (!isValidId(id) || !isValidId(refugee_id) || (doctor_id && !isValidId(doctor_id))) {
    return res.status(400).json({ error: 'Invalid id(s)' });
  }

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE Medical_Record 
       SET Refugee_id = :refugee_id, 
           Record_date = NVL(TO_DATE(:record_date, 'YYYY-MM-DD'), SYSDATE), 
           Is_Critical = :is_critical, 
           Doctor_id = :doctor_id, 
           Diagnosis = :diagnosis, 
           Treatment = :treatment 
       WHERE Record_id = :id`,
      { 
        id: Number(id), 
        refugee_id: Number(refugee_id), 
        record_date: record_date ?? null, 
        is_critical: is_critical === 'Y' ? 'Y' : 'N', 
        doctor_id: doctor_id ? Number(doctor_id) : null, 
        diagnosis: diagnosis ?? null, 
        treatment: treatment ?? null
      },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Medical record not found' });
    }

    return res.json({ message: 'Medical record updated' });

  } catch (err) {
    console.error('editMedicalRecord error:', err);
    return res.status(500).json({ error: 'Failed to update medical record', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

const deleteMedicalRecord = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) {
    return res.status(400).json({ error: 'Invalid medical record id' });
  }
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM Medical_Record WHERE Record_id = :id`,
      { id: Number(id) },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Medical record not found' });
    }
    return res.json({ message: 'Medical record deleted' });
  }
  catch (err) {
    console.error('deleteMedicalRecord error:', err);
    return res.status(500).json({ error: 'Failed to delete medical record', details: err.message });
  }
  finally {
    await closeConn(conn);
  }
};

const getMedicalRecordsByRefugeeId = async (req, res) => {
  let conn;
  const refugeeId = req.params.refugeeId;
  if (!isValidId(refugeeId)) {
    return res.status(400).json({ error: 'Invalid refugee id' });
  }
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT 
        M.Record_id,
        M.Refugee_id,
        R.NAME as refugee_name,
        M.Record_date,
        M.Doctor_id,
        D.NAME as doctor_name,
        M.Diagnosis,
        M.Treatment,
        M.Is_Critical
       FROM Medical_Record M
       INNER JOIN Refugee R ON R.Refugee_id = M.Refugee_id
       LEFT JOIN Doctor D ON D.Doctor_id = M.Doctor_id
       WHERE M.Refugee_id = :refugeeId
       ORDER BY M.Record_id DESC`,
      { refugeeId: Number(refugeeId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getMedicalRecordsByRefugeeId error:', err);
    return res.status(500).json({ error: 'Failed to fetch medical records for refugee', details: err.message });
  }
  finally {
    await closeConn(conn);
  }
};

module.exports = {
  getAllMedicalRecords,
  getMedicalRecordById,
  addMedicalRecord,
  editMedicalRecord,
  deleteMedicalRecord,
  getMedicalRecordsByRefugeeId
};
