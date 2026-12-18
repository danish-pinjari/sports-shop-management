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

let availableProducts = [];
let cart = [];

document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    setupLogout();
    await loadSelectOptions();
});

async function loadSelectOptions() {
    try {
        const custRes = await fetch('/api/customers');
        const custData = await custRes.json();
        const custSelect = document.getElementById('select-customer');
        if (custData.success) {
            custSelect.innerHTML = '<option value="">-- Guest Customer --</option>' +
                custData.data.map(c => `<option value="${c.id}">${c.name} (${c.phone})</option>`).join('');
        }

        const prodRes = await fetch('/api/products');
        const prodData = await prodRes.json();
        const prodSelect = document.getElementById('select-product');
        if (prodData.success) {
            availableProducts = prodData.data;
            prodSelect.innerHTML = '<option value="">-- Choose Product --</option>' +
                availableProducts.map(p => `<option value="${p.id}" ${p.quantity <= 0 ? 'disabled' : ''}>
                    ${p.name} - ₹${p.price} (${p.quantity} in stock)
                </option>`).join('');
        }
    } catch (err) {
        console.error('Failed to load select dropdowns:', err);
    }
}

function addToCart() {
    const prodId = parseInt(document.getElementById('select-product').value);
    const qty = parseInt(document.getElementById('item-qty').value);

    if (!prodId || qty <= 0) {
        alert('Please select a valid product and quantity');
        return;
    }

    const prod = availableProducts.find(p => p.id === prodId);
    if (!prod) return;

    if (qty > prod.quantity) {
        alert(`Only ${prod.quantity} units available in stock!`);
        return;
    }

    const existingIndex = cart.findIndex(item => item.product_id === prodId);
    if (existingIndex > -1) {
        if (cart[existingIndex].quantity + qty > prod.quantity) {
            alert(`Cannot add more. Total in cart exceeds available stock (${prod.quantity}).`);
            return;
        }
        cart[existingIndex].quantity += qty;
        cart[existingIndex].subtotal = cart[existingIndex].quantity * cart[existingIndex].unit_price;
    } else {
        cart.push({
            product_id: prod.id,
            product_name: prod.name,
            unit_price: parseFloat(prod.price),
            quantity: qty,
            subtotal: parseFloat(prod.price) * qty
        });
    }

    updateCartUI();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartUI();
}

function updateCartUI() {
    const tbody = document.getElementById('cart-table-body');
    const grandTotalEl = document.getElementById('grand-total');

    if (cart.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center;">Cart is empty</td></tr>`;
        grandTotalEl.textContent = '₹0.00';
        return;
    }

    let total = 0;
    tbody.innerHTML = cart.map((item, index) => {
        total += item.subtotal;
        return `
            <tr>
                <td>${item.product_name}</td>
                <td>${item.quantity}</td>
                <td>₹${item.unit_price.toFixed(2)}</td>
                <td>₹${item.subtotal.toFixed(2)}</td>
                <td>
                    <button class="btn btn-danger" style="padding: 4px 8px; font-size: 0.75rem;" onclick="removeFromCart(${index})">Remove</button>
                </td>
            </tr>
        `;
    }).join('');

    grandTotalEl.textContent = `₹${total.toFixed(2)}`;
}

async function processCheckout() {
    if (cart.length === 0) {
        alert('Cart is empty. Please add items before checking out.');
        return;
    }

    const customerId = document.getElementById('select-customer').value || null;
    const grandTotal = cart.reduce((sum, item) => sum + item.subtotal, 0);

    try {
        const res = await fetch('/api/sales', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ customer_id: customerId, items: cart, total_amount: grandTotal })
        });
        const result = await res.json();

        if (result.success) {
            await showInvoice(result.sale_id);
            cart = [];
            updateCartUI();
            await loadSelectOptions();
        } else {
            alert(result.message);
        }
    } catch (err) {
        alert('Failed to process checkout transaction.');
    }
}

async function showInvoice(saleId) {
    try {
        const res = await fetch(`/api/sales/${saleId}`);
        const data = await res.json();

        if (data.success) {
            const sale = data.sale;
            const items = data.items;

            document.getElementById('invoice-details').innerHTML = `
                <div style="margin-bottom: 15px; font-size: 0.9rem;">
                    <p><strong>Invoice ID:</strong> #INV-${sale.id}</p>
                    <p><strong>Date:</strong> ${new Date(sale.sale_date).toLocaleString('en-IN')}</p>
                    <p><strong>Customer Name:</strong> ${sale.customer_name || 'Guest'}</p>
                    <p><strong>Phone:</strong> ${sale.phone || 'N/A'}</p>
                </div>
                <table style="width: 100%; font-size: 0.9rem; margin-bottom: 15px;">
                    <thead>
                        <tr>
                            <th>Item</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th>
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
                <div style="text-align: right; font-size: 1.2rem; font-weight: bold; color: var(--primary-dark);">
                    Grand Total: ₹${parseFloat(sale.total_amount).toFixed(2)}
                </div>
            `;
            document.getElementById('invoice-modal').classList.add('active');
        }
    } catch (err) {
        console.error('Failed to render invoice:', err);
    }
}

function closeInvoiceModal() {
    document.getElementById('invoice-modal').classList.remove('active');
}