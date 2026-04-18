import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI;
// ==================== SCHEMAS ====================

const botConfigSchema = new mongoose.Schema({
    greeting_message: {
        type: String,
        default: 'Welcome! How can we help you today?'
    },
    info_text: {
        type: String,
        default: 'We offer premium WhatsApp automation services!'
    },
    contact_email: {
        type: String,
        default: 'admin@example.com'
    },
    contact_phone: {
        type: String,
        default: '+1234567890'
    },
    updated_at: {
        type: Date,
        default: Date.now
    }
});

const priceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    price: {
        type: String,
        required: true
    },
    created_at: {
        type: Date,
        default: Date.now
    },
    updated_at: {
        type: Date,
        default: Date.now
    }
});

const userStateSchema = new mongoose.Schema({
    phone_number: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    current_step: {
        type: String,
        enum: ['initial', 'awaiting_details', 'completed'],
        default: 'initial'
    },
    user_data: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    created_at: {
        type: Date,
        default: Date.now
    },
    updated_at: {
        type: Date,
        default: Date.now
    }
});

// ==================== MODELS ====================

const BotConfig = mongoose.model('BotConfig', botConfigSchema);
const Price = mongoose.model('Price', priceSchema);
const UserState = mongoose.model('UserState', userStateSchema);

// ==================== DATABASE INITIALIZATION ====================

export async function initializeDB() {
    try {
        console.log('Attempting to connect to MongoDB...');
        console.log('MongoDB URI:', MONGODB_URI.replace(/:[^:]*@/, ':****@')); // Hide password
        
        await mongoose.connect(MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 15000,
            socketTimeoutMS: 45000,
            connectTimeoutMS: 15000,
            retryWrites: true
        });
        console.log('✅ Connected to MongoDB successfully');

        // Initialize default config if not exists
        const configCount = await BotConfig.countDocuments();
        if (configCount === 0) {
            await BotConfig.create({
                greeting_message: 'Welcome! How can we help you today?',
                info_text: 'We offer premium WhatsApp automation services!',
                contact_email: 'admin@example.com',
                contact_phone: '+1234567890'
            });
            console.log('✅ Default bot config created');
        }
    } catch (error) {
        console.error('❌ MongoDB connection error:', error.message);
        console.error('\nTroubleshooting:');
        console.error('1. Check if MongoDB is running (if using local)');
        console.error('2. Check if MongoDB Atlas cluster is active (if using cloud)');
        console.error('3. Check if your IP is whitelisted in MongoDB Atlas Network Access');
        console.error('4. Verify username and password in MONGODB_URI');
        console.error('5. Check internet connection\n');
        
        // Continue anyway to allow dashboard access
        console.warn('⚠️  Continuing without database connection. Dashboard will not work.\n');
    }
}

// ==================== BOT CONFIG OPERATIONS ====================

export async function getBotConfig() {
    try {
        let config = await BotConfig.findOne().sort({ updated_at: -1 });
        
        if (!config) {
            config = await BotConfig.create({
                greeting_message: 'Welcome! How can we help you today?',
                info_text: 'We offer premium WhatsApp automation services!',
                contact_email: 'admin@example.com',
                contact_phone: '+1234567890'
            });
        }
        
        return config.toObject();
    } catch (error) {
        console.error('Error fetching bot config:', error);
        throw error;
    }
}

export async function updateBotConfig(configData) {
    try {
        const { greeting_message, info_text, contact_email, contact_phone } = configData;
        
        let config = await BotConfig.findOne();
        
        if (config) {
            config.greeting_message = greeting_message;
            config.info_text = info_text;
            config.contact_email = contact_email;
            config.contact_phone = contact_phone;
            config.updated_at = new Date();
            await config.save();
        } else {
            config = await BotConfig.create({
                greeting_message,
                info_text,
                contact_email,
                contact_phone
            });
        }
        
        return { success: true };
    } catch (error) {
        console.error('Error updating bot config:', error);
        throw error;
    }
}

// ==================== PRICES OPERATIONS ====================

export async function getPrices() {
    try {
        const prices = await Price.find().sort({ updated_at: -1 });
        const pricesObj = {};
        
        prices.forEach(price => {
            pricesObj[price.name] = price.price;
        });
        
        return pricesObj;
    } catch (error) {
        console.error('Error fetching prices:', error);
        throw error;
    }
}

export async function addPrice(name, price) {
    try {
        const existingPrice = await Price.findOne({ name });
        
        if (existingPrice) {
            existingPrice.price = price;
            existingPrice.updated_at = new Date();
            await existingPrice.save();
        } else {
            await Price.create({ name, price });
        }
        
        return { success: true };
    } catch (error) {
        console.error('Error adding price:', error);
        throw error;
    }
}

export async function deletePrice(name) {
    try {
        await Price.deleteOne({ name });
        return { success: true };
    } catch (error) {
        console.error('Error deleting price:', error);
        throw error;
    }
}

// ==================== USER STATE OPERATIONS ====================

export async function getUserState(phoneNumber) {
    try {
        const state = await UserState.findOne({ phone_number: phoneNumber });
        
        if (!state) {
            return null;
        }
        
        return {
            step: state.current_step,
            data: state.user_data || {}
        };
    } catch (error) {
        console.error('Error fetching user state:', error);
        throw error;
    }
}

export async function updateUserState(phoneNumber, step, userData = {}) {
    try {
        let userState = await UserState.findOne({ phone_number: phoneNumber });
        
        if (userState) {
            userState.current_step = step;
            userState.user_data = userData;
            userState.updated_at = new Date();
            await userState.save();
        } else {
            await UserState.create({
                phone_number: phoneNumber,
                current_step: step,
                user_data: userData
            });
        }
        
        return { success: true };
    } catch (error) {
        console.error('Error updating user state:', error);
        throw error;
    }
}

export async function clearUserState(phoneNumber) {
    try {
        await UserState.deleteOne({ phone_number: phoneNumber });
        return { success: true };
    } catch (error) {
        console.error('Error clearing user state:', error);
        throw error;
    }
}

export default mongoose;
