import express from 'express';
import { 
    getBotConfig, 
    updateBotConfig, 
    getPrices, 
    addPrice, 
    deletePrice 
} from './db.js';

const router = express.Router();
const ADMIN_PASSWORD = 'admin123';

// Simple Auth Middleware
export const authenticate = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (authHeader === ADMIN_PASSWORD) {
        next();
    } else {
        res.status(401).send('Unauthorized');
    }
};

/* ========== BOT CONFIG ENDPOINTS ========== */

// Get all bot configuration
router.get('/config', authenticate, async (req, res) => {
    try {
        const config = await getBotConfig();
        res.json(config);
    } catch (err) {
        console.error('Error fetching config:', err);
        res.status(500).send('Error fetching config');
    }
});

// Update bot configuration (greeting, info, contact)
router.post('/config', authenticate, async (req, res) => {
    try {
        const { greeting_message, info_text, contact_email, contact_phone } = req.body;
        
        if (!greeting_message || !info_text) {
            return res.status(400).send('Missing required fields');
        }

        await updateBotConfig({
            greeting_message,
            info_text,
            contact_email: contact_email || '',
            contact_phone: contact_phone || ''
        });

        res.sendStatus(200);
    } catch (err) {
        console.error('Error updating config:', err);
        res.status(500).send('Error updating config');
    }
});

/* ========== PRICES ENDPOINTS ========== */

// Get all prices
router.get('/prices', authenticate, async (req, res) => {
    try {
        const prices = await getPrices();
        res.json(prices);
    } catch (err) {
        console.error('Error fetching prices:', err);
        res.status(500).send('Error fetching prices');
    }
});

// Add or update a price
router.post('/prices', authenticate, async (req, res) => {
    try {
        const { name, price } = req.body;
        if (!name || !price) {
            return res.status(400).send('Missing fields');
        }
        
        await addPrice(name, price);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error saving price:', err);
        res.status(500).send('Error saving price');
    }
});

// Delete a price
router.delete('/prices', authenticate, async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) {
            return res.status(400).send('Missing name');
        }
        
        await deletePrice(name);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error deleting price:', err);
        res.status(500).send('Error deleting price');
    }
});

/* ========== PUBLIC ENDPOINTS (for bot) ========== */

// Get public prices (no auth needed)
router.get('/public/prices', async (req, res) => {
    try {
        const prices = await getPrices();
        res.json(prices);
    } catch (err) {
        console.error('Error fetching prices:', err);
        res.status(500).send('Error fetching prices');
    }
});

// Get public config (greeting, info, contact)
router.get('/public/config', async (req, res) => {
    try {
        const config = await getBotConfig();
        res.json(config);
    } catch (err) {
        console.error('Error fetching config:', err);
        res.status(500).send('Error fetching config');
    }
});

export { getPrices, getBotConfig, updateBotConfig };
export default router;
