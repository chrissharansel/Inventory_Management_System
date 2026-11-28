const bcrypt = require("bcrypt");
const User = require("../models/User");

/** Create the administrator from deployment environment variables, without
 * ever promoting or overwriting an existing account. */
module.exports = async function ensureAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  const configured = [ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD].filter(Boolean).length;
  if (configured === 0) {
    console.warn("Admin bootstrap skipped: ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are not configured.");
    return;
  }
  if (configured !== 3) {
    throw new Error("Admin bootstrap requires ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD to all be configured.");
  }
  if (ADMIN_PASSWORD.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
  }
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (String(existing.userType).toLowerCase() !== "admin") {
      throw new Error(`ADMIN_EMAIL ${email} already belongs to a non-admin account. Use a dedicated admin email; no account was changed.`);
    }
    let changed = false;
    if (existing.name !== ADMIN_NAME.trim()) {
      existing.name = ADMIN_NAME.trim();
      changed = true;
    }
    if (!(await bcrypt.compare(ADMIN_PASSWORD, existing.password))) {
      existing.password = await bcrypt.hash(ADMIN_PASSWORD, 12);
      changed = true;
    }
    if (changed) await existing.save();
    console.log(`Admin account synchronized from environment for ${email}.`);
    return;
  }
  await User.create({
    name: ADMIN_NAME.trim(),
    email,
    password: await bcrypt.hash(ADMIN_PASSWORD, 12),
    userType: "admin"
  });
  console.log(`Admin account provisioned from environment for ${email}.`);
};
