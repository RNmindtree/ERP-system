import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/database.js";

dotenv.config({
    path: "./.env",
}); // Load environment variables from .env file

const startServer = async () => {
    try{
        await connectDB(); // Connect to the database
        app.on("error", (err) => {
            console.log("Error", error);
            throw error;
        });
        app.listen(process.env.PORT ||8000, () => {
            console.log(`Server is running on port ${process.env.PORT}`);
        });
    } catch (error) {
        console.log("MongoDB connection failed:", error);

}}

startServer();