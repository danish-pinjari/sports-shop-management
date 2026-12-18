const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.use(isAuthenticated);

// POST /api/sales - Process sale (Transaction based)
router.post('/', async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { customer_id, items, total_amount } = req.body;

        if (!items || items.length === 0 || !total_amount) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Invalid transaction data' });
        }

        // 1. Insert master sales record
        const [saleResult] = await connection.query(
            'INSERT INTO sales (customer_id, total_amount) VALUES (?, ?)',
            [customer_id || null, total_amount]
        );
        const saleId = saleResult.insertId;

        // 2. Insert line items & update product quantities
        for (let item of items) {
            // Check stock availability
            const [prodRows] = await connection.query(
                'SELECT quantity FROM products WHERE id = ? FOR UPDATE',
                [item.product_id]
            );

            if (prodRows.length === 0 || prodRows[0].quantity < item.quantity) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for product ID: ${item.product_id}`
                });
            }

            // Insert line item
            await connection.query(
                'INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)',
                [saleId, item.product_id, item.quantity, item.unit_price, item.subtotal]
            );

            // Deduct stock
            await connection.query(
                'UPDATE products SET quantity = quantity - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        await connection.commit();
        res.json({ success: true, message: 'Sale completed successfully', sale_id: saleId });
    } catch (error) {
        await connection.rollback();
        console.error('Sale transaction error:', error);
        res.status(500).json({ success: false, message: 'Transaction failed' });
    } finally {
        connection.release();
    }
});

// GET /api/sales - Transaction history
router.get('/', async (req, res) => {
    try {
        const query = `
            SELECT s.id, s.total_amount, s.sale_date, c.name AS customer_name, c.phone AS customer_phone
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            ORDER BY s.sale_date DESC
        `;
        const [sales] = await db.query(query);
        res.json({ success: true, data: sales });
    } catch (error) {
        console.error('Fetch sales error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch sales history' });
    }
});

// GET /api/sales/dashboard-stats - High-level metrics
router.get('/dashboard-stats', async (req, res) => {
    try {
        const [[prodCount]] = await db.query('SELECT COUNT(*) AS total_products FROM products');
        const [[custCount]] = await db.query('SELECT COUNT(*) AS total_customers FROM customers');
        const [[salesCount]] = await db.query('SELECT COUNT(*) AS total_sales, COALESCE(SUM(total_amount), 0) AS total_revenue FROM sales');
        const [[lowStockCount]] = await db.query('SELECT COUNT(*) AS low_stock FROM products WHERE quantity <= 10');

        res.json({
            success: true,
            stats: {
                total_products: prodCount.total_products,
                total_customers: custCount.total_customers,
                total_sales: salesCount.total_sales,
                total_revenue: salesCount.total_revenue,
                low_stock: lowStockCount.low_stock
            }
        });
    } catch (error) {
        console.error('Fetch dashboard stats error:', error);
        res.status(500).json({ success: false, message: 'Failed to load stats' });
    }
});

// GET /api/sales/:id - Sale details for printable invoice
router.get('/:id', async (req, res) => {
    try {
        const saleId = req.params.id;
        const [saleRows] = await db.query(`
            SELECT s.id, s.total_amount, s.sale_date, c.name AS customer_name, c.phone, c.address
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            WHERE s.id = ?
        `, [saleId]);

        if (saleRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Sale not found' });
        }

        const [itemRows] = await db.query(`
            SELECT si.*, p.name AS product_name
            FROM sale_items si
            LEFT JOIN products p ON si.product_id = p.id
            WHERE si.sale_id = ?
        `, [saleId]);

        res.json({
            success: true,
            sale: saleRows[0],
            items: itemRows
        });
    } catch (error) {
        console.error('Fetch invoice error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch sale details' });
    }
});

module.exports = router;