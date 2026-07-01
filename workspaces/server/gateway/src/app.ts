const cors = require("cors");
const dotenv = require("dotenv");
const express = require("express");
const { setupSwagger } = require("./swagger");
import { Request, Response } from "express";
import { createProxyMiddleware, RequestHandler } from "http-proxy-middleware";
import { services } from "./lib/microserviceList";
import { verifyToken, dontVerifyToken } from "./lib/verifyToken";

dotenv.config();

const app = express();
const PORT = process.env.GATEWAY_PORT || 8001;

// Middleware
app.use(cors());
app.use(express.json());

services.forEach((service) => {
  const path = `/api/${service.name}`;
  const target = `http://localhost:${service.port}/api/${service.name}`;
  app.use(
    path,
    service.isTokenRequired ? verifyToken : dontVerifyToken,
    createProxyMiddleware({
      target,
      changeOrigin: true,
    }),
  );
});

setupSwagger(app);

// Redirect to docs
app.get("/", (req: Request, res: Response) => {
  return res.redirect("/docs");
});

// Start server
// Bind all interfaces so LAN clients (not just localhost) can reach the gateway.
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
