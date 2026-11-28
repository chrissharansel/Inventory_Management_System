const mongoose = require("mongoose");
const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 140, index: true },
  productId: { type: String, required: true, unique: true, trim: true, uppercase: true, index: true },
  sku: { type: String, trim: true, uppercase: true, sparse: true, unique: true },
  price: { type: Number, required: true, min: 0 },
  costPrice: { type: Number, default: 0, min: 0 },
  category: { type: String, required: true, trim: true, index: true },
  quantity: { type: Number, required: true, min: 0, validate: Number.isInteger },
  reorderLevel: { type: Number, default: 5, min: 0, validate: Number.isInteger },
  description: { type: String, default: "", trim: true, maxlength: 2000 },
  supplier: { type: String, default: "", trim: true },
  location: { type: String, default: "Main warehouse", trim: true },
  imageUrls: [{ type: String }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
productSchema.index({ name: "text", productId: "text", category: "text", sku: "text" });
module.exports = mongoose.model("Product", productSchema);
