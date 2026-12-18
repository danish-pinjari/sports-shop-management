const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const customerRoutes = require('./routes/customers');
const salesRoutes = require('./routes/sales');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session Configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'super_secret_sports_shop_key_2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Localhost aur HTTP ke liye false (HTTPS proxy ke liye trust proxy set kar sakte hain)
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 24 // 1 day
    }
}));

// Static Frontend Files
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/sales', salesRoutes);

// Default Root Route -> Login page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Local Development Server
if (require.main === module) {
    app.listen(PORT, () => {
        console.log('================================================');
        console.log(' Sports Shop Management System running on:');
        console.log(` http://localhost:${PORT}`);
        console.log('================================================');
    });
}

// Export for Vercel Serverless Deployment
module.exports = app;