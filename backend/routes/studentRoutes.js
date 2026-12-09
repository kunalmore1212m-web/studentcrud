const express = require("express");
const mongoose = require("mongoose");
const Student = require("../models/Student");

const router = express.Router();

const STATUSES = ["New", "Contacted", "Interested", "Converted", "Lost"];
const SOURCES = ["Website", "Referral", "Social Media", "Advertisement", "Other"];

function validateLead(body) {
  const { name, email, phone, source, status, followUpDate } = body;

  if (!name || !name.trim()) return "Name is required";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return "Enter a valid email address";
  }
  if (!phone || !/^\d{10}$/.test(phone.trim())) {
    return "Phone number must contain exactly 10 digits";
  }
  if (!SOURCES.includes(source)) return "Select a valid source";
  if (status && !STATUSES.includes(status)) return "Select a valid status";
  if (followUpDate && Number.isNaN(new Date(followUpDate).getTime())) {
    return "Enter a valid follow-up date";
  }
  return null;
}

// GET /api/students - Search, filters, sorting and pagination
router.get("/", async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      source = "",
      sortBy = "createdAt",
      order = "desc",
      page = "1",
      limit = "5"
    } = req.query;

    const filter = {};

    if (search.trim()) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
        { phone: { $regex: escapedSearch, $options: "i" } }
      ];
    }

    if (status && STATUSES.includes(status)) filter.status = status;
    if (source && SOURCES.includes(source)) filter.source = source;

    const allowedSortFields = ["name", "createdAt", "followUpDate", "status"];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
    const sortDirection = order === "asc" ? 1 : -1;

    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 5));
    const skip = (currentPage - 1) * pageLimit;

    const [leads, totalLeads] = await Promise.all([
      Student.find(filter)
        .sort({ [safeSortBy]: sortDirection })
        .skip(skip)
        .limit(pageLimit),
      Student.countDocuments(filter)
    ]);

    res.json({
      leads,
      totalLeads,
      currentPage,
      totalPages: Math.ceil(totalLeads / pageLimit)
    });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch leads", error: error.message });
  }
});

// GET /api/students/dashboard - Lead status breakdown
router.get("/dashboard", async (req, res) => {
  try {
    const grouped = await Student.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);

    const statusBreakdown = STATUSES.map((status) => ({
      status,
      count: grouped.find((item) => item._id === status)?.count || 0
    }));

    res.json({
      totalLeads: await Student.countDocuments(),
      statusBreakdown
    });
  } catch (error) {
    res.status(500).json({ message: "Could not fetch dashboard", error: error.message });
  }
});

// GET /api/students/follow-ups/today
router.get("/follow-ups/today", async (req, res) => {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const leads = await Student.find({
      followUpDate: { $gte: start, $lt: end },
      status: { $nin: ["Converted", "Lost"] }
    }).sort({ followUpDate: 1 });

    res.json(leads);
  } catch (error) {
    res.status(500).json({ message: "Could not fetch today's follow-ups", error: error.message });
  }
});

// GET /api/students/follow-ups/overdue
router.get("/follow-ups/overdue", async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const leads = await Student.find({
      followUpDate: { $lt: today },
      status: { $nin: ["Converted", "Lost"] }
    }).sort({ followUpDate: 1 });

    res.json(leads);
  } catch (error) {
    res.status(500).json({ message: "Could not fetch overdue follow-ups", error: error.message });
  }
});

// POST /api/students - Create lead
router.post("/", async (req, res) => {
  try {
    const validationError = validateLead(req.body);
    if (validationError) return res.status(400).json({ message: validationError });

    const lead = await Student.create({
      name: req.body.name.trim(),
      email: req.body.email.trim(),
      phone: req.body.phone.trim(),
      source: req.body.source,
      status: req.body.status || "New",
      followUpDate: req.body.followUpDate || null
    });

    res.status(201).json(lead);
  } catch (error) {
    res.status(400).json({ message: error.message || "Could not create lead" });
  }
});

// PUT /api/students/:id - Update lead
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid lead ID" });
    }

    const validationError = validateLead(req.body);
    if (validationError) return res.status(400).json({ message: validationError });

    const lead = await Student.findByIdAndUpdate(
      req.params.id,
      {
        name: req.body.name.trim(),
        email: req.body.email.trim(),
        phone: req.body.phone.trim(),
        source: req.body.source,
        status: req.body.status || "New",
        followUpDate: req.body.followUpDate || null
      },
      { new: true, runValidators: true }
    );

    if (!lead) return res.status(404).json({ message: "Lead not found" });
    res.json(lead);
  } catch (error) {
    res.status(400).json({ message: error.message || "Could not update lead" });
  }
});

// DELETE /api/students/:id - Delete lead
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid lead ID" });
    }

    const lead = await Student.findByIdAndDelete(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found" });

    res.json({ message: "Lead deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Could not delete lead", error: error.message });
  }
});

module.exports = router;
