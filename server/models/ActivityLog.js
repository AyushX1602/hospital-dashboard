const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
    {
        hospitalId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Hospital",
            required: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        action: {
            type: String,
            enum: [
                "capacity_update",
                "patient_confirmed",
                "patient_arrived",
                "patient_discharged",
                "patient_rejected",
                "status_change",
                "patient_handoff",
            ],
            required: true,
        },
        details: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    { timestamps: true }
);

// Index for efficient querying
activityLogSchema.index({ hospitalId: 1, createdAt: -1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);
