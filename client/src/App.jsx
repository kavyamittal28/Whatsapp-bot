import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = '/api';

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [activeTab, setActiveTab] = useState('config');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  // Configuration state
  const [config, setConfig] = useState({
    greeting_message: '',
    info_text: '',
    contact_email: '',
    contact_phone: ''
  });

  // Prices state
  const [prices, setPrices] = useState({});
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [editingPrice, setEditingPrice] = useState(null);

  // Price templates
  const priceTemplates = [
    { name: 'Barley / Jau (KW)', price: '2200' },
    { name: 'Mustard / Sarso (KW)', price: '6500' },
    { name: 'Wheat / Kanak (KW)', price: '2735' },
    { name: 'Rice / Chawal (KW)', price: '3200' }
  ];

  // Show notification
  const showMessage = (text, type) => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(''), 3000);
  };

  // Axios instance with auth
  const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Authorization': adminPassword
    }
  });

  // Login handler
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await apiClient.get('/config');
      setAuthenticated(true);
      setConfig(response.data);
      showMessage('Logged in successfully', 'success');
      // Load prices after successful config load
      loadPrices();
    } catch (error) {
      showMessage('Invalid password', 'error');
      setAdminPassword('');
    } finally {
      setLoading(false);
    }
  };

  // Load prices
  const loadPrices = async () => {
    try {
      const response = await apiClient.get('/prices');
      setPrices(response.data);
    } catch (error) {
      console.error('Error loading prices:', error);
    }
  };

  // Save configuration
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!config.greeting_message || !config.info_text) {
      showMessage('Please fill all required fields', 'error');
      return;
    }

    try {
      setLoading(true);
      await apiClient.post('/config', config);
      showMessage('Configuration saved successfully', 'success');
    } catch (error) {
      showMessage('Error saving configuration', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Save or update price
  const handleSavePrice = async (e) => {
    e.preventDefault();
    if (!productName || !productPrice) {
      showMessage('Please fill all fields', 'error');
      return;
    }

    try {
      setLoading(true);
      await apiClient.post('/prices', {
        name: productName,
        price: productPrice
      });
      showMessage(`Price "${productName}" saved successfully`, 'success');
      setProductName('');
      setProductPrice('');
      setEditingPrice(null);
      loadPrices();
    } catch (error) {
      showMessage('Error saving price', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Delete price
  const handleDeletePrice = async (name) => {
    if (!window.confirm(`Delete "${name}" from prices?`)) return;

    try {
      setLoading(true);
      await apiClient.delete('/prices', {
        data: { name }
      });
      showMessage(`"${name}" deleted successfully`, 'success');
      loadPrices();
    } catch (error) {
      showMessage('Error deleting price', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Edit price
  const handleEditPrice = (name, price) => {
    setProductName(name);
    setProductPrice(price);
    setEditingPrice(name);
  };

  // Add template price
  const handleAddTemplate = (templateName, templatePrice) => {
    setProductName(templateName);
    setProductPrice(templatePrice);
    setEditingPrice(null);
  };

  // Logout
  const handleLogout = () => {
    setAuthenticated(false);
    setAdminPassword('');
    setConfig({
      greeting_message: '',
      info_text: '',
      contact_email: '',
      contact_phone: ''
    });
    setPrices({});
    showMessage('Logged out', 'info');
  };

  if (!authenticated) {
    return (
      <div className="login-container">
        <div className="login-box">
          <h1>WhatsApp Bot Admin</h1>
          <form onSubmit={handleLogin}>
            <input
              type="password"
              placeholder="Enter admin password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              disabled={loading}
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          {message && (
            <div className={`message message-${messageType}`}>
              {message}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>WhatsApp Bot Admin Dashboard</h1>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'config' ? 'active' : ''}`}
          onClick={() => setActiveTab('config')}
        >
          Configuration
        </button>
        <button
          className={`tab-btn ${activeTab === 'prices' ? 'active' : ''}`}
          onClick={() => setActiveTab('prices')}
        >
          Prices
        </button>
      </div>

      {message && (
        <div className={`message message-${messageType}`}>
          {message}
        </div>
      )}

      {/* Configuration Tab */}
      {activeTab === 'config' && (
        <div className="tab-content">
          <h2>Bot Configuration</h2>
          <form onSubmit={handleSaveConfig}>
            <div className="form-group">
              <label>Greeting Message *</label>
              <textarea
                value={config.greeting_message}
                onChange={(e) => setConfig({ ...config, greeting_message: e.target.value })}
                placeholder="Message shown when user first contacts bot"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label>Info Text *</label>
              <textarea
                value={config.info_text}
                onChange={(e) => setConfig({ ...config, info_text: e.target.value })}
                placeholder="Information about your service"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label>Contact Email</label>
              <input
                type="email"
                value={config.contact_email}
                onChange={(e) => setConfig({ ...config, contact_email: e.target.value })}
                placeholder="admin@example.com"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label>Contact Phone</label>
              <input
                type="tel"
                value={config.contact_phone}
                onChange={(e) => setConfig({ ...config, contact_phone: e.target.value })}
                placeholder="+1234567890"
                disabled={loading}
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Saving...' : 'Save Configuration'}
            </button>
          </form>
        </div>
      )}

      {/* Prices Tab */}
      {activeTab === 'prices' && (
        <div className="tab-content">
          <h2>Price Management</h2>

          {/* Price Templates */}
          <div className="templates-section">
            <h3>Quick Templates</h3>
            <div className="templates-grid">
              {priceTemplates.map((template) => (
                <button
                  key={template.name}
                  className="template-btn"
                  onClick={() => handleAddTemplate(template.name, template.price)}
                >
                  <div>{template.name}</div>
                  <div>{template.price}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Add/Edit Price Form */}
          <div className="add-price-section">
            <h3>{editingPrice ? `Edit: ${editingPrice}` : 'Add New Price'}</h3>
            <form onSubmit={handleSavePrice}>
              <div className="form-row">
                <input
                  type="text"
                  placeholder="Product name (e.g., Basic Plan)"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  disabled={loading}
                />
                <input
                  type="text"
                  placeholder="Price (e.g., $10/month)"
                  value={productPrice}
                  onChange={(e) => setProductPrice(e.target.value)}
                  disabled={loading}
                />
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : editingPrice ? 'Update' : 'Add'}
                </button>
                {editingPrice && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setProductName('');
                      setProductPrice('');
                      setEditingPrice(null);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* WhatsApp Preview */}
          <div className="whatsapp-preview">
            <h3>WhatsApp Message Preview</h3>
            <div className="preview-box">
              <div className="preview-label">WhatsApp Bot</div>
              <div className="preview-message-container">
                <div className="preview-message">
                  <p>Our Current Prices:</p>
                  {Object.keys(prices).length === 0 ? (
                    <p className="no-data">No prices added yet</p>
                  ) : (
                    Object.entries(prices).map(([name, price]) => (
                      <p key={name}>• {name}: {price}</p>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Current Prices */}
          <div className="prices-list">
            <h3>Current Prices</h3>
            {Object.keys(prices).length === 0 ? (
              <p className="no-prices">No prices added yet</p>
            ) : (
              <div className="prices-grid">
                {Object.entries(prices).map(([name, price]) => (
                  <div key={name} className="price-card">
                    <div className="price-name">{name}</div>
                    <div className="price-value">{price}</div>
                    <div className="price-actions">
                      <button
                        className="btn-edit"
                        onClick={() => handleEditPrice(name, price)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => handleDeletePrice(name)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
