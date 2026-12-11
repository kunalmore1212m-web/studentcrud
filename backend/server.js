
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const studentRoutes = require("./routes/studentRoutes");

const app = express();

// ==========================================
// 1. CORS CONFIGURATION
// ==========================================

const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://studentcrud-sandy.vercel.app",
    "https://studentcrud-sewa.vercel.app",
    ...(process.env.FRONTEND_URL || "")
        .split(",")
        .map(origin => origin.trim())
        .filter(Boolean)
];

app.use(
    cors((req, callback) => {
        const origin = req.header("Origin");
        const host = req.header("x-forwarded-host") || req.header("host");
        const isSameOrigin = Boolean(
            origin && host && (origin === `https://${host}` || origin === `http://${host}`)
        );

        // Allow non-browser requests, same-origin Vercel Services requests, and allowlisted origins.
        if (!origin || isSameOrigin || allowedOrigins.includes(origin)) {
            return callback(null, {
                origin: true,
                methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
                allowedHeaders: ["Content-Type", "Authorization"]
            });
        }

        return callback(new Error("Not allowed by CORS"));
    })
);

// ==========================================
// 2. MIDDLEWARE
// ==========================================

app.use(express.json());

// ==========================================
// 3. MONGODB CONNECTION (SERVERLESS CACHE)
// ==========================================

let cachedConnection = global.__mongooseConnection;

if (!cachedConnection) {
    cachedConnection = global.__mongooseConnection = {
        conn: null,
        promise: null
    };
}

async function connectDB() {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri || mongoUri === "YOUR_MONGODB_CONNECTION_STRING") {
        throw new Error("MongoDB connection string is missing. Set MONGO_URI.");
    }

    // Reuse existing connection
    if (
        cachedConnection.conn &&
        mongoose.connection.readyState === 1
    ) {
        return cachedConnection.conn;
    }

    // Reset disconnected connection
    if (
        cachedConnection.conn &&
        mongoose.connection.readyState !== 1
    ) {
        cachedConnection.conn = null;
        cachedConnection.promise = null;
    }

    // Create connection only once
    if (!cachedConnection.promise) {
        cachedConnection.promise = mongoose
            .connect(mongoUri, {
                bufferCommands: false,
                maxPoolSize: 5
            })
            .then((instance) => {
                cachedConnection.conn = instance;

                console.log("MongoDB Connected Successfully");

                return instance;
            })
            .catch((error) => {
                cachedConnection.conn = null;
                cachedConnection.promise = null;

                throw error;
            });
    }

    return cachedConnection.promise;
}

// ==========================================
// 4. HEALTH CHECK ROUTES
// ==========================================

app.get(["/", "/api", "/api/health"], (req, res) => {
    res.status(200).json({
        status: "ok",
        message: "Lead Management API is running",
        database: mongoose.connection.readyState === 1
            ? "Connected"
            : "Not connected"
    });
});

// ==========================================
// 5. DATABASE CONNECTION MIDDLEWARE
// ==========================================

app.use(
    "/api/students",
    async (req, res, next) => {
        try {
            await connectDB();
            next();
        } catch (error) {
            console.error("Database Connection Error:", error.message);

            res.status(500).json({
                success: false,
                message: "Database connection failed",
                error: error.message
            });
        }
    },
    studentRoutes
);

// ==========================================
// 6. ERROR HANDLING
// ==========================================

app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    if (err.message === "Not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "CORS Error: Origin not allowed"
        });
    }

    res.status(500).json({
        success: false,
        message: "Internal Server Error"
    });
});

// ==========================================
// 7. LOCAL SERVER
// ==========================================

if (require.main === module) {
    const PORT = process.env.PORT || 5001;

    app.listen(PORT, async () => {
        console.log(`Server running on port ${PORT}`);

        try {
            await connectDB();
        } catch (error) {
            console.error("MongoDB Connection Failed:", error.message);
        }
    });
}

// ==========================================
// 8. EXPORT FOR VERCEL
// ==========================================

module.exports = app;
