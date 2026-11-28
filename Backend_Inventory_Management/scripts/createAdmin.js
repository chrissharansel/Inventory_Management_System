require("dotenv").config();
const mongoose = require("mongoose");
const ensureAdmin = require("./ensureAdmin");
const connectDB = require("../database/db");

(async () => {
  await connectDB();
  await ensureAdmin();
  await mongoose.disconnect();
})().catch(async error => {
  console.error(error.message);
  try { await mongoose.disconnect(); } catch (_) {}
  process.exit(1);
});
