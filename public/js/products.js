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
    loadProducts();
    setupLogout();

    document.getElementById('product-form').addEventListener('submit', handleSaveProduct);
});

async function loadProducts() {
    try {
        const res = await fetch('/api/products');
        const result = await res.json();
        const tbody = document.getElementById('products-table-body');

        if (result.success && result.data.length > 0) {
            tbody.innerHTML = result.data.map(p => `
                <tr>
                    <td>#${p.id}</td>
                    <td><strong>${p.name}</strong></td>
                    <td>${p.category}</td>
                    <td>₹${parseFloat(p.price).toFixed(2)}</td>
                    <td>
                        <span class="${p.quantity <= 10 ? 'badge badge-low' : 'badge badge-ok'}">
                            ${p.quantity} units
                        </span>
                    </td>
                    <td>${p.description || '-'}</td>
                    <td>
                        <button class="btn btn-secondary" onclick="editProduct(${JSON.stringify(p).replace(/"/g, '&quot;')})">Edit</button>
                        <button class="btn btn-danger" onclick="deleteProduct(${p.id})">Delete</button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align: center;">No products found in inventory.</td></tr>`;
        }
    } catch (err) {
        console.error('Failed to load products:', err);
    }
}

function openProductModal() {
    document.getElementById('product-form').reset();
    document.getElementById('product-id').value = '';
    document.getElementById('modal-title').textContent = 'Add New Product';
    document.getElementById('product-modal').classList.add('active');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.remove('active');
}

function editProduct(prod) {
    document.getElementById('product-id').value = prod.id;
    document.getElementById('prod-name').value = prod.name;
    document.getElementById('prod-category').value = prod.category;
    document.getElementById('prod-price').value = prod.price;
    document.getElementById('prod-quantity').value = prod.quantity;
    document.getElementById('prod-description').value = prod.description || '';
    document.getElementById('modal-title').textContent = 'Edit Product';
    document.getElementById('product-modal').classList.add('active');
}

async function handleSaveProduct(e) {
    e.preventDefault();
    const id = document.getElementById('product-id').value;
    const body = {
        name: document.getElementById('prod-name').value,
        category: document.getElementById('prod-category').value,
        price: parseFloat(document.getElementById('prod-price').value),
        quantity: parseInt(document.getElementById('prod-quantity').value),
        description: document.getElementById('prod-description').value
    };

    try {
        const res = await fetch(id ? `/api/products/${id}` : '/api/products', {
            method: id ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const result = await res.json();

        if (result.success) {
            closeProductModal();
            loadProducts();
        } else {
            alert(result.message);
        }
    } catch (err) {
        alert('Failed to save product');
    }
}

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
        const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (result.success) loadProducts();
        else alert(result.message);
    } catch (err) {
        alert('Failed to delete product');
    }
}