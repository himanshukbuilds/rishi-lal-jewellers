const test = require('node:test');
const assert = require('node:assert');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');
const { createRazorpayOrder, createOrder, getOrder } = require('../src/controllers/orderController');

test('Direct Checkout Suite', async (t) => {
  const sampleProduct = {
    _id: '6ad7a67243ba858a5a69472e',
    name: 'Imperial Royal Elephant 22K Gold Kadas (Pair)',
    sku: 'RLJ-BGL-001',
    category: 'Bangles',
    price: 45000,
    stock: 10,
    isPublished: true,
    priceStatus: 'approved',
    pricingType: 'business-set',
    isOrderable: true,
    availability: 'in-stock',
    images: ['/images/bangles/gold-traditional-bangles.png'],
    metal: '22K Yellow Gold',
    purity: '22KT (916 Hallmarked)',
    grossWeight: 22.5,
  };

  const originalProductFindOne = Product.findOne;
  const originalProductUpdateOne = Product.updateOne;
  const originalOrderCreate = Order.create;
  const originalOrderFindOne = Order.findOne;
  const originalEnvOnline = process.env.ENABLE_ONLINE_PAYMENTS;

  t.after(() => {
    Product.findOne = originalProductFindOne;
    Product.updateOne = originalProductUpdateOne;
    Order.create = originalOrderCreate;
    Order.findOne = originalOrderFindOne;
    process.env.ENABLE_ONLINE_PAYMENTS = originalEnvOnline;
  });

  Product.findOne = async () => sampleProduct;
  Product.updateOne = async () => ({ modifiedCount: 1 });

  await t.test('1. createRazorpayOrder rejects when online payments are paused', async () => {
    process.env.ENABLE_ONLINE_PAYMENTS = 'false';
    let statusCode = null;
    let jsonResult = null;

    const mockReq = {
      body: {
        items: [{ productId: sampleProduct._id, quantity: 1 }],
      },
    };

    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        jsonResult = data;
        return this;
      },
    };

    await createRazorpayOrder(mockReq, mockRes, (err) => {
      throw err;
    });

    assert.strictEqual(statusCode, 400);
    assert.strictEqual(jsonResult.success, false);
    assert.strictEqual(jsonResult.code, 'ONLINE_PAYMENTS_PAUSED');
  });

  await t.test('2. createRazorpayOrder calculates verified price when online payments are enabled', async () => {
    process.env.ENABLE_ONLINE_PAYMENTS = 'true';
    let statusCode = null;
    let jsonResult = null;

    const mockReq = {
      body: {
        items: [
          {
            productId: sampleProduct._id,
            quantity: 2,
            selectedSize: '2.6',
          },
        ],
      },
    };

    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        jsonResult = data;
        return this;
      },
    };

    await createRazorpayOrder(mockReq, mockRes, (err) => {
      throw err;
    });

    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonResult.success, true);
    // 45000 * 2 = 90000; 3% GST = 2700; total = 92700; paise = 9270000
    assert.strictEqual(jsonResult.amount, 92700);
    assert.strictEqual(jsonResult.amountInPaise, 9270000);
    assert.strictEqual(jsonResult.currency, 'INR');
    assert.ok(jsonResult.razorpayOrderId);
  });

  await t.test('3. createOrder rejects unauthorized online payment methods when online payments are disabled', async () => {
    process.env.ENABLE_ONLINE_PAYMENTS = 'false';
    let statusCode = null;
    let jsonResult = null;

    const mockReq = {
      user: null,
      body: {
        customerDetails: {
          name: 'Ananya Singhania',
          email: 'ananya@example.com',
          phone: '9820123456',
        },
        shippingAddress: {
          street: '14 Altamount Road',
          city: 'Mumbai',
          postalCode: '400026',
        },
        items: [{ productId: sampleProduct._id, quantity: 1 }],
        paymentMethod: 'card',
      },
    };

    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        jsonResult = data;
        return this;
      },
    };

    await createOrder(mockReq, mockRes, (err) => {
      throw err;
    });

    assert.strictEqual(statusCode, 400);
    assert.strictEqual(jsonResult.success, false);
    assert.strictEqual(jsonResult.code, 'PAYMENT_METHOD_UNAVAILABLE');
  });

  await t.test('4. createOrder records Cash on Delivery (COD) order with pending payment status', async () => {
    process.env.ENABLE_ONLINE_PAYMENTS = 'false';
    let statusCode = null;
    let jsonResult = null;
    let createdPayload = null;

    Order.findOne = async () => null;
    Order.create = async (doc) => {
      createdPayload = doc;
      return {
        ...doc,
        _id: 'order_mock_cod_123',
      };
    };

    const mockReq = {
      user: null,
      body: {
        customerDetails: {
          name: 'Ananya Singhania',
          email: 'ananya@example.com',
          phone: '9820123456',
        },
        shippingAddress: {
          fullName: 'Ananya Singhania',
          phone: '9820123456',
          street: '14 Altamount Road',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400026',
        },
        items: [
          {
            productId: sampleProduct._id,
            quantity: 1,
            selectedSize: '2.6',
          },
        ],
        paymentMethod: 'cod',
      },
    };

    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        jsonResult = data;
        return this;
      },
    };

    await createOrder(mockReq, mockRes, (err) => {
      throw err;
    });

    assert.strictEqual(statusCode, 201);
    assert.strictEqual(jsonResult.success, true);
    assert.ok(jsonResult.order.orderNumber.startsWith('RLJ-'));
    assert.strictEqual(jsonResult.order.subtotal, 45000);
    assert.strictEqual(jsonResult.order.tax, 1350); // 3% of 45000
    assert.strictEqual(jsonResult.order.totalAmount, 46350);
    assert.strictEqual(jsonResult.order.paymentMethod, 'COD');
    assert.strictEqual(jsonResult.order.paymentStatus, 'pending');
    assert.strictEqual(jsonResult.order.orderStatus, 'confirmed');
    assert.strictEqual(createdPayload.paymentMethod, 'COD');
  });

  await t.test('5. duplicate payment callback returns existing order safely', async () => {
    let statusCode = null;
    let jsonResult = null;

    Order.findOne = async () => ({
      orderNumber: 'RLJ-20261102-12345',
      razorpayPaymentId: 'pay_test_112233',
      totalAmount: 46350,
    });

    const mockReq = {
      user: null,
      body: {
        customerDetails: {
          name: 'Ananya Singhania',
          email: 'ananya@example.com',
          phone: '9820123456',
        },
        shippingAddress: {
          street: '14 Altamount Road',
          city: 'Mumbai',
          postalCode: '400026',
        },
        items: [
          {
            productId: sampleProduct._id,
            quantity: 1,
          },
        ],
        paymentMethod: 'card',
        razorpayOrderId: 'order_test_998877',
        razorpayPaymentId: 'pay_test_112233',
      },
    };

    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        jsonResult = data;
        return this;
      },
    };

    await createOrder(mockReq, mockRes, (err) => {
      throw err;
    });

    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonResult.message, 'Order already recorded.');
    assert.strictEqual(jsonResult.order.razorpayPaymentId, 'pay_test_112233');
  });

  await t.test('6. getOrder allows guest lookup by orderNumber and blocks unauthenticated user order lookup', async () => {
    let statusCode = null;
    let jsonResult = null;
    const makeRes = () => ({
      status(code) { statusCode = code; return this; },
      json(data) { jsonResult = data; return this; },
    });

    Order.findOne = async () => ({
      _id: '6735db8364c1ec6b6bf09200',
      orderNumber: 'RLJ-20261130-88888',
      user: null,
      paymentMethod: 'COD',
      paymentStatus: 'pending',
    });

    await getOrder({ params: { id: 'RLJ-20261130-88888' }, user: null }, makeRes(), (err) => { throw err; });
    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonResult.order.paymentMethod, 'COD');

    Order.findOne = async () => ({
      _id: '6735db8364c1ec6b6bf09201',
      orderNumber: 'RLJ-20261130-99999',
      user: '6735db8364c1ec6b6bf09102',
      paymentMethod: 'COD',
      paymentStatus: 'pending',
    });

    await getOrder({ params: { id: 'RLJ-20261130-99999' }, user: null }, makeRes(), (err) => { throw err; });
    assert.strictEqual(statusCode, 401);
  });
});
