const { createServer } = require("node:http");
const next = require("next");

const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();
const port = Number(process.env.PORT) || 3000;

app
  .prepare()
  .then(() => {
    createServer((request, response) => handle(request, response)).listen(
      port,
      "0.0.0.0",
    );
  })
  .catch((error) => {
    console.error("Failed to start Atlas UI", error);
    process.exit(1);
  });
