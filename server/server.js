const express = require("express");
require("dotenv").config();
require("./DB/connectDB");
const cors = require("cors");

// Import Routes
const categoryRouter = require("./Route/CategoryRouter");
const productRouter = require("./Route/ProductRouter");
const contactRouter = require("./Route/ContactRouter");
const subcategoryrouter = require("./Route/SubcategoryRouter");
const bannerrouter = require("./Route/BannerRouter");
const newLanchRouter = require("./Route/NewLanchRouter");
const BlogRouter = require("./Route/BlogRouter.js");
const enquiryRouter = require("./Route/EnquiryRouter.js");
const subscriptionRouter = require("./Route/SubscriptionRouter.js");
const infoCartRouter = require("./Route/InfoCartRouter.js")
const UserRouter = require("./Route/UserRouter.js");
const productCsvRouter = require("./Route/ProductCsvRouter");

const app = express();

// --- STEP 1: CORS MUST BE AT THE VERY TOP ---
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3001",
      "http://localhost:3002",
      "https://www.assortsmachinetools.com",
      "https://assortsmachinetools.com",
      "https://admin.assortsmachinetools.com",
    ],
    methods: ["GET", "POST", "DELETE", "PATCH", "PUT", "OPTIONS"], // Added OPTIONS & used Array
    credentials: true, // <--- CRITICAL FOR LOGIN
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"] // Safe default
  })
);

// --- STEP 2: Middleware ---
app.use(express.json());
app.set(express.static("./Public/Image"));
app.use("/Public", express.static("Public"));

// --- STEP 3: Routes ---
app.get("/", (req, res) => {
  res.send("Server Is Running");
});

// Now valid because CORS is loaded first
app.use("/admin/products", productCsvRouter); 
app.use("/api/v1/auth", UserRouter);

app.use("/api", categoryRouter);
app.use("/api", productRouter);
app.use("/api", contactRouter);
app.use("/api", subcategoryrouter);
app.use("/api", bannerrouter);
app.use("/api", newLanchRouter);
app.use("/api", BlogRouter);
app.use("/api", enquiryRouter);
app.use("/api", subscriptionRouter);
app.use("/api", infoCartRouter);

app.listen(process.env.PORT, () => {
  console.log(`server is running at ${process.env.PORT}`);
});