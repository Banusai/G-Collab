require("dotenv").config();
const connectDB = require("./config/db");
const app = require("./app");

(async () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");
  await connectDB();
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
})().catch((err) => {
  console.error("Startup failed:", err.message);
  process.exit(1);
});
