const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const crypto = require("crypto");
require("dotenv").config();

async function sendReservationEmail(reservation, type) {
  if (!reservation.email) {
    throw new Error("Customer email is missing.");
  }

  const isConfirmed = type === "confirmed";

  const subject = isConfirmed
    ? "Your AVELOR Reservation Is Confirmed ✨"
    : "An Update About Your AVELOR Reservation";

  const heading = isConfirmed
    ? "Your Table Is Waiting"
    : "Your Reservation Has Been Cancelled";

  const message = isConfirmed
    ? "Wonderful news! Your reservation has been confirmed. We look forward to welcoming you for a memorable dining experience."
    : "We're sorry, but your reservation has been cancelled. We hope to welcome you to AVELOR on another occasion.";

  const date = reservation.date || "Not specified";
  const time = reservation.time || "Not specified";
  const guests = reservation.guests || "Not specified";
  const table = reservation.tableNumber || "Not assigned";

  const safe = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));

  const html = `
  <!DOCTYPE html>
  <html>
  <body style="margin:0;padding:30px 12px;background:#f4f1eb;font-family:Arial,sans-serif;">
    <div style="max-width:560px;margin:auto;background:#171713;border-radius:12px;overflow:hidden;">

      <div style="text-align:center;padding:35px 20px 20px;">
        <h1 style="margin:0;color:#d5b77a;font-family:Georgia,serif;font-size:38px;letter-spacing:5px;">
          AVELOR
        </h1>
        <p style="color:#aaa18f;font-size:10px;letter-spacing:4px;">
          FINE DINING EXPERIENCE
        </p>
      </div>

      <div style="height:1px;background:#806b43;margin:0 30px;"></div>

      <div style="padding:30px;color:#f5f0e6;">
        <p style="color:#d5b77a;font-size:12px;letter-spacing:2px;text-transform:uppercase;">
          ${isConfirmed ? "Reservation Confirmed" : "Reservation Update"}
        </p>

        <h2 style="font-family:Georgia,serif;font-size:27px;font-weight:normal;color:#e4cc9b;">
          ${heading}
        </h2>

        <p style="font-size:15px;line-height:1.8;color:#dedbd2;">
          Dear ${safe(reservation.name)},
        </p>

        <p style="font-size:15px;line-height:1.8;color:#dedbd2;">
          ${message}
        </p>

        <div style="margin-top:28px;padding:22px;background:#22221d;border:1px solid #665638;border-radius:8px;">
          <h3 style="margin-top:0;color:#d5b77a;font-family:Georgia,serif;font-weight:normal;">
            Your Reservation Details
          </h3>

          <p style="color:#eee8dc;line-height:2;margin:0;">
            <strong style="color:#d5b77a;">Date:</strong> ${safe(date)}<br>
            <strong style="color:#d5b77a;">Time:</strong> ${safe(time)}<br>
            <strong style="color:#d5b77a;">Guests:</strong> ${safe(guests)}<br>
            <strong style="color:#d5b77a;">Table:</strong> ${safe(table)}
          </p>
        </div>

        <p style="margin-top:28px;color:#dedbd2;line-height:1.8;">
          ${isConfirmed
            ? "Thank you for choosing AVELOR. It will be our pleasure to serve you."
            : "Thank you for considering AVELOR. We would be delighted to see you another time."}
        </p>

        <p style="color:#d5b77a;font-family:Georgia,serif;font-size:18px;">
          Warm regards,<br>
          The AVELOR Team
        </p>
      </div>

      <div style="text-align:center;padding:18px;background:#11110e;color:#9d957f;font-size:11px;letter-spacing:1px;">
        AVELOR RESTAURANT · FINE DINING
      </div>
    </div>
  </body>
  </html>`;

  const text = `
Dear ${reservation.name},

${message}

Reservation Details:
Date: ${date}
Time: ${time}
Guests: ${guests}
Table: ${table}

Warm regards,
The AVELOR Team
`;

  
  const fromValue = (process.env.EMAIL_FROM || "").trim();
  const fromMatch = fromValue.match(/^(.*?)\s*<([^<>]+)>$/);

  const senderEmail = fromMatch ? fromMatch[2].trim() : fromValue;
  const senderName = fromMatch
    ? fromMatch[1].replace(/^["']|["']$/g, "").trim()
    : "AVELOR Reservations";

  if (!process.env.BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY is not configured.");
  }

  if (!senderEmail) {
    throw new Error("EMAIL_FROM is not configured.");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "accept": "application/json",
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      sender: {
        name: senderName,
        email: senderEmail
      },
      to: [{
        email: reservation.email,
        name: reservation.name
      }],
      subject,
      htmlContent: html,
      textContent: text
    })
  });

  if (!response.ok) {
    const errorDetails = await response.text();
    throw new Error(`Brevo API Error (${response.status}): ${errorDetails}`);
  }

  const result = await response.json();
  console.log("AVELOR email accepted by Brevo:", result.messageId);



}
const Reservation = require("./models/Reservation");
const TableLock = require("./models/TableLock");
const Menu = require("./models/Menu");
const Order = require("./models/Order");

const app = express();
app.use(cors());
app.use(express.json());

const TABLES = [
  ...Array.from({ length: 4 }, (_, i) => ({ number: i + 1, area: "middle", capacity: 4, shape: "round" })),
  ...Array.from({ length: 4 }, (_, i) => ({ number: i + 5, area: "middle", capacity: 2, shape: "square" })),
  ...Array.from({ length: 4 }, (_, i) => ({ number: i + 9, area: "middle", capacity: 4, shape: "square" })),
  ...Array.from({ length: 2 }, (_, i) => ({ number: i + 13, area: "view", capacity: 2, shape: "square" })),
  ...Array.from({ length: 4 }, (_, i) => ({ number: i + 15, area: "view", capacity: 4, shape: "square" })),
  { number: 19, area: "view", capacity: 6, shape: "rectangular" },
  { number: 20, area: "view", capacity: 8, shape: "rectangular" },
];

const RESERVATION_DURATION = 120;
const OPEN_MINUTES = 9 * 60;
const LAST_START_MINUTES = 22 * 60; // 10 PM, so a 2-hour booking ends by midnight.

function getReservationTimes(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time || "")) return null;

  const [hours, minutes] = time.split(":").map(Number);
  const minuteOfDay = hours * 60 + minutes;
  if (minuteOfDay < OPEN_MINUTES || minuteOfDay > LAST_START_MINUTES) return null;

  const startAt = new Date(`${date}T${time}:00+05:30`);
  if (Number.isNaN(startAt.getTime())) return null;

  if (startAt.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) !== date) return null;
  if (startAt.getTime() <= Date.now()) return null;

  const endAt = new Date(startAt.getTime() + RESERVATION_DURATION * 60 * 1000);
  return { startAt, endAt };
}

async function getTablesWithAvailability(area, guests, startAt, endAt) {
  const reservations = await Reservation.find({
    area,
    status: { $ne: "cancelled" },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
    tableNumber: { $ne: null },
  }).select("tableNumber");

  const occupied = new Set(reservations.map((r) => Number(r.tableNumber)));
  return TABLES.filter((table) => table.area === area).map((table) => ({
    ...table,
    available: table.capacity >= guests && !occupied.has(table.number),
  }));
}

app.get("/", (_req, res) => res.send("AVELOR Backend is Running!"));

// Public: get available menu items
app.get("/api/menu", async (_req, res) => {
  try {
    const menuItems = await Menu.find({ isAvailable: true })
      .sort({ category: 1, name: 1 });

    return res.status(200).json({
      success: true,
      count: menuItems.length,
      menuItems,
    });
  } catch (error) {
    console.error("Get Menu Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not fetch menu items.",
    });
  }
});


function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/, "");
  try {
    if (!token || !process.env.JWT_SECRET) throw new Error("Missing token");
    const parts = token.split(".");
    if (parts.length !== 2) throw new Error("Invalid token");
    const [payloadPart, signature] = parts;
    const expected = crypto.createHmac("sha256", process.env.JWT_SECRET)
      .update(payloadPart).digest("base64url");
    if (!safeEqual(signature, expected)) throw new Error("Invalid signature");
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    if (payload.role !== "admin" || !Number.isFinite(payload.exp) || payload.exp <= Date.now()) {
      throw new Error("Expired token");
    }
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Please log in again." });
  }
}

app.post("/api/admin/login", (req, res) => {
  const password = req.body?.password;
  if (!process.env.ADMIN_PASSWORD || !process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, message: "Admin login is not configured." });
  }
  if (typeof password !== "string" || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
    return res.status(401).json({ success: false, message: "Incorrect password." });
  }
  const payload = Buffer.from(JSON.stringify({
    role: "admin",
    exp: Date.now() + 8 * 60 * 60 * 1000
  })).toString("base64url");
  const signature = crypto.createHmac("sha256", process.env.JWT_SECRET)
    .update(payload).digest("base64url");
  res.json({ success: true, token: `${payload}.${signature}` });
});



app.get("/api/tables", async (req, res) => {
  try {
    const { date, time, area, guests } = req.query;
    const guestCount = Number(guests);
    if (!date || !time || !["middle", "view"].includes(area) ||
        !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 8) {
      return res.status(400).json({ success: false, message: "Please provide a valid date, time, area and guest count." });
    }

    const times = getReservationTimes(date, time);
    if (!times) {
      return res.status(400).json({ success: false, message: "Reservations are available from 9:00 AM to 10:00 PM. Please choose a future time." });
    }

    const tables = await getTablesWithAvailability(area, guestCount, times.startAt, times.endAt);
    return res.json({ success: true, count: tables.length, tables });
  } catch (error) {
    console.error("Get Tables Error:", error);
    return res.status(500).json({ success: false, message: "Could not check table availability." });
  }
});

app.post("/api/reservations", async (req, res) => {
  let lockedTableNumber = null;
  try {
const { name, email, phone, date, time, guests, notes, area, tableNumber } = req.body;
const customerEmail = String(email || "").trim().toLowerCase();
const guestCount = Number(guests);
const chosenNumber = Number(tableNumber);

if (!name || !customerEmail || !phone || !date || !time || !guests || !area || !tableNumber) {      return res.status(400).json({ success: false, message: "Please complete all required fields and choose a table." });
    }
    if (
  customerEmail.length > 254 ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
) {
  return res.status(400).json({
    success: false,
    message: "Please enter a valid email address."
  });
}
    if (String(name).trim().length < 2 || String(name).trim().length > 80) {
      return res.status(400).json({ success: false, message: "Please enter a valid name." });
    }
    const digits = String(phone).replace(/\D/g, "");
    if (!/^\+?[0-9\s()-]+$/.test(String(phone)) || digits.length < 7 || digits.length > 15) {
      return res.status(400).json({ success: false, message: "Please enter a valid phone number." });
    }
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 8) {
      return res.status(400).json({ success: false, message: "Guests must be between 1 and 8." });
    }
    if (!["middle", "view"].includes(area)) {
      return res.status(400).json({ success: false, message: "Please select a valid restaurant area." });
    }

    const times = getReservationTimes(date, time);
    if (!times) {
      return res.status(400).json({ success: false, message: "Reservations are available from 9:00 AM to 10:00 PM. Please choose a future time." });
    }

    const table = TABLES.find((item) => item.number === chosenNumber && item.area === area);
    if (!table || table.capacity < guestCount) {
      return res.status(400).json({ success: false, message: "The selected table cannot accommodate your party." });
    }

    // Acquire a short atomic lock for this table to prevent simultaneous double-booking.
    const lock = await TableLock.findOneAndUpdate(
      { _id: chosenNumber, lockedUntil: { $lte: new Date() } },
      { $set: { lockedUntil: new Date(Date.now() + 15000) } },
      { new: true }
    );
    if (!lock) {
      return res.status(409).json({ success: false, message: "This table is being booked right now. Please choose another table or try again." });
    }
    lockedTableNumber = chosenNumber;

    const conflict = await Reservation.findOne({
      tableNumber: chosenNumber,
      status: { $ne: "cancelled" },
      startAt: { $lt: times.endAt },
      endAt: { $gt: times.startAt },
    });

    if (conflict) {
      return res.status(409).json({ success: false, message: "Sorry, this table has just been booked. Please choose another table or time." });
    }

    const reservation = new Reservation({
      name: String(name).trim(),
      email: customerEmail,
      phone: String(phone).trim(),
      date,
      time,
      guests: guestCount,
      notes: String(notes || "").trim(),
      area,
      tableNumber: table.number,
      tableCapacity: table.capacity,
      tableShape: table.shape,
      durationMinutes: RESERVATION_DURATION,
      startAt: times.startAt,
      endAt: times.endAt,
    });

    const savedReservation = await reservation.save();
    return res.status(201).json({
      success: true,
      message: "Your reservation has been created successfully!",
      reservation: savedReservation,
      assignedTable: table,
    });
  } catch (error) {
    console.error("Reservation Error:", error);
    return res.status(500).json({ success: false, message: "Could not save reservation." });
  } finally {
    if (lockedTableNumber !== null) {
      await TableLock.updateOne({ _id: lockedTableNumber }, { $set: { lockedUntil: new Date(0) } }).catch(console.error);
    }
  }
});

// Admin: get reservations
app.get("/api/reservations", requireAdmin, async (_req, res) => {
  try {
    const reservations = await Reservation.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: reservations.length, reservations });
  } catch (error) {
    console.error("Fetch Error:", error.message);
    res.status(500).json({ success: false, message: "Could not fetch reservations." });
  }
});


// Admin: update reservation status
app.patch("/api/reservations/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid reservation ID." });
    }

    if (!["pending", "confirmed", "cancelled"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid reservation status." });
    }

    const reservation = await Reservation.findById(id);

    if (!reservation) {
      return res.status(404).json({ success: false, message: "Reservation not found." });
    }

    const previousStatus = reservation.status;

    if (
      previousStatus === "cancelled" &&
      status !== "cancelled" &&
      reservation.tableNumber
    ) {
      const conflict = await Reservation.findOne({
        _id: { $ne: reservation._id },
        tableNumber: reservation.tableNumber,
        status: { $ne: "cancelled" },
        startAt: { $lt: reservation.endAt },
        endAt: { $gt: reservation.startAt },
      });

      if (conflict) {
        return res.status(409).json({
          success: false,
          message: "This table has already been booked for that time.",
        });
      }
    }

    if (previousStatus === status) {
      return res.status(200).json({
        success: true,
        message: "Reservation status is already set.",
        reservation,
        emailSent: false,
      });
    }

    reservation.status = status;
    await reservation.save();

    let emailSent = false;
    let emailError = null;

    if (status === "confirmed" || status === "cancelled") {
      try {
        await sendReservationEmail(reservation, status);
        emailSent = true;
      } catch (mailError) {
        console.error("Reservation Email Error:", mailError);
        emailError = "Status updated, but the email could not be sent.";
      }
    }

    return res.status(200).json({
      success: true,
      message: emailError || "Reservation status updated successfully!",
      reservation,
      emailSent,
    });
  } catch (error) {
    console.error("Update Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update reservation.",
    });
  }
});

// Admin: delete reservation
app.delete("/api/reservations/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reservation ID.",
      });
    }

    const reservation = await Reservation.findById(id);

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: "Reservation not found.",
      });
    }

    if (reservation.status !== "cancelled") {
      try {
        await sendReservationEmail(reservation, "cancelled");
      } catch (mailError) {
        console.error("Cancellation Email Error:", mailError);
        return res.status(502).json({
          success: false,
          message: "Could not send cancellation email. Reservation was not deleted.",
        });
      }
    }

    await Reservation.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Reservation deleted successfully!",
    });
  } catch (error) {
    console.error("Delete Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not delete reservation.",
    });
  }
});

/* ================================
   ADMIN: MENU MANAGEMENT
================================ */

// Get all menu items
app.get("/api/admin/menu", requireAdmin, async (_req, res) => {
  try {
    const menuItems = await Menu.find().sort({ category: 1, name: 1 });

    return res.status(200).json({
      success: true,
      count: menuItems.length,
      menuItems,
    });
  } catch (error) {
    console.error("Admin Get Menu Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not fetch menu items.",
    });
  }
});

// Add a new menu item
app.post("/api/admin/menu", requireAdmin, async (req, res) => {
  try {
    const { name, description, category, price, imageUrl, isAvailable } = req.body;

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100 ||
      typeof category !== "string" ||
      !category.trim() ||
      category.trim().length > 60 ||
      price === undefined ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid name, category and price.",
      });
    }

    if (
      imageUrl !== undefined &&
      imageUrl !== "" &&
      (typeof imageUrl !== "string" ||
        !/^https?:\/\/\S+$/i.test(imageUrl))
    ) {
      return res.status(400).json({
        success: false,
        message: "Image URL must be a valid HTTP or HTTPS URL.",
      });
    }

    if (
      isAvailable !== undefined &&
      typeof isAvailable !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Availability must be true or false.",
      });
    }

    const menuItem = await Menu.create({
      name: name.trim(),
      description: typeof description === "string" ? description.trim() : "",
      category: category.trim(),
      price: Number(price),
      imageUrl: imageUrl || "",
      isAvailable: isAvailable ?? true,
    });

    return res.status(201).json({
      success: true,
      message: "Menu item added successfully.",
      menuItem,
    });
  } catch (error) {
    console.error("Add Menu Item Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not add menu item.",
    });
  }
});

// Update a menu item
app.patch("/api/admin/menu/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID.",
      });
    }

    const allowedFields = [
      "name",
      "description",
      "category",
      "price",
      "imageUrl",
      "isAvailable",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    if (
      updates.name !== undefined &&
      (typeof updates.name !== "string" ||
        updates.name.trim().length < 2 ||
        updates.name.trim().length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid item name.",
      });
    }

    if (
      updates.category !== undefined &&
      (typeof updates.category !== "string" ||
        !updates.category.trim() ||
        updates.category.trim().length > 60)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid category.",
      });
    }

    if (
      updates.description !== undefined &&
      (typeof updates.description !== "string" ||
        updates.description.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be 500 characters or less.",
      });
    }

    if (
      updates.price !== undefined &&
      (!Number.isFinite(Number(updates.price)) ||
        Number(updates.price) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid price.",
      });
    }

    if (
      updates.imageUrl !== undefined &&
      updates.imageUrl !== "" &&
      (typeof updates.imageUrl !== "string" ||
        !/^https?:\/\/\S+$/i.test(updates.imageUrl))
    ) {
      return res.status(400).json({
        success: false,
        message: "Image URL must be a valid HTTP or HTTPS URL.",
      });
    }

    if (
      updates.isAvailable !== undefined &&
      typeof updates.isAvailable !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Availability must be true or false.",
      });
    }

    if (updates.name !== undefined) updates.name = updates.name.trim();
    if (updates.category !== undefined) updates.category = updates.category.trim();
    if (updates.description !== undefined) updates.description = updates.description.trim();
    if (updates.price !== undefined) updates.price = Number(updates.price);

    const menuItem = await Menu.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Menu item updated successfully.",
      menuItem,
    });
  } catch (error) {
    console.error("Update Menu Item Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update menu item.",
    });
  }
});

// Delete a menu item
app.delete("/api/admin/menu/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID.",
      });
    }

    const menuItem = await Menu.findByIdAndDelete(id);

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Menu item deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Menu Item Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not delete menu item.",
    });
  }
});

/* ================================
   DELIVERY: CREATE AND MANAGE ORDERS
================================ */

// Customer: create a delivery order
app.post("/api/orders", async (req, res) => {
  try {
    const { customer, deliveryAddress, items, paymentMethod, customerNotes } = req.body;

    if (
      !customer?.name ||
      !customer?.phone ||
      !deliveryAddress?.addressLine ||
      !deliveryAddress?.city ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !["cash_on_delivery", "online"].includes(paymentMethod)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required order details.",
      });
    }

    const name = String(customer.name).trim();
    const phone = String(customer.phone).trim();
    const digits = phone.replace(/\D/g, "");

    if (name.length < 2 || name.length > 80 ||
        !/^\+?[0-9\s()-]+$/.test(phone) ||
        digits.length < 7 || digits.length > 15) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid customer name and phone number.",
      });
    }

    if (items.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Too many different items in one order.",
      });
    }

    // Validate and combine duplicate menu item IDs
    const quantities = new Map();

    for (const item of items) {
      if (
        !mongoose.isValidObjectId(item.menuItem) ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        Number(item.quantity) > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid menu item or quantity.",
        });
      }

      const id = String(item.menuItem);
      quantities.set(id, (quantities.get(id) || 0) + Number(item.quantity));

      if (quantities.get(id) > 50) {
        return res.status(400).json({
          success: false,
          message: "Maximum quantity per item is 50.",
        });
      }
    }

    const menuItems = await Menu.find({
      _id: { $in: [...quantities.keys()] },
      isAvailable: true,
    });

    if (menuItems.length !== quantities.size) {
      return res.status(400).json({
        success: false,
        message: "One or more menu items are unavailable.",
      });
    }

    // Prices are calculated from MongoDB, never from the browser
    const orderItems = menuItems.map((menuItem) => ({
      menuItem: menuItem._id,
      name: menuItem.name,
      price: menuItem.price,
      quantity: quantities.get(String(menuItem._id)),
      imageUrl: menuItem.imageUrl,
    }));

    const subtotal = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // Temporary development value. Delivery fee is not configured yet.
    const deliveryFee = 0;

    const order = await Order.create({
      customer: {
        name,
        phone,
        email: customer.email || "",
      },
      deliveryAddress: {
        addressLine: String(deliveryAddress.addressLine).trim(),
        area: deliveryAddress.area || "",
        city: String(deliveryAddress.city).trim(),
        postalCode: deliveryAddress.postalCode || "",
        instructions: deliveryAddress.instructions || "",
      },
      items: orderItems,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      paymentMethod,
      paymentStatus: "pending",
      orderStatus: "pending",
      customerNotes: customerNotes || "",
    });

    return res.status(201).json({
      success: true,
      message: "Your order has been placed successfully.",
      order,
    });
  } catch (error) {
    console.error("Create Order Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not place your order.",
    });
  }
});

// Admin: get all delivery orders
app.get("/api/orders", requireAdmin, async (_req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Fetch Orders Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not fetch orders.",
    });
  }
});

// Admin: update delivery order status
app.patch("/api/orders/:id/status", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    const allowedStatuses = [
      "pending",
      "confirmed",
      "preparing",
      "out_for_delivery",
      "delivered",
      "cancelled",
    ];

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { $set: { orderStatus } },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      order,
    });
  } catch (error) {
    console.error("Update Order Error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update order status.",
    });
  }
});

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected Successfully!");
    await TableLock.bulkWrite(
      Array.from({ length: 20 }, (_, i) => ({
        updateOne: {
          filter: { _id: i + 1 },
          update: { $setOnInsert: { lockedUntil: new Date(0) } },
          upsert: true,
        },
      }))
    );
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((error) => console.error("MongoDB Connection Error:", error.message));
