const express = require("express");
const Patient = require("../models/Patient");
const ActivityLog = require("../models/ActivityLog");
const Hospital = require("../models/Hospital");
const auth = require("../middleware/auth");

const router = express.Router();

// GET /api/analytics/today — Today's stats
router.get("/today", auth, async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const hospital = await Hospital.findOne();
        if (!hospital) {
            return res.status(404).json({ error: "No hospital found" });
        }

        // Patients received today
        const totalPatientsToday = await Patient.countDocuments({
            assignedHospitalId: hospital._id,
            createdAt: { $gte: today },
        });

        // Patients from EMERGE-AI today
        const emergeAiPatients = await Patient.countDocuments({
            assignedHospitalId: hospital._id,
            source: "EMERGE-AI",
            createdAt: { $gte: today },
        });

        // Calculate average wait time (confirmedAt - createdAt) for today's patients
        const patientsWithConfirm = await Patient.find({
            assignedHospitalId: hospital._id,
            confirmedAt: { $exists: true },
            createdAt: { $gte: today },
        });

        let avgWaitMinutes = 0;
        if (patientsWithConfirm.length > 0) {
            const totalWait = patientsWithConfirm.reduce((sum, p) => {
                return sum + (p.confirmedAt - p.createdAt) / (1000 * 60);
            }, 0);
            avgWaitMinutes = Math.round(totalWait / patientsWithConfirm.length);
        }

        // Active patients (not discharged/transferred)
        const activePatients = await Patient.countDocuments({
            assignedHospitalId: hospital._id,
            status: {
                $in: [
                    "incoming",
                    "confirmed",
                    "en_route",
                    "arrived",
                    "under_treatment",
                    "admitted_icu",
                ],
            },
        });

        // Patients by severity today
        const severityBreakdown = await Patient.aggregate([
            {
                $match: {
                    assignedHospitalId: hospital._id,
                    createdAt: { $gte: today },
                },
            },
            {
                $group: {
                    _id: "$severity",
                    count: { $sum: 1 },
                },
            },
        ]);

        // Recent capacity updates count
        const capacityUpdatesToday = await ActivityLog.countDocuments({
            hospitalId: hospital._id,
            action: "capacity_update",
            createdAt: { $gte: today },
        });

        res.json({
            stats: {
                totalPatientsToday,
                emergeAiPatients,
                avgWaitMinutes,
                activePatients,
                capacityUpdatesToday,
                severityBreakdown: severityBreakdown.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {}),
            },
        });
    } catch (error) {
        console.error("Analytics today error:", error);
        res.status(500).json({ error: "Failed to fetch today's stats" });
    }
});

// GET /api/analytics/history — Capacity history for charts (last 7 days)
router.get("/history", auth, async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const since = new Date();
        since.setDate(since.getDate() - days);

        const hospital = await Hospital.findOne();
        if (!hospital) {
            return res.status(404).json({ error: "No hospital found" });
        }

        // Activity log grouped by day
        const dailyActivity = await ActivityLog.aggregate([
            {
                $match: {
                    hospitalId: hospital._id,
                    createdAt: { $gte: since },
                },
            },
            {
                $group: {
                    _id: {
                        date: {
                            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                        },
                        action: "$action",
                    },
                    count: { $sum: 1 },
                },
            },
            { $sort: { "_id.date": 1 } },
        ]);

        // Patient count per day
        const dailyPatients = await Patient.aggregate([
            {
                $match: {
                    assignedHospitalId: hospital._id,
                    createdAt: { $gte: since },
                },
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                    },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        res.json({
            history: {
                dailyActivity,
                dailyPatients,
                period: `${days} days`,
            },
        });
    } catch (error) {
        console.error("Analytics history error:", error);
        res.status(500).json({ error: "Failed to fetch history" });
    }
});

module.exports = router;
