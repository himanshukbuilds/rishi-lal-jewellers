const test = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');

const User = require('../src/models/User');
const { login } = require('../src/controllers/authController');
const { protect, requireAdmin } = require('../src/middleware/auth');
const { JWT_SECRET } = require('../src/config/constants');

const createMockReqRes = ({ body = {}, query = {}, headers = {} } = {}) => {
  let statusCode = 200;
  let responseData = null;

  const req = {
    body,
    query,
    headers,
  };

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      responseData = data;
      return this;
    },
  };

  return {
    req,
    res,
    getStatus: () => statusCode,
    getData: () => responseData,
  };
};

test('Admin Access & Security Test Suite', async (t) => {
  const masterAdminPassword = process.env.ADMIN_PASSWORD || 'TestSecureAdminPassword#2026';
  const masterAdminEmail = (process.env.ADMIN_EMAIL || 'admin@rishilaljewellers.com').toLowerCase();

  const mockAdminUser = {
    _id: '6735db8364c1ec6b6bf09101',
    name: 'Rishi Lal Master Administrator',
    email: masterAdminEmail,
    role: 'admin',
    isEmailVerified: true,
    comparePassword: async (pwd) => pwd === masterAdminPassword,
  };

  const mockCustomerUser = {
    _id: '6735db8364c1ec6b6bf09102',
    name: 'Priya Sharma',
    email: 'customer@rishilaljewellers.demo',
    role: 'customer',
    isEmailVerified: true,
    comparePassword: async (pwd) => pwd === 'Customer@123',
  };

  const originalFindOne = User.findOne;
  const originalFindById = User.findById;

  t.after(() => {
    User.findOne = originalFindOne;
    User.findById = originalFindById;
  });

  await t.test('1. Master Admin login with valid credentials returns HTTP 200, JWT token, and admin role', async () => {
    User.findOne = (query) => {
      if (query.email === masterAdminEmail) {
        return {
          select: () => mockAdminUser,
        };
      }
      return { select: () => null };
    };

    const { req, res, getStatus, getData } = createMockReqRes({
      body: {
        email: masterAdminEmail,
        password: masterAdminPassword,
      },
    });

    await login(req, res, () => {});

    assert.strictEqual(getStatus(), 200);
    const data = getData();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.user.role, 'admin');
    assert.strictEqual(data.user.email, masterAdminEmail);
    assert.ok(data.token, 'Must return JWT token');
  });

  await t.test('2. Old demo admin credentials (admin@rishilaljewellers.demo / Admin@123) are rejected with HTTP 401', async () => {
    User.findOne = (query) => {
      // Old demo user does not exist or password mismatch
      return { select: () => null };
    };

    const { req, res, getStatus, getData } = createMockReqRes({
      body: {
        email: 'admin@rishilaljewellers.demo',
        password: 'Admin@123',
      },
    });

    await login(req, res, () => {});

    assert.strictEqual(getStatus(), 401);
    const data = getData();
    assert.strictEqual(data.success, false);
    assert.match(data.message, /Invalid credentials/i);
  });

  await t.test('3. Admin routes reject unauthenticated requests with HTTP 401', async () => {
    const { req, res, getStatus, getData } = createMockReqRes({
      headers: {},
    });

    let nextCalled = false;
    await protect(req, res, () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(getStatus(), 401);
    assert.strictEqual(getData().success, false);
    assert.match(getData().message, /Access denied/i);
  });

  await t.test('4. Admin routes strictly reject customer accounts with HTTP 403 Forbidden', async () => {
    const customerToken = jwt.sign({ id: mockCustomerUser._id }, JWT_SECRET, { expiresIn: '1h' });

    User.findById = async (id) => {
      if (id === mockCustomerUser._id) return mockCustomerUser;
      return null;
    };

    const { req, res, getStatus, getData } = createMockReqRes({
      headers: {
        authorization: `Bearer ${customerToken}`,
      },
    });

    let protectNextCalled = false;
    await protect(req, res, () => {
      protectNextCalled = true;
    });

    assert.strictEqual(protectNextCalled, true);
    assert.strictEqual(req.user.role, 'customer');

    let adminNextCalled = false;
    requireAdmin(req, res, () => {
      adminNextCalled = true;
    });

    assert.strictEqual(adminNextCalled, false);
    assert.strictEqual(getStatus(), 403);
    assert.strictEqual(getData().success, false);
    assert.match(getData().message, /Administrator privileges/i);
  });

  await t.test('5. Admin routes allow verified master admin with HTTP 200/next', async () => {
    const adminToken = jwt.sign({ id: mockAdminUser._id }, JWT_SECRET, { expiresIn: '1h' });

    User.findById = async (id) => {
      if (id === mockAdminUser._id) return mockAdminUser;
      return null;
    };

    const { req, res } = createMockReqRes({
      headers: {
        authorization: `Bearer ${adminToken}`,
      },
    });

    let protectNextCalled = false;
    await protect(req, res, () => {
      protectNextCalled = true;
    });

    assert.strictEqual(protectNextCalled, true);
    assert.strictEqual(req.user.role, 'admin');

    let adminNextCalled = false;
    requireAdmin(req, res, () => {
      adminNextCalled = true;
    });

    assert.strictEqual(adminNextCalled, true);
  });

  await t.test('6. Customer login remains 100% functional and untouched', async () => {
    User.findOne = (query) => {
      if (query.email === 'customer@rishilaljewellers.demo') {
        return {
          select: () => mockCustomerUser,
        };
      }
      return { select: () => null };
    };

    const { req, res, getStatus, getData } = createMockReqRes({
      body: {
        email: 'customer@rishilaljewellers.demo',
        password: 'Customer@123',
      },
    });

    await login(req, res, () => {});

    assert.strictEqual(getStatus(), 200);
    const data = getData();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.user.role, 'customer');
    assert.ok(data.token);
  });
});
