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

// ─── COORDINATOR ────────────────────────────────────────────────────
const getAllCoordinators = async (req, res) => {
  let conn;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT COORDINATOR_ID, COORDINATOR_NAME, PHONE, EMAIL
       FROM COORDINATOR
       ORDER BY COORDINATOR_ID DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getAllCoordinators error:', err);
    return res.status(500).json({ error: 'Failed to fetch coordinators' });
  } finally {
    await closeConn(conn);
  }
};

const getCoordinatorById = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid coordinator id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT COORDINATOR_ID, COORDINATOR_NAME, PHONE, EMAIL
       FROM COORDINATOR
       WHERE COORDINATOR_ID = :id`,
      { id: Number(id) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Coordinator not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getCoordinatorById error:', err);
    return res.status(500).json({ error: 'Failed to fetch coordinator' });
  } finally {
    await closeConn(conn);
  }
};

const addCoordinator = async (req, res) => {
  let conn;
  const { Coordinator_Name, Phone, email } = req.body;
  if (!Coordinator_Name || !Phone || !email)
    return res.status(400).json({ error: 'All fields are required' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO COORDINATOR (COORDINATOR_NAME, PHONE, EMAIL)
       VALUES (:name, :phone, :email)
       RETURNING COORDINATOR_ID INTO :id`,
      {
        name:  Coordinator_Name.trim(),
        phone: Phone.trim(),
        email: email.trim(),
        id:    { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );
    return res.status(201).json({
      message:        'Coordinator added',
      coordinatorId:  result.outBinds.id[0]
    });
  } catch (err) {
    console.error('addCoordinator error:', err);
    return res.status(500).json({ error: 'Failed to add coordinator' });
  } finally {
    await closeConn(conn);
  }
};

const updateCoordinator = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid coordinator id' });
  const { Coordinator_Name, Phone, Email } = req.body;
  if (!Coordinator_Name || !Phone || !Email)
    return res.status(400).json({ error: 'All fields are required' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE COORDINATOR
       SET COORDINATOR_NAME = :name, PHONE = :phone, EMAIL = :email
       WHERE COORDINATOR_ID = :id`,
      { name: Coordinator_Name, phone: Phone, email: Email, id: Number(id) },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0)
      return res.status(404).json({ error: 'Coordinator not found' });
    return res.json({ message: 'Coordinator updated' });
  } catch (err) {
    console.error('updateCoordinator error:', err);
    return res.status(500).json({ error: 'Failed to update coordinator' });
  } finally {
    await closeConn(conn);
  }
};

const deleteCoordinator = async (req, res) => {
  let conn;
  const id = req.params.id;
  if (!isValidId(id)) return res.status(400).json({ error: 'Invalid coordinator id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `DELETE FROM COORDINATOR WHERE COORDINATOR_ID = :id`,
      { id: Number(id) },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0)
      return res.status(404).json({ error: 'Coordinator not found' });
    return res.json({ message: 'Coordinator deleted' });
  } catch (err) {
    console.error('deleteCoordinator error:', err);
    return res.status(500).json({ error: 'Failed to delete coordinator' });
  } finally {
    await closeConn(conn);
  }
};

const searchCoordinators = async (req, res) => {
  let conn;
  const { Coordinator_Name } = req.query;
  if (!Coordinator_Name?.trim())
    return res.status(400).json({ error: 'Name query required' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT COORDINATOR_ID, COORDINATOR_NAME, PHONE, EMAIL
       FROM COORDINATOR
       WHERE LOWER(COORDINATOR_NAME) LIKE '%' || LOWER(:name) || '%'`,
      { name: Coordinator_Name.trim() },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('searchCoordinators error:', err);
    return res.status(500).json({ error: 'Failed to search coordinators' });
  } finally {
    await closeConn(conn);
  }
};

// ─── SHELTER ─────────────────────────────────────────────────────────
const getCoordinatorShelter = async (req, res) => {
  let conn;
  const coordinatorId = req.params.coordinatorId;
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT SHELTER_ID, SHELTER_NAME, TOTAL_CAPACITY, CURR_CAPACITY,
              CRITICAL_PATIENTS, COUNTRY, STATE, DISTRICT, CITY
       FROM SHELTER
       WHERE COORDINATOR_ID = :id`,
      { id: Number(coordinatorId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'No shelter assigned' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getCoordinatorShelter error:', err);
    return res.status(500).json({ error: 'Failed to fetch shelter' });
  } finally {
    await closeConn(conn);
  }
};

const getMyShelf = async (req, res) => {
  let conn;
  const shelterId = req.user?.shelterId;
  if (!shelterId)
    return res.status(403).json({ error: 'No shelter assigned to your account' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT SHELTER_ID, SHELTER_NAME, TOTAL_CAPACITY, CURR_CAPACITY,
              CRITICAL_PATIENTS, COUNTRY, STATE, DISTRICT, CITY,
              LATITUDE, LONGITUDE
       FROM SHELTER
       WHERE SHELTER_ID = :id`,
      { id: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Shelter not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getMyShelf error:', err);
    return res.status(500).json({ error: 'Failed to fetch shelter' });
  } finally {
    await closeConn(conn);
  }
};

// ─── REFUGEES ────────────────────────────────────────────────────────
const getRefugeesByShelterId = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  console.log('=== getRefugeesByShelterId ===');
  console.log('shelterId received:', shelterId);
  console.log('shelterId as number:', Number(shelterId));

  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });

  try {
    conn = await getConnection();

    // Test with hardcoded value first
    const testResult = await conn.execute(
      `SELECT COUNT(*) AS TOTAL FROM REFUGEE WHERE SHELTER_ID = 17`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    console.log('Hardcoded count (17):', testResult.rows[0]);

    // Test with bind variable
    const bindResult = await conn.execute(
      `SELECT COUNT(*) AS TOTAL FROM REFUGEE WHERE SHELTER_ID = :shelterId`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    console.log('Bind variable count:', bindResult.rows[0]);

    const result = await conn.execute(
      `SELECT R.REFUGEE_ID, R.NAME, R.DOB, R.GENDER, R.NATIONALITY,
              R.IN_DATE, R.VULNERABILITY, R.STATUS, R.HAS_FAMILY,
              C.CAMP_ID, C.CAMP_NAME
       FROM REFUGEE R
       LEFT JOIN CAMP C ON R.CAMP_ID = C.CAMP_ID
       WHERE R.SHELTER_ID = :shelterId
       ORDER BY R.REFUGEE_ID DESC`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    console.log('Final rows returned:', result.rows.length);
    console.log('First row sample:', result.rows[0]);

    return res.json(result.rows);
  } catch (err) {
    console.error('getRefugeesByShelterId error:', err);
    return res.status(500).json({ error: 'Failed to fetch refugees' });
  } finally {
    await closeConn(conn);
  }
};

const getRefugeesByID = async (req, res) => {
  let conn;
  const { shelterId, refugeeId } = req.params;
  if (!isValidId(shelterId) || !isValidId(refugeeId))
    return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT R.REFUGEE_ID, R.NAME, R.DOB, R.GENDER, R.NATIONALITY,
              R.IN_DATE, R.VULNERABILITY, R.STATUS, R.HAS_FAMILY,
              C.CAMP_ID, C.CAMP_NAME
       FROM REFUGEE R
       LEFT JOIN CAMP C ON R.CAMP_ID = C.CAMP_ID
       WHERE R.SHELTER_ID = :shelterId
       AND   R.REFUGEE_ID = :refugeeId`,
      { shelterId: Number(shelterId), refugeeId: Number(refugeeId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Refugee not found in this shelter' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getRefugeesByID error:', err);
    return res.status(500).json({ error: 'Failed to fetch refugee' });
  } finally {
    await closeConn(conn);
  }
};

const getRefugeesByNationality = async (req, res) => {
  let conn;
  const { shelterId, nationality } = req.params;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT R.REFUGEE_ID, R.NAME, R.DOB, R.GENDER, R.NATIONALITY,
              R.IN_DATE, R.VULNERABILITY, R.STATUS, R.HAS_FAMILY,
              C.CAMP_ID, C.CAMP_NAME
       FROM REFUGEE R
       LEFT JOIN CAMP C ON R.CAMP_ID = C.CAMP_ID
       WHERE R.SHELTER_ID = :shelterId
       AND   LOWER(R.NATIONALITY) = LOWER(:nationality)
       ORDER BY R.REFUGEE_ID DESC`,
      { shelterId: Number(shelterId), nationality },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getRefugeesByNationality error:', err);
    return res.status(500).json({ error: 'Failed to fetch refugees' });
  } finally {
    await closeConn(conn);
  }
};

const getRefugeesByStatus = async (req, res) => {
  let conn;
  const { shelterId, status } = req.params;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT R.REFUGEE_ID, R.NAME, R.DOB, R.GENDER, R.NATIONALITY,
              R.IN_DATE, R.VULNERABILITY, R.STATUS, R.HAS_FAMILY,
              C.CAMP_ID, C.CAMP_NAME
       FROM REFUGEE R
       LEFT JOIN CAMP C ON R.CAMP_ID = C.CAMP_ID
       WHERE R.SHELTER_ID = :shelterId
       AND   UPPER(R.STATUS) = UPPER(:status)
       ORDER BY R.REFUGEE_ID DESC`,
      { shelterId: Number(shelterId), status },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getRefugeesByStatus error:', err);
    return res.status(500).json({ error: 'Failed to fetch refugees' });
  } finally {
    await closeConn(conn);
  }
};

// ─── CRITICAL PATIENTS ────────────────────────────────────────────────
const getCriticalPatients = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT R.REFUGEE_ID, R.NAME, R.DOB, R.GENDER, R.NATIONALITY,
              R.STATUS, R.VULNERABILITY, R.HAS_FAMILY,
              MR.RECORD_ID, MR.RECORD_DATE, MR.DIAGNOSIS,
              MR.TREATMENT, MR.IS_CRITICAL,
              D.DOCTOR_ID, D.NAME AS DOCTOR_NAME, D.SPECIALIZATION,
              D.CONTACT_NO AS DOCTOR_CONTACT,
              C.CAMP_ID, C.CAMP_NAME
       FROM MEDICAL_RECORD MR
       JOIN REFUGEE R      ON MR.REFUGEE_ID = R.REFUGEE_ID
       LEFT JOIN DOCTOR D  ON MR.DOCTOR_ID  = D.DOCTOR_ID
       LEFT JOIN CAMP C    ON R.CAMP_ID     = C.CAMP_ID
       WHERE R.SHELTER_ID   = :shelterId
       AND   MR.IS_CRITICAL = 'Y'
       ORDER BY MR.RECORD_DATE DESC`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getCriticalPatients error:', err);
    return res.status(500).json({ error: 'Failed to fetch critical patients' });
  } finally {
    await closeConn(conn);
  }
};

const addRefugee = async (req, res) => {
  let conn;
  const {
    name, dob, gender, nationality,
    vulnerability, has_family, shelter_id
  } = req.body;

  if (!name || !dob || !gender || !nationality || !shelter_id)
    return res.status(400).json({ error: 'Name, DOB, Gender, Nationality and Shelter ID are required' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `BEGIN
         REGISTER_REFUGEE_COORDINATOR(
           :ref_id, :ref_name, :r_dob, :r_gen,
           :r_nationality, :r_in_date, :r_vulnerability,
           :r_fam, :r_shelterID
         );
       END;`,
      {
        ref_id:          { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        ref_name:        name.trim(),
        r_dob:           new Date(dob),
        r_gen:           gender.trim().toUpperCase(),
        r_nationality:   nationality.trim(),
        r_in_date:       new Date(),
        r_vulnerability: vulnerability || null,
        r_fam:           has_family ? has_family.trim().toUpperCase() : 'N',
        r_shelterID:     Number(shelter_id)
      },
      { autoCommit: true }
    );
    return res.status(201).json({
      message:    'Refugee added successfully',
      refugee_id: result.outBinds.ref_id[0]
    });
  } catch (err) {
    console.error('addRefugee error:', err);
    return res.status(500).json({ error: 'Failed to add refugee', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

const assignRefugeeToCamp = async (req, res) => {
  let conn;
  const { shelterId, refugeeId } = req.params;
  const { camp_id } = req.body;

  if (!isValidId(shelterId) || !isValidId(refugeeId))
    return res.status(400).json({ error: 'Invalid id' });
  if (!camp_id)
    return res.status(400).json({ error: 'Camp ID is required' });

  try {
    conn = await getConnection();

    // Verify camp belongs to this shelter
    const campCheck = await conn.execute(
      `SELECT CAMP_ID FROM CAMP
       WHERE CAMP_ID = :campId AND SHELTER_ID = :shelterId`,
      { campId: Number(camp_id), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (campCheck.rows.length === 0)
      return res.status(403).json({ error: 'Camp does not belong to this shelter' });

    // Assign refugee to camp
    const result = await conn.execute(
      `UPDATE REFUGEE
       SET CAMP_ID = :campId
       WHERE REFUGEE_ID = :refugeeId
       AND   SHELTER_ID = :shelterId`,
      {
        campId:    Number(camp_id),
        refugeeId: Number(refugeeId),
        shelterId: Number(shelterId)
      },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0)
      return res.status(404).json({ error: 'Refugee not found in this shelter' });

    return res.json({ message: 'Refugee assigned to camp successfully' });
  } catch (err) {
    console.error('assignRefugeeToCamp error:', err);
    return res.status(500).json({ error: 'Failed to assign refugee to camp' });
  } finally {
    await closeConn(conn);
  }
};

// ─── DOCTORS ─────────────────────────────────────────────────────────
const getDoctorsByShelterId = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT DOCTOR_ID, NAME, SPECIALIZATION, EMAIL,
              CONTACT_NO, HOURSPERWEEK, HIREDATE, SALARY
       FROM DOCTOR
       WHERE SHELTER_ID = :shelterId
       ORDER BY DOCTOR_ID DESC`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getDoctorsByShelterId error:', err);
    return res.status(500).json({ error: 'Failed to fetch doctors' });
  } finally {
    await closeConn(conn);
  }
};

const getDoctorById = async (req, res) => {
  let conn;
  const { shelterId, doctorId } = req.params;
  if (!isValidId(shelterId) || !isValidId(doctorId))
    return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT DOCTOR_ID, NAME, SPECIALIZATION, EMAIL,
              CONTACT_NO, HOURSPERWEEK, HIREDATE, SALARY
       FROM DOCTOR
       WHERE DOCTOR_ID  = :doctorId
       AND   SHELTER_ID = :shelterId`,
      { doctorId: Number(doctorId), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Doctor not found in this shelter' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getDoctorById error:', err);
    return res.status(500).json({ error: 'Failed to fetch doctor' });
  } finally {
    await closeConn(conn);
  }
};

// ─── VOLUNTEERS ───────────────────────────────────────────────────────
const getVolunteersByShelterId = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT VOLUNTEER_ID, NAME, PHONE, EMAIL,
              EMERGENCY_CONTACT, HOURS, STATUS
       FROM VOLUNTEER
       WHERE SHELTER_ID = :shelterId
       ORDER BY VOLUNTEER_ID DESC`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getVolunteersByShelterId error:', err);
    return res.status(500).json({ error: 'Failed to fetch volunteers' });
  } finally {
    await closeConn(conn);
  }
};

const getVolunteerById = async (req, res) => {
  let conn;
  const { shelterId, volunteerId } = req.params;
  if (!isValidId(shelterId) || !isValidId(volunteerId))
    return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT VOLUNTEER_ID, NAME, PHONE, EMAIL,
              EMERGENCY_CONTACT, HOURS, STATUS
       FROM VOLUNTEER
       WHERE VOLUNTEER_ID = :volunteerId
       AND   SHELTER_ID   = :shelterId`,
      { volunteerId: Number(volunteerId), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Volunteer not found in this shelter' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getVolunteerById error:', err);
    return res.status(500).json({ error: 'Failed to fetch volunteer' });
  } finally {
    await closeConn(conn);
  }
};

// ─── INVENTORY ────────────────────────────────────────────────────────
const getInventoryByShelterId = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT PRODUCT_ID, PRODUCT_NAME, CATEGORY, QUANTITY,
              IN_DATE, EXP_DATE, LOW_ALERT
       FROM INVENTORY
       WHERE SHELTER_ID = :shelterId
       ORDER BY PRODUCT_NAME`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getInventoryByShelterId error:', err);
    return res.status(500).json({ error: 'Failed to fetch inventory' });
  } finally {
    await closeConn(conn);
  }
};
const updateInventory = async (req, res) => {
  let conn;
  const { shelterId, productId } = req.params;
  const { quantity } = req.body;

  if (!isValidId(shelterId) || !isValidId(productId))
    return res.status(400).json({ error: 'Invalid id' });

  if (quantity === undefined || quantity === null)
    return res.status(400).json({ error: 'quantity is required' });

  if (Number(quantity) < 0)
    return res.status(400).json({ error: 'quantity cannot be negative' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE INVENTORY
       SET QUANTITY = :quantity
       WHERE PRODUCT_ID  = :productId
       AND   SHELTER_ID  = :shelterId`,
      {
        quantity:  Number(quantity),
        productId: Number(productId),
        shelterId: Number(shelterId)
      },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0)
      return res.status(404).json({ error: 'Inventory item not found in this shelter' });

    return res.json({ message: 'Inventory updated successfully' });
  } catch (err) {
    console.error('updateInventory error:', err);
    return res.status(500).json({ error: 'Failed to update inventory', details: err.message });
  } finally {
    await closeConn(conn);
  }
};
// ─── AID DISTRIBUTION ─────────────────────────────────────────────────
const distributeAid = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  const {
    refugee_id,
    volunteer_id,
    item_name,
    quantity,
    notes
  } = req.body;

  if (!refugee_id || !volunteer_id || !item_name || !quantity)
    return res.status(400).json({
      error: 'refugee_id, volunteer_id, item_name and quantity are required'
    });

  try {
    conn = await getConnection();

    // Verify refugee belongs to shelter
    const refugeeCheck = await conn.execute(
      `SELECT REFUGEE_ID FROM REFUGEE
       WHERE REFUGEE_ID = :refugeeId AND SHELTER_ID = :shelterId`,
      { refugeeId: Number(refugee_id), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (refugeeCheck.rows.length === 0)
      return res.status(403).json({ error: 'Refugee not in this shelter' });

    // Verify volunteer belongs to shelter
    const volunteerCheck = await conn.execute(
      `SELECT VOLUNTEER_ID FROM VOLUNTEER
       WHERE VOLUNTEER_ID = :volunteerId AND SHELTER_ID = :shelterId`,
      { volunteerId: Number(volunteer_id), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (volunteerCheck.rows.length === 0)
      return res.status(403).json({ error: 'Volunteer not in this shelter' });

    // Insert aid distribution record (auto creates task for volunteer)
    const result = await conn.execute(
      `INSERT INTO AID_DISTRIBUTION
         (SHELTER_ID, REFUGEE_ID, VOLUNTEER_ID, ITEM_NAME,
          QUANTITY, DISTRIBUTION_DATE, STATUS, NOTES)
       VALUES
         (:shelterId, :refugeeId, :volunteerId, :itemName,
          :quantity, SYSDATE, 'PENDING', :notes)
       RETURNING DISTRIBUTION_ID INTO :distId`,
      {
        shelterId:   Number(shelterId),
        refugeeId:   Number(refugee_id),
        volunteerId: Number(volunteer_id),
        itemName:    item_name.trim(),
        quantity:    Number(quantity),
        notes:       notes || null,
        distId:      { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    return res.status(201).json({
      message:        'Aid distribution task created',
      distributionId: result.outBinds.distId[0]
    });
  } catch (err) {
    console.error('distributeAid error:', err);
    return res.status(500).json({ error: 'Failed to distribute aid', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

const getAidDistributions = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  
  console.log('=== getAidDistributions ===');
  console.log('shelterId:', shelterId);
  
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT AD.DISTRIBUTION_ID, AD.ITEM_NAME, AD.QUANTITY,
              AD.DISTRIBUTION_DATE, AD.STATUS,
              R.NAME  AS REFUGEE_NAME,
              V.NAME  AS VOLUNTEER_NAME
       FROM AID_DISTRIBUTION AD
       JOIN REFUGEE   R ON AD.REFUGEE_ID   = R.REFUGEE_ID
       LEFT JOIN VOLUNTEER V ON AD.VOLUNTEER_ID = V.VOLUNTEER_ID
       WHERE AD.SHELTER_ID = :shelterId
       ORDER BY AD.DISTRIBUTION_DATE DESC`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    console.log('Rows returned:', result.rows.length);
    return res.json(result.rows);

  } catch (err) {
    console.error('getAidDistributions error:', err.message); // ← full error
    return res.status(500).json({ error: 'Failed to fetch aid distributions', details: err.message });
  } finally {
    await closeConn(conn);
  }
};
// ─── CREATE AID DISTRIBUTION ──────────────────────────────────────────
// ─── CREATE AID DISTRIBUTION ──────────────────────────────────────────
const createAidDistribution = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  const { refugee_id, volunteer_id, item_name, quantity } = req.body;

  if (!refugee_id || !item_name || !quantity)
    return res.status(400).json({
      error: 'refugee_id, item_name and quantity are required'
    });

  if (Number(quantity) <= 0)
    return res.status(400).json({ error: 'Quantity must be greater than 0' });

  try {
    conn = await getConnection();

    // Verify refugee belongs to this shelter
    const refugeeCheck = await conn.execute(
      `SELECT REFUGEE_ID FROM REFUGEE
       WHERE REFUGEE_ID = :refugeeId
       AND   SHELTER_ID = :shelterId`,
      { refugeeId: Number(refugee_id), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (refugeeCheck.rows.length === 0)
      return res.status(404).json({ error: 'Refugee not found in this shelter' });

    // Verify volunteer belongs to this shelter (if provided)
    if (volunteer_id) {
      const volunteerCheck = await conn.execute(
        `SELECT VOLUNTEER_ID FROM VOLUNTEER
         WHERE VOLUNTEER_ID = :volunteerId
         AND   SHELTER_ID   = :shelterId`,
        { volunteerId: Number(volunteer_id), shelterId: Number(shelterId) },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (volunteerCheck.rows.length === 0)
        return res.status(404).json({ error: 'Volunteer not found in this shelter' });
    }

    // Check inventory stock
    const inventoryCheck = await conn.execute(
      `SELECT PRODUCT_ID, QUANTITY AS STOCK
       FROM INVENTORY
       WHERE SHELTER_ID = :shelterId
       AND   UPPER(PRODUCT_NAME) = UPPER(:itemName)`,
      { shelterId: Number(shelterId), itemName: item_name.trim() },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (inventoryCheck.rows.length === 0)
      return res.status(404).json({
        error: `Item '${item_name}' not found in inventory for this shelter`
      });

    const stock = inventoryCheck.rows[0].STOCK;
    if (stock < Number(quantity))
      return res.status(400).json({
        error: `Insufficient stock. Available: ${stock}, Requested: ${quantity}`
      });

    // Deduct from inventory
    await conn.execute(
      `UPDATE INVENTORY
       SET QUANTITY = QUANTITY - :qty
       WHERE PRODUCT_ID = :productId`,
      {
        qty:       Number(quantity),
        productId: inventoryCheck.rows[0].PRODUCT_ID
      }
    );

    // Create aid distribution record
    const result = await conn.execute(
      `INSERT INTO AID_DISTRIBUTION
         (REFUGEE_ID, ITEM_NAME, QUANTITY,
          DISTRIBUTION_DATE, SHELTER_ID, VOLUNTEER_ID)
       VALUES
         (:refugeeId, :itemName, :quantity,
          SYSDATE, :shelterId, :volunteerId)
       RETURNING DISTRIBUTION_ID INTO :distId`,
      {
        refugeeId:   Number(refugee_id),
        itemName:    item_name.trim(),
        quantity:    Number(quantity),
        shelterId:   Number(shelterId),
        volunteerId: volunteer_id ? Number(volunteer_id) : null,
        distId:      { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    return res.status(201).json({
      message:        'Aid distribution created successfully',
      distributionId: result.outBinds.distId[0]
    });

  } catch (err) {
    console.error('createAidDistribution error:', err);
    return res.status(500).json({
      error:   'Failed to create aid distribution',
      details: err.message
    });
  } finally {
    await closeConn(conn);
  }
};
const updateAidDistribution = async (req, res) => {
  let conn;
  const { shelterId, distributionId } = req.params;
  const { volunteer_id, status } = req.body;

  if (!isValidId(shelterId) || !isValidId(distributionId))
    return res.status(400).json({ error: 'Invalid id' });

  try {
    conn = await getConnection();

    // Verify distribution belongs to shelter
    const distCheck = await conn.execute(
      `SELECT DISTRIBUTION_ID, STATUS FROM AID_DISTRIBUTION
       WHERE DISTRIBUTION_ID = :distId AND SHELTER_ID = :shelterId`,
      { distId: Number(distributionId), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (distCheck.rows.length === 0)
      return res.status(404).json({ error: 'Distribution not found in this shelter' });

    // Verify volunteer if provided
    if (volunteer_id) {
      const volunteerCheck = await conn.execute(
        `SELECT VOLUNTEER_ID FROM VOLUNTEER
         WHERE VOLUNTEER_ID = :volunteerId AND SHELTER_ID = :shelterId`,
        { volunteerId: Number(volunteer_id), shelterId: Number(shelterId) },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (volunteerCheck.rows.length === 0)
        return res.status(404).json({ error: 'Volunteer not found in this shelter' });
    }

    const result = await conn.execute(
      `UPDATE AID_DISTRIBUTION
       SET VOLUNTEER_ID = NVL(:volunteerId, VOLUNTEER_ID),
           STATUS       = NVL(:status, STATUS)
       WHERE DISTRIBUTION_ID = :distId
       AND   SHELTER_ID      = :shelterId`,
      {
        volunteerId: volunteer_id ? Number(volunteer_id) : null,
        status:      status || null,
        distId:      Number(distributionId),
        shelterId:   Number(shelterId)
      },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0)
      return res.status(404).json({ error: 'Distribution not found' });

    return res.json({ message: 'Volunteer assigned successfully' });
  } catch (err) {
    console.error('updateAidDistribution error:', err);
    return res.status(500).json({ error: 'Failed to update distribution', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

// ─── MEDICAL RECORDS ──────────────────────────────────────────────────
const getMedicalRecordsByShelterId = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT MR.RECORD_ID, MR.RECORD_DATE, MR.DIAGNOSIS,
              MR.TREATMENT, MR.IS_CRITICAL,
              R.NAME  AS REFUGEE_NAME,  R.REFUGEE_ID,
              D.NAME  AS DOCTOR_NAME,   D.DOCTOR_ID
       FROM MEDICAL_RECORD MR
       JOIN REFUGEE R ON MR.REFUGEE_ID = R.REFUGEE_ID
       JOIN DOCTOR  D ON MR.DOCTOR_ID  = D.DOCTOR_ID
       WHERE R.SHELTER_ID = :shelterId
       ORDER BY MR.RECORD_DATE DESC`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getMedicalRecordsByShelterId error:', err);
    return res.status(500).json({ error: 'Failed to fetch medical records' });
  } finally {
    await closeConn(conn);
  }
};

const getMedicalRecordsByRefugeeId = async (req, res) => {
  let conn;
  const { shelterId, refugeeId } = req.params;
  if (!isValidId(shelterId) || !isValidId(refugeeId))
    return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT MR.RECORD_ID, MR.RECORD_DATE, MR.DIAGNOSIS,
              MR.TREATMENT, MR.IS_CRITICAL,
              D.NAME AS DOCTOR_NAME
       FROM MEDICAL_RECORD MR
       JOIN REFUGEE R ON MR.REFUGEE_ID = R.REFUGEE_ID
       JOIN DOCTOR  D ON MR.DOCTOR_ID  = D.DOCTOR_ID
       WHERE MR.REFUGEE_ID = :refugeeId
       AND   R.SHELTER_ID  = :shelterId
       ORDER BY MR.RECORD_DATE DESC`,
      { refugeeId: Number(refugeeId), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getMedicalRecordsByRefugeeId error:', err);
    return res.status(500).json({ error: 'Failed to fetch medical records' });
  } finally {
    await closeConn(conn);
  }
};

// ─── INCIDENTS ────────────────────────────────────────────────────────
const getIncidentsByShelterId = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT IR.INCIDENT_ID, IR.DATE_REPORTED, IR.DESCRIPTION,
              IR.SEVERITY,
              R.NAME AS REFUGEE_NAME,  R.REFUGEE_ID,
              V.NAME AS VOLUNTEER_NAME, V.VOLUNTEER_ID
       FROM INCIDENT_REPORT IR
       LEFT JOIN REFUGEE   R ON IR.REFUGEE_ID   = R.REFUGEE_ID
       LEFT JOIN VOLUNTEER V ON IR.VOLUNTEER_ID = V.VOLUNTEER_ID
       WHERE IR.SHELTER_ID = :shelterId
       ORDER BY IR.DATE_REPORTED DESC`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getIncidentsByShelterId error:', err);
    return res.status(500).json({ error: 'Failed to fetch incidents' });
  } finally {
    await closeConn(conn);
  }
};

// ─── OVERVIEW / DASHBOARD STATS ───────────────────────────────────────
const getDashboardStats = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();

    // Run all counts in parallel
    const [shelter, refugees, doctors, volunteers,
           camps, incidents, criticalPatients, pendingAid] =
      await Promise.all([
        // Shelter info
        conn.execute(
          `SELECT SHELTER_NAME, TOTAL_CAPACITY, CURR_CAPACITY, CRITICAL_PATIENTS
           FROM SHELTER WHERE SHELTER_ID = :id`,
          { id: Number(shelterId) },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        ),
        // Refugee count
        conn.execute(
          `SELECT COUNT(*) AS TOTAL FROM REFUGEE WHERE SHELTER_ID = :id`,
          { id: Number(shelterId) },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        ),
        // Doctor count
        conn.execute(
          `SELECT COUNT(*) AS TOTAL FROM DOCTOR WHERE SHELTER_ID = :id`,
          { id: Number(shelterId) },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        ),
        // Volunteer count
        conn.execute(
          `SELECT COUNT(*) AS TOTAL FROM VOLUNTEER WHERE SHELTER_ID = :id`,
          { id: Number(shelterId) },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        ),
        // Camp count
        conn.execute(
          `SELECT COUNT(*) AS TOTAL FROM CAMP WHERE SHELTER_ID = :id`,
          { id: Number(shelterId) },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        ),
        // Incident count
        conn.execute(
          `SELECT COUNT(*) AS TOTAL FROM INCIDENT_REPORT WHERE SHELTER_ID = :id`,
          { id: Number(shelterId) },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        ),
        // Critical patients
        conn.execute(
          `SELECT COUNT(*) AS TOTAL
           FROM MEDICAL_RECORD MR
           JOIN REFUGEE R ON MR.REFUGEE_ID = R.REFUGEE_ID
           WHERE R.SHELTER_ID = :id AND MR.IS_CRITICAL = 'Y'`,
          { id: Number(shelterId) },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        ),
        // Pending aid tasks
        conn.execute(
          `SELECT COUNT(*) AS TOTAL
           FROM AID_DISTRIBUTION
           WHERE SHELTER_ID = :id AND STATUS = 'PENDING'`,
          { id: Number(shelterId) },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        ),
      ]);

    return res.json({
      shelter:         shelter.rows[0],
      totalRefugees:   refugees.rows[0].TOTAL,
      totalDoctors:    doctors.rows[0].TOTAL,
      totalVolunteers: volunteers.rows[0].TOTAL,
      totalCamps:      camps.rows[0].TOTAL,
      totalIncidents:  incidents.rows[0].TOTAL,
      criticalPatients: criticalPatients.rows[0].TOTAL,
      pendingAidTasks:  pendingAid.rows[0].TOTAL,
    });
  } catch (err) {
    console.error('getDashboardStats error:', err);
    return res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  } finally {
    await closeConn(conn);
  }
};
// ─── CAMP CRUD ────────────────────────────────────────────────────────
const getCampsByShelterId = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  if (!isValidId(shelterId))
    return res.status(400).json({ error: 'Invalid shelter id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT CAMP_ID, CAMP_NAME, BLOCK, CURR_CAPACITY, TOTAL_CAPACITY
       FROM CAMP
       WHERE SHELTER_ID = :shelterId
       ORDER BY CAMP_ID`,
      { shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('getCampsByShelterId error:', err);
    return res.status(500).json({ error: 'Failed to fetch camps' });
  } finally {
    await closeConn(conn);
  }
};

const getCampById = async (req, res) => {
  let conn;
  const { shelterId, campId } = req.params;
  if (!isValidId(shelterId) || !isValidId(campId))
    return res.status(400).json({ error: 'Invalid id' });
  try {
    conn = await getConnection();
    const result = await conn.execute(
      `SELECT CAMP_ID, CAMP_NAME, BLOCK, CURR_CAPACITY, TOTAL_CAPACITY
       FROM CAMP
       WHERE CAMP_ID    = :campId 
       AND   SHELTER_ID = :shelterId`,
      { campId: Number(campId), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Camp not found in this shelter' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('getCampById error:', err);
    return res.status(500).json({ error: 'Failed to fetch camp' });
  } finally {
    await closeConn(conn);
  }
};

const addCamp = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
  const { camp_name, block, total_capacity } = req.body;

  if (!camp_name || !total_capacity)
    return res.status(400).json({ error: 'camp_name and total_capacity are required' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `INSERT INTO CAMP (CAMP_NAME, BLOCK, SHELTER_ID, CURR_CAPACITY, TOTAL_CAPACITY)
       VALUES (:camp_name, :block, :shelterId, 0, :total_capacity)
       RETURNING CAMP_ID INTO :campId`,
      {
        camp_name:      camp_name.trim(),
        block:          block || null,
        shelterId:      Number(shelterId),
        total_capacity: Number(total_capacity),
        campId:         { dir: oracledb.BIND_OUT, type: oracledb.NUMBER }
      },
      { autoCommit: true }
    );

    return res.status(201).json({
      message: 'Camp created successfully',
      camp_id: result.outBinds.campId[0]
    });
  } catch (err) {
    console.error('addCamp error:', err);
    return res.status(500).json({ error: 'Failed to add camp', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

const updateCamp = async (req, res) => {
  let conn;
  const { shelterId, campId } = req.params;
  const { camp_name, block, total_capacity } = req.body;

  if (!isValidId(shelterId) || !isValidId(campId))
    return res.status(400).json({ error: 'Invalid id' });

  try {
    conn = await getConnection();
    const result = await conn.execute(
      `UPDATE CAMP
       SET CAMP_NAME      = NVL(:camp_name, CAMP_NAME),
           BLOCK          = NVL(:block, BLOCK),
           TOTAL_CAPACITY = NVL(:total_capacity, TOTAL_CAPACITY)
       WHERE CAMP_ID    = :campId
       AND   SHELTER_ID = :shelterId`,
      {
        camp_name:      camp_name      || null,
        block:          block          || null,
        total_capacity: total_capacity ? Number(total_capacity) : null,
        campId:         Number(campId),
        shelterId:      Number(shelterId)
      },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0)
      return res.status(404).json({ error: 'Camp not found in this shelter' });

    return res.json({ message: 'Camp updated successfully' });
  } catch (err) {
    console.error('updateCamp error:', err);
    return res.status(500).json({ error: 'Failed to update camp', details: err.message });
  } finally {
    await closeConn(conn);
  }
};

const deleteCamp = async (req, res) => {
  let conn;
  const { shelterId, campId } = req.params;

  if (!isValidId(shelterId) || !isValidId(campId))
    return res.status(400).json({ error: 'Invalid id' });

  try {
    conn = await getConnection();

    // Check if camp has refugees
    const refugeeCheck = await conn.execute(
      `SELECT COUNT(*) AS TOTAL FROM REFUGEE 
       WHERE CAMP_ID = :campId AND SHELTER_ID = :shelterId`,
      { campId: Number(campId), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (refugeeCheck.rows[0].TOTAL > 0)
      return res.status(400).json({ 
        error: `Cannot delete camp: ${refugeeCheck.rows[0].TOTAL} refugees still assigned` 
      });

    const result = await conn.execute(
      `DELETE FROM CAMP 
       WHERE CAMP_ID    = :campId 
       AND   SHELTER_ID = :shelterId`,
      { campId: Number(campId), shelterId: Number(shelterId) },
      { autoCommit: true }
    );

    if (result.rowsAffected === 0)
      return res.status(404).json({ error: 'Camp not found in this shelter' });

    return res.json({ message: 'Camp deleted successfully' });
  } catch (err) {
    console.error('deleteCamp error:', err);
    return res.status(500).json({ error: 'Failed to delete camp', details: err.message });
  } finally {
    await closeConn(conn);
  }
};
// ─── DISCHARGE REFUGEE (uses stored procedure) ────────────────────────
const dischargeRefugee = async (req, res) => {
  let conn;
  const { shelterId, refugeeId } = req.params;

  if (!isValidId(shelterId) || !isValidId(refugeeId))
    return res.status(400).json({ error: 'Invalid id' });

  try {
    conn = await getConnection();

    // Verify refugee belongs to this shelter
    const refugeeCheck = await conn.execute(
      `SELECT REFUGEE_ID, STATUS FROM REFUGEE 
       WHERE REFUGEE_ID = :refugeeId AND SHELTER_ID = :shelterId`,
      { refugeeId: Number(refugeeId), shelterId: Number(shelterId) },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (refugeeCheck.rows.length === 0)
      return res.status(404).json({ error: 'Refugee not found in this shelter' });

    if (refugeeCheck.rows[0].STATUS === 'DEPARTED')
      return res.status(400).json({ error: 'Refugee is already departed' });

    // Call stored procedure
    await conn.execute(
      `BEGIN REFUGEE_DEPARTED(:ref_id); END;`,
      { ref_id: Number(refugeeId) },
      { autoCommit: true }
    );

    return res.json({ message: 'Refugee discharged successfully' });
  } catch (err) {
    console.error('dischargeRefugee error:', err);
    return res.status(500).json({ error: 'Failed to discharge refugee', details: err.message });
  } finally {
    await closeConn(conn);
  }
};
module.exports = {
  // Coordinator CRUD
  getAllCoordinators,
  getCoordinatorById,
  addCoordinator,
  updateCoordinator,
  deleteCoordinator,
  searchCoordinators,
  getCoordinatorShelter,
  getMyShelf,

  // Refugees
  getRefugeesByShelterId,
  getRefugeesByID,
  getRefugeesByNationality,
  getRefugeesByStatus,
  getCriticalPatients,
  addRefugee,
  assignRefugeeToCamp,

  // Doctors
  getDoctorsByShelterId,
  getDoctorById,

  // Volunteers
  getVolunteersByShelterId,
  getVolunteerById,

  // Camps
  getCampsByShelterId,
  updateInventory,
  // Inventory
  getInventoryByShelterId,

  // Aid Distribution
  distributeAid,
  getAidDistributions,
  createAidDistribution,
  updateAidDistribution,

  // Medical Records
  getMedicalRecordsByShelterId,
  getMedicalRecordsByRefugeeId,

  // Incidents
  getIncidentsByShelterId,

  // Dashboard
  getDashboardStats,
  dischargeRefugee,
  getCampById,
  addCamp,
  updateCamp,
  deleteCamp,
};