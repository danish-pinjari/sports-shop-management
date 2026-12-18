const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Protect all product routes
router.use(isAuthenticated);

// GET /api/products - Get all products
router.get('/', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products ORDER BY id DESC');
        res.json({ success: true, data: products });
    } catch (error) {
        console.error('Fetch products error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch products' });
    }
});

// GET /api/products/low-stock - Get products with stock < 10
router.get('/low-stock', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products WHERE quantity <= 10 ORDER BY quantity ASC');
        res.json({ success: true, data: products });
    } catch (error) {
        console.error('Fetch low stock error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch low stock products' });
    }
});

// POST /api/products - Add product
router.post('/', async (req, res) => {
    try {
        const { name, category, price, quantity, description } = req.body;

        if (!name || !category || price === undefined || quantity === undefined) {
            return res.status(400).json({ success: false, message: 'Required fields missing' });
        }

        const [result] = await db.query(
            'INSERT INTO products (name, category, price, quantity, description) VALUES (?, ?, ?, ?, ?)',
            [name, category, price, quantity, description || '']
        );

        res.json({ success: true, message: 'Product added successfully', id: result.insertId });
    } catch (error) {
        console.error('Add product error:', error);
        res.status(500).json({ success: false, message: 'Failed to add product' });
    }
});

// PUT /api/products/:id - Update product
router.put('/:id', async (req, res) => {
    try {
        const { name, category, price, quantity, description } = req.body;
        const productId = req.params.id;

        await db.query(
            'UPDATE products SET name=?, category=?, price=?, quantity=?, description=? WHERE id=?',
            [name, category, price, quantity, description, productId]
        );

        res.json({ success: true, message: 'Product updated successfully' });
    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ success: false, message: 'Failed to update product' });
    }
});

// DELETE /api/products/:id - Delete product
router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete product' });
    }
});

module.exports = router;