let adminPassword = '';

function login() {
    adminPassword = document.getElementById('password-input').value;
    loadPrices();
}

async function loadPrices() {
    const response = await fetch('/api/prices', {
        headers: { 'Authorization': adminPassword }
    });
    
    if (response.status === 401) {
        alert('Invalid password');
        return;
    }

    document.getElementById('auth-overlay').style.display = 'none';
    const prices = await response.json();
    const list = document.getElementById('product-list');
    list.innerHTML = '<h4>Current Products</h4>';
    
    for (const [name, price] of Object.entries(prices)) {
        const div = document.createElement('div');
        div.className = 'product-item';
        div.innerHTML = `
            <div class="product-info">
                <span class="product-name">${name}</span><br>
                <span class="product-price">${price}</span>
            </div>
            <button onclick="editProduct('${name}', '${price}')">Edit</button>
            <button class="delete" onclick="deleteProduct('${name}')">Delete</button>
        `;
        list.appendChild(div);
    }
}

async function saveProduct() {
    const name = document.getElementById('product-name').value;
    const price = document.getElementById('product-price').value;

    if (!name || !price) return alert('Please fill both fields');

    const response = await fetch('/api/prices', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': adminPassword 
        },
        body: JSON.stringify({ name, price })
    });

    if (response.ok) {
        document.getElementById('product-name').value = '';
        document.getElementById('product-price').value = '';
        loadPrices();
    } else {
        alert('Error saving product');
    }
}

async function deleteProduct(name) {
    if (!confirm(`Delete ${name}?`)) return;

    await fetch('/api/prices', {
        method: 'DELETE',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': adminPassword 
        },
        body: JSON.stringify({ name })
    });
    loadPrices();
}

function editProduct(name, price) {
    document.getElementById('product-name').value = name;
    document.getElementById('product-price').value = price;
}
