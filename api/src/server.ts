import "dotenv/config";

import app from "./app.ts";
import { connectToMongoDB } from "./config/db.ts";

const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  connectToMongoDB();
  console.log(
    JSON.stringify({
      level: "info",
      event: "SERVER_STARTED",
      port,
      timestamp: new Date().toISOString(),
    })
  );
});
