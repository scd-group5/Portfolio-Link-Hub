import "dotenv/config";
import app from "./app";
import { initDb } from "./db";

const port = process.env.PORT || 4003;

// Make sure the table exists before accepting requests.
initDb()
  .then(() => {
    app.listen(port, () => console.log(`Profile service running on port ${port}`));
  })
  .catch((err) => {
    console.error("Could not initialise the database", err);
    process.exit(1);
  });
