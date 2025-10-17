const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();
const swaggerUi = require('swagger-ui-express');
const swaggerJSDoc = require('swagger-jsdoc');

const authRoutes = require('./routes/auth.routes');
const agentRoutes = require('./routes/agent.routes');
const uploadRoutes = require('./routes/upload.routes');
const User = require('./models/User');

const app = express();

const allowedOrigins = [
  process.env.CLIENT_ORIGIN || 'http://localhost:3000',
  'http://localhost:3000',
  'http://localhost:3001',
];
app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true); // allow tools like curl/postman
      if (allowedOrigins.includes(origin)) return callback(null, true);
      // allow localhost subports during dev
      if (/^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/upload', uploadRoutes);

// Swagger setup
const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'CSTech MERN API', version: '1.0.0' },
    servers: [{ url: '/api' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [__dirname + '/routes/*.js'],
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// Start HTTP server regardless of DB status, so health checks and diagnostics work
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Connect to MongoDB with timeouts and simple retry without exiting the process
async function connectWithRetry(attempt = 1) {
  if (!MONGO_URI) {
    console.warn('MONGO_URI is not set. Skipping DB connection.');
    return;
  }
  try {
    await mongoose.connect(MONGO_URI, {
      dbName: process.env.DB_NAME || 'cstech_assignment',
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 20000,
      maxPoolSize: 10,
    });

    // Auto-seed a default admin ONCE if none exists at all
    const anyAdmin = await User.findOne({ role: 'admin' });
    if (!anyAdmin) {
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
      const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
      const passwordHash = await User.hashPassword(adminPassword);
      await User.create({ name: 'Admin', email: adminEmail, passwordHash, role: 'admin' });
      console.log(`Seeded default admin: ${adminEmail}`);
    }

    console.log('Connected to MongoDB');
  } catch (err) {
    const backoffMs = Math.min(30000, attempt * 3000);
    console.error(`Mongo connection error (attempt ${attempt}). Retrying in ${backoffMs}ms`);
    console.error(err?.message || err);
    setTimeout(() => connectWithRetry(attempt + 1), backoffMs);
  }
}

connectWithRetry();


