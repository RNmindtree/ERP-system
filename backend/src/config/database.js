import dns from "dns";
import mongoose from "mongoose";

// Node's default DNS (127.0.0.1) refuses the SRV lookup for mongodb+srv URIs, so use public DNS
dns.setServers(["8.8.8.8", "1.1.1.1"]);

 const connectDB = async () => {
    try{
        const connectionInstance = await mongoose.connect
        (`${process.env.MONGODB_URI}`)
        console.log(`\n MongoDB connected!!! ${connectionInstance.connection.host}`);

    }catch (error){
           console.error("MongoDB connection failed:", error);
           process.exit(1);
    } 
}

export default connectDB; 