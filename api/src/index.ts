import "dotenv/config";
import app from "./app";

const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  console.log(
    JSON.stringify({
      level: "info",
      event: "SERVER_STARTED",
      port,
      timestamp: new Date().toISOString(),
    })
  );
});
