document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    loadDashboardMetrics();
    loadLowStock();
    loadRecentSales();
    setupLogout();
    
    // Display current date
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
        dateEl.textContent = new Date().toLocaleDateString('en-IN', {
            weekday: 'long', year: 'numeric', month: 'short', day: 'numeric'
        });
    }
});

async function checkAuth() {
    try {
        const res = await fetch('/api/auth/check');
        const data = await res.json();
        if (!data.authenticated) {
            window.location.href = '/login.html';
        }
    } catch (err) {
        window.location.href = '/login.html';
    }
}

function setupLogout() {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            window.location.href = '/login.html';
        });
    }
}

async function loadDashboardMetrics() {
    try {
        const res = await fetch('/api/sales/dashboard-stats');
        const result = await res.json();
        if (result.success) {
            const stats = result.stats;
            document.getElementById('total-products').textContent = stats.total_products;
            document.getElementById('total-customers').textContent = stats.total_customers;
            document.getElementById('total-sales').textContent = stats.total_sales;
            document.getElementById('total-revenue').textContent = `₹${parseFloat(stats.total_revenue).toFixed(2)}`;
        }
    } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
    }
}

async function loadLowStock() {
    try {
        const res = await fetch('/api/products/low-stock');
        const result = await res.json();
        const tbody = document.getElementById('low-stock-table');
        
        if (result.success && result.data.length > 0) {
            tbody.innerHTML = result.data.map(p => `
                <tr>
                    <td><strong>${p.name}</strong></td>
                    <td>${p.category}</td>
                    <td>₹${parseFloat(p.price).toFixed(2)}</td>
                    <td style="color: var(--danger); font-weight: bold;">${p.quantity}</td>
                    <td><span class="badge badge-low">Low Stock</span></td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--success);">All stock levels are sufficient!</td></tr>`;
        }
    } catch (err) {
        console.error('Failed to load low stock items:', err);
    }
}

async function loadRecentSales() {
    try {
        const res = await fetch('/api/sales');
        const result = await res.json();
        const tbody = document.getElementById('recent-sales-table');

        if (result.success && result.data.length > 0) {
            const recent = result.data.slice(0, 5); // Take top 5 recent sales
            tbody.innerHTML = recent.map(s => `
                <tr>
                    <td>#INV-${s.id}</td>
                    <td>${s.customer_name || 'Guest'}</td>
                    <td>${new Date(s.sale_date).toLocaleString('en-IN')}</td>
                    <td style="font-weight: bold; color: var(--brand-orange);">₹${parseFloat(s.total_amount).toFixed(2)}</td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align: center;">No transactions recorded yet.</td></tr>`;
        }
    } catch (err) {
        console.error('Failed to load recent sales:', err);
    }
}