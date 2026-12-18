async function checkAuth() {
    try {
        const res = await fetch('/api/auth/check');
        const data = await res.json();
        if (!data.authenticated) window.location.href = '/login.html';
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

document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    setupLogout();
    loadSalesHistory();
});

async function loadSalesHistory() {
    try {
        const res = await fetch('/api/sales');
        const result = await res.json();
        const tbody = document.getElementById('sales-table-body');

        if (result.success && result.data.length > 0) {
            tbody.innerHTML = result.data.map(s => `
                <tr>
                    <td>#INV-${s.id}</td>
                    <td><strong>${s.customer_name || 'Guest'}</strong></td>
                    <td>${s.customer_phone || '-'}</td>
                    <td>${new Date(s.sale_date).toLocaleString('en-IN')}</td>
                    <td style="font-weight: bold; color: var(--brand-orange);">₹${parseFloat(s.total_amount).toFixed(2)}</td>
                    <td>
                        <button class="btn btn-secondary" onclick="viewSaleDetail(${s.id})">View Invoice</button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">No transactions found in ledger.</td></tr>`;
        }
    } catch (err) {
        console.error('Failed to load sales history:', err);
    }
}

async function viewSaleDetail(saleId) {
    try {
        const res = await fetch(`/api/sales/${saleId}`);
        const data = await res.json();

        if (data.success) {
            const sale = data.sale;
            const items = data.items;

            document.getElementById('sale-detail-content').innerHTML = `
                <div style="margin-bottom: 15px; font-size: 0.9rem;">
                    <p><strong>Invoice Number:</strong> #INV-${sale.id}</p>
                    <p><strong>Date:</strong> ${new Date(sale.sale_date).toLocaleString('en-IN')}</p>
                    <p><strong>Customer:</strong> ${sale.customer_name || 'Guest'}</p>
                    <p><strong>Contact:</strong> ${sale.phone || 'N/A'}</p>
                </div>
                <table style="width: 100%; font-size: 0.9rem; margin-bottom: 15px;">
                    <thead>
                        <tr>
                            <th>Item Name</th><th>Qty</th><th>Price</th><th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(i => `
                            <tr>
                                <td>${i.product_name}</td>
                                <td>${i.quantity}</td>
                                <td>₹${parseFloat(i.unit_price).toFixed(2)}</td>
                                <td>₹${parseFloat(i.subtotal).toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <div style="text-align: right; font-size: 1.2rem; font-weight: bold; color: var(--brand-orange);">
                    Total Paid: ₹${parseFloat(sale.total_amount).toFixed(2)}
                </div>
            `;
            document.getElementById('sale-detail-modal').classList.add('active');
        }
    } catch (err) {
        alert('Failed to load invoice details.');
    }
}

function closeSaleModal() {
    document.getElementById('sale-detail-modal').classList.remove('active');
}