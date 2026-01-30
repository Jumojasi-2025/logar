import "dotenv/config";
import { build } from "./app";

const port = Number(process.env.PORT ?? 4000);

async function main() {
  const app = await build();
  try {
    await app.listen({ port, host: "0.0.0.0" });
    app.log.info(`Server listening on ${port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
