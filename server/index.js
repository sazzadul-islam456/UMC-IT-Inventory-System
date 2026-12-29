// File: server/index.js
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import connectDB from './db/connection.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profileRoutes.js';
import userRoutes from './routestow/userRoutes.js';
import stockRoutes from './routestow/stockRoutes.js';
import requesterProfileRoutes from './routes/requesterProfileRoutes.js'; // Requester profile CRUD, status toggle ও weekly/monthly ledger API
import systemRoutes from './routestow/systemRoutes.js'; // MongoDB 500MB storage monitor, .json.gz backup & safe clear API

// ASSIGNMENT ROUTES IMPORT
import assignmentRoutes from './routestow/assignmentRoutes.js';

// DEPARTMENT ROUTES IMPORT
import departmentRoutes from './routestow/departmentRoutes.js';

// ROOM ROUTES IMPORT
import roomRoutes from './routestow/roomRoutes.js';

// ASSET ROUTES IMPORT
import assetRoutes from './routestow/assetRoutes.js';

// SUPPLIER ROUTES IMPORT
import supplierRoutes from './routestow/supplierRoutes.js';

// SUPPLIER RETURN ROUTES IMPORT
import supplierReturnRoutes from './routestow/supplierReturnRoutes.js';

// DASHBOARD AUDIT ROUTES IMPORT
import dashboardAuditRoutes from './routestow/dashboardAuditRoutes.js';

// PUBLIC INVENTORY OVERVIEW ROUTES IMPORT
import publicOverviewRoutes from './routestow/publicOverviewRoutes.js';

// REQUISITION ROUTES IMPORT
import requisitionRoutes from './routestow/requisitionRoutes.js'; // Product requisition, 3-person approval (WhatsApp magic link + web login) ও status track

try {
    const dotenvMod = await import('dotenv');
    dotenvMod.default?.config?.();
} catch {
    // --env-file=.env already loads process.env on Node 26
}

const app = express();

// 1. SECURITY HEADERS (HELMET)
app.use(helmet());

// 2. GZIP COMPRESSION
app.use(compression());

// 3. CORS ALLOWLIST (falls back to allow-all if CLIENT_URL is not set)
const allowedOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error('Not allowed by CORS'));
        },
        credentials: true
    })
);

// 4. RATE LIMITING (GLOBAL & LOGIN PROTECTION)
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 300, // max 300 requests per IP per 15 min
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests from this IP, please try again later.'
    }
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 25, // brute-force protection for login
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many login attempts. Please try again after 15 minutes.'
    }
});

app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);

// 5. BODY SIZE LIMIT (100KB) & NOSQL INJECTION SANITIZATION (Express 5 safe)
const sanitizeObjectInPlace = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    for (const key of Object.keys(obj)) {
        if (key.startsWith('$') || key.includes('.')) {
            delete obj[key];
            continue;
        }
        const val = obj[key];
        if (val && typeof val === 'object') {
            sanitizeObjectInPlace(val);
        }
    }
};

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use((req, res, next) => {
    sanitizeObjectInPlace(req.body);
    sanitizeObjectInPlace(req.params);
    sanitizeObjectInPlace(req.query);
    next();
});

// REQUEST DEBUG MIDDLEWARE
app.use((req, res, next) => {
    console.log('REQUEST RECEIVED:', req.method, req.url);
    next();
});

// SYSTEM / STORAGE MONITOR ROUTES
app.use('/api/system', systemRoutes);

// AUTH ROUTES
app.use('/api/auth', authRoutes);

// PROFILE ROUTES (/me, /profile, /stock/summary)
app.use('/api/profile', profileRoutes);

// USER ROUTES
app.use('/api/users', userRoutes);

// STOCK INVENTORY ROUTES
app.use('/api/stock', stockRoutes);

// DEPARTMENT TEST ROUTE
app.get('/api/departments/test', (req, res) => {
    console.log('DEPARTMENT TEST REQUEST RECEIVED');

    res.status(200).json({
        success: true,
        message: 'Department test route is working!'
    });
});

// DEPARTMENT ROUTES MOUNT
app.use('/api/departments', departmentRoutes);

// ROOM TEST ROUTE
app.get('/api/rooms/test', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Room test route is working!'
    });
});

// ROOM ROUTES MOUNT
app.use('/api/rooms', roomRoutes);

// ASSET ROUTES MOUNT
app.use('/api/assets', assetRoutes);

// SUPPLIER ROUTES MOUNT
app.use('/api/suppliers', supplierRoutes);

// SUPPLIER RETURN ROUTES MOUNT
app.use('/api/supplier-returns', supplierReturnRoutes);

// ASSIGNMENT ROUTES MOUNT
app.use('/api/assignments', assignmentRoutes);

// DASHBOARD AUDIT ROUTES MOUNT
app.use('/api/dashboard-audit', dashboardAuditRoutes);

// PUBLIC INVENTORY OVERVIEW ROUTES MOUNT
app.use('/api/public-overview', publicOverviewRoutes);

// REQUESTER PROFILES ROUTES MOUNT
app.use('/api/requester-profiles', requesterProfileRoutes); // /api/requester-profiles endpoint-এ profile ও ledger routes mount

// REQUISITION ROUTES MOUNT
app.use('/api/requisitions', requisitionRoutes); // /api/requisitions endpoint-এ requisition ও approval routes mount

// REGISTERED ROUTES
const routerStack = app.router?.stack || app._router?.stack || [];
console.log(
    'REGISTERED ROUTES:',
    routerStack
        .filter(layer => layer.route)
        .map(layer => layer.route.path)
);

// ROOT ROUTE
app.get('/', (req, res) => {
    res.send('Server is working!');
});

// API 404 JSON FALLBACK (prevents HTML responses on missing /api routes)
app.use('/api', (req, res) => {
    res.status(404).json({
        success: false,
        message: `API route not found: ${req.method} ${req.originalUrl}`
    });
});

// GLOBAL ERROR HANDLER (masks raw stack traces in production)
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message:
            process.env.NODE_ENV === 'production'
                ? 'An unexpected error occurred.'
                : err.message
    });
});

// SERVER PORT
const PORT = process.env.PORT || 3001;

// SERVER START
const startServer = async () => {
    try {
        await connectDB();

        console.log('MongoDB connected successfully');
        console.log('SYSTEM STORAGE ROUTE REGISTERED');
        console.log('PROFILE ROUTE REGISTERED');
        console.log('DEPARTMENT TEST ROUTE REGISTERED');
        console.log('ROOM TEST ROUTE REGISTERED');
        console.log('ASSET ROUTE REGISTERED');
        console.log('SUPPLIER ROUTE REGISTERED');
        console.log('SUPPLIER RETURN ROUTE REGISTERED');
        console.log('ASSIGNMENT ROUTE REGISTERED');
        console.log('DASHBOARD AUDIT ROUTE REGISTERED');
        console.log('PUBLIC INVENTORY OVERVIEW ROUTE REGISTERED');
        console.log('REQUESTER PROFILE ROUTE REGISTERED');
        console.log('REQUISITION ROUTE REGISTERED');

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Server Error:', error.message);
    }
};

startServer();