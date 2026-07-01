const oracledb = require('oracledb');
const { getConnection } = require('../config/db');

const closeConn = async (conn) => {
  if (conn) {
    try { await conn.close(); } catch (e) { console.error('Close error:', e); }
  }
};

const isValidId = (id) => /^\d+$/.test(String(id));

// ═══════════════════════════════════════════════════════════════════════
// DASHBOARD STATS (all shelters)
// ═══════════════════════════════════════════════════════════════════════
const getDashboardStats = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const [refugees, doctors, volunteers, shelters, camps, orgs,
           incidents, critical, pendingAid, inventory] =
      await Promise.all([
        conn.execute(`SELECT COUNT(*) AS T FROM REFUGEE`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM DOCTOR`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM VOLUNTEER`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM SHELTER`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM CAMP`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM ORGANIZATION`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM INCIDENT_REPORT`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM MEDICAL_RECORD WHERE IS_CRITICAL='Y'`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM AID_DISTRIBUTION WHERE UPPER(STATUS)='PENDING'`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
        conn.execute(`SELECT COUNT(*) AS T FROM INVENTORY`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT }),
      ]);
    return res.json({
      totalRefugees:    refugees.rows[0].T,
      totalDoctors:     doctors.rows[0].T,
      totalVolunteers:  volunteers.rows[0].T,
      totalShelters:    shelters.rows[0].T,
      totalCamps:       camps.rows[0].T,
      totalOrgs:        orgs.rows[0].T,
      totalIncidents:   incidents.rows[0].T,
      criticalPatients: critical.rows[0].T,
      pendingAidTasks:  pendingAid.rows[0].T,
      totalInventory:   inventory.rows[0].T,
    });
  } catch (err) {
    console.error('getDashboardStats error:', err);
    return res.status(500).json({ error: 'Failed to fetch stats', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ═══════════════════════════════════════════════════════════════════════
// REFUGEES - CRUD
// ═══════════════════════════════════════════════════════════════════════
const getAllRefugees = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT R.REFUGEE_ID, R.NAME, R.DOB, R.GENDER, R.NATIONALITY,
              R.IN_DATE, R.VULNERABILITY, R.STATUS, R.HAS_FAMILY,
              R.SHELTER_ID, S.SHELTER_NAME,
              C.CAMP_ID, C.CAMP_NAME
       FROM REFUGEE R
       LEFT JOIN SHELTER S ON R.SHELTER_ID = S.SHELTER_ID
       LEFT JOIN CAMP C    ON R.CAMP_ID    = C.CAMP_ID
       ORDER BY R.REFUGEE_ID DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllRefugees error:', err);
    return res.status(500).json({ error: 'Failed to fetch refugees' });
  } finally { await closeConn(conn); }
};

const getRefugeeById = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT R.REFUGEE_ID, R.NAME, R.DOB, R.GENDER, R.NATIONALITY,
              R.IN_DATE, R.VULNERABILITY, R.STATUS, R.HAS_FAMILY,
              R.SHELTER_ID, S.SHELTER_NAME,
              C.CAMP_ID, C.CAMP_NAME
       FROM REFUGEE R
       LEFT JOIN SHELTER S ON R.SHELTER_ID = S.SHELTER_ID
       LEFT JOIN CAMP C    ON R.CAMP_ID    = C.CAMP_ID
       WHERE R.REFUGEE_ID = :id`,
      { id: Number(id) }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Refugee not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getRefugeeById error:', err);
    return res.status(500).json({ error: 'Failed to fetch refugee' });
  } finally { await closeConn(conn); }
};

const createRefugee = async (req, res) => {
  let conn;
  const { name, dob, gender, nationality, vulnerability, has_family, shelter_id, camp_id } = req.body;
  if (!name || !gender || !nationality || !shelter_id)
    return res.status(400).json({ error: 'name, gender, nationality and shelter_id are required' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO REFUGEE (NAME, DOB, GENDER, NATIONALITY, IN_DATE, VULNERABILITY, STATUS, HAS_FAMILY, SHELTER_ID, CAMP_ID)
       VALUES (:name, :dob, :gender, :nationality, SYSDATE, :vulnerability, 'ACTIVE', :has_family, :shelter_id, :camp_id)
       RETURNING REFUGEE_ID INTO :id`,
      {
        name: name.trim(),
        dob: dob ? new Date(dob) : null,
        gender: gender.trim().toUpperCase(),
        nationality: nationality.trim(),
        vulnerability: vulnerability || null,
        has_family: has_family ? has_family.trim().toUpperCase() : 'N',
        shelter_id: Number(shelter_id),
        camp_id: camp_id ? Number(camp_id) : null,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    return res.status(201).json({ message: 'Refugee created', refugee_id: result.outBinds.id[0] });
  } catch (err) {
    console.error('createRefugee error:', err);
    return res.status(500).json({ error: 'Failed to create refugee', details: err.message });
  } finally { await closeConn(conn); }
};

const updateRefugee = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  const { name, dob, gender, nationality, vulnerability, status, has_family, shelter_id, camp_id } = req.body;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE REFUGEE SET
         NAME          = NVL(:name, NAME),
         DOB           = NVL(:dob, DOB),
         GENDER        = NVL(:gender, GENDER),
         NATIONALITY   = NVL(:nationality, NATIONALITY),
         VULNERABILITY = NVL(:vulnerability, VULNERABILITY),
         STATUS        = NVL(:status, STATUS),
         HAS_FAMILY    = NVL(:has_family, HAS_FAMILY),
         SHELTER_ID    = NVL(:shelter_id, SHELTER_ID),
         CAMP_ID       = NVL(:camp_id, CAMP_ID)
       WHERE REFUGEE_ID = :id`,
      {
        name: name || null, dob: dob ? new Date(dob) : null,
        gender: gender || null, nationality: nationality || null,
        vulnerability: vulnerability || null, status: status || null,
        has_family: has_family || null,
        shelter_id: shelter_id ? Number(shelter_id) : null,
        camp_id: camp_id ? Number(camp_id) : null,
        id: Number(id)
      },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Refugee not found' });
    return res.json({ message: 'Refugee updated' });
  } catch (err) {
    console.error('updateRefugee error:', err);
    return res.status(500).json({ error: 'Failed to update refugee', details: err.message });
  } finally { await closeConn(conn); }
};

const deleteRefugee = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM REFUGEE WHERE REFUGEE_ID = :id`,
      { id: Number(id) }, { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Refugee not found' });
    return res.json({ message: 'Refugee deleted' });
  } catch (err) {
    console.error('deleteRefugee error:', err);
    return res.status(500).json({ error: 'Failed to delete refugee', details: err.message });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// DOCTORS - CRUD
// ═══════════════════════════════════════════════════════════════════════
const getAllDoctors = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT D.DOCTOR_ID, D.NAME, D.SPECIALIZATION, D.SALARY,
              D.HOURSPERWEEK, D.HIREDATE, D.EMAIL, D.CONTACT_NO,
              D.SHELTER_ID, S.SHELTER_NAME, D.COORDINATOR_ID
       FROM DOCTOR D
       LEFT JOIN SHELTER S ON D.SHELTER_ID = S.SHELTER_ID
       ORDER BY D.DOCTOR_ID DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllDoctors error:', err);
    return res.status(500).json({ error: 'Failed to fetch doctors' });
  } finally { await closeConn(conn); }
};

const getDoctorById = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT D.DOCTOR_ID, D.NAME, D.SPECIALIZATION, D.SALARY,
              D.HOURSPERWEEK, D.HIREDATE, D.EMAIL, D.CONTACT_NO,
              D.SHELTER_ID, S.SHELTER_NAME, D.COORDINATOR_ID
       FROM DOCTOR D
       LEFT JOIN SHELTER S ON D.SHELTER_ID = S.SHELTER_ID
       WHERE D.DOCTOR_ID = :id`,
      { id: Number(id) }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Doctor not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getDoctorById error:', err);
    return res.status(500).json({ error: 'Failed to fetch doctor' });
  } finally { await closeConn(conn); }
};

const createDoctor = async (req, res) => {
  let conn;
  const { name, specialization, salary, hoursperweek, email, contact_no, shelter_id, coordinator_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO DOCTOR (NAME, SPECIALIZATION, SALARY, HOURSPERWEEK, HIREDATE, EMAIL, CONTACT_NO, SHELTER_ID, COORDINATOR_ID)
       VALUES (:name, :specialization, :salary, :hoursperweek, SYSDATE, :email, :contact_no, :shelter_id, :coordinator_id)
       RETURNING DOCTOR_ID INTO :id`,
      {
        name: name.trim(),
        specialization: specialization || null,
        salary: salary ? Number(salary) : null,
        hoursperweek: hoursperweek ? Number(hoursperweek) : null,
        email: email || null,
        contact_no: contact_no || null,
        shelter_id: shelter_id ? Number(shelter_id) : null,
        coordinator_id: coordinator_id ? Number(coordinator_id) : null,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    return res.status(201).json({ message: 'Doctor created', doctor_id: result.outBinds.id[0] });
  } catch (err) {
    console.error('createDoctor error:', err);
    return res.status(500).json({ error: 'Failed to create doctor', details: err.message });
  } finally { await closeConn(conn); }
};

const updateDoctor = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  const { name, specialization, salary, hoursperweek, email, contact_no, shelter_id, coordinator_id } = req.body;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE DOCTOR SET
         NAME           = NVL(:name, NAME),
         SPECIALIZATION = NVL(:specialization, SPECIALIZATION),
         SALARY         = NVL(:salary, SALARY),
         HOURSPERWEEK   = NVL(:hoursperweek, HOURSPERWEEK),
         EMAIL          = NVL(:email, EMAIL),
         CONTACT_NO     = NVL(:contact_no, CONTACT_NO),
         SHELTER_ID     = NVL(:shelter_id, SHELTER_ID),
         COORDINATOR_ID = NVL(:coordinator_id, COORDINATOR_ID)
       WHERE DOCTOR_ID = :id`,
      {
        name: name || null, specialization: specialization || null,
        salary: salary ? Number(salary) : null,
        hoursperweek: hoursperweek ? Number(hoursperweek) : null,
        email: email || null, contact_no: contact_no || null,
        shelter_id: shelter_id ? Number(shelter_id) : null,
        coordinator_id: coordinator_id ? Number(coordinator_id) : null,
        id: Number(id)
      },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Doctor not found' });
    return res.json({ message: 'Doctor updated' });
  } catch (err) {
    console.error('updateDoctor error:', err);
    return res.status(500).json({ error: 'Failed to update doctor', details: err.message });
  } finally { await closeConn(conn); }
};

const deleteDoctor = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM DOCTOR WHERE DOCTOR_ID = :id`,
      { id: Number(id) }, { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Doctor not found' });
    return res.json({ message: 'Doctor deleted' });
  } catch (err) {
    console.error('deleteDoctor error:', err);
    return res.status(500).json({ error: 'Failed to delete doctor', details: err.message });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// ORGANIZATIONS - CRUD
// ═══════════════════════════════════════════════════════════════════════
const getAllOrgs = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT ORG_ID, NAME, PHONE, EMAIL FROM ORGANIZATION ORDER BY ORG_ID DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllOrgs error:', err);
    return res.status(500).json({ error: 'Failed to fetch organizations' });
  } finally { await closeConn(conn); }
};

const getOrgById = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT ORG_ID, NAME, PHONE, EMAIL FROM ORGANIZATION WHERE ORG_ID = :id`,
      { id: Number(id) }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Organization not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getOrgById error:', err);
    return res.status(500).json({ error: 'Failed to fetch organization' });
  } finally { await closeConn(conn); }
};

const createOrg = async (req, res) => {
  let conn;
  const { name, phone, email } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO ORGANIZATION (NAME, PHONE, EMAIL)
       VALUES (:name, :phone, :email)
       RETURNING ORG_ID INTO :id`,
      {
        name: name.trim(), phone: phone || null, email: email || null,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    return res.status(201).json({ message: 'Organization created', org_id: result.outBinds.id[0] });
  } catch (err) {
    console.error('createOrg error:', err);
    return res.status(500).json({ error: 'Failed to create organization', details: err.message });
  } finally { await closeConn(conn); }
};

const updateOrg = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  const { name, phone, email } = req.body;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE ORGANIZATION SET
         NAME  = NVL(:name, NAME),
         PHONE = NVL(:phone, PHONE),
         EMAIL = NVL(:email, EMAIL)
       WHERE ORG_ID = :id`,
      { name: name || null, phone: phone || null, email: email || null, id: Number(id) },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Organization not found' });
    return res.json({ message: 'Organization updated' });
  } catch (err) {
    console.error('updateOrg error:', err);
    return res.status(500).json({ error: 'Failed to update organization', details: err.message });
  } finally { await closeConn(conn); }
};

const deleteOrg = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM ORGANIZATION WHERE ORG_ID = :id`,
      { id: Number(id) }, { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Organization not found' });
    return res.json({ message: 'Organization deleted' });
  } catch (err) {
    console.error('deleteOrg error:', err);
    return res.status(500).json({ error: 'Failed to delete organization', details: err.message });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// COORDINATORS - CRUD
// ═══════════════════════════════════════════════════════════════════════
const getAllCoordinators = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT C.COORDINATOR_ID, C.COORDINATOR_NAME, C.PHONE, C.EMAIL,
              S.SHELTER_ID, S.SHELTER_NAME
       FROM COORDINATOR C
       LEFT JOIN SHELTER S ON C.COORDINATOR_ID = S.COORDINATOR_ID
       ORDER BY C.COORDINATOR_ID DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllCoordinators error:', err);
    return res.status(500).json({ error: 'Failed to fetch coordinators' });
  } finally { await closeConn(conn); }
};

const createCoordinator = async (req, res) => {
  let conn;
  const { coordinator_name, phone, email } = req.body;
  if (!coordinator_name) return res.status(400).json({ error: 'coordinator_name is required' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO COORDINATOR (COORDINATOR_NAME, PHONE, EMAIL)
       VALUES (:name, :phone, :email)
       RETURNING COORDINATOR_ID INTO :id`,
      {
        name: coordinator_name.trim(), phone: phone || null, email: email || null,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    return res.status(201).json({ message: 'Coordinator created', coordinator_id: result.outBinds.id[0] });
  } catch (err) {
    console.error('createCoordinator error:', err);
    return res.status(500).json({ error: 'Failed to create coordinator', details: err.message });
  } finally { await closeConn(conn); }
};

const updateCoordinator = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  const { coordinator_name, phone, email } = req.body;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE COORDINATOR SET
         COORDINATOR_NAME = NVL(:name, COORDINATOR_NAME),
         PHONE            = NVL(:phone, PHONE),
         EMAIL            = NVL(:email, EMAIL)
       WHERE COORDINATOR_ID = :id`,
      { name: coordinator_name || null, phone: phone || null, email: email || null, id: Number(id) },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Coordinator not found' });
    return res.json({ message: 'Coordinator updated' });
  } catch (err) {
    console.error('updateCoordinator error:', err);
    return res.status(500).json({ error: 'Failed to update coordinator', details: err.message });
  } finally { await closeConn(conn); }
};

const deleteCoordinator = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM COORDINATOR WHERE COORDINATOR_ID = :id`,
      { id: Number(id) }, { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Coordinator not found' });
    return res.json({ message: 'Coordinator deleted' });
  } catch (err) {
    console.error('deleteCoordinator error:', err);
    return res.status(500).json({ error: 'Failed to delete coordinator', details: err.message });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// SHELTERS - View all
// ═══════════════════════════════════════════════════════════════════════
const getAllShelters = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT S.SHELTER_ID, S.SHELTER_NAME, S.TOTAL_CAPACITY, S.CURR_CAPACITY,
              S.CRITICAL_PATIENTS, S.COUNTRY, S.STATE, S.DISTRICT, S.CITY,
              C.COORDINATOR_NAME
       FROM SHELTER S
       LEFT JOIN COORDINATOR C ON S.COORDINATOR_ID = C.COORDINATOR_ID
       ORDER BY S.SHELTER_ID DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllShelters error:', err);
    return res.status(500).json({ error: 'Failed to fetch shelters' });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// VOLUNTEERS - View all
// ═══════════════════════════════════════════════════════════════════════
const getAllVolunteers = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT V.VOLUNTEER_ID, V.NAME, V.PHONE, V.EMAIL,
              V.EMERGENCY_CONTACT, V.HOURS, V.STATUS,
              V.SHELTER_ID, S.SHELTER_NAME,
              O.NAME AS ORG_NAME
       FROM VOLUNTEER V
       LEFT JOIN SHELTER S      ON V.SHELTER_ID = S.SHELTER_ID
       LEFT JOIN ORGANIZATION O ON V.ORG_ID     = O.ORG_ID
       ORDER BY V.VOLUNTEER_ID DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllVolunteers error:', err);
    return res.status(500).json({ error: 'Failed to fetch volunteers' });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// CAMPS - View all
// ═══════════════════════════════════════════════════════════════════════
const getAllCamps = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT C.CAMP_ID, C.CAMP_NAME, C.BLOCK, C.CURR_CAPACITY, C.TOTAL_CAPACITY,
              S.SHELTER_NAME
       FROM CAMP C
       LEFT JOIN SHELTER S ON C.SHELTER_ID = S.SHELTER_ID
       ORDER BY C.CAMP_ID DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllCamps error:', err);
    return res.status(500).json({ error: 'Failed to fetch camps' });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// INVENTORY - CRUD
// ═══════════════════════════════════════════════════════════════════════
const getAllInventory = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT I.PRODUCT_ID, I.PRODUCT_NAME, I.CATEGORY, I.QUANTITY,
              I.IN_DATE, I.EXP_DATE, I.LOW_ALERT,
              I.SHELTER_ID, S.SHELTER_NAME
       FROM INVENTORY I
       LEFT JOIN SHELTER S ON I.SHELTER_ID = S.SHELTER_ID
       ORDER BY I.PRODUCT_ID DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllInventory error:', err);
    return res.status(500).json({ error: 'Failed to fetch inventory' });
  } finally { await closeConn(conn); }
};

const createInventory = async (req, res) => {
  let conn;
  const { product_name, category, quantity, shelter_id, exp_date, low_alert } = req.body;
  if (!product_name || !shelter_id)
    return res.status(400).json({ error: 'product_name and shelter_id are required' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO INVENTORY (PRODUCT_NAME, CATEGORY, SHELTER_ID, QUANTITY, IN_DATE, EXP_DATE, LOW_ALERT)
       VALUES (:product_name, :category, :shelter_id, :quantity, SYSDATE, :exp_date, :low_alert)
       RETURNING PRODUCT_ID INTO :id`,
      {
        product_name: product_name.trim(),
        category: category || null,
        shelter_id: Number(shelter_id),
        quantity: quantity ? Number(quantity) : 0,
        exp_date: exp_date ? new Date(exp_date) : null,
        low_alert: low_alert ? Number(low_alert) : null,
        id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    return res.status(201).json({ message: 'Inventory item created', product_id: result.outBinds.id[0] });
  } catch (err) {
    console.error('createInventory error:', err);
    return res.status(500).json({ error: 'Failed to create inventory', details: err.message });
  } finally { await closeConn(conn); }
};

const updateInventory = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  const { product_name, category, quantity, exp_date, low_alert } = req.body;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE INVENTORY SET
         PRODUCT_NAME = NVL(:product_name, PRODUCT_NAME),
         CATEGORY     = NVL(:category, CATEGORY),
         QUANTITY     = NVL(:quantity, QUANTITY),
         EXP_DATE     = NVL(:exp_date, EXP_DATE),
         LOW_ALERT    = NVL(:low_alert, LOW_ALERT)
       WHERE PRODUCT_ID = :id`,
      {
        product_name: product_name || null,
        category: category || null,
        quantity: quantity !== undefined ? Number(quantity) : null,
        exp_date: exp_date ? new Date(exp_date) : null,
        low_alert: low_alert !== undefined ? Number(low_alert) : null,
        id: Number(id)
      },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Inventory item not found' });
    return res.json({ message: 'Inventory updated' });
  } catch (err) {
    console.error('updateInventory error:', err);
    return res.status(500).json({ error: 'Failed to update inventory', details: err.message });
  } finally { await closeConn(conn); }
};

const deleteInventory = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM INVENTORY WHERE PRODUCT_ID = :id`,
      { id: Number(id) }, { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Inventory item not found' });
    return res.json({ message: 'Inventory item deleted' });
  } catch (err) {
    console.error('deleteInventory error:', err);
    return res.status(500).json({ error: 'Failed to delete inventory', details: err.message });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// AID DISTRIBUTION - View + Delete only
// ═══════════════════════════════════════════════════════════════════════
const getAllAidDistributions = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT AD.DISTRIBUTION_ID, AD.ITEM_NAME, AD.QUANTITY,
              AD.DISTRIBUTION_DATE, AD.STATUS,
              R.NAME AS REFUGEE_NAME, R.REFUGEE_ID,
              V.NAME AS VOLUNTEER_NAME,
              S.SHELTER_NAME
       FROM AID_DISTRIBUTION AD
       LEFT JOIN REFUGEE R   ON AD.REFUGEE_ID   = R.REFUGEE_ID
       LEFT JOIN VOLUNTEER V ON AD.VOLUNTEER_ID = V.VOLUNTEER_ID
       LEFT JOIN SHELTER S   ON AD.SHELTER_ID   = S.SHELTER_ID
       ORDER BY AD.DISTRIBUTION_DATE DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllAidDistributions error:', err);
    return res.status(500).json({ error: 'Failed to fetch aid distributions' });
  } finally { await closeConn(conn); }
};

const deleteAidDistribution = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM AID_DISTRIBUTION WHERE DISTRIBUTION_ID = :id`,
      { id: Number(id) }, { autoCommit: true }
    );
    if (result.rowsAffected === 0) return res.status(404).json({ error: 'Distribution not found' });
    return res.json({ message: 'Aid distribution deleted' });
  } catch (err) {
    console.error('deleteAidDistribution error:', err);
    return res.status(500).json({ error: 'Failed to delete distribution', details: err.message });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// MEDICAL RECORDS - View all
// ═══════════════════════════════════════════════════════════════════════
const getAllMedicalRecords = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT MR.RECORD_ID, MR.RECORD_DATE, MR.DIAGNOSIS, MR.TREATMENT, MR.IS_CRITICAL,
              R.NAME AS REFUGEE_NAME, R.REFUGEE_ID,
              D.NAME AS DOCTOR_NAME, D.DOCTOR_ID
       FROM MEDICAL_RECORD MR
       LEFT JOIN REFUGEE R ON MR.REFUGEE_ID = R.REFUGEE_ID
       LEFT JOIN DOCTOR D  ON MR.DOCTOR_ID  = D.DOCTOR_ID
       ORDER BY MR.RECORD_DATE DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllMedicalRecords error:', err);
    return res.status(500).json({ error: 'Failed to fetch medical records' });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// INCIDENTS - View all
// ═══════════════════════════════════════════════════════════════════════
const getAllIncidents = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT IR.INCIDENT_ID, IR.DATE_REPORTED, IR.DESCRIPTION, IR.SEVERITY,
              R.NAME AS REFUGEE_NAME, V.NAME AS VOLUNTEER_NAME,
              S.SHELTER_NAME
       FROM INCIDENT_REPORT IR
       LEFT JOIN REFUGEE R   ON IR.REFUGEE_ID   = R.REFUGEE_ID
       LEFT JOIN VOLUNTEER V ON IR.VOLUNTEER_ID = V.VOLUNTEER_ID
       LEFT JOIN SHELTER S   ON IR.SHELTER_ID   = S.SHELTER_ID
       ORDER BY IR.DATE_REPORTED DESC`,
      [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllIncidents error:', err);
    return res.status(500).json({ error: 'Failed to fetch incidents' });
  } finally { await closeConn(conn); }
};

// ═══════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════
module.exports = {
  getDashboardStats,
  // Refugees
  getAllRefugees, getRefugeeById, createRefugee, updateRefugee, deleteRefugee,
  // Doctors
  getAllDoctors, getDoctorById, createDoctor, updateDoctor, deleteDoctor,
  // Organizations
  getAllOrgs, getOrgById, createOrg, updateOrg, deleteOrg,
  // Coordinators
  getAllCoordinators, createCoordinator, updateCoordinator, deleteCoordinator,
  // Shelters
  getAllShelters,
  // Volunteers
  getAllVolunteers,
  // Camps
  getAllCamps,
  // Inventory
  getAllInventory, createInventory, updateInventory, deleteInventory,
  // Aid Distribution
  getAllAidDistributions, deleteAidDistribution,
  // Medical Records
  getAllMedicalRecords,
  // Incidents
  getAllIncidents,
};