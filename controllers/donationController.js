const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const closeConn = async (conn) => {
  if (conn) {
    try { await conn.close(); }
    catch (e) { console.error('Connection close error:', e); }
  }
};

const isValidAmount = (amount) => typeof amount === 'number' && !isNaN(amount) && amount > 0;
const isValidString = (str)    => typeof str === 'string' && str.trim() !== '';

// ── GET ALL ────────────────────────────────────────────────
const getAllDonations = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT 
         D.DONATION_ID,
         D.DONOR_NAME,
         D.AMOUNT,
         D.DONATED_DATE,
         D.PURPOSE,
         D.ORG_ID,
         O.NAME AS ORG_NAME
       FROM MONETARY_DONATIONS D
       LEFT JOIN ORGANIZATION O ON D.ORG_ID = O.ORG_ID
       ORDER BY D.DONATION_ID DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (e) {
    console.error('getAllDonations error:', e);
    return res.status(500).json({ error: e.message });
  } finally {
    await closeConn(conn);
  }
};

// ── GET BY ID ──────────────────────────────────────────────
const getDonationById = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT 
         D.DONATION_ID,
         D.DONOR_NAME,
         D.AMOUNT,
         D.DONATED_DATE,
         D.PURPOSE,
         D.ORG_ID,
         O.NAME AS ORG_NAME
       FROM MONETARY_DONATIONS D
       LEFT JOIN ORGANIZATION O ON D.ORG_ID = O.ORG_ID
       WHERE D.DONATION_ID = :id`,
      { id: Number(req.params.id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Donation not found' });
    return res.json(result.rows[0]);
  } catch (e) {
    console.error('getDonationById error:', e);
    return res.status(500).json({ error: e.message });
  } finally {
    await closeConn(conn);
  }
};

// ── GET BY ORG ID ──────────────────────────────────────────
const getAllDonationsByOrgId = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT 
         D.DONATION_ID,
         D.DONOR_NAME,
         D.AMOUNT,
         D.DONATED_DATE,
         D.PURPOSE,
         D.ORG_ID,
         O.NAME AS ORG_NAME
       FROM MONETARY_DONATIONS D
       LEFT JOIN ORGANIZATION O ON D.ORG_ID = O.ORG_ID
       WHERE D.ORG_ID = :id
       ORDER BY D.DONATION_ID DESC`,
      { id: Number(req.params.id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (e) {
    console.error('getAllDonationsByOrgId error:', e);
    return res.status(500).json({ error: e.message });
  } finally {
    await closeConn(conn);
  }
};

// ── ADD DONATION ───────────────────────────────────────────
// FIX: Do NOT insert DONATION_ID manually — the trigger trg_donation_id
//      fires BEFORE INSERT and assigns it from SEQ_DONATION automatically.
//      Inserting it manually caused a conflict with the trigger.
const addDonation = async (req, res) => {
  let conn;
  try {
    const { amount, donor_name, purpose, org_id } = req.body;

    console.log("ADD DONATION BODY:", req.body);

    const parsedAmount = Number(amount);
    if (!isValidAmount(parsedAmount)) {
      return res.status(400).json({ error: 'Amount must be a positive number' });
    }
    if (!isValidString(donor_name)) {
      return res.status(400).json({ error: 'Donor name is required' });
    }
    if (!org_id) {
      return res.status(400).json({ error: 'Organization ID is required' });
    }

    conn = await getConnection();

    // Only insert the columns that don't have triggers/defaults handling them.
    // DONATION_ID  → auto-assigned by trigger trg_donation_id (SEQ_DONATION)
    // DONATED_DATE → defaults to SYSDATE per schema
    const result = await conn.execute(
      `INSERT INTO MONETARY_DONATIONS
         (DONOR_NAME, ORG_ID, AMOUNT, PURPOSE)
       VALUES
         (:donor_name, :org_id, :amount, :purpose)
       RETURNING DONATION_ID INTO :out_id`,
      {
        donor_name: donor_name.trim(),
        org_id:     Number(org_id),
        amount:     parsedAmount,
        purpose:    purpose ? purpose.trim() : null,
        out_id:     { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    return res.status(201).json({
      message:    'Donation added successfully',
      donationId: result.outBinds.out_id[0]
    });

  } catch (e) {
    console.error("ADD DONATION ERROR:", e);
    return res.status(500).json({ error: e.message });
  } finally {
    await closeConn(conn);
  }
};

// ── EXPORTS ────────────────────────────────────────────────
module.exports = {
  getAllDonations,
  getDonationById,
  getAllDonationsByOrgId,
  addDonation
};