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
const getAllInventory = async (req, res) => {
  let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT I.PRODUCT_ID,I.PRODUCT_NAME,I.CATEGORY,S.SHELTER_ID,S.SHELTER_NAME,I.QUANTITY,I.EXP_DATE,I.IN_DATE,I.LOW_ALERT FROM INVENTORY I LEFT JOIN SHELTER S ON S.SHELTER_ID=I.SHELTER_ID
            `,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (e) {
        console.error('Error fetching inventory:', e);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        await closeConn(conn);
    }
};

const getInventoryById = async (req, res) => {
  let conn;
  const id = req.params.id;
  try{
    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid product id' });
    }
    conn = await getConnection();
    const result = await conn.execute(
        `SELECT I.PRODUCT_ID,I.PRODUCT_NAME,I.CATEGORY,S.SHELTER_ID,S.SHELTER_NAME,I.QUANTITY,I.EXP_DATE,I.IN_DATE,I.LOW_ALERT FROM INVENTORY I LEFT JOIN SHELTER S ON S.SHELTER_ID=I.SHELTER_ID WHERE I.PRODUCT_ID = :id`,
        [id],
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(result.rows[0]);
  } catch (e) {
    console.error('Error fetching inventory by id:', e);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    await closeConn(conn);
  }
};
const getInventoryForShelter = async (req, res) => {
  let conn;
  const shelterId = req.params.shelterId;
    try{
        if (!isValidId(shelterId)) {
            return res.status(400).json({ error: 'Invalid shelter id' });
        }
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT I.PRODUCT_ID,I.PRODUCT_NAME,I.CATEGORY,S.SHELTER_ID,S.SHELTER_NAME,I.QUANTITY,I.EXP_DATE,I.IN_DATE,I.LOW_ALERT FROM INVENTORY I LEFT JOIN SHELTER S ON S.SHELTER_ID=I.SHELTER_ID WHERE S.SHELTER_ID = :shelterId`,
            [shelterId],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (e) {
        console.error('Error fetching inventory for shelter:', e);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        await closeConn(conn);
    }
};
const getLowAlertInventory = async (req, res) => {
    let conn;
    try{
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT* FROM v_low_Stock`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (e) {
        console.error('Error fetching low alert inventory:', e);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        await closeConn(conn);
    }
};
const getExpiringInventory = async (req, res) => {
    let conn;
    try{
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT* FROM v_near_expiry_stock`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (e) {
        console.error('Error fetching expiring inventory:', e);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        await closeConn(conn);
    }
};
const editInventory = async (req, res) => {

    let conn;

    const id = req.params.id;

    const {
        product_name,
        category,
        shelter_id,
        quantity,
        exp_date,
        in_date,
        low_alert
    } = req.body;

    try {

        if (!isValidId(id)) {
            return res.status(400).json({ error: 'Invalid product id' });
        }

        if (shelter_id && !isValidId(shelter_id)) {
            return res.status(400).json({ error: 'Invalid shelter id' });
        }

        conn = await getConnection();

        const result = await conn.execute(

            `UPDATE INVENTORY
             SET
                PRODUCT_NAME = :product_name,
                CATEGORY     = :category,
                SHELTER_ID   = :shelter_id,
                QUANTITY     = :quantity,
                EXP_DATE     = TO_DATE(:exp_date, 'YYYY-MM-DD'),
                IN_DATE      = TO_DATE(:in_date, 'YYYY-MM-DD'),
                LOW_ALERT    = :low_alert
             WHERE PRODUCT_ID = :id`,

            {
                id,
                product_name,
                category,
                shelter_id,
                quantity,
                exp_date,
                in_date,
                low_alert
            },

            {
                autoCommit: true
            }
        );

        if (result.rowsAffected === 0) {
            return res.status(404).json({
                error: 'Product not found'
            });
        }

        res.json({
            message: 'Inventory updated successfully'
        });

    } catch (e) {

        console.error('Error updating inventory:', e);

        res.status(500).json({
            error: e.message
        });

    } finally {
        await closeConn(conn);
    }
};
const deleteInventory = async (req, res) => {
    let conn;
    const id = req.params.id;
    try{
        if (!isValidId(id)) {
            return res.status(400).json({ error: 'Invalid product id' });
        }
        conn = await getConnection();
        const result = await conn.execute(
            `DELETE FROM INVENTORY WHERE PRODUCT_ID = :id`,
            {
                id: Number(id)
            },
            { autoCommit: true ,
            outFormat: oracledb.OUT_FORMAT_OBJECT }
        );  
        if (result.rowsAffected === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json({ message: 'Inventory deleted successfully' });
    } catch (e) {
        console.error('Error deleting inventory:', e);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        await closeConn(conn);
    }
};
const addInventory = async (req, res) => {
    let conn;

    const {
        product_name,
        category,
        shelter_id,
        quantity,
        exp_date,
        in_date,
        low_alert
    } = req.body;

    try {

        if (!product_name) {
            return res.status(400).json({ error: 'Product name is required' });
        }

        if (shelter_id && !isValidId(shelter_id)) {
            return res.status(400).json({ error: 'Invalid shelter id' });
        }

        conn = await getConnection();

        await conn.execute(
            `INSERT INTO INVENTORY
            (PRODUCT_NAME, CATEGORY, SHELTER_ID, QUANTITY, EXP_DATE, IN_DATE, LOW_ALERT)
            VALUES
            (:product_name, :category, :shelter_id, :quantity,
             TO_DATE(:exp_date, 'YYYY-MM-DD'),
             TO_DATE(:in_date, 'YYYY-MM-DD'),
             :low_alert)`,

            {
                product_name,
                category,
                shelter_id,
                quantity,
                exp_date,
                in_date,
                low_alert
            },

            {
                autoCommit: true
            }
        );

        res.status(201).json({
            message: 'Inventory added successfully'
        });

    } catch (e) {

        console.error('Error adding inventory:', e);

        res.status(500).json({
            error: e.message
        });

    } finally {
        await closeConn(conn);
    }
};
module.exports = {
  getAllInventory,
  getInventoryById,
    getInventoryForShelter,
    getLowAlertInventory,
    getExpiringInventory,
    editInventory,
    deleteInventory,
    addInventory
};
