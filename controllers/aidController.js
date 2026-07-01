const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const closeConn = async (conn) => {
  if (conn) {
    try { await conn.close(); }
    catch (e) { console.error('Connection close error:', e); }
  }
};
const isValidId = (id) => /^\d+$/.test(String(id));
const isValidAmount = (amount) => typeof amount === 'number' && amount > 0;
const isValidDate = (date) => !isNaN(Date.parse(date));
const isValidString = (str) => typeof str === 'string' && str.trim() !== '';
const getAllAidDistributions = async (req, res) => {
  let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(  
            `SELECT * FROM AID_DISTRIBUTION ORDER BY DISTRIBUTION_ID DESC`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (e) {
        console.error('Error fetching aid distributions:', e);
        res.status(500).json({ error: 'Internal server error', details: e.message });
    }
    finally {
        await closeConn(conn);
    }
};
const getAidDistributionById = async (req, res) => {
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid aid distribution id' });
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT * FROM AID_DISTRIBUTION WHERE DISTRIBUTION_ID = :id`,
            { id: Number(id) },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!result.rows.length) return res.status(404).json({ error: 'Aid distribution not found' });
        res.json(result.rows[0]);
    }
    catch (e) {
        console.error('Error fetching aid distribution by id:', e);
        res.status(500).json({ error: 'Internal server error', details: e.message });
    }
    finally {        await closeConn(conn);
    }
};
const getAllAidByRefugeeId = async (req, res) => {
    const id = req.params.id;
    if (!isValidId(id)) return res.status(400).json({ error: 'Invalid refugee id' });
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT AID_DISTRIBUTION.*, REFUGEE.NAME AS REFUGEE_NAME FROM AID_DISTRIBUTION JOIN REFUGEE ON AID_DISTRIBUTION.REFUGEE_ID = REFUGEE.REFUGEE_ID WHERE AID_DISTRIBUTION.REFUGEE_ID = :id ORDER BY AID_DISTRIBUTION.DISTRIBUTION_ID DESC`,
            { id: Number(id) },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (e) {
        console.error('Error fetching aid by refugee id:', e);
        res.status(500).json({ error: 'Internal server error', details: e.message });
    }
    finally {
        await closeConn(conn);
    }
};
const addAidDistribution = async (req, res) => {
    const { aid_type, quantity, distribution_date, refugee_id } = req.body;
    if (!isValidString(aid_type)) return res.status(400).json({ error: 'Invalid aid type' });
    if (!isValidAmount(quantity)) return res.status(400).json({ error: 'Invalid quantity' });
    if (!isValidDate(distribution_date)) return res.status(400).json({ error: 'Invalid distribution date' });
    if (!isValidId(refugee_id)) return res.status(400).json({ error: 'Invalid refugee id' });
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `INSERT INTO AID_DISTRIBUTION (ITEM_NAME, QUANTITY, DISTRIBUTION_DATE, REFUGEE_ID,SHELTER_ID) VALUES (:aid_type, :quantity, TO_DATE(:distribution_date, 'YYYY-MM-DD'), :refugee_id, :shelter_id) RETURNING DISTRIBUTION_ID INTO :id`,
            { aid_type, quantity, distribution_date, refugee_id: Number(refugee_id), shelter_id: Number(req.body.shelter_id), id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } },
            { autoCommit: true }
        );
        res.status(201).json({ distribution_id: result.outBinds.id[0] });
    }
    catch (e) {
        console.error('Error adding aid distribution:', e);
        res.status(500).json({ error: 'Internal server error', details: e.message });
    }
    finally {        await closeConn(conn);
    }
};
const getAllAidByShelterId = async (req, res) => {
    const id = req.params.id;
    if (!isValidId(id)) return res.status(400).json({ error: 'Invalid shelter id' });
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT AID_DISTRIBUTION.*, SHELTER.SHELTER_NAME AS SHELTER_NAME FROM AID_DISTRIBUTION JOIN SHELTER ON AID_DISTRIBUTION.SHELTER_ID = SHELTER.SHELTER_ID WHERE AID_DISTRIBUTION.SHELTER_ID = :id ORDER BY AID_DISTRIBUTION.DISTRIBUTION_ID DESC`,
            { id: Number(id) },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (e) {
        console.error('Error fetching aid by shelter id:', e);
        res.status(500).json({ error: 'Internal server error', details: e.message });
    }
    finally {
        await closeConn(conn);
    }
};
const editAidDistribution = async (req, res) => {
    const id = req.params.id;
    const { aid_type, quantity, distribution_date } = req.body;
    if (!isValidId(id)) return res.status(400).json({ error: 'Invalid distribution id' });
    if (aid_type && !isValidString(aid_type)) return res.status(400).json({ error: 'Invalid aid type' });
    if (quantity && !isValidAmount(quantity)) return res.status(400).json({ error: 'Invalid quantity' });
    if (distribution_date && !isValidDate(distribution_date)) return res.status(400).json({ error: 'Invalid distribution date' });
    let conn;
    try {
        conn = await getConnection();
        const fields = [];
        const binds = { id: Number(id) };
        if (aid_type) { fields.push('ITEM_NAME = :aid_type'); binds.aid_type = aid_type; }
        if (quantity) { fields.push('QUANTITY = :quantity'); binds.quantity = quantity; }
        if (distribution_date) { fields.push('DISTRIBUTION_DATE = TO_DATE(:distribution_date, \'YYYY-MM-DD\')'); binds.distribution_date = distribution_date; }
        if (!fields.length) return res.status(400).json({ error: 'No valid fields to update' });
        const result = await conn.execute(
            `UPDATE AID_DISTRIBUTION SET ${fields.join(', ')} WHERE DISTRIBUTION_ID = :id`,
            binds,
            { autoCommit: true }
        );
        if (result.rowsAffected === 0) return res.status(404).json({ error: 'Aid distribution not found' });
        res.json({ message: 'Aid distribution updated successfully' });
    }
    catch (e) {
        console.error('Error updating aid distribution:', e);
        res.status(500).json({ error: 'Internal server error', details: e.message });
    }
    finally {        await closeConn(conn);
    }
};
const deleteAidDistribution = async (req, res) => {
    const id = req.params.id;
    if (!isValidId(id)) return res.status(400).json({ error: 'Invalid distribution id' });
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `DELETE FROM AID_DISTRIBUTION WHERE DISTRIBUTION_ID = :id`,
            { id: Number(id) },
            { autoCommit: true }
        );
        if (result.rowsAffected === 0) return res.status(404).json({ error: 'Aid distribution not found' });
        res.json({ message: 'Aid distribution deleted successfully' });
    }
    catch (e) {
        console.error('Error deleting aid distribution:', e);
        res.status(500).json({ error: 'Internal server error', details: e.message });
    }
    finally {        await closeConn(conn);
    }
};

module.exports = {
    getAllAidDistributions,
    getAidDistributionById,
    getAllAidByRefugeeId,
    addAidDistribution,
    getAllAidByShelterId,
    editAidDistribution,
    deleteAidDistribution
};