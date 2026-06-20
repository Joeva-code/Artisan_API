import express from "express";
import { config } from "dotenv";
import cors from "cors";
import helmet from "helmet";

// Import routes
import userRoutes from "./src/routes/users.js";
import artisanRoutes from "./src/routes/artisans.js";
import customerRoutes from "./src/routes/customers.js";
import authRoutes from './src/routes/authRoutes.js';
import serviceRoutes from './src/routes/serviceRoutes.js';
import bookingRoutes from './src/routes/bookingRoutes.js';
import reviewRoutes from './src/routes/reviewRoutes.js';
import searchRoutes from './src/routes/searchRoutes.js';
import adminRoutes from './src/routes/adminRoutes.js';
import chatRoutes from './src/routes/chatRoutes.js';
import paymentRoutes from './src/routes/paymentRoutes.js';
import { handlePaystackWebhook } from './src/controllers/paymentController.js';
import { initializeChatSocket } from './src/socket/chatSocket.js';
import { openApiSpec } from './src/docs/openapi.js';


// Load environment variables
config();

const app = express();
const PORT = process.env.PORT || 3000;

const swaggerHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Atisan API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          url: '/api/docs/openapi.json',
          dom_id: '#swagger-ui',
          deepLinking: true,
          persistAuthorization: true
        });
      };
    </script>
  </body>
</html>`;

app.get('/api/docs/openapi.json', (req, res) => {
  res.json({
    ...openApiSpec,
    servers: [
      {
        url: process.env.API_BASE_URL || `${req.protocol}://${req.get('host')}`,
        description: 'Current API server'
      }
    ]
  });
});

app.get(['/api/docs', '/docs'], (req, res) => {
  res.type('html').send(swaggerHtml);
});

// // Middleware
app.use(helmet());
app.use(cors());

// Paystack webhook needs the exact raw body for HMAC signature verification.
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), handlePaystackWebhook);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// API Routes
app.use("/api/users", userRoutes);
app.use("/api/artisans", artisanRoutes);
app.use("/api/customers", customerRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/payments', paymentRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Artisan Backend API",
    version: "1.0.0",
    endpoints: {
      users: "/api/users",
      artisans: "/api/artisans",
      customers: "/api/customers",
      chats: "/api/chats",
      payments: "/api/payments",
      docs: "/api/docs",
      openapi: "/api/docs/openapi.json",
      health: "/api/health"
    },
  });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy",
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API URL: http://localhost:${PORT}`);
    
});

initializeChatSocket(server, process.env.CORS_ORIGIN || '*');

// Graceful shutdown handlers
process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err);
  server.close(async () => {
    process.exit(1);
  });
});

process.on("uncaughtException", async (err) => {
  console.error("Uncaught Exception:", err);
  server.close(() => {
    process.exit(1);
  });
});

process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully");
  server.close(() => {
    console.log("Process terminated");
    process.exit(0);
  });
});
