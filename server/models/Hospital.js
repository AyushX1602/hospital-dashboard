const mongoose = require("mongoose");

const specialistSchema = new mongoose.Schema({
    name: { type: String, required: true },
    available: { type: Boolean, default: false },
});

const equipmentSchema = new mongoose.Schema({
    name: { type: String, required: true },
    available: { type: Boolean, default: false },
    count: { type: Number, default: 1 },
});

const hospitalSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        hospitalId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        address: {
            type: String,
            trim: true,
        },
        phone: {
            type: String,
            trim: true,
        },

        // Capacity
        emergencyBeds: {
            total: { type: Number, default: 12 },
            available: { type: Number, default: 12 },
        },
        icuBeds: {
            total: { type: Number, default: 8 },
            available: { type: Number, default: 8 },
        },

        // Specialists on duty
        specialists: [specialistSchema],

        // Critical equipment
        equipment: [equipmentSchema],

        // Overall hospital status
        status: {
            type: String,
            enum: ["available", "busy", "critical"],
            default: "available",
        },

        // Optional notes
        notes: {
            type: String,
            default: "",
        },

        // Tracking
        lastUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        lastUpdatedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Hospital", hospitalSchema);
