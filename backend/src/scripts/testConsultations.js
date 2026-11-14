require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Consultation } = require('../models/Consultation');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/constants');
const app = require('../app');
const http = require('http');

let server;
const TEST_PORT = 5099;

const runTests = async () => {
  console.log('====================================================');
  console.log('🧪 Starting "Meet Our Expert" Feature Validation Suite');
  console.log('====================================================\n');

  try {
    // 1. Connect to Database
    await connectDB();
    console.log('✅ 1. MongoDB Atlas connected successfully.');

    // 2. Start HTTP Server on test port
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`✅ 2. Test HTTP server listening on port ${TEST_PORT}.`);

    const baseUrl = `http://127.0.0.1:${TEST_PORT}/api`;

    // 3. Test Invalid Submissions (Missing fields, invalid email, invalid phone, no consent)
    console.log('\n--- Test Suite A: Validation & Error Handling ---');

    // A1: Completely empty body
    let res = await fetch(`${baseUrl}/consultations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    let data = await res.json();
    if (res.status === 400 && data.success === false) {
      console.log('✅ A1: Empty submission correctly rejected (400 Bad Request):', data.message);
    } else {
      throw new Error(`A1 Failed: expected 400, got ${res.status}`);
    }

    // A2: Invalid email
    res = await fetch(`${baseUrl}/consultations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Customer',
        mobileNumber: '9835322525',
        email: 'invalid-email-format',
        city: 'Jamshedpur',
        lookingFor: 'Bridal Jewellery',
        consultationMethod: 'Visit Our Store',
        preferredDate: '2026-11-20',
        preferredTimeSlot: 'Morning (10:30 AM – 1:00 PM)',
        approximateBudget: '₹1,00,000–₹3,00,000',
        consentAgreed: true
      })
    });
    data = await res.json();
    if (res.status === 400 && data.success === false) {
      console.log('✅ A2: Invalid email correctly rejected (400 Bad Request):', data.message);
    } else {
      throw new Error(`A2 Failed: expected 400, got ${res.status}`);
    }

    // A3: Invalid mobile number
    res = await fetch(`${baseUrl}/consultations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Customer',
        mobileNumber: '123', // too short
        email: 'test@example.com',
        city: 'Jamshedpur',
        lookingFor: 'Bridal Jewellery',
        consultationMethod: 'Visit Our Store',
        preferredDate: '2026-11-20',
        preferredTimeSlot: 'Morning (10:30 AM – 1:00 PM)',
        approximateBudget: '₹1,00,000–₹3,00,000',
        consentAgreed: true
      })
    });
    data = await res.json();
    if (res.status === 400 && data.success === false) {
      console.log('✅ A3: Invalid mobile correctly rejected (400 Bad Request):', data.message);
    } else {
      throw new Error(`A3 Failed: expected 400, got ${res.status}`);
    }

    // A4: Missing consent
    res = await fetch(`${baseUrl}/consultations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Customer',
        mobileNumber: '9835322525',
        email: 'test@example.com',
        city: 'Jamshedpur',
        lookingFor: 'Bridal Jewellery',
        consultationMethod: 'Visit Our Store',
        preferredDate: '2026-11-20',
        preferredTimeSlot: 'Morning (10:30 AM – 1:00 PM)',
        approximateBudget: '₹1,00,000–₹3,00,000',
        consentAgreed: false // rejected
      })
    });
    data = await res.json();
    if (res.status === 400 && data.success === false) {
      console.log('✅ A4: Missing consent correctly rejected (400 Bad Request):', data.message);
    } else {
      throw new Error(`A4 Failed: expected 400, got ${res.status}`);
    }

    // 4. Test Valid Consultation Submission
    console.log('\n--- Test Suite B: Valid Submission & Database Persistence ---');
    const validPayload = {
      fullName: 'Aadya Singhania',
      mobileNumber: '+91 98353 22525',
      email: 'aadya.singhania@gmail.com',
      city: 'Ranchi',
      lookingFor: 'Bridal Jewellery',
      consultationMethod: 'Visit Our Store',
      preferredDate: '2026-11-25',
      preferredTimeSlot: 'Morning (10:30 AM – 1:00 PM)',
      approximateBudget: '₹3,00,000–₹5,00,000',
      additionalRequirements: 'Looking for a 22KT antique finish kundan choker with uncut polki for December royal wedding.',
      consentAgreed: true
    };

    res = await fetch(`${baseUrl}/consultations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload)
    });
    data = await res.json();

    if (res.status === 201 && data.success && data.consultation) {
      console.log('✅ B1: Valid consultation submitted successfully (201 Created)!');
      console.log(`    Ref: ${data.consultation.consultationNumber}`);
      console.log(`    Patron: ${data.consultation.fullName} (${data.consultation.city})`);
      console.log(`    Focus: ${data.consultation.lookingFor} via ${data.consultation.consultationMethod}`);
      console.log(`    Status: ${data.consultation.status}`);
    } else {
      throw new Error(`B1 Failed: expected 201, got ${res.status}: ${JSON.stringify(data)}`);
    }

    const createdId = data.consultation.id;

    // Verify document in MongoDB Atlas
    const savedDoc = await Consultation.findById(createdId);
    if (savedDoc && savedDoc.fullName === 'Aadya Singhania') {
      console.log('✅ B2: Verified document in MongoDB Atlas:', savedDoc._id.toString());
    } else {
      throw new Error('B2 Failed: Document not found in MongoDB');
    }

    // 5. Test Access Restrictions & Admin Authorization
    console.log('\n--- Test Suite C: Security & Admin Authorization ---');

    // C1: Public unauthenticated GET /api/consultations must be blocked (401)
    res = await fetch(`${baseUrl}/consultations`);
    data = await res.json();
    if (res.status === 401 && data.success === false) {
      console.log('✅ C1: Unauthenticated GET /api/consultations correctly blocked (401 Unauthorized):', data.message);
    } else {
      throw new Error(`C1 Failed: expected 401, got ${res.status}`);
    }

    // C2: Customer/non-admin token must be blocked (403)
    const customerToken = jwt.sign({ id: new mongoose.Types.ObjectId() }, JWT_SECRET, { expiresIn: '1h' });
    res = await fetch(`${baseUrl}/consultations`, {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    data = await res.json();
    if (res.status === 401 || res.status === 403) {
      console.log('✅ C2: Non-admin token correctly rejected with 401/403 Forbidden.');
    } else {
      throw new Error(`C2 Failed: expected 401/403, got ${res.status}`);
    }

    // C3: Authenticated Admin GET /api/consultations
    // Find or create an admin user
    let admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      admin = await User.create({
        name: 'Curator Admin',
        email: 'admin@rishilaljewellers.com',
        phone: '9835322525',
        password: 'AdminPassword123!',
        role: 'admin',
        isEmailVerified: true
      });
    }

    const adminToken = jwt.sign({ id: admin._id }, JWT_SECRET, { expiresIn: '1h' });
    res = await fetch(`${baseUrl}/consultations`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    data = await res.json();

    if (res.status === 200 && data.success && Array.isArray(data.consultations)) {
      console.log('✅ C3: Authorized Admin GET /api/consultations successful (200 OK)!');
      console.log(`    Total records: ${data.totalCount}`);
      console.log(`    Stats: Total=${data.stats.total}, Pending=${data.stats.pending}`);
    } else {
      throw new Error(`C3 Failed: expected 200, got ${res.status}`);
    }

    // 6. Test Admin Status Update
    console.log('\n--- Test Suite D: Status Update & Admin Notes ---');
    res = await fetch(`${baseUrl}/consultations/${createdId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        status: 'Confirmed',
        adminNotes: 'Appointment scheduled with Master Goldsmith Himanshu Kumar on Nov 25 at 11:00 AM.'
      })
    });
    data = await res.json();

    if (res.status === 200 && data.success && data.consultation.status === 'Confirmed') {
      console.log('✅ D1: Status updated to Confirmed (200 OK):', data.message);
      console.log(`    Notes saved: "${data.consultation.adminNotes}"`);
    } else {
      throw new Error(`D1 Failed: expected 200, got ${res.status}: ${JSON.stringify(data)}`);
    }

    // Clean up test document
    await Consultation.findByIdAndDelete(createdId);
    console.log('✅ D2: Cleaned up test record.');

    console.log('\n====================================================');
    console.log('🎉 ALL 9 VERIFICATION CHECKS PASSED PERFECTLY!');
    console.log('====================================================');

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Test Suite Failed:', err);
    if (server) server.close();
    process.exit(1);
  }
};

runTests();
