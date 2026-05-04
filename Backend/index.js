require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const path = require('path');
const cors = require('cors');
const connectDB = require('./config/db');
const mainRouter = require('./routes/index.js');
const { razorpayWebhook } = require('./controllers/paymentController');

// Validate env
const requiredEnv = [
  'MONGO_URI',
  'PORT',
  'JWT_SECRET',
  'JWT_EXPIRES',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'RAZORPAY_KEY_ID',
  'RAZORPAY_KEY_SECRET',
  'RAZORPAY_WEBHOOK_SECRET'
];
const missing = requiredEnv.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const app = express();

const port = parseInt(process.env.PORT, 10);
if (Number.isNaN(port) || port <= 0) {
  console.error('Invalid PORT environment variable. It must be a positive integer');
  process.exit(1);
}

const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // allow non-browser requests or same-origin
      if (!origin) return cb(null, true);
      if (allowedOrigins.length === 0) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
  })
);

// Webhook must receive the raw body for HMAC verification — mount before express.json().
app.post(
  '/api/v1/payments/razorpay/webhook',
  express.raw({ type: 'application/json' }),
  razorpayWebhook
);

app.use(express.json());

connectDB();

// Mount ALL API routes
app.use('/api/v1', mainRouter);

// Start server
app.listen(port, (err) => {
  if (!err) console.log(`Server running on port ${port}`);
  else console.error('Error:', err);
});
