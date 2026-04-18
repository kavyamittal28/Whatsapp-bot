import express from 'express';
import axios from 'axios';
import dotenv from 'dotenv';
import dashboardRouter from './dashboard-api.js';
import { initializeDB, getBotConfig, getPrices, getUserState, updateUserState } from './db.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static('dashboard'));

// Mount Dashboard API
app.use('/api', dashboardRouter);

const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const API_VERSION = process.env.API_VERSION;

/* ============ INITIALIZE DATABASE ============ */
await initializeDB();

/* ============ WHATSAPP BOT LOGIC ============ */

// Receive message (POST /webhook)
app.post('/webhook', async (req, res) => {
    const body = req.body;

    if (body.object === 'whatsapp_business_account') {
        if (
            body.entry &&
            body.entry[0].changes &&
            body.entry[0].changes[0].value.messages &&
            body.entry[0].changes[0].value.messages[0]
        ) {
            const message = body.entry[0].changes[0].value.messages[0];
            const from = message.from; 
            const msgType = message.type;

            if (msgType === 'text') {
                const incomingText = message.text.body.toLowerCase().trim();
                
                if (incomingText === 'reset' || incomingText === 'home') {
                    await sendWelcome(from);
                    return res.sendStatus(200);
                }

                let userState = await getUserState(from);
                
                if (!userState) {
                    await sendWelcome(from);
                    return res.sendStatus(200);
                } 
                
                if (userState.current_step === 'awaiting_details') {
                    await updateUserState(from, 'completed', {});
                    await sendButtonReply(from, "Thank you! We have received your details and will contact you soon.", [
                        { id: "main_menu_btn", title: "Back to Home" }
                    ]);
                }
                else {
                    await sendReply(from, "How can I help you today? Reply 'Home' for the main menu.");
                }

            } else if (msgType === 'interactive') {
                const buttonId = message.interactive.button_reply.id;
                const prices = await getPrices();
                const config = await getBotConfig();

                if (buttonId === 'prices_btn') {
                    const priceText = "Our Current Prices:\n" + 
                                Object.entries(prices).map(([item, price]) => `- ${item}: ${price}`).join("\n");
                    await sendButtonReply(from, priceText, [
                        { id: "main_menu_btn", title: "Back to Home" }
                    ]);
                } else if (buttonId === 'info_btn') {
                    await sendButtonReply(from, config.info_text || "Information not available", [
                        { id: "main_menu_btn", title: "Back to Home" }
                    ]);
                } else if (buttonId === 'contact_btn') {
                    await updateUserState(from, 'awaiting_details', {});
                    await sendReply(from, "Please provide your contact details (Name and Email) so we can get in touch.");
                } else if (buttonId === 'main_menu_btn') {
                    await sendWelcome(from);
                } else {
                    await sendButtonReply(from, config.info_text || "We offer premium WhatsApp automation services!", [
                        { id: "main_menu_btn", title: "Back to Home" }
                    ]);
                }
            }
        }
        res.sendStatus(200);
    } else {
        res.sendStatus(404);
    }
});

async function sendWelcome(from) {
    await updateUserState(from, 'initial', {});
    try {
        const config = await getBotConfig();
        await sendButtonReply(from, config.greeting_message || "Welcome! How can we help you today?", [
            { id: "prices_btn", title: "Prices" },
            { id: "info_btn", title: "Info" },
            { id: "contact_btn", title: "Contact" }
        ]);
    } catch (error) {
        console.error('Error sending welcome buttons:', error.message);
        await sendReply(from, "Welcome! Reply 'Prices', 'Info', or 'Contact'.");
    }
}

/* ============ HELPER FUNCTIONS ============ */
async function sendButtonReply(to, text, buttons) {
    const url = `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;
    const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: to,
        type: 'interactive',
        interactive: {
            type: 'button',
            body: { text: text },
            action: {
                buttons: buttons.map(btn => ({
                    type: 'reply',
                    reply: { id: btn.id, title: btn.title }
                }))
            }
        }
    };

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${WHATSAPP_TOKEN}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        console.log("Button response:", JSON.stringify(data, null, 2));
    } catch (error) {
        console.error("Error in sendButtonReply:", error.message);
    }
}

async function sendReply(to, text) {
    const url = `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;
    const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: to,
        type: 'text',
        text: { preview_url: false, body: text }
    };
    await axios.post(url, payload, {
        headers: {
            'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json'
        }
    });
}

// Health Check and Webhook Verification
app.get('/health', (req, res) => res.status(200).send('Server is running! liveprice'));
app.get('/webhook', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
        res.status(200).send(challenge);
    } else {
        res.sendStatus(403);
    }
});

app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}`);
    console.log(`Admin UI available at http://localhost:${PORT}`);
});
