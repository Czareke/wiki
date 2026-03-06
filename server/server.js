import dotenv from "dotenv";
import mongoose from "mongoose";
import app from "./app.js";

dotenv.config();

const DB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const PORT = process.env.PORT || 8080;
const startServer = async () => {
  if (!DB_URI) {
    console.warn(
      "MongoDB URI not set. Starting server without database connection.",
    );
  } else {
    try {
      await mongoose.connect(DB_URI, {
        dbName: process.env.DB_NAME || undefined,
      });
      console.log("MongoDB connection established");
    } catch (error) {
      console.error(
        "MongoDB connection failed. Starting server without database connection.",
      );
      console.error(error.message);
    }
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
