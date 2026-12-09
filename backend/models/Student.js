const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address"]
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [/^\d{10}$/, "Phone number must contain exactly 10 digits"]
    },
    source: {
      type: String,
      required: [true, "Source is required"],
      enum: ["Website", "Referral", "Social Media", "Advertisement", "Other"]
    },
    status: {
      type: String,
      required: true,
      enum: ["New", "Contacted", "Interested", "Converted", "Lost"],
      default: "New"
    },
    followUpDate: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Student", studentSchema);
