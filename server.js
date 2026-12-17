import { createServer } from "node:http";
import analyzeInvoice from "./api/analyze-invoice.js";
import { createServer as createViteServer, loadEnv } from "vite";

for (const [key, value] of Object.entries(loadEnv("development", process.cwd(), ""))) {
  if (process.env[key] === undefined) process.env[key] = value;
}

let vite;
const server = createServer((request, response) => {
  if (new URL(request.url, "http://localhost").pathname === "/api/analyze-invoice") {
    void analyzeInvoice(request, response);
    return;
  }
  vite.middlewares(request, response);
});

vite = await createViteServer({
  server: {
    middlewareMode: true,
    hmr: { server },
  },
  appType: "spa",
});

const port = Number(process.env.PORT) || 5173;
server.listen(port, "127.0.0.1", () => {
  console.log(`Dashboard ready at http://localhost:${port}`);
});
