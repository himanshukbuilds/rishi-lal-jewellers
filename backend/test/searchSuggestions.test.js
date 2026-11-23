const test = require('node:test');
const assert = require('node:assert');
const Product = require('../src/models/Product');
const { getProductSuggestions, searchProducts, getProducts } = require('../src/controllers/productController');

test('Advanced Smart Search & Suggestions Suite', async (t) => {
  const mockProducts = [
    {
      _id: 'p1',
      name: 'Royal Rajputana 22K Gold Bridal Choker Necklace',
      slug: 'royal-rajputana-gold-bridal-choker',
      category: 'Necklaces',
      categorySlug: 'necklaces',
      subcategory: 'Bridal Chokers',
      metal: '22K Yellow Gold',
      metalType: 'Gold',
      purity: '22K (916 Hallmarked)',
      price: 245000,
      isPublished: true,
      isBestseller: true,
      tags: ['bridal', 'wedding', 'choker', '22k', 'gold', 'kundan'],
      sku: 'RLJ-NCK-001',
    },
    {
      _id: 'p2',
      name: 'Eternal Solitaire Diamond Engagement Ring',
      slug: 'eternal-solitaire-diamond-ring',
      category: 'Rings',
      categorySlug: 'rings',
      subcategory: 'Solitaire Rings',
      metal: '18K White Gold',
      metalType: 'Diamond',
      purity: '18K (750)',
      price: 185000,
      isPublished: true,
      isBestseller: true,
      tags: ['diamond', 'solitaire', 'engagement', 'ring', 'vvs'],
      sku: 'RLJ-RNG-002',
    },
    {
      _id: 'p3',
      name: 'Mayur 22K Antique Temple Gold Bangles (Pair)',
      slug: 'mayur-22k-antique-temple-gold-bangles',
      category: 'Bangles',
      categorySlug: 'bangles',
      subcategory: 'Kadas',
      metal: '22K Yellow Gold',
      metalType: 'Gold',
      purity: '22K (916 Hallmarked)',
      price: 120000,
      isPublished: true,
      isBestseller: false,
      tags: ['gold', 'bangles', 'kadas', 'antique', 'temple'],
      sku: 'RLJ-BGL-003',
    },
  ];

  const originalProductFind = Product.find;
  const originalProductCountDocuments = Product.countDocuments;
  const originalProductAggregate = Product.aggregate;

  t.after(() => {
    Product.find = originalProductFind;
    Product.countDocuments = originalProductCountDocuments;
    Product.aggregate = originalProductAggregate;
  });

  // Setup mock query execution
  const setupMockQuery = (filtered) => {
    Product.countDocuments = async (query) => filtered.length;
    Product.find = (query) => ({
      sort: () => ({
        limit: () => ({
          select: () => ({
            lean: async () => filtered,
          }),
        }),
        skip: () => ({
          limit: async () => filtered,
        }),
      }),
      select: () => ({
        sort: () => ({
          limit: () => ({
            lean: async () => filtered,
          }),
        }),
      }),
      limit: () => ({
        select: () => ({
          lean: async () => filtered,
        }),
      }),
    });
    Product.aggregate = async () => [
      { _id: { category: 'Necklaces', categorySlug: 'necklaces' }, count: 1 },
      { _id: { category: 'Rings', categorySlug: 'rings' }, count: 1 },
    ];
  };

  await t.test('1. getProductSuggestions with empty query returns popular searches, curated categories, and trending products', async () => {
    setupMockQuery(mockProducts);

    let statusCode = null;
    let jsonResult = null;

    const mockReq = { query: {} };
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

    await getProductSuggestions(mockReq, mockRes, (err) => {
      assert.fail(`Should not call next: ${err?.message}`);
    });

    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonResult.success, true);
    assert.strictEqual(jsonResult.query, '');
    assert.ok(Array.isArray(jsonResult.popularSearches));
    assert.ok(jsonResult.popularSearches.includes('Gold Necklace'));
    assert.ok(jsonResult.popularSearches.includes('Diamond Rings'));
    assert.ok(Array.isArray(jsonResult.categories));
    assert.ok(jsonResult.categories.length > 0);
  });

  await t.test('2. getProductSuggestions with "gold" returns dynamic phrase expansions and matching categories', async () => {
    const goldMatches = mockProducts.filter((p) => p.metalType === 'Gold');
    setupMockQuery(goldMatches);

    let statusCode = null;
    let jsonResult = null;

    const mockReq = { query: { q: 'gold' } };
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

    await getProductSuggestions(mockReq, mockRes, (err) => {
      assert.fail(`Should not call next: ${err?.message}`);
    });

    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonResult.success, true);
    assert.strictEqual(jsonResult.query, 'gold');
    assert.ok(Array.isArray(jsonResult.suggestions));
    // Verify dynamic expansions for gold
    const suggestionsLower = jsonResult.suggestions.map((s) => s.toLowerCase());
    assert.ok(suggestionsLower.some((s) => s.includes('gold necklace')));
    assert.ok(suggestionsLower.some((s) => s.includes('gold earrings') || s.includes('gold rings')));
    assert.ok(Array.isArray(jsonResult.categories));
    assert.strictEqual(jsonResult.products.length, goldMatches.length);
  });

  await t.test('3. getProductSuggestions with "diamond" expands to diamond luxury search suggestions', async () => {
    const diamondMatches = mockProducts.filter((p) => p.metalType === 'Diamond');
    setupMockQuery(diamondMatches);

    let statusCode = null;
    let jsonResult = null;

    const mockReq = { query: { q: 'diamond' } };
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

    await getProductSuggestions(mockReq, mockRes, (err) => {
      assert.fail(`Should not call next: ${err?.message}`);
    });

    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonResult.success, true);
    assert.strictEqual(jsonResult.query, 'diamond');
    const suggestionsLower = jsonResult.suggestions.map((s) => s.toLowerCase());
    assert.ok(suggestionsLower.some((s) => s.includes('diamond necklace') || s.includes('diamond rings')));
  });

  await t.test('4. searchProducts forwards "q" parameter into search query for getProducts', async () => {
    setupMockQuery(mockProducts);

    let statusCode = null;
    let jsonResult = null;

    const mockReq = { query: { q: 'bridal choker' } };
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

    await searchProducts(mockReq, mockRes, (err) => {
      assert.fail(`Should not call next: ${err?.message}`);
    });

    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonResult.success, true);
    assert.strictEqual(mockReq.query.search, 'bridal choker');
  });
});
