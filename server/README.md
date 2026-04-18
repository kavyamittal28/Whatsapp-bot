# WhatsApp Bot with MongoDB Backend

## System Design Overview

This WhatsApp bot system has been redesigned to use **MongoDB** for storing and fetching all dynamic data. The system now allows admins to manage:

- **Greeting Message** - Customizable welcome message for new users
- **Info Text** - Information about your business/services
- **Contact Details** - Email and phone for customer inquiries
- **Prices** - Product/service prices displayed to customers

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Admin Dashboard                           │
│         (Configuration & Price Management UI)                │
└─────────────┬───────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────────┐
│              Express.js API Server                           │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  /api/config   - Get/Update Bot Configuration         │ │
│  │  /api/prices   - Manage Product Prices                │ │
│  │  /api/public/* - Public endpoints (no auth required)   │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────┬───────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────────┐
│                 MongoDB Database                             │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  BotConfig   - Greeting, Info, Contact Details        │ │
│  │  Price       - Product/Service Prices                 │ │
│  │  UserState   - WhatsApp User State & Conversation     │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────┬───────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────────┐
│            WhatsApp Business API (Meta)                      │
│         Messages to Users / Webhook Events                   │
└─────────────────────────────────────────────────────────────┘
```

## Key Features

### 1. **Database-Driven Configuration**
- All bot settings stored in SQLite database
- Real-time updates without restarting the server
- Persistent user conversation state

### 2. **Admin Dashboard**
The dashboard (`/`) provides two main sections:

#### Configuration Tab
- Edit greeting message
- Edit info/business description
- Update contact email
- Update contact phone

#### Prices Tab
- Add/Update products and prices
- Delete products
- View all current prices

### 3. **Bot Conversation Flow**

```
User sends message
│
├─→ No user state? → Send Welcome
│   ├─ Greeting message (from DB)
│   └─ Options: Prices | Info | Contact
│
├─→ User clicks "Prices" → Show all prices from DB
├─→ User clicks "Info" → Show info text from DB
├─→ User clicks "Contact" → Save state, ask for details
└─→ User submits details → Confirm & offer main menu
```

## Installation & Setup

### 1. Install Dependencies

```bash
npm install
```

SQLite3 will be installed automatically.

### 2. Environment Variables (.env)

```env
PORT=3000
VERIFY_TOKEN=your_verify_token
WHATSAPP_ACCESS_TOKEN=your_access_token
PHONE_NUMBER_ID=your_phone_number_id
API_VERSION=v18.0
ADMIN_PASSWORD=admin123
MONGODB_URI=mongodb://localhost:27017/whatsapp-bot
```

**MongoDB Setup:**
- **Local:** Install MongoDB and use `mongodb://localhost:27017/whatsapp-bot`
- **Cloud:** Use MongoDB Atlas: `mongodb+srv://username:password@cluster.mongodb.net/whatsapp-bot`

### 3. Start Server

```bash
npm start
```

Server runs on `http://localhost:3000`

### 4. Access Admin Dashboard

- URL: `http://localhost:3000`
- Password: `admin123` (or your configured `ADMIN_PASSWORD`)

## Database Schema

### `bot_config` Table
```sql
CREATE TABLE bot_config (
    id INTEGER PRIMARY KEY,
    greeting_message TEXT,
    info_text TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    updated_at DATETIME
)
```

### `prices` Table
```sql
CREATE TABLE prices (
    id INTEGER PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    price TEXT NOT NULL,
    created_at DATETIME,
    updated_at DATETIME
)
```

### `user_state` Table
```sql
CREATE TABLE user_state (
    id INTEGER PRIMARY KEY,
    phone_number TEXT UNIQUE NOT NULL,
    current_step TEXT,
    user_data TEXT,
    created_at DATETIME,
    updated_at DATETIME
)
```

## API Endpoints

### Authentication Endpoints

All admin endpoints require the `Authorization` header with the admin password.

### Configuration Endpoints

#### Get Configuration
```
GET /api/config
Headers: Authorization: admin_password
Response: { greeting_message, info_text, contact_email, contact_phone }
```

#### Update Configuration
```
POST /api/config
Headers: Authorization: admin_password
Body: { greeting_message, info_text, contact_email, contact_phone }
```

### Price Endpoints

#### Get All Prices
```
GET /api/prices
Headers: Authorization: admin_password
Response: { "Product Name": "Price", ... }
```

#### Add/Update Price
```
POST /api/prices
Headers: Authorization: admin_password
Body: { name: "Product Name", price: "Price" }
```

#### Delete Price
```
DELETE /api/prices
Headers: Authorization: admin_password
Body: { name: "Product Name" }
```

### Public Endpoints (No Auth)

#### Get Prices (for bot)
```
GET /api/public/prices
Response: { "Product Name": "Price", ... }
```

#### Get Configuration (for bot)
```
GET /api/public/config
Response: { greeting_message, info_text, contact_email, contact_phone }
```

## Files Structure

```
livePrice/
├── index.js                  # Main bot logic & webhook handler
├── db.js                     # Database initialization & operations
├── dashboard-api.js          # Express router for admin APIs
├── package.json              # Dependencies
├── bot.db                    # SQLite database (auto-created)
├── dashboard/
│   ├── index.html            # Admin dashboard UI
│   ├── dashboard.js          # Dashboard frontend logic
│   └── ...
└── prices.json               # (Optional) Legacy file, no longer used
```

## Development

### Running in Development Mode

```bash
npm start
```

Uses `nodemon` to auto-restart on file changes.

### Database Management

The database is automatically initialized on first run. To reset:

1. Delete `bot.db`
2. Restart the server
3. Database will be recreated with default values

### Debugging

Enable verbose logging by checking console output for:
- Database connection messages
- API request/response logs
- WhatsApp webhook events

## Security Notes

1. **Admin Password**: Set a strong `ADMIN_PASSWORD` in `.env`
2. **Public Endpoints**: `/api/public/*` endpoints are unauthenticated and safe to call
3. **Webhook Verification**: Verify webhook tokens with Facebook to prevent unauthorized requests
4. **HTTPS**: Use HTTPS in production for all API communications

## What Changed

### From Previous Version
- ✅ Removed JSON file storage (prices.json)
- ✅ Replaced in-memory user state with database persistence
- ✅ Added bot configuration management (greeting, info, contact)
- ✅ Added database initialization on startup
- ✅ Enhanced dashboard UI with tabs and better UX
- ✅ Added public API endpoints for bot data fetching
- ✅ Improved error handling and user feedback

## Future Enhancements

- Add user conversation history tracking
- Implement message analytics
- Add multi-language support
- Add product categories
- Add promotional/discount codes
- Add automated follow-ups
- Add customer feedback system
