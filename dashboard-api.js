import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const PRICES_FILE = path.join(__dirname, 'prices.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// Helper to read prices from JSON
export function getPrices() {
    try {
        if (!fs.existsSync(PRICES_FILE)) {
            fs.writeFileSync(PRICES_FILE, JSON.stringify({}, null, 2));
        }
        const data = fs.readFileSync(PRICES_FILE, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading prices file:", err);
        return {};
    }
}

// Helper to save prices to JSON (Restored as requested)
export function savePrices(prices) {
    try {
        fs.writeFileSync(PRICES_FILE, JSON.stringify(prices, null, 2));
        return true;
    } catch (err) {
        console.error("Error saving prices file:", err);
        return false;
    }
}

// Simple Auth Middleware
export const authenticate = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (authHeader === ADMIN_PASSWORD) {
        next();
    } else {
        res.status(401).send('Unauthorized');
    }
};

/* ---------------- ADMIN API ROUTES ---------------- */
router.get('/prices', authenticate, (req, res) => {
    res.json(getPrices());
});

router.post('/prices', authenticate, (req, res) => {
    const { name, price } = req.body;
    if (!name || !price) return res.status(400).send('Missing fields');
    
    const prices = getPrices();
    prices[name] = price;
    if (savePrices(prices)) {
        res.sendStatus(200);
    } else {
        res.sendStatus(500);
    }
});

router.delete('/prices', authenticate, (req, res) => {
    const { name } = req.body;
    const prices = getPrices();
    delete prices[name];
    if (savePrices(prices)) {
        res.sendStatus(200);
    } else {
        res.sendStatus(500);
    }
});

export default router;
