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

const getAllIncidents = async (req, res) => {
  let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT I.INCIDENT_ID,I.REFUGEE_ID,R.NAME,I.DESCRIPTION,I.SEVERITY,I.DATE_REPORTED,I.VOLUNTEER_ID,V.VOLUNTEER_ID,I.SHELTER_ID,S.SHELTER_NAME FROM INCIDENT_REPORT I INNER JOIN REFUGEE R ON R.REFUGEE_ID=I.REFUGEE_ID INNER JOIN VOLUNTEER V ON V.VOLUNTEER_ID=I.VOLUNTEER_ID INNER JOIN SHELTER S ON I.SHELTER_ID=S.SHELTER_ID ORDER BY I.SHELTER_ID,I.REFUGEE_ID DESC`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        return res.json(result.rows);
    } catch (err) {
        console.error('getAllIncidents error:', err);
        return res.status(500).json({ error: 'Failed to fetch incidents', details: err.message });
    } finally {
        await closeConn(conn);
    }
};
const getIncidentById = async (req, res) => {
  let conn;
  const id = req.params.id;
    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid incident id' });
    }
    try {   
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT I.INCIDENT_ID,I.REFUGEE_ID,R.NAME,I.DESCRIPTION,I.SEVERITY,I.DATE_REPORTED,I.VOLUNTEER_ID,V.VOLUNTEER_ID,I.SHELTER_ID,S.SHELTER_NAME FROM INCIDENT_REPORT I INNER JOIN REFUGEE R ON R.REFUGEE_ID=I.REFUGEE_ID INNER JOIN VOLUNTEER V ON V.VOLUNTEER_ID=I.VOLUNTEER_ID INNER JOIN SHELTER S ON I.SHELTER_ID=S.SHELTER_ID WHERE I.INCIDENT_ID = :id`,
            { id: Number(id) },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Incident not found' });
        }
        return res.json(result.rows[0]);
    } catch (err) {
        console.error('getIncidentById error:', err);
        return res.status(500).json({ error: 'Failed to fetch incident', details: err.message });
    }
    finally {
        await closeConn(conn);
    }
};
const createIncident = async (req, res) => {
  let conn;
  const { refugee_id, description, severity, date_reported, volunteer_id, shelter_id } = req.body;  
    if (!isValidId(refugee_id) || !isValidId(volunteer_id) || !isValidId(shelter_id)) {
        return res.status(400).json({ error: 'Invalid refugee, volunteer, or shelter id' });
    }
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `INSERT INTO INCIDENT_REPORT (REFUGEE_ID, DESCRIPTION, SEVERITY, DATE_REPORTED, VOLUNTEER_ID, SHELTER_ID) VALUES (:refugee_id, :description, :severity, TO_DATE(:date_reported, 'YYYY-MM-DD'), :volunteer_id, :shelter_id) RETURNING INCIDENT_ID INTO :id`,
            { refugee_id: Number(refugee_id), description, severity, date_reported, volunteer_id: Number(volunteer_id), shelter_id: Number(shelter_id), id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } },
            { autoCommit: true }
        );
        return res.status(201).json({ incident_id: result.outBinds.id[0] });
    } catch (err) {
        console.error('createIncident error:', err);
        return res.status(500).json({ error: 'Failed to create incident', details: err.message });
    }
    finally {
        await closeConn(conn);
    }
};
const editIncident = async (req, res) => {
  let conn;
  const id = req.params.id;
  const { shelter_id,refugee_id,volunteer_id,date_reported,description, severity } = req.body;
    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid incident id' });
    }
    try {        conn = await getConnection();
        const result = await conn.execute(
            `UPDATE INCIDENT_REPORT SET SHELTER_ID = :shelter_id, REFUGEE_ID = :refugee_id, VOLUNTEER_ID = :volunteer_id, DATE_REPORTED = TO_DATE(:date_reported, 'YYYY-MM-DD'), DESCRIPTION = :description, SEVERITY = :severity WHERE INCIDENT_ID = :id`,
            { shelter_id, refugee_id, volunteer_id, date_reported, description, severity, id: Number(id) },
            { autoCommit: true }
        );
        if (result.rowsAffected === 0) {
            return res.status(404).json({ error: 'Incident not found' });
        }
        return res.json({ message: 'Incident updated successfully' });
    } catch (err) {
        console.error('editIncident error:', err);
        return res.status(500).json({ error: 'Failed to update incident', details: err.message });
    }
    finally {        await closeConn(conn);
    }
};
const deleteIncident = async (req, res) => {
  let conn;
    const id = req.params.id;
    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid incident id' });
    }
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `DELETE FROM INCIDENT_REPORT WHERE INCIDENT_ID = :id`,
            { id: Number(id) },
            { autoCommit: true }
        );
        if (result.rowsAffected === 0) {
            return res.status(404).json({ error: 'Incident not found' });
        }
        return res.json({ message: 'Incident deleted successfully' });
    } catch (err) {
        console.error('deleteIncident error:', err);
        return res.status(500).json({ error: 'Failed to delete incident', details: err.message });
    }
    finally {
        await closeConn(conn);
    }
};
const getIncidentsByShelter = async (req, res) => {
  let conn;
  const shelter_id = req.params.shelter_id;
    if (!isValidId(shelter_id)) {
        return res.status(400).json({ error: 'Invalid shelter id' });
    }
    try {
        conn = await getConnection();
        result = await conn.execute(
            `SELECT I.INCIDENT_ID,I.REFUGEE_ID,R.NAME,I.DESCRIPTION,I.SEVERITY,I.DATE_REPORTED,I.VOLUNTEER_ID,V.VOLUNTEER_ID,I.SHELTER_ID,S.SHELTER_NAME FROM INCIDENT_REPORT I INNER JOIN REFUGEE R ON R.REFUGEE_ID=I.REFUGEE_ID INNER JOIN VOLUNTEER V ON V.VOLUNTEER_ID=I.VOLUNTEER_ID INNER JOIN SHELTER S ON I.SHELTER_ID=S.SHELTER_ID WHERE I.SHELTER_ID = :shelter_id ORDER BY I.REFUGEE_ID DESC`,
            { shelter_id: Number(shelter_id) },
            { autoCommit: true }
        );
        return res.json(result.rows);
    } catch (err) {
        console.error('getIncidentsByShelter error:', err);
        return res.status(500).json({ error: 'Failed to fetch incidents by shelter', details: err.message });
    }
    finally {
        await closeConn(conn);
    }
};

module.exports = {
  getAllIncidents,
  getIncidentById,
  createIncident,
  editIncident,
  deleteIncident,
  getIncidentsByShelter
};