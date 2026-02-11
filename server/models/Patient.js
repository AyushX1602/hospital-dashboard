const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
    {
        patientId: {
            type: String,
            unique: true,
        },
        severity: {
            type: String,
            enum: ["minor", "moderate", "major", "critical"],
            required: true,
        },
        injuries: {
            type: String,
            required: true,
        },
        age: Number,
        gender: {
            type: String,
            enum: ["M", "F", "Other", "Unknown"],
            default: "Unknown",
        },
        victims: {
            type: Number,
            default: 1,
        },

        // Incident info
        incidentLocation: String,
        ambulanceId: String,
        driverName: String,
        driverContact: String,
        source: {
            type: String,
            default: "EMERGE-AI",
        },

        // Hospital assignment
        assignedHospitalId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Hospital",
        },
        assignedBed: String,
        attendingDoctor: String,

        // Status tracking
        status: {
            type: String,
            enum: [
                "incoming",
                "confirmed",
                "en_route",
                "arrived",
                "under_treatment",
                "admitted_icu",
                "discharged",
                "transferred",
                "rejected",
            ],
            default: "incoming",
        },

        // Timing
        etaMinutes: {
            type: Number,
            default: 10,
        },
        confirmedAt: Date,
        arrivedAt: Date,
        completedAt: Date,

        // Requirements
        requirements: [String],

        // Handoff checklist
        handoff: {
            vitalsRecorded: { type: Boolean, default: false },
            historyReceived: { type: Boolean, default: false },
            scanScheduled: { type: Boolean, default: false },
            familyContacted: { type: Boolean, default: false },
        },

        // Outcome
        outcomeNotes: String,
        bedReleased: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

// Auto-generate patientId before saving
patientSchema.pre("save", async function () {
    if (!this.patientId) {
        const year = new Date().getFullYear();
        const count = await mongoose.model("Patient").countDocuments();
        this.patientId = `EMR-${year}-${String(count + 1).padStart(4, "0")}`;
    }
});

module.exports = mongoose.model("Patient", patientSchema);
