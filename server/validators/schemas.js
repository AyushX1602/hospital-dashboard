const { z } = require("zod");

const registerSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.enum(["admin", "nurse", "doctor"]).optional(),
});

const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
});

const capacityUpdateSchema = z.object({
    emergencyBeds: z
        .object({
            available: z.number().min(0),
            total: z.number().min(0).optional(),
        })
        .optional(),
    icuBeds: z
        .object({
            available: z.number().min(0),
            total: z.number().min(0).optional(),
        })
        .optional(),
    specialists: z
        .array(
            z.object({
                name: z.string(),
                available: z.boolean(),
            })
        )
        .optional(),
    equipment: z
        .array(
            z.object({
                name: z.string(),
                available: z.boolean(),
                count: z.number().min(0).optional(),
            })
        )
        .optional(),
    status: z.enum(["available", "busy", "critical"]).optional(),
    notes: z.string().optional(),
});

const createPatientSchema = z.object({
    severity: z.enum(["minor", "moderate", "major", "critical"]),
    injuries: z.string().min(1, "Injuries description is required"),
    age: z.number().optional(),
    gender: z.enum(["M", "F", "Other", "Unknown"]).optional(),
    victims: z.number().min(1).optional(),
    incidentLocation: z.string().optional(),
    ambulanceId: z.string().optional(),
    driverName: z.string().optional(),
    driverContact: z.string().optional(),
    etaMinutes: z.number().min(1).optional(),
    requirements: z.array(z.string()).optional(),
    source: z.string().optional(),
});

const handoffSchema = z.object({
    vitalsRecorded: z.boolean().optional(),
    historyReceived: z.boolean().optional(),
    scanScheduled: z.boolean().optional(),
    familyContacted: z.boolean().optional(),
    assignedBed: z.string().optional(),
    attendingDoctor: z.string().optional(),
});

const outcomeSchema = z.object({
    status: z.enum([
        "under_treatment",
        "admitted_icu",
        "discharged",
        "transferred",
    ]),
    outcomeNotes: z.string().optional(),
    bedReleased: z.boolean().optional(),
});

// Validation middleware factory
const validate = (schema) => (req, res, next) => {
    try {
        req.body = schema.parse(req.body);
        next();
    } catch (error) {
        return res.status(400).json({
            error: "Validation failed",
            details: error.errors?.map((e) => ({
                field: e.path.join("."),
                message: e.message,
            })),
        });
    }
};

module.exports = {
    registerSchema,
    loginSchema,
    capacityUpdateSchema,
    createPatientSchema,
    handoffSchema,
    outcomeSchema,
    validate,
};
