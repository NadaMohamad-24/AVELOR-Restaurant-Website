
const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Menu",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: {
      name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 80,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
        validate: {
          validator: (value) =>
            /^\+?[0-9\s()-]+$/.test(value) &&
            value.replace(/\D/g, "").length >= 7 &&
            value.replace(/\D/g, "").length <= 15,
          message: "Please enter a valid phone number.",
        },
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
        default: "",
      },
    },

    deliveryAddress: {
      addressLine: {
        type: String,
        required: true,
        trim: true,
        maxlength: 250,
      },
      area: {
        type: String,
        trim: true,
        maxlength: 100,
        default: "",
      },
      city: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
      },
      postalCode: {
        type: String,
        trim: true,
        maxlength: 20,
        default: "",
      },
      instructions: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
      },
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) =>
          Array.isArray(items) &&
          items.length > 0 &&
          items.length <= 50,
        message: "An order must contain between 1 and 50 different items.",
      },
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },

    paymentMethod: {
      type: String,
      enum: ["cash_on_delivery", "online"],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    orderStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "preparing",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      default: "pending",
    },

    customerNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    paymentReference: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ "customer.phone": 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
