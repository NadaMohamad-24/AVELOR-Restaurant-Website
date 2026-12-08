const mongoose = require("mongoose");

const menuSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, trim: true, default: "" },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);
menuSchema.index({ category: 1, isAvailable: 1 });
module.exports = mongoose.model("Menu", menuSchema);
