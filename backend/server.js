require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const studentRoutes = require("./routes/studentRoutes");

const app = express();

app.use(cors());
app.use(express.json());

let cachedConnection = global.__mongooseConnection;
if (!cachedConnection) {
  cachedConnection = global.__mongooseConnection = { conn: null, promise: null };
}

async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri || mongoUri === "YOUR_MONGODB_CONNECTION_STRING") {
    throw new Error("MongoDB connection string is missing. Set MONGO_URI.");
  }

  if (cachedConnection.conn && mongoose.connection.readyState === 1) {
    return cachedConnection.conn;
  }

  if (!cachedConnection.promise) {
    cachedConnection.promise = mongoose
      .connect(mongoUri, { bufferCommands: false, maxPoolSize: 5 })
      .then((instance) => {
        cachedConnection.conn = instance;
        return instance;
      })
      .catch((error) => {
        cachedConnection.promise = null;
        throw error;
      });
  }

  return cachedConnection.promise;
}

app.get("/", (req, res) => {
  res.send("Lead Management API is running");
});

app.use(
  "/api/students",
  async (req, res, next) => {
    try {
      await connectDB();
      next();
    } catch (error) {
      res.status(500).json({ message: "Database connection failed", error: error.message });
    }
  },
  studentRoutes
);

if (require.main === module) {
  const PORT = process.env.PORT || 5001;
  connectDB()
    .then(() => {
      console.log("MongoDB Connected Successfully");
      app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
      });
    })
    .catch((error) => {
      console.error("MongoDB Connection Failed:", error.message);
      process.exit(1);
    });
}

module.exports = app;
