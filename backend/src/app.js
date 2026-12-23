import express from "express";

const app = express(); // created an express application

app.use(express.json()); // middleware to parse incoming JSON requests

import userRoutes from "./routes/user.route.js";
import postRoutes from "./routes/post.route.js";
import customerRoutes from "./routes/customer.route.js";
import paymentRoutes from "./routes/payment.route.js";
import leadRoutes from "./routes/lead.route.js";
import messageRoutes from "./routes/message.route.js";

app.use("/api/v1/users", userRoutes);
app.use("/api/v1/posts", postRoutes);
app.use("/api/v1/customers", customerRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/leads", leadRoutes);
app.use("/api/v1/messages", messageRoutes);

//:  http://localhost:4000/api/v1/users/register  
export default app;