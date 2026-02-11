require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const connectDB = require("./config/db");
const Hospital = require("./models/Hospital");
const User = require("./models/User");
const Patient = require("./models/Patient");
const ActivityLog = require("./models/ActivityLog");

const seedData = async () => {
    try {
        await connectDB();

        // Clear existing data
        console.log("🗑️  Clearing existing data...");
        await Hospital.deleteMany({});
        await User.deleteMany({});
        await Patient.deleteMany({});
        await ActivityLog.deleteMany({});

        // Create hospital
        console.log("🏥 Creating hospital...");
        const hospital = await Hospital.create({
            name: "Ruby Hall Clinic",
            hospitalId: "RHC-PUNE-001",
            address: "40, Sassoon Road, Pune, Maharashtra 411001",
            phone: "+91-20-2616-3391",
            emergencyBeds: { total: 12, available: 7 },
            icuBeds: { total: 8, available: 3 },
            specialists: [
                { name: "Trauma Surgeon", available: true },
                { name: "Neurosurgeon", available: true },
                { name: "Cardiologist", available: false },
                { name: "Orthopedic", available: true },
                { name: "Burn Specialist", available: false },
            ],
            equipment: [
                { name: "CT Scan", available: true, count: 2 },
                { name: "MRI", available: true, count: 1 },
                { name: "Ventilators", available: true, count: 3 },
                { name: "Blood Bank", available: true, count: 1 },
                { name: "OT", available: false, count: 2 },
            ],
            status: "available",
            notes: "All departments operational. OT under maintenance until 4 PM.",
            lastUpdatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        });

        // Create users
        console.log("👤 Creating users...");
        const admin = await User.create({
            name: "Dr. Priya Sharma",
            email: "admin@rubyhall.com",
            password: "admin123",
            role: "admin",
            hospitalId: hospital._id,
        });

        const nurse = await User.create({
            name: "Nurse Anita Desai",
            email: "nurse@rubyhall.com",
            password: "nurse123",
            role: "nurse",
            hospitalId: hospital._id,
        });

        const doctor = await User.create({
            name: "Dr. Rajesh Shah",
            email: "doctor@rubyhall.com",
            password: "doctor123",
            role: "doctor",
            hospitalId: hospital._id,
        });

        // Update hospital lastUpdatedBy
        hospital.lastUpdatedBy = nurse._id;
        await hospital.save();

        // Create some sample patients
        console.log("🚑 Creating sample patients...");
        const patient1 = await Patient.create({
            severity: "major",
            injuries: "Head trauma, multiple contusions",
            age: 32,
            gender: "M",
            victims: 1,
            incidentLocation: "MG Road Junction, Pune",
            ambulanceId: "AMB-1247",
            driverName: "Rajesh Kumar",
            driverContact: "+91-9876543210",
            source: "EMERGE-AI",
            assignedHospitalId: hospital._id,
            assignedBed: "ER Bed 5",
            attendingDoctor: "Dr. Rajesh Shah",
            status: "under_treatment",
            etaMinutes: 5,
            confirmedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
            arrivedAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000),
            requirements: ["Emergency bed", "Neurosurgeon", "CT Scan"],
            handoff: {
                vitalsRecorded: true,
                historyReceived: true,
                scanScheduled: true,
                familyContacted: true,
            },
        });

        const patient2 = await Patient.create({
            severity: "moderate",
            injuries: "Fractured right leg, minor abrasions",
            age: 45,
            gender: "F",
            victims: 1,
            incidentLocation: "Hinjewadi Phase 2, Pune",
            ambulanceId: "AMB-1389",
            driverName: "Suresh Patil",
            driverContact: "+91-9876543211",
            source: "EMERGE-AI",
            assignedHospitalId: hospital._id,
            status: "discharged",
            etaMinutes: 8,
            confirmedAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
            arrivedAt: new Date(Date.now() - 5.5 * 60 * 60 * 1000),
            completedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
            requirements: ["Emergency bed", "Orthopedic"],
            handoff: {
                vitalsRecorded: true,
                historyReceived: true,
                scanScheduled: false,
                familyContacted: true,
            },
            outcomeNotes: "Fracture set, patient discharged with follow-up in 2 weeks",
            bedReleased: true,
        });

        const patient3 = await Patient.create({
            severity: "critical",
            injuries: "Severe burns, 40% body",
            age: 28,
            gender: "M",
            victims: 2,
            incidentLocation: "Koregaon Park, Pune",
            ambulanceId: "AMB-1456",
            driverName: "Amit Jadhav",
            driverContact: "+91-9876543212",
            source: "EMERGE-AI",
            assignedHospitalId: hospital._id,
            assignedBed: "ICU Bed 2",
            attendingDoctor: "Dr. Priya Sharma",
            status: "admitted_icu",
            etaMinutes: 12,
            confirmedAt: new Date(Date.now() - 8 * 60 * 60 * 1000),
            arrivedAt: new Date(Date.now() - 7 * 60 * 60 * 1000),
            requirements: ["ICU bed", "Burn Specialist", "Ventilator"],
            handoff: {
                vitalsRecorded: true,
                historyReceived: true,
                scanScheduled: true,
                familyContacted: false,
            },
        });

        // Create activity logs
        console.log("📋 Creating activity logs...");
        await ActivityLog.insertMany([
            {
                hospitalId: hospital._id,
                userId: nurse._id,
                action: "capacity_update",
                details: {
                    emergencyBeds: { from: 8, to: 7 },
                    notes: "Updated after morning shift change",
                },
                createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
            },
            {
                hospitalId: hospital._id,
                userId: admin._id,
                action: "patient_confirmed",
                details: {
                    patientId: patient1.patientId,
                    severity: "major",
                    injuries: "Head trauma",
                },
                createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
            },
            {
                hospitalId: hospital._id,
                userId: doctor._id,
                action: "patient_arrived",
                details: {
                    patientId: patient1.patientId,
                    assignedBed: "ER Bed 5",
                },
                createdAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000),
            },
            {
                hospitalId: hospital._id,
                userId: nurse._id,
                action: "status_change",
                details: { status: { from: "busy", to: "available" } },
                createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
            },
            {
                hospitalId: hospital._id,
                userId: nurse._id,
                action: "patient_discharged",
                details: {
                    patientId: patient2.patientId,
                    status: "discharged",
                    bedReleased: true,
                },
                createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
            },
        ]);

        console.log("\n✅ Seed completed successfully!");
        console.log("\n📊 Summary:");
        console.log(`   Hospital: ${hospital.name} (${hospital.hospitalId})`);
        console.log(`   Users: 3 (admin, nurse, doctor)`);
        console.log(`   Patients: 3 (1 under treatment, 1 discharged, 1 in ICU)`);
        console.log(`   Activity logs: 5`);
        console.log("\n🔑 Login Credentials:");
        console.log(`   Admin:  admin@rubyhall.com  / admin123`);
        console.log(`   Nurse:  nurse@rubyhall.com  / nurse123`);
        console.log(`   Doctor: doctor@rubyhall.com / doctor123`);

        process.exit(0);
    } catch (error) {
        console.error("❌ Seed failed:", error);
        process.exit(1);
    }
};

seedData();
