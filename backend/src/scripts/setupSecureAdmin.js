/**
 * Rishi Lal Jewellers - Secure Master Admin Migration Script
 * Safe, idempotent, non-destructive script that:
 * 1. Configures the single, secure, private Master Administrator account.
 * 2. Revokes admin privileges from all previous demo admin accounts without deleting user data.
 * 3. Enforces that ONLY this single admin account has role: 'admin'.
 * 4. Verifies database integrity (0 products, orders, or customer accounts deleted).
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@rishilaljewellers.com').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_NAME = process.env.ADMIN_NAME || 'Rishi Lal Master Administrator';

if (!ADMIN_PASSWORD) {
  console.error('FATAL: ADMIN_PASSWORD environment variable must be configured in .env');
  process.exit(1);
}

async function setupSecureAdmin() {
  console.log('====================================================');
  console.log('🔒 RISHI LAL JEWELLERS — SECURE MASTER ADMIN SETUP');
  console.log('====================================================');
  console.log(`Target Admin Email: ${ADMIN_EMAIL}`);

  if (!process.env.MONGODB_URI) {
    console.error('FATAL: MONGODB_URI not defined in environment.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[Database] Connected to MongoDB Atlas successfully.');

    // 1. Safety Pre-Check: Count products, orders, and total users
    const productCountBefore = await Product.countDocuments();
    const orderCountBefore = await Order.countDocuments();
    const userCountBefore = await User.countDocuments();
    console.log(`[Safety Check] Products: ${productCountBefore} | Orders: ${orderCountBefore} | Total Users: ${userCountBefore}`);

    // 2. Check if the target admin account already exists
    let adminUser = await User.findOne({ email: ADMIN_EMAIL }).select('+password');

    // Also check for the old demo admin accounts
    const oldDemoAdmin = await User.findOne({ email: 'admin@rishilaljewellers.demo' });
    const legacyDemoAdmin = await User.findOne({ email: 'admin@aureliajewels.demo' });

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

    if (adminUser) {
      console.log(`[Admin Account] Found existing user for ${ADMIN_EMAIL}. Updating credentials & privileges...`);
      adminUser.name = ADMIN_NAME;
      adminUser.role = 'admin';
      adminUser.isEmailVerified = true;
      adminUser.password = hashedPassword;
      // Mark password modified bypass handled by raw hash
      await User.updateOne(
        { _id: adminUser._id },
        {
          $set: {
            name: ADMIN_NAME,
            role: 'admin',
            isEmailVerified: true,
            password: hashedPassword
          }
        }
      );
      console.log(`[Admin Account] Successfully updated master administrator: ${ADMIN_EMAIL}`);
    } else if (oldDemoAdmin) {
      console.log(`[Admin Account] Migrating old demo admin (${oldDemoAdmin.email}) to private credentials (${ADMIN_EMAIL})...`);
      await User.updateOne(
        { _id: oldDemoAdmin._id },
        {
          $set: {
            email: ADMIN_EMAIL,
            name: ADMIN_NAME,
            role: 'admin',
            isEmailVerified: true,
            password: hashedPassword
          }
        }
      );
      console.log(`[Admin Account] Successfully upgraded demo account to master admin: ${ADMIN_EMAIL}`);
    } else {
      console.log(`[Admin Account] Creating new master administrator: ${ADMIN_EMAIL}...`);
      adminUser = new User({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD, // Pre-save hook hashes this
        role: 'admin',
        isEmailVerified: true,
        phone: '+91 98353 22525'
      });
      await adminUser.save();
      console.log(`[Admin Account] Successfully created master administrator: ${ADMIN_EMAIL}`);
    }

    // 3. Demote any other accounts with role: 'admin' to role: 'customer'
    // This guarantees that ONLY ADMIN_EMAIL has admin privileges in the entire database!
    const demoteResult = await User.updateMany(
      {
        email: { $ne: ADMIN_EMAIL },
        role: 'admin'
      },
      {
        $set: {
          role: 'customer'
        }
      }
    );
    console.log(`[RBAC Enforcement] Demoted ${demoteResult.modifiedCount} legacy/demo admin account(s) to customer role.`);

    // 4. Invalidate old demo admin passwords so old demo credentials cannot be used
    if (legacyDemoAdmin && legacyDemoAdmin.email !== ADMIN_EMAIL) {
      const revokedHash = await bcrypt.hash('REVOKED_' + Date.now(), 10);
      await User.updateOne({ email: 'admin@aureliajewels.demo' }, { $set: { role: 'customer', password: revokedHash } });
      console.log('[RBAC Enforcement] Revoked credentials for legacy demo admin: admin@aureliajewels.demo');
    }

    // 5. POST-MIGRATION VERIFICATION
    console.log('\n--- VERIFYING ROLE-BASED ACCESS CONTROL (RBAC) ---');
    const allAdmins = await User.find({ role: 'admin' }).select('email name role isEmailVerified');
    console.log(`Total Admin Users in Database: ${allAdmins.length}`);
    allAdmins.forEach((a) => {
      console.log(`  ✓ Verified Admin: ${a.email} (${a.name}) | Verified: ${a.isEmailVerified}`);
    });

    if (allAdmins.length !== 1 || allAdmins[0].email !== ADMIN_EMAIL) {
      throw new Error(`Integrity Violation: Expected exactly 1 admin with email ${ADMIN_EMAIL}, found ${allAdmins.length}`);
    }

    // Verify Password Login Match
    const verifiedAdminDoc = await User.findOne({ email: ADMIN_EMAIL }).select('+password');
    const isPasswordValid = await verifiedAdminDoc.comparePassword(ADMIN_PASSWORD);
    console.log(`  ✓ Password Validation Check: ${isPasswordValid ? 'PASSED (Bcrypt verified)' : 'FAILED'}`);
    if (!isPasswordValid) {
      throw new Error('Password verification failed for master admin!');
    }

    // Verify Old Demo Credentials Are Dead
    const oldDemoLookup = await User.findOne({ email: 'admin@rishilaljewellers.demo' }).select('+password');
    if (!oldDemoLookup) {
      console.log('  ✓ Old demo admin (admin@rishilaljewellers.demo) is completely decommissioned.');
    } else {
      console.log(`  ✓ Old demo user role is: ${oldDemoLookup.role} (not admin).`);
    }

    // 6. Database Integrity Check
    const productCountAfter = await Product.countDocuments();
    const orderCountAfter = await Order.countDocuments();
    const userCountAfter = await User.countDocuments();
    console.log('\n--- DATABASE INTEGRITY SUMMARY ---');
    console.log(`  Products Count: ${productCountAfter} (Before: ${productCountBefore}) — ${productCountAfter === productCountBefore ? '100% Intact' : 'WARNING'}`);
    console.log(`  Orders Count:   ${orderCountAfter} (Before: ${orderCountBefore}) — ${orderCountAfter === orderCountBefore ? '100% Intact' : 'WARNING'}`);
    console.log(`  Users Count:    ${userCountAfter} (Before: ${userCountBefore})`);

    console.log('\n====================================================');
    console.log('✅ SECURE ADMIN SETUP COMPLETED SUCCESSFULLY');
    console.log('====================================================');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

setupSecureAdmin();
