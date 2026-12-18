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
    loadCustomers();
    setupLogout();

    document.getElementById('customer-form').addEventListener('submit', handleSaveCustomer);
});

async function loadCustomers() {
    try {
        const res = await fetch('/api/customers');
        const result = await res.json();
        const tbody = document.getElementById('customers-table-body');

        if (result.success && result.data.length > 0) {
            tbody.innerHTML = result.data.map(c => `
                <tr>
                    <td>#${c.id}</td>
                    <td><strong>${c.name}</strong></td>
                    <td>${c.phone}</td>
                    <td>${c.address || '-'}</td>
                    <td>${new Date(c.created_at).toLocaleDateString('en-IN')}</td>
                    <td>
                        <button class="btn btn-secondary" onclick="editCustomer(${JSON.stringify(c).replace(/"/g, '&quot;')})">Edit</button>
                        <button class="btn btn-danger" onclick="deleteCustomer(${c.id})">Delete</button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">No registered customers found.</td></tr>`;
        }
    } catch (err) {
        console.error('Failed to load customers:', err);
    }
}

function openCustomerModal() {
    document.getElementById('customer-form').reset();
    document.getElementById('customer-id').value = '';
    document.getElementById('modal-title').textContent = 'Add New Customer';
    document.getElementById('customer-modal').classList.add('active');
}

function closeCustomerModal() {
    document.getElementById('customer-modal').classList.remove('active');
}

function editCustomer(cust) {
    document.getElementById('customer-id').value = cust.id;
    document.getElementById('cust-name').value = cust.name;
    document.getElementById('cust-phone').value = cust.phone;
    document.getElementById('cust-address').value = cust.address || '';
    document.getElementById('modal-title').textContent = 'Edit Customer Details';
    document.getElementById('customer-modal').classList.add('active');
}

async function handleSaveCustomer(e) {
    e.preventDefault();
    const id = document.getElementById('customer-id').value;
    const body = {
        name: document.getElementById('cust-name').value,
        phone: document.getElementById('cust-phone').value,
        address: document.getElementById('cust-address').value
    };

    try {
        const res = await fetch(id ? `/api/customers/${id}` : '/api/customers', {
            method: id ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const result = await res.json();

        if (result.success) {
            closeCustomerModal();
            loadCustomers();
        } else {
            alert(result.message);
        }
    } catch (err) {
        alert('Failed to save customer');
    }
}

async function deleteCustomer(id) {
    if (!confirm('Are you sure you want to delete this customer?')) return;

    try {
        const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (result.success) loadCustomers();
        else alert(result.message);
    } catch (err) {
        alert('Failed to delete customer');
    }
}