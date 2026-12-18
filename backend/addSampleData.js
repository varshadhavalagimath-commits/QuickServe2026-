require("dotenv").config();

const dns = require("dns");
const mongoose = require("mongoose");
const User = require("./models/User");
const Service = require("./models/Service");

// Match the DNS resolver configuration used by the backend server for Atlas SRV lookups.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const neighborhoods = [
  { name: "Indiranagar", coordinates: [77.6408, 12.9784] },
  { name: "Jayanagar", coordinates: [77.5833, 12.925] },
  { name: "Whitefield", coordinates: [77.7499, 12.9698] },
  { name: "HSR Layout", coordinates: [77.6371, 12.9116] }
];

const categories = [
  {
    name: "Home Repair",
    providers: ["Rohan Kumar", "Arjun Rao", "Suresh Nair", "Kiran Shetty"],
    services: ["Plumbing and Tap Repairs", "Carpentry and Furniture Repair", "Painting and Wall Repair", "Door and Window Repairs"],
    descriptions: [
      "Repairs leaking taps, pipes and bathroom fittings for homes and apartments.",
      "Handles shelves, doors, cabinets and everyday furniture repairs at your home.",
      "Provides interior wall painting, patching and touch-up services.",
      "Repairs doors, locks and windows with a convenient home visit."
    ],
    prices: [500, 700, 1200, 600]
  },
  {
    name: "Cleaning",
    providers: ["Ananya Reddy", "Priya Sharma", "Kavya Iyer", "Meera Nair"],
    services: ["Home Deep Cleaning", "Kitchen Cleaning", "Bathroom Cleaning", "Move-in Home Cleaning"],
    descriptions: [
      "Detailed cleaning for bedrooms, living areas and common spaces.",
      "Cleans kitchen counters, cabinets, tiles and appliances.",
      "Thorough bathroom and toilet cleaning with home-safe products.",
      "Prepares an empty home for moving in with a complete clean."
    ],
    prices: [1800, 900, 600, 2200]
  },
  {
    name: "Technology",
    providers: ["Rahul Verma", "Vikram Joshi", "Nikhil Rao", "Aditya Menon"],
    services: ["Laptop Repair and Support", "Wi-Fi Setup and Troubleshooting", "Desktop Computer Repair", "Printer Setup and Repair"],
    descriptions: [
      "Diagnoses laptop performance, software and common hardware issues.",
      "Sets up home routers and helps resolve internet connectivity problems.",
      "Troubleshoots desktop computers and assists with component upgrades.",
      "Installs and troubleshoots printers for home offices."
    ],
    prices: [700, 500, 800, 450]
  },
  {
    name: "Beauty",
    providers: ["Pooja Patel", "Sneha Kulkarni", "Divya Shetty", "Aishwarya Nair"],
    services: ["At-home Haircut and Styling", "Bridal Makeup Consultation", "Home Manicure and Pedicure", "Party Makeup at Home"],
    descriptions: [
      "Convenient haircut and styling appointment at your home.",
      "Personal consultation to plan a bridal makeup look and appointment.",
      "Nail care and grooming service provided at home.",
      "Makeup application for celebrations and special events."
    ],
    prices: [600, 800, 700, 1500]
  },
  {
    name: "Automobile",
    providers: ["Manjunath Gowda", "Sanjay Kumar", "Ravi Shankar", "Naveen Bhat"],
    services: ["Two-wheeler General Service", "Car Battery Check and Replacement", "Car Puncture and Tyre Help", "Car AC Inspection"],
    descriptions: [
      "Routine two-wheeler inspection and general service at a local workshop.",
      "Checks car battery health and helps arrange a suitable replacement.",
      "Tyre inspection and puncture assistance for cars.",
      "Checks car air-conditioning performance and identifies common issues."
    ],
    prices: [900, 400, 500, 600]
  },
  {
    name: "Education",
    providers: ["Lakshmi Rao", "Neha Kapoor", "Deepa Menon", "Harish Kumar"],
    services: ["Mathematics Home Tutoring", "English Language Tutoring", "Science Home Tutoring", "Primary School Homework Support"],
    descriptions: [
      "One-to-one mathematics lessons tailored to the student's school level.",
      "English reading, writing and conversation lessons for students.",
      "Science tutoring focused on school concepts and problem solving.",
      "Patient homework guidance and subject support for primary students."
    ],
    prices: [600, 550, 600, 450]
  },
  {
    name: "Electrical",
    providers: ["Prakash Reddy", "Ganesh Hegde", "Mahesh Babu", "Santosh Kumar"],
    services: ["Home Lighting and Fan Repair", "Switchboard and Socket Repair", "Inverter Installation Support", "Electrical Safety Inspection"],
    descriptions: [
      "Checks and repairs common lighting and ceiling fan problems.",
      "Repairs or replaces faulty household switches and power sockets.",
      "Assists with residential inverter setup and basic checks.",
      "Inspects household electrical fittings and flags common safety concerns."
    ],
    prices: [500, 400, 800, 600]
  },
  {
    name: "Gardening",
    providers: ["Ramesh Gowda", "Shankar Murthy", "Vijay Nair", "Chandan Rao"],
    services: ["Balcony Garden Maintenance", "Plant Repotting and Care", "Home Lawn Mowing", "Terrace Garden Setup"],
    descriptions: [
      "Prunes plants, cleans pots and tidies up a home balcony garden.",
      "Repots indoor and outdoor plants and shares practical care tips.",
      "Mows and tidies small residential lawns and garden edges.",
      "Helps plan and set up a practical terrace garden for your home."
    ],
    prices: [600, 400, 800, 1500]
  }
];

async function addSampleData() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  let createdProviders = 0;
  let createdServices = 0;

  for (const [categoryIndex, category] of categories.entries()) {
    for (let index = 0; index < category.providers.length; index += 1) {
      const name = category.providers[index];
      const neighborhood = neighborhoods[index];
      const emailSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, ".");
      const email = `demo.${emailSlug}@example.com`;

      let provider = await User.findOne({ email });

      if (!provider) {
        provider = await User.create({
          name,
          email,
          password: "QuickServeDemo123!",
          phone: `900${String(categoryIndex + 1).padStart(2, "0")}${String(index + 1).padStart(5, "0")}`,
          location: `${neighborhood.name}, Bengaluru`,
          role: "provider",
          servicesProvided: [category.name],
          locationCoords: {
            type: "Point",
            coordinates: neighborhood.coordinates
          }
        });
        createdProviders += 1;
      }

      const title = category.services[index];
      const existingService = await Service.findOne({
        provider: provider._id,
        title
      });

      if (!existingService) {
        await Service.create({
          title,
          description: category.descriptions[index],
          category: category.name,
          price: category.prices[index],
          location: `${neighborhood.name}, Bengaluru`,
          availability: "Available",
          rating: 4.5,
          totalReviews: 0,
          provider: provider._id
        });
        createdServices += 1;
      }
    }
  }

  console.log(`Sample data ready: ${createdProviders} new providers and ${createdServices} new services.`);
  console.log(`Categories: ${categories.length}; providers/services per category: 4; total sample providers: ${categories.length * 4}.`);
  console.log("Demo provider password for newly created demo accounts: QuickServeDemo123!");
}

addSampleData()
  .catch(error => {
    console.error("Could not add sample data:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });