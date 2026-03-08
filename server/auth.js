import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const USER_FILE = path.join(__dirname, "users.json");
const SECRET_KEY = process.env.JWT_SECRET || "your-secret-key"; // In prod, use .env

// Helper to read users
const getUsers = () => {
    if (!fs.existsSync(USER_FILE)) return [];
    const data = fs.readFileSync(USER_FILE, "utf-8");
    return JSON.parse(data || "[]");
};

// Helper to save users
const saveUsers = (users) => {
    fs.writeFileSync(USER_FILE, JSON.stringify(users, null, 2));
};

router.post("/register", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password required" });

    const users = getUsers();
    if (users.find(u => u.email === email)) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { id: Date.now().toString(), email, password: hashedPassword };

    users.push(newUser);
    saveUsers(users);

    const token = jwt.sign({ id: newUser.id, email: newUser.email }, SECRET_KEY, { expiresIn: "1h" });
    res.json({ token, user: { id: newUser.id, email: newUser.email } });
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    const users = getUsers();
    const user = users.find(u => u.email === email);

    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, { expiresIn: "1h" });
    res.json({ token, user: { id: user.id, email: user.email } });
});

export default router;
