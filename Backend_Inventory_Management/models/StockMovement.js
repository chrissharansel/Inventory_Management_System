const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  productId: { type: String, required: true }, productName: { type: String, required: true },
  type: { type: String, enum: ["IN", "OUT", "ADJUSTMENT"], required: true },
  quantity: { type: Number, required: true, min: 1 }, previousStock: { type: Number, required: true },
  newStock: { type: Number, required: true }, reason: { type: String, default: "", trim: true },
  reference: { type: String, default: "", trim: true }, performedBy: { type: String, default: "System" }
}, { timestamps: true });
module.exports = mongoose.model("StockMovement", schema);
