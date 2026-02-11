const express = require("express");
const Hospital = require("../models/Hospital");
const ActivityLog = require("../models/ActivityLog");
const auth = require("../middleware/auth");
const { capacityUpdateSchema, validate } = require("../validators/schemas");

const router = express.Router();

// GET /api/hospital — Get hospital profile + capacity
router.get("/", auth, async (req, res) => {
    try {
        let hospital = await Hospital.findOne().populate(
            "lastUpdatedBy",
            "name role"
        );

        if (!hospital) {
            return res.status(404).json({ error: "No hospital found. Run seed script first." });
        }

        res.json({ hospital });
    } catch (error) {
        console.error("Get hospital error:", error);
        res.status(500).json({ error: "Failed to fetch hospital data" });
    }
});

// PUT /api/hospital/capacity — Update capacity
router.put(
    "/capacity",
    auth,
    validate(capacityUpdateSchema),
    async (req, res) => {
        try {
            const hospital = await Hospital.findOne();
            if (!hospital) {
                return res.status(404).json({ error: "No hospital found" });
            }

            const { emergencyBeds, icuBeds, specialists, equipment, status, notes } =
                req.body;

            // Build update details for activity log
            const changes = {};

            if (emergencyBeds) {
                if (emergencyBeds.available !== undefined) {
                    changes.emergencyBeds = {
                        from: hospital.emergencyBeds.available,
                        to: emergencyBeds.available,
                    };
                    hospital.emergencyBeds.available = emergencyBeds.available;
                }
                if (emergencyBeds.total !== undefined) {
                    hospital.emergencyBeds.total = emergencyBeds.total;
                }
            }

            if (icuBeds) {
                if (icuBeds.available !== undefined) {
                    changes.icuBeds = {
                        from: hospital.icuBeds.available,
                        to: icuBeds.available,
                    };
                    hospital.icuBeds.available = icuBeds.available;
                }
                if (icuBeds.total !== undefined) {
                    hospital.icuBeds.total = icuBeds.total;
                }
            }

            if (specialists) {
                hospital.specialists = specialists;
                changes.specialists = specialists;
            }

            if (equipment) {
                hospital.equipment = equipment;
                changes.equipment = equipment;
            }

            if (status) {
                changes.status = { from: hospital.status, to: status };
                hospital.status = status;
            }

            if (notes !== undefined) {
                hospital.notes = notes;
            }

            hospital.lastUpdatedBy = req.user._id;
            hospital.lastUpdatedAt = new Date();

            await hospital.save();

            // Log the activity
            await ActivityLog.create({
                hospitalId: hospital._id,
                userId: req.user._id,
                action: status && status !== changes.status?.from ? "status_change" : "capacity_update",
                details: changes,
            });

            // Emit socket event
            const io = req.app.get("io");
            if (io) {
                io.emit("capacity:updated", {
                    hospital: hospital.toObject(),
                    updatedBy: req.user.name,
                    updatedAt: hospital.lastUpdatedAt,
                });
            }

            res.json({
                message: "Capacity updated successfully",
                hospital,
            });
        } catch (error) {
            console.error("Update capacity error:", error);
            res.status(500).json({ error: "Failed to update capacity" });
        }
    }
);

// GET /api/hospital/activity — Get recent activity log
router.get("/activity", auth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const hospital = await Hospital.findOne();

        if (!hospital) {
            return res.status(404).json({ error: "No hospital found" });
        }

        const activities = await ActivityLog.find({ hospitalId: hospital._id })
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate("userId", "name role");

        res.json({ activities });
    } catch (error) {
        console.error("Get activity error:", error);
        res.status(500).json({ error: "Failed to fetch activity log" });
    }
});

module.exports = router;
