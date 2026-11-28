const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true },
  // Public registrations are always basic users. Privileged roles are provisioned separately.
  userType: { type: String, enum: ["user", "admin"], default: "user", required: true }
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
