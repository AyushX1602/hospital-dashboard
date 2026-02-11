const socketHandler = (io) => {
    io.on("connection", (socket) => {
        console.log(`🔌 Client connected: ${socket.id}`);

        // Join hospital room (for targeted broadcasts later)
        socket.on("join:hospital", (hospitalId) => {
            socket.join(`hospital:${hospitalId}`);
            console.log(`📋 Socket ${socket.id} joined hospital: ${hospitalId}`);
        });

        // Handle disconnection
        socket.on("disconnect", () => {
            console.log(`❌ Client disconnected: ${socket.id}`);
        });
    });
};

module.exports = socketHandler;
