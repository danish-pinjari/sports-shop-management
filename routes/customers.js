const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.use(isAuthenticated);

// GET /api/customers - Get all customers
router.get('/', async (req, res) => {
    try {
        const [customers] = await db.query('SELECT * FROM customers ORDER BY id DESC');
        res.json({ success: true, data: customers });
    } catch (error) {
        console.error('Fetch customers error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch customers' });
    }
});

// POST /api/customers - Add customer
router.post('/', async (req, res) => {
    try {
        const { name, phone, address } = req.body;

        if (!name || !phone) {
            return res.status(400).json({ success: false, message: 'Name and Phone are required' });
        }

        const [result] = await db.query(
            'INSERT INTO customers (name, phone, address) VALUES (?, ?, ?)',
            [name, phone, address || '']
        );

        res.json({ success: true, message: 'Customer added successfully', id: result.insertId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Phone number already registered' });
        }
        console.error('Add customer error:', error);
        res.status(500).json({ success: false, message: 'Failed to add customer' });
    }
});

// PUT /api/customers/:id - Update customer
router.put('/:id', async (req, res) => {
    try {
        const { name, phone, address } = req.body;
        await db.query(
            'UPDATE customers SET name=?, phone=?, address=? WHERE id=?',
            [name, phone, address, req.params.id]
        );
        res.json({ success: true, message: 'Customer updated successfully' });
    } catch (error) {
        console.error('Update customer error:', error);
        res.status(500).json({ success: false, message: 'Failed to update customer' });
    }
});

// DELETE /api/customers/:id - Delete customer
router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM customers WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Customer deleted successfully' });
    } catch (error) {
        console.error('Delete customer error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete customer' });
    }
});

module.exports = router;