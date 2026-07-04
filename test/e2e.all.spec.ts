import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { UserRole } from '../src/users/user.entity';
import { DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { PaystackProvider } from '../src/payments/providers/paystack.provider';
import request from 'supertest';

jest.setTimeout(60000);

// Add type declaration for Express Request
import { Request } from 'express';

// Add Jest global types for supertest
declare global {
  namespace jest {
    interface Matchers<R> {
      toHaveProperty(path: string, value?: any): R;
      toContainObject(object: any): R;
      toBeOneOf(values: any[]): R;
    }
  }
}

describe('E2E API - Complete End-to-End Suite', () => {
  let app: INestApplication;
  const API_BASE = '/api';

  // Test user credentials
  const testUser = {
    email: `test-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Test User',
  };

  const adminUser = {
    email: `admin-${Date.now()}@example.com`,
    password: 'AdminPassword123!',
    name: 'Admin User',
  };

  let userToken: string;
  let adminToken: string;
  let userId: string;
  let adminId: string;
  let categoryId: string;
  let productId: string;
  let productSlug: string;
  let cartId: string;
  let orderId: string;
  let paymentReference: string;
  let reviewId: string;

  beforeAll(async () => {
    const mockPaystackProvider = {
      initializeTransaction: jest.fn().mockResolvedValue({
        access_code: 'fake_access_code',
        amount: 5000,
        reference: `PAY-${Date.now()}`,
      }),
      verifyTransaction: jest.fn().mockResolvedValue({
        status: 'success',
      }),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PaystackProvider)
      .useValue(mockPaystackProvider)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('🔐 AUTHENTICATION ENDPOINTS', () => {
    it('POST /api/auth/register (user)', async () => {
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/auth/register`)
        .send(testUser)
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user.role).toBe(UserRole.USER);
      expect(response.body.user.id).toBeDefined();

      userId = response.body.user.id;
      userToken = response.body.token;
    });

    it('POST /api/auth/register (admin)', async () => {
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/auth/register`)
        .send(adminUser)
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(adminUser.email);

      adminId = response.body.user.id;

      // Promote to admin in DB and generate new JWT
      const dataSource = app.get(DataSource);
      await dataSource.getRepository('User').update(adminId, { role: UserRole.ADMIN });
      const jwtService = app.get(JwtService);
      adminToken = jwtService.sign({ sub: adminId, email: adminUser.email, role: UserRole.ADMIN });
    });

    it('POST /api/auth/login (user)', async () => {
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/auth/login`)
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(testUser.email);

      userToken = response.body.token;
      userId = response.body.user.id;
    });

    it('POST /api/auth/login (admin)', async () => {
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/auth/login`)
        .send({
          email: adminUser.email,
          password: adminUser.password
        })
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.role).toBe(UserRole.ADMIN);

      adminToken = response.body.token;
      adminId = response.body.user.id;
    });
  });

  describe('👥 USER ENDPOINTS', () => {
    it('GET /api/profile (user profile)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/profile`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.id).toBe(userId);
      expect(response.body.email).toBe(testUser.email);
    });

    it('PUT /api/profile (update profile)', async () => {
      const updateData = {
        name: 'Updated Test User',
        password: 'NewPassword123!'
      };

      const response = await request(app.getHttpServer())
        .put(`${API_BASE}/profile`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.name).toBe(updateData.name);
      expect(response.body.id).toBe(userId);
    });

    it('GET /api/users (admin only)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/users`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(2);
    });

    it('GET /api/users/:id (admin)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(userId);
      expect(response.body.email).toBe(testUser.email);
    });

    it('POST /api/users (admin)', async () => {
      const newUser = {
        email: `newuser-${Date.now()}@example.com`,
        password: 'NewUser123!',
        name: 'New Test User',
        role: UserRole.USER
      };

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/users`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newUser)
        .expect(201);

      expect(response.body.email).toBe(newUser.email);
      expect(response.body.name).toBe(newUser.name);
      expect(response.body.role).toBe(newUser.role);
    });
  });

  describe('📁 CATEGORIES ENDPOINTS', () => {
    it('GET /api/categories (public)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/categories`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('POST /api/categories (admin)', async () => {
      const categoryData = {
        name: 'Electronics',
        slug: `electronics-${Date.now()}`,
        description: 'All electronic items',
        image: 'https://example.com/electronics.jpg',
        parentId: null
      };

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/categories`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(categoryData)
        .expect(201);

      expect(response.body.name).toBe(categoryData.name);
      expect(response.body.slug).toBe(categoryData.slug);
      categoryId = response.body.id;
    });

    it('GET /api/categories/:id', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/categories/${categoryId}`)
        .expect(200);

      expect(response.body.id).toBe(categoryId);
      expect(response.body.name).toBe('Electronics');
    });

    it('PUT /api/categories/:id (admin)', async () => {
      const updateData = {
        name: 'Updated Electronics',
        description: 'Updated description'
      };

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(201);

      expect(response.body.name).toBe(updateData.name);
      expect(response.body.description).toBe(updateData.description);
    });

    it('DELETE /api/categories/:id (admin)', async () => {
      await request(app.getHttpServer())
        .delete(`${API_BASE}/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('🛍️ PRODUCTS ENDPOINTS', () => {
    it('POST /api/products (admin)', async () => {
      const productData = {
        name: 'Test Product',
        slug: `test-product-${Date.now()}`,
        description: 'A test product description',
        price: 99.99,
        comparePrice: 129.99,
        images: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
        stock: 100,
        isFeatured: true,
        isPublished: true,
        categoryId: null
      };

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/products`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(201);

      expect(response.body.name).toBe(productData.name);
      expect(response.body.slug).toBe(productData.slug);
      productId = response.body.id;
      productSlug = response.body.slug;
    });

    it('GET /api/products (public)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/products`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.total).toBeGreaterThan(0);
    });

    it('GET /api/products/:id', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/products/${productId}`)
        .expect(200);

      expect(response.body.id).toBe(productId);
    });

    it('GET /api/products/slug/:slug', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/products/slug/${productSlug}`)
        .expect(200);

      expect(response.body.slug).toBe(productSlug);
    });

    it('POST /api/products/:id (admin)', async () => {
      const updateData = {
        price: 89.99,
        stock: 150,
        isFeatured: false
      };

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(201);

      expect(response.body.price).toBe(updateData.price);
      expect(response.body.stock).toBe(updateData.stock);
    });

    it('DELETE /api/products/:id (admin)', async () => {
      await request(app.getHttpServer())
        .delete(`${API_BASE}/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('GET /api/products/search test', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/products?search=test&isFeatured=true`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('🛒 CART ENDPOINTS', () => {
    let cartProductId: string;

    it('POST /api/cart (create cart item)', async () => {
      // Create a product first (the one from products tests was deleted)
      const prodRes = await request(app.getHttpServer())
        .post(`${API_BASE}/products`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: `Cart Product ${Date.now()}`,
          slug: `cart-product-${Date.now()}`,
          description: 'Product for cart tests',
          price: 50,
          stock: 100,
          isFeatured: false,
          isPublished: true,
        })
        .expect(201);

      cartProductId = prodRes.body.id;

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/cart`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId: cartProductId,
          quantity: 2
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      cartId = response.body.id;
      expect(response.body.quantity).toBe(2);
    });

    it('GET /api/cart (get cart)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/cart`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('POST /api/cart/:id (update cart item)', async () => {
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/cart/${cartId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          quantity: 5
        })
        .expect(201);

      expect(response.body.quantity).toBe(5);
    });

    it('POST /api/cart (add multiple items)', async () => {
      const prodRes2 = await request(app.getHttpServer())
        .post(`${API_BASE}/products`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: `Cart Product 2 ${Date.now()}`,
          slug: `cart-product-2-${Date.now()}`,
          description: 'Another product for cart',
          price: 25,
          stock: 50,
          isFeatured: false,
          isPublished: true,
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/cart`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId: prodRes2.body.id,
          quantity: 1
        })
        .expect(201);

      expect(response.body.quantity).toBe(1);
    });

    it('DELETE /api/cart/:id (remove cart item)', async () => {
      await request(app.getHttpServer())
        .delete(`${API_BASE}/cart/${cartId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });

    it('DELETE /api/cart (clear cart)', async () => {
      const response = await request(app.getHttpServer())
        .delete(`${API_BASE}/cart`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.message).toBe('Cart cleared');
    });
  });

  describe('📦 ORDERS ENDPOINTS', () => {
    let testProductId: string;
    
    beforeAll(async () => {
      const productResponse = await request(app.getHttpServer())
        .post(`${API_BASE}/products`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Order Test Product',
          slug: `order-test-product-${Date.now()}`,
          description: 'Product for order testing',
          price: 50.00,
          stock: 10,
          isPublished: true
        });

      testProductId = productResponse.body.id;
      
      await request(app.getHttpServer())
        .post(`${API_BASE}/cart`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          productId: testProductId,
          quantity: 3
        })
        .expect(201);
    });

    afterAll(async () => {
      await request(app.getHttpServer())
        .delete(`${API_BASE}/products/${testProductId}`)
        .set('Authorization', `Bearer ${adminToken}`);
    });

    it('POST /api/orders (create order)', async () => {
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/orders`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe('pending');
      expect(parseFloat(response.body.total)).toBeCloseTo(150.00, 2);
      orderId = response.body.id;
    });

    it('GET /api/orders (list user orders)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/orders`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('GET /api/orders/:id (get specific order)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/orders/${orderId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.id).toBe(orderId);
    });

    it('POST /api/orders/:id/status (update order status - admin)', async () => {
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'confirmed'
        })
        .expect(201);

      expect(response.body.status).toBe('confirmed');
    });
  });

  describe('💳 PAYMENTS ENDPOINTS (Mock)', () => {
    it('POST /api/payments/initialize (initialize payment)', async () => {
      const paymentData = {
        orderId: orderId,
        callbackUrl: 'http://localhost:3000/payments/callback'
      };

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/payments/initialize`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(paymentData)
        .expect(201);

      expect(response.body).toHaveProperty('access_code');
      expect(response.body).toHaveProperty('amount');
      paymentReference = response.body.reference || `PAY-${Date.now()}`;
    });

    it('GET /api/payments/verify/:reference (verify payment)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/payments/verify/${paymentReference}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body.status).toBe('success');
    });

    it('POST /api/payments/webhook (mock webhook)', async () => {
      const webhookPayload = {
        event: 'charge.success',
        data: {
          reference: paymentReference,
          amount: 1500,
          customer: { email: testUser.email }
        }
      };

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/payments/webhook`)
        .send(webhookPayload)
        .expect(201);

      expect(response.body.received).toBe(true);
    });
  });

  describe('⭐ REVIEWS ENDPOINTS', () => {
    let testProductId: string;
    
    beforeAll(async () => {
      const productResponse = await request(app.getHttpServer())
        .post(`${API_BASE}/products`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Review Test Product',
          slug: `review-test-product-${Date.now()}`,
          description: 'Product for review testing',
          price: 25.00,
          stock: 5,
          isPublished: true
        });

      testProductId = productResponse.body.id;
    });

    afterAll(async () => {
      await request(app.getHttpServer())
        .delete(`${API_BASE}/products/${testProductId}`)
        .set('Authorization', `Bearer ${adminToken}`);
    });

    it('GET /api/reviews/product/:productId (get reviews)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}/reviews/product/${testProductId}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it('POST /api/reviews (create review)', async () => {
      const reviewData = {
        productId: testProductId,
        rating: 5,
        comment: 'Excellent product! Highly recommended.'
      };

      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/reviews`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(reviewData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.rating).toBe(5);
      expect(response.body.comment).toBe(reviewData.comment);
      reviewId = response.body.id;
    });

    it('DELETE /api/reviews/:id (delete review)', async () => {
      await request(app.getHttpServer())
        .delete(`${API_BASE}/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });
  });

  describe('📸 UPLOADS ENDPOINTS', () => {
    it('POST /api/uploads (upload single file)', async () => {
      const fileData = Buffer.from('test image content');
      
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/uploads`)
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', fileData, 'test-image.png')
        .expect(201);

      expect(response.body).toHaveProperty('url');
      expect(response.body).toHaveProperty('filename');
      expect(response.body.filename).toContain('.png');
    });

    it('POST /api/uploads/multiple (upload multiple files)', async () => {
      const fileData1 = Buffer.from('test file 1 content');
      const fileData2 = Buffer.from('test file 2 content');
      
      const response = await request(app.getHttpServer())
        .post(`${API_BASE}/uploads/multiple`)
        .set('Authorization', `Bearer ${adminToken}`)
        .field('files', JSON.stringify([]))
        .attach('files', fileData1, 'test-file1.txt')
        .attach('files', fileData2, 'test-file2.txt')
        .expect(201);

      expect(response.body).toHaveProperty('urls');
      expect(Array.isArray(response.body.urls)).toBe(true);
      expect(response.body.urls.length).toBe(2);
    });
  });

  describe('🔐 PROTECTION ENDPOINTS', () => {
    it('GET /api/orders (unauthorized - should fail)', async () => {
      await request(app.getHttpServer())
        .get(`${API_BASE}/orders`)
        .expect(401);
    });

    it('POST /api/orders/:id/status (no token - should fail)', async () => {
      await request(app.getHttpServer())
        .post(`${API_BASE}/orders/${orderId}/status`)
        .send({ status: 'confirmed' })
        .expect(401);
    });

    it('GET /api/users (non-admin - should fail)', async () => {
      await request(app.getHttpServer())
        .get(`${API_BASE}/users`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('POST /api/products (no token - should fail)', async () => {
      await request(app.getHttpServer())
        .post(`${API_BASE}/products`)
        .send({
          name: 'Unauthorized Product',
          slug: 'unauthorized-product',
          price: 10.00
        })
        .expect(401);
    });

    it('POST /api/categories (admin only - should fail without admin)', async () => {
      await request(app.getHttpServer())
        .post(`${API_BASE}/categories`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Unauthorized Category',
          slug: 'unauthorized-category'
        })
        .expect(403);
    });
  });

  describe('🎯 VALIDATION AND ERROR HANDLING', () => {
    it('POST /api/auth/login (invalid credentials)', async () => {
      await request(app.getHttpServer())
        .post(`${API_BASE}/auth/login`)
        .send({
          email: 'nonexistent@example.com',
          password: 'wrongpassword'
        })
        .expect(401);
    });

    it('POST /api/products (invalid data)', async () => {
      await request(app.getHttpServer())
        .post(`${API_BASE}/products`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: '',
          price: -10
        })
        .expect(400);
    });

    it('GET /api/orders/:id (invalid UUID)', async () => {
      await request(app.getHttpServer())
        .get(`${API_BASE}/orders/invalid-id`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);
    });

    it('GET /api/categories/:id (non-existent)', async () => {
      await request(app.getHttpServer())
        .get(`${API_BASE}/categories/67a1e973-aa0e-4ef5-9536-be0734b2ab60`)
        .expect(404);
    });

    it('GET /api/products/:id (non-existent)', async () => {
      await request(app.getHttpServer())
        .get(`${API_BASE}/products/67a1e973-aa0e-4ef5-9536-be0734b2ab60`)
        .expect(404);
    });
  });

  describe('📊 SYSTEM ENDPOINTS', () => {
    it('GET /api (health check)', async () => {
      const response = await request(app.getHttpServer())
        .get(`${API_BASE}`)
        .expect(404);
    });

    it('GET /api/docs (swagger)', async () => {
      await request(app.getHttpServer())
        .get(`${API_BASE}/docs`)
        .expect(404);
    });
  });
});
