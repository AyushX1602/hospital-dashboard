const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Hospital = require("../models/Hospital");
const {
    registerSchema,
    loginSchema,
    validate,
} = require("../validators/schemas");
const auth = require("../middleware/auth");

const router = express.Router();

// POST /api/auth/register
router.post("/register", validate(registerSchema), async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: "Email already registered" });
        }

        // Find default hospital (first one) or create assignment later
        const hospital = await Hospital.findOne();

        const user = new User({
            name,
            email,
            password,
            role: role || "nurse",
            hospitalId: hospital?._id,
        });

        await user.save();

        // Generate JWT
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
            expiresIn: "7d",
        });

        res.status(201).json({
            message: "Registration successful",
            token,
            user: user.toJSON(),
        });
    } catch (error) {
        console.error("Register error:", error);
        res.status(500).json({ error: "Registration failed" });
    }
});

// POST /api/auth/login
router.post("/login", validate(loginSchema), async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
            expiresIn: "7d",
        });

        res.json({
            message: "Login successful",
            token,
            user: user.toJSON(),
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ error: "Login failed" });
    }
});

// GET /api/auth/me
router.get("/me", auth, async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate("hospitalId");
        res.json({ user: user.toJSON() });
    } catch (error) {
        res.status(500).json({ error: "Failed to get user info" });
    }
});

module.exports = router;
