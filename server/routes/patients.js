const express = require("express");
const Patient = require("../models/Patient");
const Hospital = require("../models/Hospital");
const ActivityLog = require("../models/ActivityLog");
const auth = require("../middleware/auth");
const {
    createPatientSchema,
    handoffSchema,
    outcomeSchema,
    validate,
} = require("../validators/schemas");

const router = express.Router();

// GET /api/patients — List patients (optionally filter by status)
router.get("/", auth, async (req, res) => {
    try {
        const { status, limit = 50 } = req.query;
        const filter = {};

        if (status) {
            filter.status = { $in: status.split(",") };
        }

        const patients = await Patient.find(filter)
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .populate("assignedHospitalId", "name hospitalId");

        res.json({ patients });
    } catch (error) {
        console.error("Get patients error:", error);
        res.status(500).json({ error: "Failed to fetch patients" });
    }
});

// GET /api/patients/:id — Get single patient
router.get("/:id", auth, async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id).populate(
            "assignedHospitalId",
            "name hospitalId"
        );

        if (!patient) {
            return res.status(404).json({ error: "Patient not found" });
        }

        res.json({ patient });
    } catch (error) {
        console.error("Get patient error:", error);
        res.status(500).json({ error: "Failed to fetch patient" });
    }
});

// POST /api/patients — Create incoming patient alert
router.post("/", auth, validate(createPatientSchema), async (req, res) => {
    try {
        const hospital = await Hospital.findOne();
        if (!hospital) {
            return res.status(404).json({ error: "No hospital found" });
        }

        const patient = new Patient({
            ...req.body,
            assignedHospitalId: hospital._id,
            status: "incoming",
        });

        await patient.save();

        // Emit socket event for incoming patient
        const io = req.app.get("io");
        if (io) {
            io.emit("patient:incoming", {
                patient: patient.toObject(),
                hospitalName: hospital.name,
            });
        }

        res.status(201).json({
            message: "Patient alert created",
            patient,
        });
    } catch (error) {
        console.error("Create patient error:", error);
        res.status(500).json({ error: "Failed to create patient alert" });
    }
});

// PUT /api/patients/:id/confirm — Hospital confirms ready for patient
router.put("/:id/confirm", auth, async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id);
        if (!patient) {
            return res.status(404).json({ error: "Patient not found" });
        }

        if (patient.status !== "incoming") {
            return res.status(400).json({
                error: `Cannot confirm patient with status: ${patient.status}`,
            });
        }

        patient.status = "confirmed";
        patient.confirmedAt = new Date();
        await patient.save();

        // Log activity
        const hospital = await Hospital.findOne();
        await ActivityLog.create({
            hospitalId: hospital._id,
            userId: req.user._id,
            action: "patient_confirmed",
            details: {
                patientId: patient.patientId,
                severity: patient.severity,
                injuries: patient.injuries,
            },
        });

        // Emit socket event
        const io = req.app.get("io");
        if (io) {
            io.emit("patient:confirmed", { patient: patient.toObject() });
        }

        res.json({
            message: "Patient confirmed — preparing for arrival",
            patient,
        });
    } catch (error) {
        console.error("Confirm patient error:", error);
        res.status(500).json({ error: "Failed to confirm patient" });
    }
});

// PUT /api/patients/:id/reject — Hospital rejects (no capacity)
router.put("/:id/reject", auth, async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id);
        if (!patient) {
            return res.status(404).json({ error: "Patient not found" });
        }

        patient.status = "rejected";
        await patient.save();

        const hospital = await Hospital.findOne();
        await ActivityLog.create({
            hospitalId: hospital._id,
            userId: req.user._id,
            action: "patient_rejected",
            details: {
                patientId: patient.patientId,
                reason: req.body.reason || "No capacity",
            },
        });

        const io = req.app.get("io");
        if (io) {
            io.emit("patient:statusUpdate", { patient: patient.toObject() });
        }

        res.json({ message: "Patient rejected", patient });
    } catch (error) {
        console.error("Reject patient error:", error);
        res.status(500).json({ error: "Failed to reject patient" });
    }
});

// PUT /api/patients/:id/arrive — Mark patient as arrived
router.put("/:id/arrive", auth, async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id);
        if (!patient) {
            return res.status(404).json({ error: "Patient not found" });
        }

        patient.status = "arrived";
        patient.arrivedAt = new Date();
        if (req.body.assignedBed) patient.assignedBed = req.body.assignedBed;
        if (req.body.attendingDoctor)
            patient.attendingDoctor = req.body.attendingDoctor;
        await patient.save();

        // Auto-decrement available beds
        const hospital = await Hospital.findById(patient.assignedHospitalId);
        if (hospital && hospital.emergencyBeds.available > 0) {
            hospital.emergencyBeds.available -= 1;
            hospital.lastUpdatedAt = new Date();
            await hospital.save();

            // Broadcast updated capacity
            const io = req.app.get("io");
            if (io) {
                io.emit("capacity:updated", {
                    hospital: hospital.toObject(),
                    updatedBy: "System (patient arrived)",
                    updatedAt: hospital.lastUpdatedAt,
                });
            }
        }

        await ActivityLog.create({
            hospitalId: patient.assignedHospitalId,
            userId: req.user._id,
            action: "patient_arrived",
            details: {
                patientId: patient.patientId,
                assignedBed: patient.assignedBed,
                attendingDoctor: patient.attendingDoctor,
            },
        });

        const io = req.app.get("io");
        if (io) {
            io.emit("patient:arrived", { patient: patient.toObject() });
        }

        res.json({ message: "Patient arrived", patient });
    } catch (error) {
        console.error("Arrive patient error:", error);
        res.status(500).json({ error: "Failed to mark patient arrived" });
    }
});

// PUT /api/patients/:id/handoff — Complete handoff checklist
router.put(
    "/:id/handoff",
    auth,
    validate(handoffSchema),
    async (req, res) => {
        try {
            const patient = await Patient.findById(req.params.id);
            if (!patient) {
                return res.status(404).json({ error: "Patient not found" });
            }

            // Update handoff checklist
            const { vitalsRecorded, historyReceived, scanScheduled, familyContacted, assignedBed, attendingDoctor } = req.body;

            if (vitalsRecorded !== undefined) patient.handoff.vitalsRecorded = vitalsRecorded;
            if (historyReceived !== undefined) patient.handoff.historyReceived = historyReceived;
            if (scanScheduled !== undefined) patient.handoff.scanScheduled = scanScheduled;
            if (familyContacted !== undefined) patient.handoff.familyContacted = familyContacted;
            if (assignedBed) patient.assignedBed = assignedBed;
            if (attendingDoctor) patient.attendingDoctor = attendingDoctor;

            patient.status = "under_treatment";
            await patient.save();

            await ActivityLog.create({
                hospitalId: patient.assignedHospitalId,
                userId: req.user._id,
                action: "patient_handoff",
                details: { patientId: patient.patientId, handoff: patient.handoff },
            });

            res.json({ message: "Handoff completed", patient });
        } catch (error) {
            console.error("Handoff error:", error);
            res.status(500).json({ error: "Failed to complete handoff" });
        }
    }
);

// PUT /api/patients/:id/outcome — Post-treatment update
router.put(
    "/:id/outcome",
    auth,
    validate(outcomeSchema),
    async (req, res) => {
        try {
            const patient = await Patient.findById(req.params.id);
            if (!patient) {
                return res.status(404).json({ error: "Patient not found" });
            }

            const { status, outcomeNotes, bedReleased } = req.body;

            patient.status = status;
            patient.completedAt = new Date();
            if (outcomeNotes) patient.outcomeNotes = outcomeNotes;
            if (bedReleased !== undefined) patient.bedReleased = bedReleased;

            await patient.save();

            // If bed released, increment available beds
            if (bedReleased) {
                const hospital = await Hospital.findById(patient.assignedHospitalId);
                if (hospital) {
                    if (status === "admitted_icu") {
                        // Move to ICU — release ER bed, decrement ICU bed
                        hospital.emergencyBeds.available = Math.min(
                            hospital.emergencyBeds.available + 1,
                            hospital.emergencyBeds.total
                        );
                        if (hospital.icuBeds.available > 0) {
                            hospital.icuBeds.available -= 1;
                        }
                    } else {
                        // Discharged/Transferred — release ER bed
                        hospital.emergencyBeds.available = Math.min(
                            hospital.emergencyBeds.available + 1,
                            hospital.emergencyBeds.total
                        );
                    }

                    hospital.lastUpdatedAt = new Date();
                    await hospital.save();

                    const io = req.app.get("io");
                    if (io) {
                        io.emit("capacity:updated", {
                            hospital: hospital.toObject(),
                            updatedBy: "System (bed released)",
                            updatedAt: hospital.lastUpdatedAt,
                        });
                    }
                }
            }

            await ActivityLog.create({
                hospitalId: patient.assignedHospitalId,
                userId: req.user._id,
                action: "patient_discharged",
                details: {
                    patientId: patient.patientId,
                    status,
                    bedReleased,
                    outcomeNotes,
                },
            });

            res.json({ message: "Outcome recorded", patient });
        } catch (error) {
            console.error("Outcome error:", error);
            res.status(500).json({ error: "Failed to record outcome" });
        }
    }
);

module.exports = router;
