require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const socketHandler = require("./socket/handler");

// Route imports
const authRoutes = require("./routes/auth");
const hospitalRoutes = require("./routes/hospital");
const patientRoutes = require("./routes/patients");
const analyticsRoutes = require("./routes/analytics");

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"],
    },
});

// Make io accessible in routes
app.set("io", io);

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/hospital", hospitalRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/analytics", analyticsRoutes);

// Health check
app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Socket.io handler
socketHandler(io);

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();
    server.listen(PORT, () => {
        console.log(`\n🏥 Hospital Dashboard API running on http://localhost:${PORT}`);
        console.log(`📡 Socket.io ready for connections`);
        console.log(`\nAvailable routes:`);
        console.log(`  POST   /api/auth/register`);
        console.log(`  POST   /api/auth/login`);
        console.log(`  GET    /api/auth/me`);
        console.log(`  GET    /api/hospital`);
        console.log(`  PUT    /api/hospital/capacity`);
        console.log(`  GET    /api/hospital/activity`);
        console.log(`  GET    /api/patients`);
        console.log(`  POST   /api/patients`);
        console.log(`  PUT    /api/patients/:id/confirm`);
        console.log(`  PUT    /api/patients/:id/reject`);
        console.log(`  PUT    /api/patients/:id/arrive`);
        console.log(`  PUT    /api/patients/:id/handoff`);
        console.log(`  PUT    /api/patients/:id/outcome`);
        console.log(`  GET    /api/analytics/today`);
        console.log(`  GET    /api/analytics/history`);
        console.log(`  GET    /api/health`);
    });
};

startServer();
