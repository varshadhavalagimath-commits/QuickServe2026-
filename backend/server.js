
require("dotenv").config();

const dns = require("dns");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const User = require("./models/User");
const Service = require("./models/Service");
const Booking = require("./models/Booking");
const Review = require("./models/Review");

const bookingRoutes = require("./routes/bookingRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log("REQUEST:", req.method, req.url);
  next();
});

// Database connection check
function checkDatabase(req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: "MongoDB is not connected"
    });
  }
  next();
}

// HOME
app.get("/", (req, res) => {
  res.send("QuickServe Backend is running");
});

// DATABASE STATUS
app.get("/api/db-status", (req, res) => {
  res.json({
    mongooseState: mongoose.connection.readyState,
    userModelState: User.db.readyState,
    sameConnection: User.db === mongoose.connection
  });
});

// GET ALL USERS
app.get("/api/users", checkDatabase, async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET USER BY ID
app.get("/api/users/:id", checkDatabase, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User Not Found!"
      });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// REGISTER USER
app.post("/api/users/register", checkDatabase, async (req, res) => {
  try {
    console.log("Registration started");

    const payload = { ...req.body };

    if (
      payload.servicesProvided &&
      typeof payload.servicesProvided === "string"
    ) {
      payload.servicesProvided = payload.servicesProvided
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
    }

    if (
      payload.locationCoords &&
      Array.isArray(payload.locationCoords)
    ) {
      // Keep [longitude, latitude]
    } else if (
      payload.locationCoords &&
      payload.locationCoords.latitude != null &&
      payload.locationCoords.longitude != null
    ) {
      payload.locationCoords = {
        type: "Point",
        coordinates: [
          Number(payload.locationCoords.longitude),
          Number(payload.locationCoords.latitude)
        ]
      };
    } else if (
      payload.latitude != null &&
      payload.longitude != null
    ) {
      payload.locationCoords = {
        type: "Point",
        coordinates: [
          Number(payload.longitude),
          Number(payload.latitude)
        ]
      };
    }

    const existingUser = await User.findOne({
      email: payload.email
    });

    if (existingUser) {
      return res.status(400).json({
        message: "Email already registered"
      });
    }

    const newUser = await User.create(payload);

    console.log("User saved successfully:", newUser._id);

    res.status(201).json({
      message: "User registered successfully!",
      user: newUser
    });

  } catch (error) {
    console.log("Registration Error:", error);

    res.status(500).json({
      message: error.message
    });
  }
});

// LOGIN
app.post("/api/users/login", checkDatabase, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email,
      password
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    res.json({
      message: "Login successful",
      user
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// PROVIDER SEARCH
app.get("/api/providers/search", checkDatabase, async (req, res) => {
  try {
    const { service, lat, lng, radius } = req.query;

    const match = { role: "provider" };

    if (service) {
      match.servicesProvided = {
        $regex: service,
        $options: "i"
      };
    }

    let providers;

    if (lat && lng) {
      providers = await User.aggregate([
        {
          $geoNear: {
            near: {
              type: "Point",
              coordinates: [Number(lng), Number(lat)]
            },
            distanceField: "dist.calculated",
            spherical: true,
            maxDistance: Number(radius || 5000)
          }
        },
        { $match: match },
        { $project: { password: 0 } },
        { $limit: 50 }
      ]);
    } else {
      providers = await User.find(match)
        .select("-password")
        .limit(50);
    }

    res.json(providers);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// GET PROVIDER PROFILE
app.get("/api/providers/:id", checkDatabase, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password");

    if (!user || user.role !== "provider") {
      return res.status(404).json({
        message: "Provider not found"
      });
    }

    res.json(user);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// UPDATE USER
app.put("/api/users/:id", checkDatabase, async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({
        message: "User not found!"
      });
    }

    res.json({
      message: "User updated successfully!",
      user: updatedUser
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// DELETE USER
app.delete("/api/users/:id", checkDatabase, async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(
      req.params.id
    );

    if (!deletedUser) {
      return res.status(404).json({
        message: "User Not Found!"
      });
    }

    res.json({
      message: "User deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// SERVICE ROUTES
app.use("/api/services", checkDatabase, serviceRoutes);

// BOOKING ROUTES
app.use("/api/bookings", checkDatabase, bookingRoutes);

// REVIEW ROUTES
app.use("/api/reviews", checkDatabase, reviewRoutes);

// Start the API even if MongoDB is temporarily unavailable. Database-backed
// routes return 503 until the existing MongoDB connection becomes available.
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`QuickServe Backend running on port ${PORT}`);
});

async function connectToDatabase() {
  if (!process.env.MONGODB_URI) {
    console.error("MongoDB Connection Failed: MONGODB_URI missing in .env file");
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 15000
    });

    console.log("MongoDB Connected Successfully");

    console.log("MongoDB State:", mongoose.connection.readyState);
    console.log("User Model State:", User.db.readyState);
    console.log(
      "Same Connection:",
      User.db === mongoose.connection
    );

  } catch (error) {
    console.log("MongoDB Connection Failed:", error.message);
    const retryTimer = setTimeout(connectToDatabase, 10000);
    retryTimer.unref();
  }
}

connectToDatabase();
