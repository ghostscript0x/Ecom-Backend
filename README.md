# E-Commerce Backend API

A production-grade RESTful e-commerce backend built with **NestJS**, **TypeORM**, and **PostgreSQL** (Neon). Features JWT authentication, role-based access control, cart management, order processing, Paystack payment integration, file uploads, and a comprehensive review system.

## Features

- **Authentication & Authorization** — JWT-based auth with bcrypt password hashing, role guards (`admin`/`user`), and `@Public()` route opt-out
- **Product Management** — Full CRUD with search, filtering (by price, category, featured), sorting, and pagination
- **Category Tree** — Self-referencing parent/child categories with nesting support
- **Shopping Cart** — Add, update, remove items; auto-calculates on checkout
- **Order Processing** — Creates orders from cart items with stock validation and decrement
- **Payment Integration** — Paystack API integration (initialize, verify, webhook handling)
- **Reviews & Ratings** — One review per user per product, with rating validation
- **File Uploads** — Multer-based single/multiple file uploads with UUID filenames
- **API Documentation** — Auto-generated Swagger UI at `/api/docs`
- **Response Standardization** — Global interceptor wraps all responses in `{ statusCode, message, data }`
- **Comprehensive Testing** — 51 E2E tests covering every endpoint, auth scenario, and error case

## Tech Stack

| Category | Technology |
|---|---|
| **Framework** | NestJS 11 |
| **Language** | TypeScript 5.7 |
| **Database** | PostgreSQL via Neon (serverless) |
| **ORM** | TypeORM 0.3 |
| **Auth** | Passport.js + JWT (access tokens) |
| **Validation** | class-validator + class-transformer |
| **Payments** | Paystack API (Axios) |
| **File Uploads** | Multer (disk storage) |
| **API Docs** | Swagger / OpenAPI |
| **Testing** | Jest + Supertest |

## Architecture

```
src/
├── main.ts                         # Bootstrap: CORS, pipes, interceptors, Swagger
├── app.module.ts                   # Root module with global guards
├── config/                         # App & database configuration
├── common/                         # Shared: guards, decorators, interceptors, filters
├── auth/                           # Auth module (register, login, JWT strategy)
├── users/                          # User management + profile endpoints
├── categories/                     # Category CRUD with parent/children
├── products/                       # Product CRUD with search & pagination
├── cart/                           # Shopping cart (per-user)
├── orders/                         # Order creation from cart with stock mgmt
├── payments/                       # Paystack payment flow
├── reviews/                        # Product reviews (one per user per product)
└── uploads/                        # File upload (single & multiple)
```

### Data Model

```
User ──1:N──> CartItem
User ──1:N──> Order ──1:N──> OrderItem
User ──1:N──> Review
Product ──1:N──> CartItem
Product ──1:N──> OrderItem
Product ──1:N──> Review
Product ──N:1──> Category (self-referencing parent/children)
```

## API Endpoints

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login and receive JWT |

### Users & Profile
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/profile` | Any | Get current user profile |
| PUT | `/api/profile` | Any | Update profile |
| GET | `/api/users` | Admin | List all users |
| GET | `/api/users/:id` | Admin | Get user by ID |
| POST | `/api/users` | Admin | Create a user |
| DELETE | `/api/users/:id` | Admin | Delete a user |

### Categories
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/categories` | Public | List all categories |
| GET | `/api/categories/:id` | Public | Get category by ID |
| POST | `/api/categories` | Admin | Create category |
| POST | `/api/categories/:id` | Admin | Update category |
| DELETE | `/api/categories/:id` | Admin | Delete category |

### Products
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/products` | Public | List products (search, filter, paginate) |
| GET | `/api/products/slug/:slug` | Public | Get product by slug |
| GET | `/api/products/:id` | Public | Get product by ID |
| POST | `/api/products` | Admin | Create product |
| POST | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Delete product |

**Query parameters for `GET /api/products`:**
`search`, `minPrice`, `maxPrice`, `categoryId`, `isFeatured`, `sortBy` (default: `createdAt`), `sortOrder` (`ASC`/`DESC`), `page` (default: 1), `limit` (default: 10)

### Cart
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/cart` | Any | Get cart items |
| POST | `/api/cart` | Any | Add item to cart |
| POST | `/api/cart/:id` | Any | Update cart item quantity |
| DELETE | `/api/cart/:id` | Any | Remove item from cart |
| DELETE | `/api/cart` | Any | Clear cart |

### Orders
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/orders` | Any | Create order from cart |
| GET | `/api/orders` | Any | List my orders |
| GET | `/api/orders/:id` | Any | Get order details |
| POST | `/api/orders/:id/status` | Admin | Update order status |

### Payments
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/payments/initialize` | Any | Initialize Paystack payment |
| GET | `/api/payments/verify/:reference` | Any | Verify payment |
| POST | `/api/payments/webhook` | Public | Paystack webhook handler |

### Reviews
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/reviews/product/:productId` | Public | Get product reviews |
| POST | `/api/reviews` | Any | Create review |
| DELETE | `/api/reviews/:id` | Owner | Delete review |

### Uploads
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/uploads` | Admin | Upload single file |
| POST | `/api/uploads/multiple` | Admin | Upload multiple files (max 10) |

## Getting Started

### Prerequisites
- Node.js 20+
- npm
- A [Neon](https://neon.tech) PostgreSQL database (or any PostgreSQL instance)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd ecom-backend

# Install dependencies
npm install

# Copy environment file and fill in your values
cp .env.example .env
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string (Neon) | — |
| `DB_SCHEMA` | Database schema name | `ecom` |
| `JWT_SECRET` | JWT signing secret | — |
| `JWT_EXPIRES_IN` | Token expiration | `1d` |
| `PAYSTACK_SECRET_KEY` | Paystack API secret key | — |
| `BASE_URL` | Server base URL | `http://localhost:3000` |
| `FRONTEND_URL` | Frontend URL for CORS & callbacks | `http://localhost:5173` |

### Running the App

```bash
# Development
npm run start:dev

# Production build
npm run build && npm run start:prod
```

### Testing

```bash
# Unit tests
npm run test

# E2E tests (requires DATABASE_URL in .env)
npm run test:e2e

# Test coverage
npm run test:cov
```

The E2E test suite runs **51 tests** against the live database, covering every endpoint, auth scenario, validation error, and edge case. Tests create and clean up their own data.

## Design Decisions

- **Global auth by default**: `JwtAuthGuard` is registered as a global `APP_GUARD`. Routes opt out using `@Public()` — this prevents accidentally exposing protected routes.
- **Role-based access**: `RolesGuard` works with `@Roles()` decorators to restrict admin endpoints. Both guards are global and run sequentially.
- **Response envelope**: A `TransformInterceptor` wraps all successful responses in a consistent `{ statusCode, message, data, timestamp }` structure. The global exception filter does the same for errors.
- **Cart-to-order flow**: Orders are created from the user's existing cart items. Stock is validated and decremented atomically, then the cart is cleared.
- **Self-referencing categories**: Categories support a parent/child hierarchy via a nullable `parentId` foreign key.
- **Paystack integration**: The payment provider is injectable and was mocked in E2E tests to avoid real API calls.

## Security

- Passwords hashed with bcrypt (10 rounds)
- `@Exclude()` on User entity's password field prevents accidental serialization
- JWT tokens validated on every request (except `@Public()` routes)
- Admin-only endpoints protected by `@Roles(UserRole.ADMIN)` + `RolesGuard`
- File uploads restricted to authenticated admin users

## License

MIT
