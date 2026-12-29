// Integration test: run against a live API + seeded DB.  node tests/api.test.mjs
const BASE = process.env.API || 'http://localhost:5000/api';
class Client {
  cookie = '';
  async req(method, path, body) {
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', ...(this.cookie ? { cookie: this.cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.getSetCookie?.() || [];
    const c = sc.map((s) => s.split(';')[0]).find((s) => s.startsWith('gh_token='));
    if (c !== undefined) this.cookie = c.endsWith('=') ? '' : c;
    return { status: r.status, data: await r.json().catch(() => ({})), headers: r.headers };
  }
  get = (p) => this.req('GET', p);
  post = (p, b) => this.req('POST', p, b || {});
  put = (p, b) => this.req('PUT', p, b || {});
  del = (p) => this.req('DELETE', p);
}
let pass = 0, fail = 0;
const ok = (cond, label, extra) => { if (cond) { pass++; console.log('  ✓', label); } else { fail++; console.log('  ✗ FAIL:', label, extra ?? ''); } };
const section = (s) => console.log('\n' + s);

const admin = new Client(), cust = new Client(), cust2 = new Client(), anon = new Client();
const email = `t${Date.now()}@test.com`, email2 = `u${Date.now()}@test.com`;

section('ADMIN AUTH');
let r = await admin.post('/auth/admin/login', { email: 'owner@gadgethub.test', password: 'wrong' });
ok(r.status === 401, 'invalid admin login rejected');
r = await admin.post('/auth/admin/login', { email: 'owner@gadgethub.test', password: 'Sup3rSecret!Pass' });
ok(r.status === 200 && r.data.user.role === 'admin', 'admin login works');
r = await admin.get('/admin/dashboard');
ok(r.status === 200 && r.data.stats.totalProducts === 40, 'dashboard stats from DB (40 products)', JSON.stringify(r.data.stats));
r = await admin.get('/admin/analytics');
ok(r.status === 200 && r.data.monthly.length === 12 && r.data.categories.length > 0, 'analytics endpoint returns charts data');

section('PUBLIC CATALOGUE (seed data)');
r = await anon.get('/products?limit=60');
ok(r.data.total === 40, 'shop lists all 40 products', r.data.total);
r = await anon.get('/products?search=jbl');
ok(r.data.total === 2, 'search by brand/name works (JBL → 2)', r.data.total);
r = await anon.get('/products?search=smartphones');
ok(r.data.total === 4, 'search by category name works', r.data.total);
r = await anon.get('/products?category=laptops');
ok(r.data.total === 4, 'category filter by slug', r.data.total);
r = await anon.get('/products?minPrice=100000&maxPrice=150000&sort=price-asc');
ok(r.data.items.every((p) => p.pricing.finalPrice >= 100000 && p.pricing.finalPrice <= 150000), 'price range filter on effective price');
r = await anon.get('/products?featured=true');
ok(r.data.total >= 10, 'featured products exist');
r = await anon.get('/products?minDiscount=15&sort=discount');
ok(r.data.items.length > 0 && r.data.items[0].pricing.discountPercentage >= 15, 'discount filter/sort');
const catList = (await anon.get('/categories')).data.categories;
ok(catList.length === 12, '12 categories');
const mouse = (await anon.get('/products?search=Logitech G Pro')).data.items[0];
ok(mouse.pricing.discountPercentage === 10 && mouse.pricing.finalPrice === 16200 && mouse.pricing.discountSource === 'INDIVIDUAL', 'individual discount computed (18000 - 10% = 16200)', JSON.stringify(mouse.pricing));

section('CUSTOMER AUTH & SECURITY');
r = await cust.post('/auth/register', { name: 'Test Customer', email, phone: '03001234567', password: 'password123', confirmPassword: 'password123', role: 'admin' });
ok(r.status === 201 && r.data.user.role === 'customer', 'register ignores role=admin (customer created)');
r = await cust.get('/admin/dashboard'); ok(r.status === 403, 'customer blocked from admin dashboard');
r = await cust.post('/products', { name: 'x' }); ok(r.status === 403, 'customer blocked from creating products');
r = await cust.put('/settings', { deliveryCharge: 0 }); ok(r.status === 403, 'customer blocked from settings');
r = await cust.get('/discounts'); ok(r.status === 403, 'customer blocked from discounts');
r = await cust.post('/auth/admin/login', { email, password: 'password123' }); ok(r.status === 401, 'customer cannot use admin login');
r = await anon.get('/admin/orders'); ok(r.status === 401, 'anonymous blocked from admin API');
r = await anon.post('/auth/register', { name: 'A', email: 'bad', phone: '1', password: '1', confirmPassword: '2' }); ok(r.status === 400, 'registration validation');
r = await cust.put('/auth/profile', { name: 'Test Customer', phone: '03001234567', role: 'admin' });
ok(r.data.user.role === 'customer', 'profile update cannot change role');

section('ADMIN PRODUCT + CATEGORY CRUD');
r = await admin.post('/categories', { name: 'Test Cat', description: 'x' });
ok(r.status === 201, 'create category'); const tcat = r.data.category;
r = await admin.post('/products', { name: 'Test Gadget', description: 'A test gadget for tests', brand: 'TestBrand', category: tcat._id, originalPrice: 5000, individualDiscountPercentage: 20, stock: 10, specifications: [{ key: 'A', value: 'B' }], isFeatured: false, isActive: true });
ok(r.status === 201 && r.data.product.slug === 'test-gadget', 'create product'); const tp = r.data.product;
r = await admin.post('/products', { name: 'Bad', description: 'xxxxx', brand: 'b', category: tcat._id, originalPrice: 100, individualDiscountPercentage: 120, stock: 1 });
ok(r.status === 400, 'discount > 100 rejected');
r = await admin.post('/products', { name: 'Bad', description: 'xxxxx', brand: 'b', category: tcat._id, originalPrice: 100, stock: -5 });
ok(r.status === 400, 'negative stock rejected');
r = await anon.get(`/products/${tp._id}`);
ok(r.data.product.pricing.finalPrice === 4000 && r.data.product.pricing.discountAmount === 1000, 'Rs.5000 @20% → Rs.4000');
r = await admin.put(`/products/${tp._id}`, { stock: 6, originalPrice: 5000 }); ok(r.data.product.stock === 6, 'edit product / stock');
r = await admin.put(`/products/${tp._id}`, { isActive: false });
r = await anon.get(`/products/${tp._id}`); ok(r.status === 404, 'inactive product hidden from public');
r = await admin.get(`/products/${tp._id}`); ok(r.status === 200, 'inactive product still visible to admin');
await admin.put(`/products/${tp._id}`, { isActive: true });
r = await admin.del(`/categories/${tcat._id}`); ok(r.status === 409, 'category with products cannot be deleted');

section('DISCOUNT ENGINE (priority, no stacking, expiry)');
const day = 864e5, iso = (d) => new Date(Date.now() + d * day).toISOString();
r = await admin.post('/discounts', { name: 'Global 10', type: 'GLOBAL', percentage: 10, startDate: iso(-1), endDate: iso(5) });
ok(r.status === 201, 'create global campaign'); const g = r.data.campaign;
r = await anon.get(`/products/${tp._id}`);
ok(r.data.product.pricing.discountPercentage === 10 && r.data.product.pricing.discountSource === 'GLOBAL', 'global (10%) overrides individual (20%) – no stacking', JSON.stringify(r.data.product.pricing));
r = await admin.post('/discounts', { name: 'Global dup', type: 'GLOBAL', percentage: 5, startDate: iso(-1), endDate: iso(2) });
ok(r.status === 409, 'overlapping global campaign blocked');
r = await admin.post('/discounts', { name: 'Selected 25', type: 'SELECTED_PRODUCTS', percentage: 25, selectedProducts: [tp._id], startDate: iso(-1), endDate: iso(3) });
ok(r.status === 201, 'create selected-products campaign'); const sel = r.data.campaign;
r = await anon.get(`/products/${tp._id}`);
ok(r.data.product.pricing.discountPercentage === 25 && r.data.product.pricing.discountSource === 'SELECTED_PRODUCTS' && r.data.product.pricing.finalPrice === 3750, 'selected campaign (25%) beats global and individual', JSON.stringify(r.data.product.pricing));
const other = (await anon.get('/products?search=HDMI')).data.items[0];
ok(other.pricing.discountPercentage === 10 && other.pricing.discountSource === 'GLOBAL', 'non-selected product gets global discount');
r = await admin.post('/discounts', { name: 'bad', type: 'SELECTED_PRODUCTS', percentage: 150, selectedProducts: [tp._id] }); ok(r.status === 400, 'percentage > 100 rejected');
r = await admin.get(`/discounts/${sel._id}/affected`); ok(r.data.items.length === 1, 'affected products view');
r = await admin.put(`/discounts/${sel._id}`, { endDate: iso(-0.0001), startDate: iso(-2) });
r = await anon.get(`/products/${tp._id}`);
ok(r.data.product.pricing.discountSource === 'GLOBAL', 'expired selected campaign stops applying automatically', r.data.product.pricing.discountSource);
r = await admin.get('/discounts'); ok(r.data.campaigns.find((c) => c._id === sel._id).status === 'expired', 'campaign listed as expired');
r = await admin.put(`/discounts/${g._id}`, { isActive: false });
r = await anon.get(`/products/${tp._id}`);
ok(r.data.product.pricing.discountSource === 'INDIVIDUAL' && r.data.product.pricing.finalPrice === 4000, 'disabled global → back to individual');
r = await anon.get('/settings'); ok(r.data.settings.globalDiscountEnabled === false, 'settings mirror global flag');
r = await admin.post('/discounts', { name: 'Future', type: 'GLOBAL', percentage: 30, startDate: iso(10), endDate: iso(20) });
r = await anon.get(`/products/${tp._id}`); ok(r.data.product.pricing.discountSource === 'INDIVIDUAL', 'scheduled (future) campaign does not apply yet');
r = await admin.get('/discounts'); ok(r.data.campaigns.some((c) => c.status === 'scheduled'), 'campaign listed as scheduled');
await admin.del(`/discounts/${r.data.campaigns.find((c) => c.status === 'scheduled')._id}`);

section('CART & WISHLIST');
r = await anon.post('/products/quote', { items: [{ productId: tp._id, quantity: 2, price: 1 }] });
ok(r.data.cart.lines[0].pricing.finalPrice === 4000 && r.data.cart.itemsTotal === 8000, 'guest quote uses server prices');
r = await cust.post('/cart', { productId: tp._id, quantity: 3 }); ok(r.data.cart.lines[0].quantity === 3, 'add to cart');
r = await cust.post('/cart', { productId: tp._id, quantity: 50 }); ok(r.data.cart.lines[0].quantity === 6, 'cart quantity capped at stock (6)');
const itemId = r.data.cart.lines[0].itemId;
r = await cust.put(`/cart/${itemId}`, { quantity: 2 }); ok(r.data.cart.lines[0].quantity === 2 && r.data.cart.itemsTotal === 8000, 'update quantity');
r = await cust.post('/cart/merge', { items: [{ productId: other._id, quantity: 1 }] }); ok(r.data.cart.lines.length === 2, 'guest cart merge');
r = await cust.del(`/cart/${r.data.cart.lines.find((l) => l.productId === other._id).itemId}`); ok(r.data.cart.lines.length === 1, 'remove from cart');
r = await cust.post('/wishlist', { productId: tp._id }); ok(r.data.ids.includes(tp._id), 'add to wishlist');
r = await cust.del(`/wishlist/${tp._id}`); ok(r.data.ids.length === 0, 'remove from wishlist');

section('CHECKOUT, ORDERS, STOCK');
const addr = { fullName: 'Test Customer', phone: '03001234567', email, city: 'Lahore', address: 'House 1, Street 2, Lahore', instructions: '' };
r = await cust.post('/orders', { items: [{ productId: tp._id, quantity: 2 }], shippingAddress: addr, paymentMethod: 'COD', totalAmount: 1, price: 1, fromCart: true });
ok(r.status === 201, 'COD order placed'); const cod = r.data.order;
ok(cod.subtotal === 10000 && cod.totalDiscount === 2000 && cod.deliveryCharges === 250 && cod.totalAmount === 8250, 'totals computed server-side (ignores tampered client price)', JSON.stringify({ s: cod.subtotal, d: cod.totalDiscount, dc: cod.deliveryCharges, t: cod.totalAmount }));
ok(cod.paymentStatus === 'Pending' && cod.orderStatus === 'Pending', 'COD payment status Pending');
r = await cust.get('/cart'); ok(r.data.cart.lines.length === 0, 'cart cleared after checkout');
r = await anon.get(`/products/${tp._id}`); ok(r.data.product.stock === 4, 'stock decremented (6 → 4)', r.data.product.stock);
r = await cust.post('/orders', { items: [{ productId: tp._id, quantity: 5 }], shippingAddress: addr, paymentMethod: 'COD' }); ok(r.status === 409, 'cannot order more than stock');
const cheap = (await anon.get('/products?search=HDMI')).data.items[0];
r = await cust.post('/orders', { items: [{ productId: cheap._id, quantity: 1 }], shippingAddress: addr, paymentMethod: 'COD' });
ok(r.data.order.deliveryCharges === 250, 'delivery charge applied below free-delivery threshold');
r = await cust.post('/orders', { items: [{ productId: tp._id, quantity: 1 }], shippingAddress: addr, paymentMethod: 'EASYPAISA', transactionId: 'TX123456' }); ok(r.status === 400, 'Easypaisa requires screenshot');
const shot = { url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg', publicId: 'sample' };
r = await cust.post('/orders', { items: [{ productId: tp._id, quantity: 1 }], shippingAddress: addr, paymentMethod: 'EASYPAISA', transactionId: 'TX123456', paymentScreenshot: shot });
ok(r.status === 201 && r.data.order.paymentStatus === 'Awaiting Verification', 'Easypaisa order → Awaiting Verification'); const ep = r.data.order;
r = await cust.post('/orders', { items: [{ productId: tp._id, quantity: 1 }], shippingAddress: addr, paymentMethod: 'EASYPAISA', transactionId: 'TX123456', paymentScreenshot: shot }); ok(r.status === 409, 'duplicate transaction ID rejected');
r = await cust.post('/orders', { items: [{ productId: tp._id, quantity: 1 }], shippingAddress: addr, paymentMethod: 'EASYPAISA', transactionId: 'TX999999', paymentScreenshot: { url: 'https://evil.com/x.png' } }); ok(r.status === 400, 'screenshot must be a Cloudinary URL');

// concurrency: 6 parallel orders for the 3 units that remain
const stockNow = (await anon.get(`/products/${tp._id}`)).data.product.stock;
const results = await Promise.all(Array.from({ length: 6 }, () => cust.post('/orders', { items: [{ productId: tp._id, quantity: 1 }], shippingAddress: addr, paymentMethod: 'COD' })));
const won = results.filter((x) => x.status === 201).length;
const stockAfter = (await anon.get(`/products/${tp._id}`)).data.product.stock;
ok(stockAfter >= 0, `stock never negative (${won} of 6 succeeded, stock ${stockNow} → ${stockAfter})`);
if (process.env.REAL_MONGO === '1') ok(won === stockNow, 'exactly the available units were sold (atomic reservation)');
else console.log('  ⚠ strict oversell check skipped: the FerretDB test engine does not make concurrent updates atomic (real MongoDB does)');

section('ORDER ISOLATION');
await cust2.post('/auth/register', { name: 'Other User', email: email2, phone: '03111234567', password: 'password123', confirmPassword: 'password123' });
r = await cust2.get(`/orders/${cod._id}`); ok(r.status === 404, "customer cannot read another customer's order");
r = await cust2.put(`/orders/${cod._id}/cancel`); ok(r.status === 404, "customer cannot cancel another customer's order");
r = await cust2.get('/orders/my-orders'); ok(r.data.orders.length === 0, 'my-orders only returns own orders');
r = await cust.get('/orders/my-orders'); ok(r.data.orders.length >= 3, 'customer sees own order history');

section('ADMIN ORDER & PAYMENT MANAGEMENT');
r = await admin.get('/admin/orders?paymentMethod=EASYPAISA'); ok(r.data.orders.some((o) => o._id === ep._id), 'admin lists Easypaisa orders');
r = await admin.put(`/admin/orders/${ep._id}/status`, { status: 'Shipped' }); ok(r.status === 400, 'cannot ship before payment is verified');
r = await admin.put(`/admin/orders/${ep._id}/payment`, { action: 'reject', note: 'Amount mismatch' }); ok(r.data.order.paymentStatus === 'Rejected', 'admin rejects payment');
r = await cust.put(`/orders/${ep._id}/payment-proof`, { transactionId: 'TX777777', paymentScreenshot: shot }); ok(r.data.order.paymentStatus === 'Awaiting Verification', 'customer resubmits proof');
r = await admin.put(`/admin/orders/${ep._id}/payment`, { action: 'approve' }); ok(r.data.order.paymentStatus === 'Paid', 'admin approves payment');
for (const s of ['Confirmed', 'Processing', 'Shipped', 'Delivered']) { r = await admin.put(`/admin/orders/${ep._id}/status`, { status: s }); ok(r.status === 200 && r.data.order.orderStatus === s, `status → ${s}`); }
r = await admin.put(`/admin/orders/${ep._id}/status`, { status: 'Pending' }); ok(r.status === 400, 'delivered order cannot go back');
r = await admin.put(`/admin/orders/${cod._id}/status`, { status: 'Delivered' }); ok(r.data.order.paymentStatus === 'Paid', 'COD becomes Paid on delivery');
r = await admin.put(`/admin/orders/${cod._id}/status`, { status: 'Cancelled' }); ok(r.status === 400, 'delivered order cannot be cancelled');
const o3 = (await cust.get('/orders/my-orders')).data.orders.find((o) => o.orderStatus === 'Pending');
const before = (await anon.get(`/products/${o3.orderItems[0].product}`)).data.product.stock;
r = await cust.put(`/orders/${o3._id}/cancel`); ok(r.data.order.orderStatus === 'Cancelled', 'customer cancels pending order');
const after = (await anon.get(`/products/${o3.orderItems[0].product}`)).data.product.stock;
ok(after === before + o3.orderItems[0].quantity, `stock restored on cancel (${before} → ${after})`);
r = await admin.put(`/admin/orders/${o3._id}/status`, { status: 'Cancelled' }); ok(r.status === 400, 'cancel twice does not restore stock twice');
r = await admin.get('/admin/customers'); ok(r.data.customers.length >= 2, 'admin customers list');
r = await admin.get('/admin/dashboard'); ok(r.data.stats.totalOrders >= 5 && r.data.stats.totalRevenue >= 8000, 'dashboard reflects orders & revenue', JSON.stringify(r.data.stats));
r = await admin.get('/admin/analytics'); ok(r.data.bestSellers.length > 0 && r.data.monthly.some((m) => m.revenue > 0), 'analytics reflect real orders');

section('REVIEWS');
r = await cust2.post(`/reviews/${tp._id}`, { rating: 5, comment: 'Great' }); ok(r.status === 403, 'non-buyer cannot review');
r = await cust.get(`/reviews/${tp._id}/can-review`); ok(r.data.canReview === true, 'buyer with delivered order can review');
r = await cust.post(`/reviews/${tp._id}`, { rating: 4, comment: 'Works well, fast delivery' }); ok(r.status === 201 && r.data.review.isVerifiedPurchase, 'verified review created');
r = await cust.post(`/reviews/${tp._id}`, { rating: 4, comment: 'again' }); ok(r.status === 409, 'one review per product');
r = await anon.get(`/products/${tp._id}`); ok(r.data.product.ratingAvg === 4 && r.data.product.numReviews === 1, 'product rating aggregate updated');
const rid = (await admin.get('/reviews/admin/all')).data.reviews[0]._id;
r = await admin.put(`/reviews/admin/${rid}/toggle`); ok(r.data.review.isHidden === true, 'admin hides review');
r = await anon.get(`/reviews/${tp._id}`); ok(r.data.reviews.length === 0, 'hidden review not public');

section('SETTINGS, LOGOUT, CLEANUP');
r = await admin.put('/settings', { deliveryCharge: 300, freeDeliveryThreshold: 20000 }); ok(r.data.settings.deliveryCharge === 300, 'admin updates settings');
r = await admin.put('/settings', { deliveryCharge: 250, freeDeliveryThreshold: 10000 });
r = await cust.post('/auth/logout'); r = await cust.get('/auth/me'); ok(r.status === 401, 'logout clears session');
r = await anon.post('/contact', { name: 'Ali', email: 'a@b.com', subject: 'Hi', message: 'Hello there' }); ok(r.status === 201, 'contact form saved');
r = await anon.post('/newsletter', { email: 'a@b.com' }); ok(r.status === 201, 'newsletter subscribe');
r = await admin.del(`/products/${tp._id}`); ok(r.status === 200, 'admin deletes product');
r = await cust2.get('/orders/my-orders');
r = await admin.get(`/admin/orders/${cod._id}`); ok(r.data.order.orderItems[0].name === 'Test Gadget', 'order keeps immutable product snapshot after product deleted');
await admin.del(`/categories/${tcat._id}`);

console.log(`\n${fail === 0 ? '✅' : '❌'} ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
