const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const normalizedRole = user => { const role = String(user.userType || "user").toLowerCase(); return role === "customer" ? "user" : role; };
const publicUser = user => ({ id: user._id, name: user.name, email: user.email, role: normalizedRole(user) });

exports.register = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!name || !email || !password) return res.status(400).json({ message: "Name, email and password are required." });
    if (name.length > 80) return res.status(400).json({ message: "Name must be 80 characters or fewer." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: "Enter a valid email address." });
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password) || !/[!@#$%^&*]/.test(password)) {
      return res.status(400).json({ message: "Password must be at least 8 characters and include uppercase, lowercase, number and special character." });
    }
    const existing = await User.findOne({ email }).lean();
    if (existing) return res.status(409).json({ message: "An account with this email already exists. Please sign in." });
    const hashedPassword = await bcrypt.hash(password, 12);
    // Never read a role from req.body: every self-registered account is a basic user.
    const user = await User.create({ name, email, password: hashedPassword, userType: "user" });
    return res.status(201).json({ message: "Account created successfully. You can now sign in.", user: publicUser(user) });
  } catch (error) {
    if (error && error.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
    console.error("Registration failed:", error);
    return res.status(500).json({ message: "Unable to create account right now." });
  }
};

exports.login = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password) return res.status(400).json({ message: "Email and password are required" });
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: "Invalid email or password" });
    if (!["user", "admin"].includes(normalizedRole(user))) return res.status(403).json({ message: "This account does not have inventory access" });
    if (!process.env.JWT_SECRET) return res.status(500).json({ message: "JWT_SECRET is not configured" });
    const role = normalizedRole(user);
    const token = jwt.sign({ id: user._id, email: user.email, name: user.name, role }, process.env.JWT_SECRET, { expiresIn: "8h" });
    return res.json({ token, user: publicUser(user) });
  } catch (error) {
    console.error("Login failed:", error);
    return res.status(500).json({ message: "Sign in failed" });
  }
};
