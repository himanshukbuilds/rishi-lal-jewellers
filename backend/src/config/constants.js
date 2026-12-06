module.exports = {
  PORT: process.env.PORT || 5001,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rishi_lal_jewellers',
  JWT_SECRET: process.env.JWT_SECRET || 'rishilal_luxury_secret_jwt_key_2026_int252_int257',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
  APP_BASE_URL: process.env.APP_BASE_URL || process.env.CLIENT_URL || 'http://localhost:3000',
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM || 'Rishi Lal Jewellers <onboarding@resend.dev>',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  // Precious Metal Market Price Providers
  IBJA_ACCESS_TOKEN: process.env.IBJA_ACCESS_TOKEN,
  IBJA_ENV: process.env.IBJA_ENV || 'production', // 'production' | 'uat'
  GOLDAPI_KEY: process.env.GOLDAPI_KEY,
  RAPAPORT_CLIENT_ID: process.env.RAPAPORT_CLIENT_ID,
  RAPAPORT_CLIENT_SECRET: process.env.RAPAPORT_CLIENT_SECRET,
  // Payment Gateway Configuration
  // When false (default), checkout operates exclusively on Cash on Delivery (COD).
  // Set ENABLE_ONLINE_PAYMENTS=true in .env to re-activate Razorpay / Cards / UPI.
  ENABLE_ONLINE_PAYMENTS: process.env.ENABLE_ONLINE_PAYMENTS === 'true',
  ADMIN_ACCOUNT: {
    email: (process.env.ADMIN_EMAIL || 'admin@rishilaljewellers.com').toLowerCase(),
    password: process.env.ADMIN_PASSWORD,
    name: process.env.ADMIN_NAME || 'Rishi Lal Master Administrator',
    role: 'admin'
  },
  DEMO_ACCOUNTS: {
    ADMIN: {
      email: (process.env.DEMO_ADMIN_EMAIL || 'demo-admin@rishilaljewellers.com').toLowerCase(),
      password: process.env.DEMO_ADMIN_PASSWORD || 'RishiAdmin@2026',
      name: 'Rishi Lal Demo Curator',
      role: 'admin'
    },
    CUSTOMER: {
      email: 'customer@rishilaljewellers.demo',
      password: 'Customer@123',
      name: 'Priya Sharma',
      role: 'customer'
    }
  }
};

