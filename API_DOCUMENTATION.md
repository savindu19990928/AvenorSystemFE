# Avenor Two-Brand Management System — API Documentation

Comprehensive REST API Specification and Reference Guide for **Avenor (Pvt) Ltd**, operating **two fixed, completely isolated brands**:
1. **`Zevora Custom`** (`ZEVORA_CUSTOM`) — Custom & Promotional Apparel Manufacturing (SRS Sections 1–24 workflow, unchanged).
2. **`Gemora`** (`GEMORA`) — Isolated Wholesale Clothing Brand (`/api/gemora/`) with its own database tables, role-based access, notifications, and complete custom-period reporting suite.

> **Strict Brand Isolation Rule**: Dynamic multi-brand creation/editing/deletion is disabled. Every non-superuser user belongs strictly to **one** brand (`ZEVORA_CUSTOM` or `GEMORA`). Only `is_superuser=True` accounts can access **both** brand systems. Zero data mixing occurs anywhere across data models, users, audit logs, notifications, dashboards, or reports.

---

## 📑 Table of Contents
1. [System Blueprint & Two-Brand Isolation Architecture](#-system-blueprint--two-brand-isolation-architecture)
2. [Authentication & Authorization](#-authentication--authorization)
3. [Global Error & HTTP Status Conventions](#-global-error--http-status-conventions)
4. [Staff Roles & Permissions Matrix (Zevora Custom & Gemora)](#-staff-roles--permissions-matrix-zevora-custom--gemora)
5. [Order Lifecycle & Department Workflow Transitions](#-order-lifecycle--department-workflow-transitions)
6. [API Endpoints Reference](#-api-endpoints-reference)
   - **Shared / System & Core**
     - [1. System Root & Discovery](#1-system-root--discovery)
     - [2. Authentication & JWT Tokens](#2-authentication--jwt-tokens)
     - [3. Core Module & User Administration](#3-core-module--user-administration)
   - **Zevora Custom Modules (`ZEVORA_CUSTOM` only / Superuser)**
     - [4. Public Website Integration](#4-public-website-integration)
     - [5. Customer Management & CRM](#5-customer-management--crm)
     - [6. Product Catalog & Brand Control](#6-product-catalog--brand-control)
     - [7. Inventory, Blank Garments, Raw Material Resources & WIP Management](#7-inventory-blank-garments-raw-material-resources--wip-management)
     - [8. Quotation System](#8-quotation-system)
     - [9. Order Management (Central Hub & Manufacturing Cost Allocations)](#9-order-management-central-hub--manufacturing-cost-allocations)
     - [10. Artwork & Approval Locking](#10-artwork--approval-locking)
     - [11. Production, Embroidery & Quality Control](#11-production-embroidery--quality-control)
     - [12. Delivery & Dispatch Management](#12-delivery--dispatch-management)
     - [13. Billing, Invoices, Deposits & Payments](#13-billing-invoices-deposits--payments)
     - [14. Analytics, Profit Tracking & Automated Alerts](#14-analytics-profit-tracking--automated-alerts)
     - [15. Manufacturing Cost, Resource Expense & Executive Reports](#15-manufacturing-cost-resource-expense--executive-reports)
   - **Gemora Wholesale Clothing Modules (`GEMORA` only / Superuser)**
     - [16. Gemora Shops & Contact Details](#16-gemora-shops--contact-details)
     - [17. Gemora Products, Style Numbers, Variants & Barcodes](#17-gemora-products-style-numbers-variants--barcodes)
     - [18. Gemora Stock & Extra Cutting Management](#18-gemora-stock--extra-cutting-management)
     - [19. Gemora Sample Management](#19-gemora-sample-management)
     - [20. Gemora Suppliers, Resources & Supply Date Management](#20-gemora-suppliers-resources--supply-date-management)
     - [21. Gemora Salesman Shop Requests, Production & Delivery](#21-gemora-salesman-shop-requests-production--delivery)
     - [22. Gemora Stage Payments, Incoming/Supplier Payments, Cheques & Cost Management](#22-gemora-stage-payments-incomingsupplier-payments-cheques--cost-management)
     - [23. Gemora Notifications & Live Alerts Filtering](#23-gemora-notifications--live-alerts-filtering)
     - [24. Gemora Complete Report Endpoints (Custom Time Periods)](#24-gemora-complete-report-endpoints-custom-time-periods)
7. [Complete End-to-End Workflow Scenario (Zevora Custom)](#-complete-end-to-end-workflow-scenario)
8. [Complete End-to-End Wholesale Workflow Scenario (Gemora)](#-complete-end-to-end-wholesale-workflow-scenario)

---

## 🏛 System Blueprint & Two-Brand Isolation Architecture

The Avenor Management System operates **two fixed, completely isolated commercial brands** under **Avenor (Pvt) Ltd**:

* **Fixed Two-Brand Enforcement (No Dynamic Brands)**:
  - **`Zevora Custom` (`ZEVORA_CUSTOM`)**: Custom & Promotional Apparel Manufacturing (customers, inquiries, quotations, artworks, orders, configurable production, WIP, delivery, billing, invoices, analytics/reports).
  - **`Gemora` (`GEMORA`)**: Wholesale Clothing Brand (`/api/gemora/`), backed by dedicated `gemora_*` database tables, completely separate from Zevora Custom.
  - Creating a 3rd brand or deleting either fixed brand is blocked at both model and API levels (`/api/core/brands/` is strictly read-only; `POST`/`PUT`/`PATCH`/`DELETE` return `405 Method Not Allowed`).
* **Strict User, Data, Audit & Report Isolation**:
  - Every non-superuser `User` MUST be assigned to exactly one brand (`ZEVORA_CUSTOM` or `GEMORA`).
  - Only `is_superuser=True` users can access **both** brand systems.
  - Zevora Custom users receive `403 Forbidden` on all `/api/gemora/*` endpoints (including notifications, alerts, and reports).
  - Gemora users receive `403 Forbidden` on all Zevora Custom endpoints and `/api/core/notifications/`.
  - Even `ADMIN` role users are scoped strictly to their own brand: Zevora Admin sees/manages only Zevora Custom users and audit logs; Gemora Admin sees/manages only Gemora users and audit logs.
  - Zevora Custom models/serializers reject `brand = Gemora` (`400 Bad Request`); omitting `brand` on Zevora Custom create payloads automatically defaults to `Zevora Custom`.
  - Zevora Custom dashboard and reports exclude Gemora data completely; Gemora reports read exclusively from `gemora_*` tables.
* **Gemora Wholesale Capabilities Overview**:
  - **Shops & Contacts**: Wholesale buyer shops (`SHP-YYYY-XXXXXX`) with contact details, credit limits, and shop-specific default payment stage templates.
  - **Products, Style Numbers, Variants & Barcodes**: Unique `style_number`, `size` + `color` variants, unique auto-generated/custom `sku` and EAN-13 `barcode`, and barcode scanner lookup endpoint.
  - **Stock & Extra Cutting Management**: Variant-level finished stock (`quantity_on_hand`, `reserved_quantity`, `available_quantity`), movements, reservations, low-stock alerts, and `XCUT-YYYY-XXXXXX` extra cutting batches convertible to production or finished stock.
  - **Sample Management**: Enforces the strict rule that **samples can only be created after stock exists** for the product (or selected variant). Marks shop-requested (`is_requested`) and delivered (`is_delivered`) samples.
  - **Suppliers, Resources & Supply Dates**: Supplier directory, resources (`FABRIC` enforced to `kg`), scheduled/in-transit/received/delayed supplies (`expected_supply_date`, `actual_supply_date`, `payment_due_date`).
  - **Salesman Request → Reserve → Approve → Production → Delivery**: `SALESMAN` (Gemora-only) can view products, variants, stocks, and shops, and submit shop order requests (auto-reserving stock). Admin approval initializes a Zevora-compatible production job & stages; final stage completion readies `GemoraDelivery` (dispatch, out-for-delivery, mark-delivered, printable delivery note).
  - **Cost, Stage Payment, Cheque & Money-on-Account Control**: `BUSINESS`, `RESOURCES`, and `PRODUCTION` costs (estimated vs actual); customizable per-shop/per-order payment stages; incoming shop & outgoing supplier payments ALWAYS start `PENDING` and **require `money_on_account: true`** to confirm; full cheque lifecycle including post-dated `available_date` tracking.
  - **Notification Filtering & Custom Time-Period Reports**: Both `/api/gemora/notifications/` and `/api/gemora/alerts/` support `?filter=all|payments_incoming|payments_outgoing`. Complete report suite supports any custom `?date_from=YYYY-MM-DD&date_to=YYYY-MM-DD` range or preset `?period=...`.
* **Zevora Custom Core Features (Unchanged)**:
  - Garment sizing range up to `7XL` (`XXS`–`7XL`).
  - Configurable manufacturing workflows (`CUTTING`, `PRINTING`, `EMBROIDERY`, `SEWING`, `FINISHING`, `QUALITY_CHECK`, `PACKING`).
  - Semi-finished / WIP inventory & stage fast-tracking.
  - Structured payment terms (default **60.00%** deposit) & invoice-to-order automation.
  - Central Order Record (`ORD-YYYY-XXXXXX`) as the single source of truth.
* **Enterprise Audit Trail & Soft Deletions**:
  - Critical mutations across both brands record immutable `AuditLog` entries with `user`, `action`, `model_name`, `object_id`, `order_id`, `brand_code` (`ZEVORA_CUSTOM` or `GEMORA`), `brand_name`, `old_value`, `new_value`, `details`, and `ip_address`.

---

## 🔒 Authentication & Authorization

The API uses stateless **JSON Web Token (JWT)** authentication implemented via `djangorestframework-simplejwt`.

### Authorization Header
All protected endpoints require the client to transmit the access token in the standard HTTP `Authorization` header:
```http
Authorization: Bearer <your_access_token>
```

### Custom JWT Token Claims
Upon successful authentication, the issued JWT access token encapsulates brand-isolation and role claims directly readable by frontend applications:
```json
{
  "token_type": "access",
  "exp": 1790510000,
  "iat": 1790474000,
  "jti": "8b9a2c145d8f4e22a61d07c08a911f93",
  "user_id": 2,
  "username": "sales_lead",
  "email": "sales@zevora.com",
  "role": "SALES",
  "user_type": "SALES",
  "user_type_display": "Sales",
  "brand_id": 1,
  "brand_code": "ZEVORA_CUSTOM",
  "brand_name": "Zevora Custom",
  "is_superuser": false,
  "accessible_brands": ["ZEVORA_CUSTOM"]
}
```
> For **Superusers** (`is_superuser: true`), `brand_id`/`brand_code`/`brand_name` may be `null`, and `accessible_brands` is `["ZEVORA_CUSTOM", "GEMORA"]`.

---

## ⚠️ Global Error & HTTP Status Conventions

The API adheres to standard REST HTTP response status codes:

| Status Code | Name | Meaning |
|---|---|---|
| `200 OK` | Success | The request succeeded and data is returned in the response body. |
| `201 Created` | Created | A new resource was successfully created (e.g., Customer, Order, Payment). |
| `204 No Content` | No Content | The request succeeded with no body returned (e.g., deletion). |
| `400 Bad Request` | Client Error | Input validation failure, malformed payload, or invalid business logic state. |
| `401 Unauthorized` | Unauthenticated | Missing or expired JWT access token. |
| `403 Forbidden` | Forbidden | Authenticated user's Role / User Type lacks permission for the requested action. |
| `404 Not Found` | Not Found | Requested resource ID does not exist. |
| `500 Server Error` | Internal Server Error | Unhandled server exception. |

### Error Response Format
When an error occurs, the server responds with a structured JSON error object:
```json
{
  "error": "Role 'Production' is not permitted to transition order to 'INVOICE'. Allowed roles: ['ADMIN', 'ACCOUNTS']."
}
```
Field-level validation errors return a dictionary mapping invalid field names to error messages:
```json
{
  "quantity": ["Ensure this value is greater than or equal to 1."],
  "email": ["Enter a valid email address."]
}
```

---

## 🛡 Staff Roles & Permissions Matrix (Zevora Custom & Gemora)

The system defines **8 designated staff User Types / Roles** plus Django **Superuser** (`is_superuser=True`):
- **Zevora Custom Roles**: `ADMIN`, `SALES`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY`, `PRODUCT_MANAGER` (all bound to `ZEVORA_CUSTOM`).
- **Gemora Roles**: `ADMIN`, `SALES`, `SALESMAN`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY`, `PRODUCT_MANAGER` (all bound to `GEMORA`).
- **Superuser**: Only account type with access across **both** brands. Brand `ADMIN` users are strictly limited to their own brand.

| User Type / Role | Brands | Display Title | Authorized Operations & Functional Scope |
|---|---|---|---|
| `ADMIN` | Both (brand-scoped) | Admin | Full access, approvals, user management, audit logs, and reports **within assigned brand only** (`Superuser` accesses both brands). |
| `SALES` | Both | Sales | **Zevora Custom**: customers, inquiries, quotations, orders, artworks, sales reports. **Gemora**: shops, sample requests, create order requests, view products/stock/production/delivery/incoming payments. |
| `SALESMAN` | **Gemora only** | Salesman | Strictly read-only access to Gemora **products, variants, stocks, and shops**; can **create** shop order requests (auto-reserves stock) and view **own** requests only. Blocked (`403`) from finance, costs, cheques, suppliers, resources, extra cuttings, samples, production, delivery, reports, and approvals. |
| `PRODUCTION` | Both | Production | Production jobs, stages, quantities, extra/damaged/WIP or extra-cutting routing, and resource allocations. |
| `STORE_KEEPER` | Both | Store Keeper | Inventory/stock movements, inward stock, damaged logs, reservations; in Gemora also extra cuttings, suppliers, resources, supply dates, and samples. |
| `ACCOUNTS` | Both | Accounts | **Zevora Custom**: invoices, payments, expenses, profit/sales reports. **Gemora**: stage payments, incoming/supplier payments (`money_on_account` confirmation), cheques, business/resources/production costs, and all 7 Gemora reports. |
| `DELIVERY` | Both | Delivery | Dispatches, tracking numbers, out-for-delivery, delivery confirmation, printable delivery notes. |
| `PRODUCT_MANAGER` | Both | Product Manager | Full CRUD for products, variants/specifications, barcodes (Gemora), and samples (Gemora). |

### Gemora Module Permission Matrix (Summary)

| Gemora Module | Manage (Write) | Read-Only |
|---|---|---|
| `/api/gemora/products/`, `/variants/` | `ADMIN`, `PRODUCT_MANAGER` | `SALESMAN`, `SALES`, `STORE_KEEPER`, `PRODUCTION`, `ACCOUNTS`, `DELIVERY` |
| `/api/gemora/stocks/` | `ADMIN`, `STORE_KEEPER` | `SALESMAN`, `SALES`, `PRODUCTION`, `PRODUCT_MANAGER`, `ACCOUNTS` |
| `/api/gemora/stock-reservations/`, `/stock-movements/` | Read-only | `ADMIN`, `STORE_KEEPER`, `SALESMAN`, `SALES`, `PRODUCTION`, `PRODUCT_MANAGER`, `ACCOUNTS` |
| `/api/gemora/extra-cuttings/` | `ADMIN`, `STORE_KEEPER`, `PRODUCTION` | `PRODUCT_MANAGER`, `ACCOUNTS` |
| `/api/gemora/shops/`, `/shop-contacts/` | `ADMIN`, `SALES` | `SALESMAN`, `ACCOUNTS`, `DELIVERY`, `PRODUCTION`, `STORE_KEEPER` |
| `/api/gemora/samples/`, `/sample-requests/` | `ADMIN`, `PRODUCT_MANAGER`, `STORE_KEEPER`, `SALES` | `PRODUCTION`, `DELIVERY` |
| `/api/gemora/suppliers/`, `/resources/`, `/resource-supplies/` | `ADMIN`, `STORE_KEEPER` | `PRODUCTION`, `ACCOUNTS` |
| `/api/gemora/order-requests/` (`POST`) | `ADMIN`, `SALES`, `SALESMAN` (own requests only on read) | `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY` |
| `/api/gemora/order-requests/{id}/approve\|reject\|cancel/` | `ADMIN` / `Superuser` only | — |
| `/api/gemora/production-jobs/`, `/production-stages/` | `ADMIN`, `PRODUCTION` | `SALES`, `DELIVERY`, `STORE_KEEPER` |
| `/api/gemora/deliveries/` | `ADMIN`, `DELIVERY` | `SALES`, `ACCOUNTS` |
| `/api/gemora/payment-stages/`, `/incoming-payments/` | `ADMIN`, `ACCOUNTS` (`confirm`, `mark-bounced`, `cancel` strict) | `SALES` |
| `/api/gemora/supplier-payments/`, `/cheques/`, `/costs/` | `ADMIN`, `ACCOUNTS` | — |
| `/api/gemora/reports/*` | — | `ADMIN`, `ACCOUNTS` (read-only) |
| `/api/gemora/notifications/`, `/alerts/` | All Gemora users (role-filtered for non-admins; `filter=all\|payments_incoming\|payments_outgoing`) | — |

### Order Status Transition Permissions by Department (Zevora Custom)
Order transitions are guarded by role per department responsibilities:

| Order Status | Allowed Staff Roles / User Types | Operational Department |
|---|---|---|
| `CUSTOMER_INQUIRY` | `ADMIN`, `SALES` | Sales Department |
| `QUOTATION` | `ADMIN`, `SALES` | Sales Department |
| `QUOTATION_APPROVED` | `ADMIN`, `SALES` | Sales Department |
| `DEPOSIT_PENDING` | `ADMIN`, `SALES`, `ACCOUNTS` | Sales / Accounts |
| `DEPOSIT_RECEIVED` | `ADMIN`, `SALES`, `ACCOUNTS` | Accounts Department |
| `ORDER_CONFIRMED` | `ADMIN`, `SALES` | Sales Department |
| `STOCK_RESERVED` | `ADMIN`, `SALES`, `STORE_KEEPER` | Store Keeper / Warehouse |
| `ARTWORK_APPROVED` | `ADMIN`, `SALES` | Sales / Graphic Design |
| `PRODUCTION` | `ADMIN`, `SALES`, `PRODUCTION` | Production Management |
| `QUALITY_CHECK` | `ADMIN`, `PRODUCTION` | Production Floor |
| `PACKING` | `ADMIN`, `PRODUCTION` | Packaging Team |
| `READY_FOR_DELIVERY` | `ADMIN`, `PRODUCTION` | Production Floor |
| `DELIVERY` | `ADMIN`, `DELIVERY` | Logistics & Dispatch |
| `INVOICE` | `ADMIN`, `ACCOUNTS` | Accounts & Billing |
| `PAYMENT_COMPLETED` | `ADMIN`, `ACCOUNTS` | Accounts & Billing |
| `ORDER_CLOSED` | `ADMIN`, `SALES`, `ACCOUNTS` | Management / Accounts |
| `CANCELLED` | `ADMIN`, `SALES` | Sales / Management |

---

## 🔄 Order Lifecycle & Department Workflow Transitions

```
 ┌─────────────────────────────────────────────────────────┐
 │ 1. Customer Inquiry (Web / Walk-In)                     │  [Sales]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 2. Quotation Drafted & Sent (QT-2026-XXXXXX)            │  [Sales]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 3. Quotation Approved by Customer                       │  [Sales]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 4. Invoice Created (Default 60% Deposit Terms)          │  [Accounts]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 5. Invoice Converted to Order (Deposit Bill Created)    │  [Accounts / Sales]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 6. Stock Reserved Automatically (Blanks held in store)  │  [Store Keeper]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 7. Artwork Approved & LOCKED (Production floor safety)   │  [Sales / Client]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 8. Production Stages (Configurable Order, Optional):    │  [Production]
 │    ├── Cutting (Blanks physically issued / WIP intake)  │
 │    ├── Printing (Screen / Sublimation / DTF)            │
 │    ├── Embroidery (Direct Embroidery / Patches)         │
 │    ├── Sewing (Custom sequence, e.g. after printing)    │
 │    ├── Finishing / QC (Surplus routed to WIP inventory) │
 │    └── Packing (Final inspection)                       │
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 9. Ready for Delivery                                   │  [Production]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 10. Dispatched with Courier / Delivery Note Generated   │  [Delivery]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 11. Delivered & Handover Confirmed                      │  [Delivery]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 12. Invoice Generated & Balance Settled (INV-2026-XXXX) │  [Accounts]
 └────────────────────────────┬────────────────────────────┘
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 13. Order Closed & Net Profit Audited                   │  [Executive]
 └─────────────────────────────────────────────────────────┘
```

---


### Gemora Wholesale Clothing Lifecycle

```
 ┌─────────────────────────────────────────────────────────────────┐
 │ 1. Product (style_number) & Variants (size/color + barcode)     │  [Product Manager]
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
 ┌─────────────────────────────────────────────────────────────────┐
 │ 2. Stock Created / Received (extra cutting tracked separately)  │  [Store Keeper]
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
 ┌─────────────────────────────────────────────────────────────────┐
 │ 3. Samples Created (ONLY after stock exists)                    │  [PM / Store / Sales]
 │    └── Shop sample request (is_requested) → Delivered           │
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
 ┌─────────────────────────────────────────────────────────────────┐
 │ 4. Shop Order Request Submitted (auto-reserves matching stock)  │  [Salesman / Sales]
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
 ┌─────────────────────────────────────────────────────────────────┐
 │ 5. Admin Approves Request (or Reject/Cancel → releases stock)   │  [Gemora Admin / Super]
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
 ┌─────────────────────────────────────────────────────────────────┐
 │ 6. Production Stages (same workflow as Zevora Custom)           │  [Production]
 │    └── Surplus net extras stored in GemoraExtraCuttingStock     │
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
 ┌─────────────────────────────────────────────────────────────────┐
 │ 7. Ready for Delivery → Dispatch → Out for Delivery → Delivered │  [Delivery]
 │    └── Official Gemora Delivery Note generated                  │
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
 ┌─────────────────────────────────────────────────────────────────┐
 │ 8. Stage Payments & Cheques (PENDING until money_on_account)    │  [Accounts]
 │    └── Incoming (shops) & Outgoing (suppliers + supply dates)   │
 │    └── Notifications filtered: all | incoming | outgoing        │
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
 ┌─────────────────────────────────────────────────────────────────┐
 │ 9. Custom-Period Reports (payments, cost/income/profit, growth) │  [Admin / Accounts]
 └─────────────────────────────────────────────────────────────────┘
```

---

## 📡 API Endpoints Reference

### 1. System Root & Discovery

#### `GET /api/`
* **Summary**: Returns root system metadata, the two fixed isolated brands (`Zevora Custom` & `Gemora`), isolation policy, and absolute URI links to all Zevora Custom and Gemora endpoints.
* **Required User Type / Role**: `AllowAny` (No authentication required)

##### Example Request
```http
GET /api/ HTTP/1.1
Host: api.avenor.com
Accept: application/json
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "system": "Avenor Two-Brand Management System API",
  "company": "Avenor (Pvt) Ltd",
  "fixed_brands": [
    {"code": "ZEVORA_CUSTOM", "name": "Zevora Custom", "workflow": "Custom / Promotional Apparel"},
    {"code": "GEMORA", "name": "Gemora", "workflow": "Wholesale Clothing"}
  ],
  "isolation_policy": "Strict brand isolation for data, users, notifications, audit logs, and reports. Only Superusers access both brands.",
  "endpoints": {
    "authentication": {
      "obtain_token": "https://api.avenor.com/api/auth/token/",
      "refresh_token": "https://api.avenor.com/api/auth/token/refresh/",
      "current_user": "https://api.avenor.com/api/auth/me/",
      "staff_roles": "https://api.avenor.com/api/auth/roles/"
    },
    "website_integration": {
      "public_request_a_quote": "https://api.avenor.com/api/public/request-a-quote/"
    },
    "zevora_custom_modules": {
      "core": "https://api.avenor.com/api/core/",
      "customers": "https://api.avenor.com/api/customers/",
      "catalog": "https://api.avenor.com/api/catalog/",
      "inventory": "https://api.avenor.com/api/inventory/",
      "quotations": "https://api.avenor.com/api/quotations/",
      "orders": "https://api.avenor.com/api/orders/",
      "artworks": "https://api.avenor.com/api/artworks/",
      "production": "https://api.avenor.com/api/production/",
      "delivery": "https://api.avenor.com/api/delivery/",
      "billing": "https://api.avenor.com/api/billing/",
      "analytics": "https://api.avenor.com/api/analytics/",
      "manufacturing_cost_reports": "https://api.avenor.com/api/reports/manufacturing-cost/",
      "finished_orders_reports": "https://api.avenor.com/api/reports/finished-orders/",
      "resource_expenses_reports": "https://api.avenor.com/api/reports/resources-expense/"
    },
    "gemora_wholesale_modules": {
      "root": "https://api.avenor.com/api/gemora/",
      "shops": "https://api.avenor.com/api/gemora/shops/",
      "products": "https://api.avenor.com/api/gemora/products/",
      "variants": "https://api.avenor.com/api/gemora/variants/",
      "stocks": "https://api.avenor.com/api/gemora/stocks/",
      "extra_cuttings": "https://api.avenor.com/api/gemora/extra-cuttings/",
      "samples": "https://api.avenor.com/api/gemora/samples/",
      "sample_requests": "https://api.avenor.com/api/gemora/sample-requests/",
      "suppliers": "https://api.avenor.com/api/gemora/suppliers/",
      "resources": "https://api.avenor.com/api/gemora/resources/",
      "resource_supplies": "https://api.avenor.com/api/gemora/resource-supplies/",
      "order_requests": "https://api.avenor.com/api/gemora/order-requests/",
      "production_jobs": "https://api.avenor.com/api/gemora/production-jobs/",
      "production_stages": "https://api.avenor.com/api/gemora/production-stages/",
      "deliveries": "https://api.avenor.com/api/gemora/deliveries/",
      "payment_stages": "https://api.avenor.com/api/gemora/payment-stages/",
      "incoming_payments": "https://api.avenor.com/api/gemora/incoming-payments/",
      "supplier_payments": "https://api.avenor.com/api/gemora/supplier-payments/",
      "cheques": "https://api.avenor.com/api/gemora/cheques/",
      "costs": "https://api.avenor.com/api/gemora/costs/",
      "notifications": "https://api.avenor.com/api/gemora/notifications/",
      "alerts": "https://api.avenor.com/api/gemora/alerts/",
      "reports": {
        "dashboard": "https://api.avenor.com/api/gemora/reports/dashboard/",
        "payments": "https://api.avenor.com/api/gemora/reports/payments/",
        "cost_income_profit": "https://api.avenor.com/api/gemora/reports/cost-income-profit/",
        "growth": "https://api.avenor.com/api/gemora/reports/growth/",
        "stock_and_cutting": "https://api.avenor.com/api/gemora/reports/stock-and-cutting/",
        "suppliers_and_supplies": "https://api.avenor.com/api/gemora/reports/suppliers-and-supplies/",
        "production_and_delivery": "https://api.avenor.com/api/gemora/reports/production-and-delivery/"
      }
    }
  }
}
```

---

### 2. Authentication & JWT Tokens

#### `POST /api/auth/token/`
* **Summary**: Authenticate using staff username and password. Issues a JSON Web Token pair (`access` and `refresh`) along with user profile metadata and granted permissions array.
* **SRS Blueprint Topic**: SRS Section 16 (Staff Roles & Permissions)
* **Required User Type / Role**: `AllowAny` (Public)

##### Example Request
```http
POST /api/auth/token/ HTTP/1.1
Host: api.avenor.com
Content-Type: application/json
```
```json
{
  "username": "sales_lead",
  "password": "SalesSecurePassword2026!"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "refresh": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6MTc5MDU5NjQwMCwidXNlcl9pZCI6Mn0...",
  "access": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjoxNzkwNTEwMDAwLCJ1c2VyX2lkIjoyLCJyb2xlIjoiU0FMRVMifQ...",
  "user": {
    "id": 2,
    "username": "sales_lead",
    "email": "sales@avenor.com",
    "first_name": "Ruwan",
    "last_name": "Jayasinghe",
    "role": "SALES",
    "user_type": "SALES",
    "role_display": "Sales",
    "user_type_display": "Sales",
    "brand": 1,
    "brand_id": 1,
    "brand_code": "ZEVORA_CUSTOM",
    "brand_name": "Zevora Custom",
    "accessible_brands": ["ZEVORA_CUSTOM"],
    "department": "Corporate Sales",
    "phone": "+94 77 123 4567",
    "is_staff": false,
    "is_superuser": false,
    "permissions": [
      "manage_customers",
      "manage_inquiries",
      "manage_quotations",
      "manage_orders",
      "manage_artworks",
      "view_catalog",
      "view_inventory",
      "view_production_status",
      "view_delivery_status",
      "view_invoices",
      "view_sales_reports"
    ]
  }
}
```

---

#### `POST /api/auth/token/refresh/`
* **Summary**: Obtain a refreshed JWT access token using a valid, unexpired refresh token without requiring re-authentication.
* **SRS Blueprint Topic**: SRS Section 16 (Authentication Architecture)
* **Required User Type / Role**: `AllowAny` (Public)

##### Example Request
```http
POST /api/auth/token/refresh/ HTTP/1.1
Host: api.avenor.com
Content-Type: application/json
```
```json
{
  "refresh": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6MTc5MDU5NjQwMCwidXNlcl9pZCI6Mn0..."
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "access": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjoxNzkwNTEzNjAwLCJ1c2VyX2lkIjoyLCJyb2xlIjoiU0FMRVMifQ..."
}
```

---

#### `GET /api/auth/me/`
* **Summary**: Retrieve detailed identity, assigned user type, department info, and complete permissions summary of the currently authenticated staff user.
* **SRS Blueprint Topic**: SRS Section 16 (Staff Roles & Permissions)
* **Required User Type / Role**: Authenticated (`ADMIN`, `SALES`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY`)

##### Example Request
```http
GET /api/auth/me/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 2,
  "username": "sales_lead",
  "email": "sales@avenor.com",
  "first_name": "Ruwan",
  "last_name": "Jayasinghe",
  "role": "SALES",
  "user_type": "SALES",
  "role_display": "Sales",
  "user_type_display": "Sales",
  "brand": 1,
  "brand_code": "ZEVORA_CUSTOM",
  "brand_name": "Zevora Custom",
  "accessible_brands": ["ZEVORA_CUSTOM"],
  "is_superuser": false,
  "phone": "+94 77 123 4567",
  "department": "Corporate Sales",
  "is_active": true,
  "permissions": [
    "manage_customers",
    "manage_inquiries",
    "manage_quotations",
    "manage_orders",
    "manage_artworks",
    "view_catalog",
    "view_inventory",
    "view_production_status",
    "view_delivery_status",
    "view_invoices",
    "view_sales_reports"
  ],
  "permissions_summary": {
    "role": "SALES",
    "user_type": "SALES",
    "title": "Sales",
    "recommended_access": "Customers, inquiries, quotations and orders",
    "modules": [
      "customers",
      "inquiries",
      "quotations",
      "orders",
      "artworks",
      "catalog",
      "sales_reports"
    ],
    "permissions": [
      "manage_customers",
      "manage_inquiries",
      "manage_quotations",
      "manage_orders",
      "manage_artworks",
      "view_catalog",
      "view_inventory",
      "view_production_status",
      "view_delivery_status",
      "view_invoices",
      "view_sales_reports"
    ]
  },
  "date_joined": "2026-09-25T07:40:00Z"
}
```

---

#### `PATCH /api/auth/me/`
* **Summary**: Update current user profile fields (`first_name`, `last_name`, `phone`, `email`, etc.). Non-superusers are strictly blocked (`403 Forbidden`) from modifying `role`, `user_type`, `brand`, `brand_code`, or `is_superuser`.
* **Required User Type / Role**: Authenticated

---

#### `GET /api/auth/roles/` (or `/api/auth/user-types/`)
* **Summary**: Public reference endpoint listing the two fixed brands, brand-specific role lists, all 8 staff User Types / Roles (including Gemora-only `SALESMAN`), and workflow guidance.
* **Required User Type / Role**: `AllowAny` (Public)

##### Example Request
```http
GET /api/auth/roles/ HTTP/1.1
Host: api.avenor.com
Accept: application/json
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "section": "Staff Roles & Brand Isolation",
  "description": "Two fixed brands ('Zevora Custom' and 'Gemora'). Only Superusers can access both brands.",
  "brands": [
    {"code": "ZEVORA_CUSTOM", "name": "Zevora Custom"},
    {"code": "GEMORA", "name": "Gemora"}
  ],
  "zevora_custom_roles": ["ADMIN", "SALES", "PRODUCTION", "STORE_KEEPER", "ACCOUNTS", "DELIVERY", "PRODUCT_MANAGER"],
  "gemora_roles": ["ADMIN", "SALES", "SALESMAN", "PRODUCTION", "STORE_KEEPER", "ACCOUNTS", "DELIVERY", "PRODUCT_MANAGER"],
  "roles": [
    {
      "role": "ADMIN",
      "user_type": "ADMIN",
      "title": "Admin",
      "recommended_access": "Full system access and approvals",
      "modules": ["all"],
      "permissions": ["full_system_access", "manage_users", "..."]
    },
    {
      "role": "SALES",
      "user_type": "SALES",
      "title": "Sales",
      "recommended_access": "Customers, inquiries, quotations and orders",
      "modules": ["customers", "inquiries", "quotations", "orders", "artworks", "catalog", "sales_reports"],
      "permissions": ["manage_customers", "manage_inquiries", "..."]
    },
    {
      "role": "SALESMAN",
      "user_type": "SALESMAN",
      "title": "Salesman",
      "recommended_access": "Gemora wholesale salesman: view products, stock, and submit shop order requests",
      "modules": ["gemora_products", "gemora_stock", "gemora_requests"],
      "permissions": [
        "view_gemora_products",
        "view_gemora_stock",
        "view_gemora_shops",
        "create_gemora_order_request",
        "view_own_gemora_order_requests"
      ]
    },
    {
      "role": "PRODUCTION",
      "user_type": "PRODUCTION",
      "title": "Production",
      "recommended_access": "Production stages and quantities",
      "modules": ["production", "orders", "artworks", "catalog", "inventory"],
      "permissions": ["manage_production_jobs", "manage_production_stages", "..."]
    },
    {
      "role": "STORE_KEEPER",
      "user_type": "STORE_KEEPER",
      "title": "Store Keeper",
      "recommended_access": "Inventory and stock movements",
      "modules": ["inventory", "orders", "catalog"],
      "permissions": ["manage_inventory", "receive_stock", "..."]
    },
    {
      "role": "ACCOUNTS",
      "user_type": "ACCOUNTS",
      "title": "Accounts",
      "recommended_access": "Invoices, payments and financial reports",
      "modules": ["billing", "payments", "expenses", "profit_tracking", "customers", "orders"],
      "permissions": ["manage_invoices", "manage_payments", "..."]
    },
    {
      "role": "DELIVERY",
      "user_type": "DELIVERY",
      "title": "Delivery",
      "recommended_access": "Delivery status and tracking",
      "modules": ["delivery", "orders"],
      "permissions": ["manage_deliveries", "dispatch_deliveries", "..."]
    },
    {
      "role": "PRODUCT_MANAGER",
      "user_type": "PRODUCT_MANAGER",
      "title": "Product Manager",
      "recommended_access": "Full CRUD management for products and product specifications",
      "modules": ["catalog"],
      "permissions": ["manage_catalog", "manage_products", "manage_product_specifications", "view_catalog", "view_brands"]
    }
  ],
  "workflow_guidance": {
    "ADMIN": "Full system access and approvals within assigned brand only (Superuser accesses both)",
    "SALES": "Zevora Custom: customers/quotations/orders. Gemora: shops/orders/samples",
    "SALESMAN": "Gemora only: view products & stock, submit shop order requests (reserves stock)",
    "PRODUCTION": "Production stages and quantities",
    "STORE_KEEPER": "Inventory, stock movements, extra cuttings, and supplies",
    "ACCOUNTS": "Invoices/payments, cheques, supplier payments, costs, and financial reports",
    "DELIVERY": "Delivery status and tracking",
    "PRODUCT_MANAGER": "Full CRUD management for products, variants, and specifications"
  }
}
```

---

### 3. Core Module & User Administration

#### `GET /api/core/users/`
* **Summary**: List staff accounts with strict brand scoping. **Superusers** see all users across both brands; **Brand Admins** see strictly non-superuser users assigned to their own brand.
* **Required User Type / Role**: `ADMIN` (brand-scoped) or `Superuser` (all brands)
* **Query Parameters**:
  - `user_type` / `role`: Filter by role (`ADMIN`, `SALES`, `SALESMAN`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY`, `PRODUCT_MANAGER`)
  - `brand`: Filter by brand ID (`Superuser` only)
  - `brand_code` / `brand__code`: Filter by `ZEVORA_CUSTOM` or `GEMORA`
  - `department`: Filter by department string
  - `is_active`: Boolean (`true` or `false`)
  - `search`: Keyword search matching username, name, email, or phone

##### Example Request
```http
GET /api/core/users/?user_type=SALES&is_active=true HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 2,
    "username": "sales_lead",
    "email": "sales@avenor.com",
    "first_name": "Ruwan",
    "last_name": "Jayasinghe",
    "role": "SALES",
    "user_type": "SALES",
    "role_display": "Sales",
    "user_type_display": "Sales",
    "phone": "+94 77 123 4567",
    "department": "Corporate Sales",
    "is_active": true,
    "date_joined": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `POST /api/core/users/`
* **Summary**: Create a new staff account with designated user type and **mandatory brand assignment** (`brand` ID or `brand_code`: `ZEVORA_CUSTOM` or `GEMORA`). Brand Admins are automatically restricted to creating non-superuser users inside their own brand. `SALESMAN` role is allowed **only** for `GEMORA`.
* **Required User Type / Role**: `ADMIN` (brand-scoped) or `Superuser`

##### Example Request
```http
POST /api/core/users/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "username": "prod_supervisor",
  "password": "ProdPass2026!Secure",
  "email": "production@zevora.com",
  "first_name": "Sunil",
  "last_name": "Wickramasinghe",
  "user_type": "PRODUCTION",
  "brand_code": "ZEVORA_CUSTOM",
  "department": "Factory Floor Line 1",
  "phone": "+94 71 444 7890"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 7,
  "username": "prod_supervisor",
  "email": "production@avenor.com",
  "first_name": "Sunil",
  "last_name": "Wickramasinghe",
  "role": "PRODUCTION",
  "user_type": "PRODUCTION",
  "role_display": "Production",
  "user_type_display": "Production",
  "phone": "+94 71 444 7890",
  "department": "Factory Floor Line 1",
  "is_active": true,
  "permissions": [
    "manage_production",
    "view_approved_artworks",
    "view_orders",
    "view_inventory"
  ],
  "date_joined": "2026-09-27T10:15:00Z"
}
```

---

#### `GET /api/core/users/{id}/`
* **Summary**: Retrieve detailed account properties, granted permissions, and department profile for a specific staff member.
* **SRS Blueprint Topic**: SRS Section 16 (Staff Administration)
* **Required User Type / Role**: `ADMIN`

##### Example Request
```http
GET /api/core/users/7/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 7,
  "username": "prod_supervisor",
  "email": "production@avenor.com",
  "first_name": "Sunil",
  "last_name": "Wickramasinghe",
  "role": "PRODUCTION",
  "user_type": "PRODUCTION",
  "role_display": "Production",
  "user_type_display": "Production",
  "phone": "+94 71 444 7890",
  "department": "Factory Floor Line 1",
  "is_active": true,
  "permissions": [
    "manage_production",
    "view_approved_artworks",
    "view_orders",
    "view_inventory"
  ],
  "date_joined": "2026-09-27T10:15:00Z"
}
```

---

#### `PATCH /api/core/users/{id}/`
* **Summary**: Update staff user attributes such as phone, department, role, or active status.
* **SRS Blueprint Topic**: SRS Section 16 (Staff Administration)
* **Required User Type / Role**: `ADMIN`

##### Example Request
```http
PATCH /api/core/users/7/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "department": "Factory Floor Line 2 (Screen Printing)",
  "phone": "+94 71 444 9999"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 7,
  "username": "prod_supervisor",
  "email": "production@avenor.com",
  "first_name": "Sunil",
  "last_name": "Wickramasinghe",
  "role": "PRODUCTION",
  "user_type": "PRODUCTION",
  "role_display": "Production",
  "user_type_display": "Production",
  "phone": "+94 71 444 9999",
  "department": "Factory Floor Line 2 (Screen Printing)",
  "is_active": true,
  "permissions": [
    "manage_production",
    "view_approved_artworks",
    "view_orders",
    "view_inventory"
  ],
  "date_joined": "2026-09-27T10:15:00Z"
}
```

---

#### `DELETE /api/core/users/{id}/`
* **Summary**: Remove a staff account.
* **SRS Blueprint Topic**: SRS Section 16 (Staff Administration)
* **Required User Type / Role**: `ADMIN`

##### Example Request
```http
DELETE /api/core/users/7/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```

##### Example Response
```http
HTTP/1.1 204 No Content
```

---

#### `GET /api/core/users/profile/`
* **Summary**: Current staff member views their own profile information and assigned role.
* **SRS Blueprint Topic**: SRS Section 16 (Staff Profile)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
GET /api/core/users/profile/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 2,
  "username": "sales_lead",
  "email": "sales@avenor.com",
  "first_name": "Ruwan",
  "last_name": "Jayasinghe",
  "role": "SALES",
  "user_type": "SALES",
  "role_display": "Sales",
  "user_type_display": "Sales",
  "brand": 1,
  "brand_code": "ZEVORA_CUSTOM",
  "brand_name": "Zevora Custom",
  "accessible_brands": ["ZEVORA_CUSTOM"],
  "is_superuser": false,
  "phone": "+94 77 123 4567",
  "department": "Corporate Sales",
  "is_active": true,
  "permissions": [
    "manage_customers",
    "manage_inquiries",
    "manage_quotations",
    "manage_orders",
    "manage_artworks",
    "view_catalog",
    "view_inventory",
    "view_production_status",
    "view_delivery_status",
    "view_invoices",
    "view_sales_reports"
  ],
  "date_joined": "2026-09-25T07:40:00Z"
}
```

---

#### `PATCH /api/core/users/profile/`
* **Summary**: Current staff member updates their own personal details (first name, last name, phone). Role elevation is strictly blocked.
* **SRS Blueprint Topic**: SRS Section 16 (Staff Self-Service)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
PATCH /api/core/users/profile/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "phone": "+94 77 999 1122"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 2,
  "username": "sales_lead",
  "email": "sales@avenor.com",
  "first_name": "Ruwan",
  "last_name": "Jayasinghe",
  "role": "SALES",
  "user_type": "SALES",
  "phone": "+94 77 999 1122",
  "department": "Corporate Sales",
  "is_active": true
}
```

---

#### `GET /api/core/brands/`
* **Summary**: **Strictly read-only** fixed two-brand endpoint (`POST`/`PUT`/`PATCH`/`DELETE` return `405 Method Not Allowed`). Superusers see both **`Zevora Custom`** (`ZEVORA_CUSTOM`) and **`Gemora`** (`GEMORA`); non-superuser users see **only their assigned brand**.
* **Required User Type / Role**: Authenticated staff (Read-only)

##### Example Request
```http
GET /api/core/brands/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <superuser_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 2,
    "company_name": "Avenor (Pvt) Ltd",
    "name": "Gemora",
    "code": "GEMORA",
    "positioning": "Wholesale Clothing Brand",
    "description": "Isolated wholesale clothing workflow (shops, style/variant barcodes, stock & extra cutting, samples, suppliers, stage & cheque payments, notifications, reports).",
    "is_active": true,
    "created_at": "2027-01-01T00:00:00Z",
    "updated_at": "2027-01-01T00:00:00Z"
  },
  {
    "id": 1,
    "company_name": "Avenor (Pvt) Ltd",
    "name": "Zevora Custom",
    "code": "ZEVORA_CUSTOM",
    "positioning": "Custom & Promotional Apparel Manufacturing",
    "description": "Custom order-based apparel workflow (customers, inquiries, quotations, artworks, orders, production, delivery, billing).",
    "is_active": true,
    "created_at": "2027-01-01T00:00:00Z",
    "updated_at": "2027-01-01T00:00:00Z"
  }
]
```

---

#### `GET /api/core/brands/{id}/`
* **Summary**: Retrieve fixed brand profile for an accessible brand ID.
* **Required User Type / Role**: Authenticated staff (own brand only, or both for Superuser)

##### Example Request
```http
GET /api/core/brands/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "company_name": "Avenor (Pvt) Ltd",
  "name": "Zevora Custom",
  "code": "ZEVORA_CUSTOM",
  "positioning": "Custom & Promotional Apparel Manufacturing",
  "description": "Custom order-based apparel workflow (customers, inquiries, quotations, artworks, orders, production, delivery, billing).",
  "is_active": true,
  "created_at": "2027-01-01T00:00:00Z",
  "updated_at": "2027-01-01T00:00:00Z"
}
```

---

#### `GET /api/core/audit-logs/`
* **Summary**: Inspect immutable audit trail recording critical mutations (Who / What / When / Old Value / New Value / Order ID / `brand_code` / `brand_name` / IP Address). **Strictly brand-scoped**: Zevora Admin sees only `ZEVORA_CUSTOM` logs, Gemora Admin sees only `GEMORA` logs, and Superusers see both.
* **Required User Type / Role**: `ADMIN` (brand-scoped) or `Superuser` (all brands)
* **Query Parameters**:
  - `order_id`: Filter events associated with Order ID / Gemora Request Number
  - `action`: Filter by audit action code (e.g. `ORDER_STATUS_TRANSITION`, `APPROVE_GEMORA_ORDER_REQUEST`)
  - `brand_code`: Filter by `ZEVORA_CUSTOM` or `GEMORA`
  - `brand_name`: Filter by `Zevora Custom` or `Gemora`
  - `user`: Filter by user ID

##### Example Request
```http
GET /api/core/audit-logs/?order_id=ORD-2026-000125&action=ORDER_STATUS_TRANSITION HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 18,
    "user": 2,
    "user_name": "sales_lead",
    "user_role": "SALES",
    "action": "ORDER_STATUS_TRANSITION",
    "model_name": "Order",
    "object_id": "1",
    "object_repr": "ORD-2026-000125",
    "order_id": "ORD-2026-000125",
    "brand_code": "ZEVORA_CUSTOM",
    "brand_name": "Zevora Custom",
    "field_name": "status",
    "old_value": "ORDER_CONFIRMED",
    "new_value": "PRODUCTION",
    "details": {
      "notes": "Artwork signed off and locked; released to factory floor."
    },
    "ip_address": "127.0.0.1",
    "timestamp": "2026-09-25T08:15:22Z"
  }
]
```

---

#### `GET /api/core/notifications/`
* **Summary**: Retrieve **Zevora Custom** operational notifications and alerts (`IsZevoraCustomUser` enforced). **Gemora** non-superuser users receive `403 Forbidden` here and must use [`GET /api/gemora/notifications/`](#23-gemora-notifications--live-alerts-filtering).
* **Required User Type / Role**: Authenticated **Zevora Custom** staff or Superuser (`ADMIN` sees all Zevora notifications; other roles see notifications targeted to their department)
* **Query Parameters**:
  - `is_read`: Boolean (`false` for unread only)
  - `severity`: Alert severity (`INFO`, `WARNING`, `CRITICAL`)
  - `order_id`: Filter alerts by associated Order ID

##### Example Request
```http
GET /api/core/notifications/?is_read=false HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 4,
    "title": "Delivery Date Approaching: ORD-2026-000125",
    "message": "Order ORD-2026-000125 expected delivery is tomorrow. Currently in Production.",
    "alert_type": "DELIVERY_APPROACHING",
    "severity": "WARNING",
    "order_id": "ORD-2026-000125",
    "target_role": "DELIVERY",
    "is_read": false,
    "read_by": null,
    "read_at": null,
    "created_at": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `POST /api/core/notifications/{id}/mark_as_read/`
* **Summary**: Mark a specific notification as read by the current user.
* **SRS Blueprint Topic**: SRS Section 18 (Notification Acknowledgment)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
POST /api/core/notifications/4/mark_as_read/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Notification marked as read"
}
```

---

#### `POST /api/core/notifications/mark_all_read/`
* **Summary**: Mark all active unread notifications visible to the authenticated user as read in bulk.
* **SRS Blueprint Topic**: SRS Section 18 (Notification Clearing)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
POST /api/core/notifications/mark_all_read/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "All notifications marked as read"
}
```

---

### 4. Public Website Integration

> **Zevora Custom Isolation Note**: All endpoints in Sections 4–15 belong strictly to **`Zevora Custom`** (`ZEVORA_CUSTOM`). Authenticated endpoints enforce `IsZevoraCustomUser` (Gemora non-superusers receive `403 Forbidden`). On create payloads (`Product`, `Inquiry`, `PublicQuoteRequest`, `Quotation`, `Order`), `brand` is optional and defaults to `Zevora Custom`; supplying `Gemora`'s brand ID is rejected with `400 Bad Request`. Zevora Custom dashboards and reports exclude `Gemora` completely.

#### `POST /api/public/request-a-quote/`
* **Summary**: External public endpoint accepting prospective customer inquiries from website forms. Automatically creates a `NEW` CRM inquiry assigned to the designated brand.
* **SRS Blueprint Topic**: SRS Section 21 (Website Integration & Contact/Quote Form)
* **Required User Type / Role**: `AllowAny` (No authentication required)
* **Business Rules**: `brand` ID must point to a valid active Brand (1 = Premium Brand, 2 = Standard Brand). Quantity must be $\ge 1$.

##### Example Request
```http
POST /api/public/request-a-quote/ HTTP/1.1
Host: api.avenor.com
Content-Type: application/json
```
```json
{
  "brand": 1,
  "name": "Shenal Fernando",
  "company_name": "Ceylon Digital Media (Pvt) Ltd",
  "email": "shenal@ceylondigital.com",
  "phone": "+94 76 555 1234",
  "whatsapp": "+94 76 555 1234",
  "product_name": "Premium T-Shirt 220 GSM",
  "quantity": 500,
  "fabric_gsm": "220 GSM",
  "printing_method": "3-Color Front Screen Print",
  "requirements": "Need 500 black heavyweight t-shirts for annual tech summit offsite."
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "message": "Quote request received successfully. Our team will contact you shortly.",
  "inquiry_id": 3,
  "brand": "Premium Brand"
}
```

---


### 5. Customer Management & CRM

#### `GET /api/customers/customers/`
* **Summary**: List corporate and individual clients with real-time computed financial metrics: `total_purchases`, `total_paid`, and `outstanding_balance`.
* **SRS Blueprint Topic**: SRS Section 6 (Customer Management) & Section 16 (Sales/Admin write; Accounts/Delivery/Production read)
* **Required User Type / Role**: `SALES`, `ADMIN` (Full CRUD); `ACCOUNTS`, `DELIVERY`, `PRODUCTION` (Read-only)
* **Query Parameters**:
  - `customer_type`: Filter by client classification (`CORPORATE`, `RETAIL`, `EVENT_ORGANIZER`, `GOVERNMENT`)
  - `company_name`: Filter by exact company name
  - `search`: Keyword search across company name, contact person, phone, email, and tax ID

##### Example Request
```http
GET /api/customers/customers/?customer_type=CORPORATE&search=Apex HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "company_name": "Apex Global Technologies (Pvt) Ltd",
    "contact_person": "Kasun Perera",
    "phone": "+94 77 987 6543",
    "whatsapp": "+94 77 987 6543",
    "email": "procurement@apextech.com",
    "customer_type": "CORPORATE",
    "billing_address": "Level 12, World Trade Center, Colombo 01",
    "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
    "tax_number": "VAT-10023498-7000",
    "general_notes": "Annual corporate apparel client.",
    "total_purchases": "750000.00",
    "total_paid": "375000.00",
    "outstanding_balance": "375000.00",
    "total_orders_count": 1,
    "is_deleted": false,
    "created_at": "2026-09-25T07:40:00Z",
    "updated_at": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `POST /api/customers/customers/`
* **Summary**: Register a new client profile in the CRM database. Only customer name (`contact_person` or `name`) is required; all other fields are optional. Logs an audit record and initialises purchase and balance accumulators to zero.
* **SRS Blueprint Topic**: SRS Section 6 (Customer Profile Creation)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/customers/customers/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "company_name": "Venture Builders Ltd",
  "contact_person": "Malik De Silva",
  "phone": "+94 71 888 4321",
  "whatsapp": "+94 71 888 4321",
  "email": "malik@venturebuilders.io",
  "customer_type": "CORPORATE",
  "billing_address": "88 Union Place, Colombo 02",
  "delivery_address": "88 Union Place, Colombo 02",
  "tax_number": "VAT-44910283-7000",
  "general_notes": "Prefers Premium Brand heavyweight cotton for all company merchandise."
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 2,
  "company_name": "Venture Builders Ltd",
  "contact_person": "Malik De Silva",
  "phone": "+94 71 888 4321",
  "whatsapp": "+94 71 888 4321",
  "email": "malik@venturebuilders.io",
  "customer_type": "CORPORATE",
  "billing_address": "88 Union Place, Colombo 02",
  "delivery_address": "88 Union Place, Colombo 02",
  "tax_number": "VAT-44910283-7000",
  "general_notes": "Prefers Premium Brand heavyweight cotton for all company merchandise.",
  "total_purchases": "0.00",
  "total_paid": "0.00",
  "outstanding_balance": "0.00",
  "total_orders_count": 0,
  "is_deleted": false,
  "created_at": "2026-09-27T10:30:00Z",
  "updated_at": "2026-09-27T10:30:00Z"
}
```

---

#### `GET /api/customers/customers/{id}/`
* **Summary**: Retrieve detailed customer profile including nested interaction history notes and uploaded account documents.
* **SRS Blueprint Topic**: SRS Section 6 (Customer Master View)
* **Required User Type / Role**: `SALES`, `ADMIN`, `ACCOUNTS`, `DELIVERY`, `PRODUCTION`

##### Example Request
```http
GET /api/customers/customers/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "company_name": "Apex Global Technologies (Pvt) Ltd",
  "contact_person": "Kasun Perera",
  "phone": "+94 77 987 6543",
  "whatsapp": "+94 77 987 6543",
  "email": "procurement@apextech.com",
  "customer_type": "CORPORATE",
  "billing_address": "Level 12, World Trade Center, Colombo 01",
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "tax_number": "VAT-10023498-7000",
  "general_notes": "Annual corporate apparel client.",
  "total_purchases": "750000.00",
  "total_paid": "375000.00",
  "outstanding_balance": "375000.00",
  "total_orders_count": 1,
  "is_deleted": false,
  "notes": [
    {
      "id": 1,
      "customer": 1,
      "user": 2,
      "user_name": "sales_lead",
      "note": "Client requests deliveries strictly on weekday mornings.",
      "created_at": "2026-09-25T07:45:00Z"
    }
  ],
  "documents": []
}
```

---

#### `PATCH /api/customers/customers/{id}/`
* **Summary**: Partial update of customer details (addresses, contact person, phone number).
* **SRS Blueprint Topic**: SRS Section 6 (Customer Updating)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
PATCH /api/customers/customers/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "delivery_address": "Apex Tech Campus, 100 Sri Jayawardenepura Kotte"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "company_name": "Apex Global Technologies (Pvt) Ltd",
  "contact_person": "Kasun Perera",
  "phone": "+94 77 987 6543",
  "whatsapp": "+94 77 987 6543",
  "email": "procurement@apextech.com",
  "customer_type": "CORPORATE",
  "billing_address": "Level 12, World Trade Center, Colombo 01",
  "delivery_address": "Apex Tech Campus, 100 Sri Jayawardenepura Kotte",
  "tax_number": "VAT-10023498-7000",
  "total_purchases": "750000.00",
  "total_paid": "375000.00",
  "outstanding_balance": "375000.00",
  "total_orders_count": 1,
  "is_deleted": false,
  "updated_at": "2026-09-27T10:35:00Z"
}
```

---

#### `DELETE /api/customers/customers/{id}/`
* **Summary**: Soft-delete a customer record. Marks `is_deleted = true` to preserve historical integrity in accordance with SRS Section 17.
* **SRS Blueprint Topic**: SRS Section 17 (Soft Delete & Data Protection)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
DELETE /api/customers/customers/2/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 204 No Content
```

---

#### `POST /api/customers/customers/{id}/add-note/`
* **Summary**: Log a dated sales or CRM interaction note to the customer's chronological record.
* **SRS Blueprint Topic**: SRS Section 6 (Customer Interaction Notes)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/customers/customers/1/add-note/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "note": "Spoke with procurement officer; expecting another 1000 polo order next month for regional office."
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 2,
  "customer": 1,
  "user": 2,
  "user_name": "sales_lead",
  "note": "Spoke with procurement officer; expecting another 1000 polo order next month for regional office.",
  "created_at": "2026-09-27T10:40:00Z"
}
```

---

#### `POST /api/customers/customers/{id}/upload-document/`
* **Summary**: Attach business documents (e.g. VAT certificate, signed credit agreement) to customer profile.
* **SRS Blueprint Topic**: SRS Section 6 & Section 19 (Document Management)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/customers/customers/1/upload-document/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: multipart/form-data; boundary=----WebKitFormBoundaryCustomerDoc
```
```multipart
------WebKitFormBoundaryCustomerDoc
Content-Disposition: form-data; name="document_type"

CREDIT_AGREEMENT
------WebKitFormBoundaryCustomerDoc
Content-Disposition: form-data; name="title"

Signed 30-Day Credit Agreement 2026
------WebKitFormBoundaryCustomerDoc
Content-Disposition: form-data; name="file"; filename="credit_agreement_apex.pdf"
Content-Type: application/pdf

<binary_data>
------WebKitFormBoundaryCustomerDoc--
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 1,
  "customer": 1,
  "document_type": "CREDIT_AGREEMENT",
  "document_type_display": "Credit Agreement",
  "title": "Signed 30-Day Credit Agreement 2026",
  "file": "/media/customer_documents/credit_agreement_apex.pdf",
  "uploaded_by": 2,
  "uploaded_by_name": "sales_lead",
  "created_at": "2026-09-27T10:45:00Z"
}
```

---

#### `GET /api/customers/customers/{id}/orders/`
* **Summary**: Retrieve list of all orders associated with this customer across both brands.
* **SRS Blueprint Topic**: SRS Section 6 & 8
* **Required User Type / Role**: `SALES`, `ADMIN`, `ACCOUNTS`

##### Example Request
```http
GET /api/customers/customers/1/orders/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "order_id": "ORD-2026-000125",
    "brand": 1,
    "brand_name": "Premium Brand",
    "status": "PRODUCTION",
    "total_amount": "750000.00",
    "paid_amount": "375000.00",
    "balance_amount": "375000.00",
    "created_at": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `GET /api/customers/customers/{id}/payments/`
* **Summary**: Retrieve complete payment history (both deposits and balance settlements) recorded for this customer.
* **SRS Blueprint Topic**: SRS Section 6 & 14
* **Required User Type / Role**: `SALES`, `ADMIN`, `ACCOUNTS`

##### Example Request
```http
GET /api/customers/customers/1/payments/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "payment_id": "PAY-2026-000001",
    "order": 1,
    "order_code": "ORD-2026-000125",
    "amount": "375000.00",
    "payment_type": "DEPOSIT",
    "payment_method": "BANK_TRANSFER",
    "payment_date": "2026-09-25"
  }
]
```

---

#### `GET /api/customers/inquiries/`
* **Summary**: List incoming customer quote requests and website leads. Filterable by status and brand.
* **SRS Blueprint Topic**: SRS Section 21 (CRM Leads Management)
* **Required User Type / Role**: `SALES`, `ADMIN`
* **Query Parameters**:
  - `status`: Filter by lead status (`NEW`, `CONTACTED`, `QUOTATION_SENT`, `CONVERTED`, `LOST`)
  - `brand`: Filter by Brand ID (`1` = Premium, `2` = Standard)
  - `assigned_sales`: Filter by assigned staff User ID

##### Example Request
```http
GET /api/customers/inquiries/?status=NEW&brand=1 HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 3,
    "brand": 1,
    "brand_name": "Premium Brand",
    "customer": null,
    "name": "Shenal Fernando",
    "company_name": "Ceylon Digital Media (Pvt) Ltd",
    "email": "shenal@ceylondigital.com",
    "phone": "+94 76 555 1234",
    "whatsapp": "+94 76 555 1234",
    "product_name": "Premium T-Shirt 220 GSM",
    "quantity": 500,
    "fabric_gsm": "220 GSM",
    "printing_method": "3-Color Front Screen Print",
    "requirements": "Need 500 black heavyweight t-shirts for annual tech summit offsite.",
    "status": "NEW",
    "source": "WEBSITE",
    "assigned_sales": null,
    "created_at": "2026-09-27T10:15:00Z"
  }
]
```

---

#### `POST /api/customers/inquiries/{id}/convert-to-customer/`
* **Summary**: Automatically convert an incoming inquiry lead into a registered customer profile, populating name, company, contact, and requirements without re-entry.
* **SRS Blueprint Topic**: SRS Section 21 & Section 7 (Lead Conversion Workflow)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/customers/inquiries/3/convert-to-customer/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 3,
  "company_name": "Ceylon Digital Media (Pvt) Ltd",
  "contact_person": "Shenal Fernando",
  "phone": "+94 76 555 1234",
  "whatsapp": "+94 76 555 1234",
  "email": "shenal@ceylondigital.com",
  "customer_type": "CORPORATE",
  "billing_address": "Provided via Web Inquiry",
  "delivery_address": "",
  "tax_number": "",
  "general_notes": "Converted from Inquiry #3. Requirements: Need 500 black heavyweight t-shirts for annual tech summit offsite.",
  "total_purchases": "0.00",
  "total_paid": "0.00",
  "outstanding_balance": "0.00",
  "total_orders_count": 0,
  "is_deleted": false,
  "created_at": "2026-09-27T10:50:00Z",
  "updated_at": "2026-09-27T10:50:00Z"
}
```

---

### 6. Product Catalog & Brand Control

> **Note**: Zevora Custom catalog products belong strictly to **`Zevora Custom`**. `brand` is optional on creation and auto-defaults to `Zevora Custom`. Attempting to assign `Gemora` returns `400 Bad Request`. For Gemora wholesale products (style numbers, variants, barcodes), see [Section 17](#17-gemora-products-style-numbers-variants--barcodes).

#### `GET /api/catalog/products/`
* **Summary**: List products partitioned strictly by Brand. Prevents cross-brand apparel mixing.
* **SRS Blueprint Topic**: SRS Section 4 (Product Catalog & Brand Partitioning)
* **Required User Type / Role**: Authenticated staff (Read-only for all; Write for `ADMIN`)
* **Query Parameters**:
  - `brand`: Filter by Brand ID (`1` = Premium Brand, `2` = Standard Brand)
  - `product_type`: Filter by garment style (`TSHIRT`, `POLO`, `HOODIE`, `CAP`, `TOTE_BAG`)
  - `is_active`: Boolean (`true` or `false`)

##### Example Request
```http
GET /api/catalog/products/?brand=1&product_type=TSHIRT HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "brand": 1,
    "brand_name": "Premium Brand",
    "name": "Premium T-Shirt – 220 GSM",
    "code": "PREM-TSHIRT-220",
    "product_type": "TSHIRT",
    "default_gsm": "220 GSM",
    "fabric_composition": "100% Combed Compact Cotton",
    "base_price": "1500.00",
    "description": "Heavyweight 220 GSM pre-shrunk cotton t-shirt with ribbed collar.",
    "is_active": true,
    "created_at": "2026-09-25T07:40:00Z",
    "updated_at": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `POST /api/catalog/products/`
* **Summary**: Create a new garment product line strictly associated with a Brand.
* **SRS Blueprint Topic**: SRS Section 4 (Product Specifications & Brand Assignment)
* **Required User Type / Role**: `ADMIN`

##### Example Request
```http
POST /api/catalog/products/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "brand": 1,
  "name": "Premium Heavyweight Hoodie",
  "code": "PREM-HOODIE-320",
  "product_type": "HOODIE",
  "default_gsm": "320 GSM",
  "fabric_composition": "100% Cotton Brushed Fleece",
  "base_price": "3800.00",
  "description": "Double lined hood with kangaroo pocket and custom drawstring.",
  "is_active": true
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 4,
  "brand": 1,
  "brand_name": "Premium Brand",
  "name": "Premium Heavyweight Hoodie",
  "code": "PREM-HOODIE-320",
  "product_type": "HOODIE",
  "default_gsm": "320 GSM",
  "fabric_composition": "100% Cotton Brushed Fleece",
  "base_price": "3800.00",
  "description": "Double lined hood with kangaroo pocket and custom drawstring.",
  "is_active": true,
  "created_at": "2026-09-27T11:00:00Z",
  "updated_at": "2026-09-27T11:00:00Z",
  "specifications": []
}
```

---

#### `GET /api/catalog/products/{id}/`
* **Summary**: Retrieve complete product details along with all associated variant SKU specifications (Size, Colour, GSM, SKU code).
* **SRS Blueprint Topic**: SRS Section 4 (Product Detail & SKU Specifications)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
GET /api/catalog/products/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "brand": 1,
  "brand_name": "Premium Brand",
  "name": "Premium T-Shirt – 220 GSM",
  "code": "PREM-TSHIRT-220",
  "product_type": "TSHIRT",
  "default_gsm": "220 GSM",
  "fabric_composition": "100% Combed Compact Cotton",
  "base_price": "1500.00",
  "description": "Heavyweight 220 GSM pre-shrunk cotton t-shirt with ribbed collar.",
  "is_active": true,
  "specifications": [
    {
      "id": 1,
      "product": 1,
      "size": "L",
      "colour": "Black",
      "gsm": "220 GSM",
      "additional_price": "0.00",
      "sku": "PREM-TSHIRT-220-BLA-L"
    },
    {
      "id": 2,
      "product": 1,
      "size": "XL",
      "colour": "White",
      "gsm": "220 GSM",
      "additional_price": "0.00",
      "sku": "PREM-TSHIRT-220-WHI-XL"
    }
  ]
}
```

---

#### `POST /api/catalog/products/{id}/specifications/`
* **Summary**: Add a size/colour variant SKU specification to a product. SKU code is automatically generated.
* **Supported Sizes**: `XXS`, `XS`, `S`, `M`, `L`, `XL`, `2XL`, `3XL`, `4XL`, `5XL`, `6XL`, `7XL`. Full standard garment size support up to 7XL.
* **SRS Blueprint Topic**: SRS Section 4 (Variant SKU Generation)
* **Required User Type / Role**: `ADMIN`

##### Example Request
```http
POST /api/catalog/products/1/specifications/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "size": "M",
  "colour": "Navy Blue",
  "gsm": "220 GSM",
  "additional_price": "0.00"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 3,
  "product": 1,
  "size": "M",
  "colour": "Navy Blue",
  "gsm": "220 GSM",
  "additional_price": "0.00",
  "sku": "PREM-TSHIRT-220-NAV-M"
}
```

---

#### `GET /api/catalog/specifications/`
* **Summary**: List all variant SKU specifications across all products.
* **SRS Blueprint Topic**: SRS Section 4
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
GET /api/catalog/specifications/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "product": 1,
    "size": "L",
    "colour": "Black",
    "gsm": "220 GSM",
    "additional_price": "0.00",
    "sku": "PREM-TSHIRT-220-BLA-L"
  }
]
```

---

### 7. Inventory, Blank Garments, Raw Material Resources & WIP Management

#### `GET /api/inventory/inventory-items/`
* **Summary**: List plain blank garments held in warehouse with physical on hand, reserved, and available counts.
* **SRS Blueprint Topic**: SRS Section 11 (Inventory Management) & Section 16 (Store Keeper/Admin manage; Sales/Production view)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN` (Full CRUD); `SALES`, `PRODUCTION` (Read-only)
* **Query Parameters**:
  - `brand`: Filter by Brand ID (`1` = Premium Brand, `2` = Standard Brand)
  - `colour`: Filter by garment colour (e.g. `Black`, `White`, `Navy Blue`)
  - `size`: Filter by size (e.g. `XXS`, `XS`, `S`, `M`, `L`, `XL`, `2XL`, `3XL`, `4XL`, `5XL`, `6XL`, `7XL`)

##### Example Request
```http
GET /api/inventory/inventory-items/?brand=1&colour=Black HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "product": 1,
    "product_name": "Premium T-Shirt – 220 GSM",
    "brand": 1,
    "brand_id": 1,
    "brand_name": "Premium Brand",
    "sku": "PREM-TSHIRT-220-BLA-L",
    "colour": "Black",
    "size": "L",
    "fabric_gsm": "220 GSM",
    "quantity_on_hand": 850,
    "reserved_quantity": 500,
    "available_quantity": 350,
    "reorder_level": 100,
    "is_low_stock": false,
    "unit_cost": "650.00",
    "created_at": "2026-09-25T07:40:00Z",
    "updated_at": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `GET /api/inventory/inventory-items/low-stock/`
* **Summary**: Return inventory blanks where `quantity_on_hand <= reorder_level` triggering automated restocking warnings.
* **SRS Blueprint Topic**: SRS Section 11 & Section 18 (Low Stock Alert Criteria)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`, `SALES`, `PRODUCTION`

##### Example Request
```http
GET /api/inventory/inventory-items/low-stock/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 9,
    "product": 1,
    "product_name": "Premium T-Shirt – 220 GSM",
    "brand": 1,
    "brand_name": "Premium Brand",
    "sku": "PREM-TSHIRT-220-NAV-XL",
    "colour": "Navy Blue",
    "size": "XL",
    "quantity_on_hand": 35,
    "reserved_quantity": 0,
    "available_quantity": 35,
    "reorder_level": 100,
    "is_low_stock": true,
    "unit_cost": "650.00"
  }
]
```

---

#### `POST /api/inventory/inventory-items/{id}/receive-stock/`
* **Summary**: Record inward warehouse receipt of plain blank garments from fabric mill or supplier. Automatically increases physical count, updates unit cost, logs a `StockMovement` entry, and writes to `AuditLog`.
* **SRS Blueprint Topic**: SRS Section 11 (Stock Inward / Receiving)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`

##### Example Request
```http
POST /api/inventory/inventory-items/1/receive-stock/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "quantity": 500,
  "unit_cost": "640.00",
  "reference": "PO-TEX-4481",
  "notes": "Batch #109 combed cotton blanks received from knitting mill in good condition."
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "product": 1,
  "product_name": "Premium T-Shirt – 220 GSM",
  "brand": 1,
  "sku": "PREM-TSHIRT-220-BLA-L",
  "colour": "Black",
  "size": "L",
  "quantity_on_hand": 1350,
  "reserved_quantity": 500,
  "available_quantity": 850,
  "reorder_level": 100,
  "is_low_stock": false,
  "unit_cost": "640.00"
}
```

---

#### `POST /api/inventory/inventory-items/{id}/report-damaged/`
* **Summary**: Report damaged blanks and deduct them immediately from warehouse on-hand stock. Records damaged record with reason, logs negative stock movement, and writes audit event.
* **SRS Blueprint Topic**: SRS Section 11 & Section 20 (Damaged Stock Auditing)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`

##### Example Request
```http
POST /api/inventory/inventory-items/1/report-damaged/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "quantity": 8,
  "reason": "Water moisture stain during transport unloading",
  "order_id": "ORD-2026-000125"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 2,
  "inventory_item": 1,
  "inventory_sku": "PREM-TSHIRT-220-BLA-L",
  "brand": 1,
  "brand_name": "Premium Brand",
  "quantity": 8,
  "reason": "Water moisture stain during transport unloading",
  "order": 1,
  "logged_by": 4,
  "logged_by_name": "store_keeper",
  "created_at": "2026-09-27T11:15:00Z"
}
```

---

#### `GET /api/inventory/reservations/`
* **Summary**: View stock reservations automatically generated for confirmed orders. Shows held quantities and reservation statuses (`RESERVED`, `ISSUED`, `RELEASED`).
* **SRS Blueprint Topic**: SRS Section 11 (Automatic Stock Reservation)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`, `SALES`, `PRODUCTION`

##### Example Request
```http
GET /api/inventory/reservations/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "order": 1,
    "order_id_code": "ORD-2026-000125",
    "inventory_item": 1,
    "inventory_sku": "PREM-TSHIRT-220-BLA-L",
    "quantity": 500,
    "status": "RESERVED",
    "notes": "Auto reserved for ORD-2026-000125",
    "created_at": "2026-09-25T07:40:00Z",
    "updated_at": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `GET /api/inventory/movements/`
* **Summary**: Inspect full stock movements audit log (`INWARD`, `RESERVED`, `ISSUED_PRODUCTION`, `DAMAGED`, `RETURNED`).
* **SRS Blueprint Topic**: SRS Section 11 & Section 17 (Stock Movement History)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`

##### Example Request
```http
GET /api/inventory/movements/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "inventory_item": 1,
    "inventory_sku": "PREM-TSHIRT-220-BLA-L",
    "movement_type": "INWARD",
    "movement_type_display": "Stock Received (Inward)",
    "quantity": 500,
    "reference": "PO-TEX-4481",
    "logged_by": 4,
    "logged_by_name": "store_keeper",
    "notes": "Batch #109 combed cotton blanks received from knitting mill",
    "timestamp": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `GET /api/inventory/damaged-stock/`
* **Summary**: List damaged blank garments log across all brands and warehouse items.
* **SRS Blueprint Topic**: SRS Section 11 & 20
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`

##### Example Request
```http
GET /api/inventory/damaged-stock/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "inventory_item": 1,
    "inventory_sku": "PREM-TSHIRT-220-BLA-L",
    "brand": 1,
    "brand_name": "Premium Brand",
    "quantity": 8,
    "reason": "Water moisture stain during transport unloading",
    "order": 1,
    "logged_by": 4,
    "logged_by_name": "store_keeper",
    "created_at": "2026-09-25T08:20:00Z"
  }
]
```

---

#### `GET /api/inventory/wip/`
* **Summary**: List Work-in-Progress (WIP) semi-finished inventory goods stored across production stages (e.g. cut blanks, printed panels, embroidered pieces) for future order reuse.
  - Each semi-finished stock features an **auto-generated unique ID** (e.g. `stock_id: "WIP-2026-000001"`).
  - Specifications (`colours`, `sizes`, `fabric_gsm`, `printing_method`) follow the **Quotation Item specification standard**.
  - All specification fields (`colours`, `sizes`, `fabric_gsm`, `printing_method`) are **optional** upon creation and can be updated or populated later at any time via `PATCH /api/inventory/wip/{id}/`.
* **SRS Blueprint Topic**: SRS Section 11 & Semi-Finished Goods Management
* **Required User Type / Role**: `STORE_KEEPER`, `PRODUCTION`, `ADMIN` (Read-only for all staff)
* **Query Parameters**:
  - `brand`: Filter by Brand ID
  - `product`: Filter by Product ID
  - `stage_completed`: Filter by stage completed (`CUTTING`, `PRINTING`, `EMBROIDERY`, `SEWING`, `FINISHING`, `PACKING`)
  - `colour`: Filter by colour name
  - `size`: Filter by size (up to `7XL`)
  - `fabric_gsm`: Filter by fabric GSM
  - `printing_method`: Filter by printing technique (e.g. `Screen Printing`, `DTF`)
  - `search`: Search by `stock_id`, SKU, colour, or notes

##### Example Request
```http
GET /api/inventory/wip/?stage_completed=CUTTING HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "stock_id": "WIP-2026-000001",
    "wip_id": "WIP-2026-000001",
    "product": 1,
    "product_name": "Premium T-Shirt – 220 GSM",
    "brand": 1,
    "brand_name": "Premium Brand",
    "sku": "WIP-PREM-CUT-WIP-2026-000001",
    "colour": "Black",
    "colours": ["Black"],
    "size": "L",
    "sizes": ["L"],
    "fabric_gsm": "220 GSM",
    "printing_method": "Screen Printing",
    "stage_completed": "CUTTING",
    "stage_completed_display": "Cutting",
    "quantity_on_hand": 5,
    "reserved_quantity": 0,
    "available_quantity": 5,
    "source_order": 1,
    "source_order_code": "ORD-2026-000125",
    "notes": "Surplus 5 cut pieces stored for future orders",
    "created_at": "2026-09-25T09:00:00Z",
    "updated_at": "2026-09-25T09:00:00Z"
  }
]
```

---

#### `GET /api/inventory/wip/{id}/`
* **Summary**: Retrieve detailed specifications and current available balance of an individual WIP inventory item.
* **SRS Blueprint Topic**: SRS Section 11 (Semi-Finished Goods Retrieval)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
GET /api/inventory/wip/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "stock_id": "WIP-2026-000001",
  "wip_id": "WIP-2026-000001",
  "product": 1,
  "product_name": "Premium T-Shirt – 220 GSM",
  "brand": 1,
  "brand_name": "Premium Brand",
  "sku": "WIP-PREM-CUT-WIP-2026-000001",
  "colour": "Black",
  "colours": ["Black"],
  "size": "L",
  "sizes": ["L"],
  "fabric_gsm": "220 GSM",
  "printing_method": "Screen Printing",
  "stage_completed": "CUTTING",
  "stage_completed_display": "Cutting",
  "quantity_on_hand": 5,
  "reserved_quantity": 0,
  "available_quantity": 5,
  "source_order": 1,
  "source_order_code": "ORD-2026-000125",
  "notes": "Surplus 5 cut pieces stored for future orders",
  "created_at": "2026-09-25T09:00:00Z",
  "updated_at": "2026-09-25T09:00:00Z"
}
```

---

#### `PATCH /api/inventory/wip/{id}/`
* **Summary**: Update or add specifications (colours, sizes, fabric GSM, printing method, notes) to a semi-finished stock item at any time.
* **Required User Type / Role**: `STORE_KEEPER`, `PRODUCTION`, `ADMIN`
* **Request Body**:
  | Field | Type | Required | Description | Example |
  | :--- | :--- | :--- | :--- | :--- |
  | `colours` / `colors` | `array` | No | List of colour names. | `["Navy Blue", "Black"]` |
  | `colour` / `color` | `string` | No | Comma-separated or single colour name. | `"Navy Blue, Black"` |
  | `sizes` | `array` | No | List of sizes. | `["M", "L", "XL"]` |
  | `size` | `string` | No | Comma-separated or single size. | `"M, L, XL"` |
  | `fabric_gsm` | `string` | No | Fabric GSM. | `"240 GSM"` |
  | `printing_method` | `string` | No | Target printing method. | `"DTF Printing"` |
  | `notes` | `string` | No | Operational notes. | `"Added specification details after QC inspect"` |

---

#### `POST /api/inventory/wip/{id}/allocate-to-order/`
* **Summary**: Allocate stored WIP semi-finished goods to an order. Supports both:
  1. **Fast-tracking future orders**: Starting directly from a subsequent manufacturing stage (e.g. skipping Cutting and starting from Printing or Sewing).
  2. **Injecting into the SAME order**: Surplus semi-finished items produced in an earlier stage (e.g. Cutting) can be allocated back into the **same order** at a different production stage (e.g. Printing or Sewing). When the order already has an active/initialized `ProductionJob`, the system automatically increments that stage's `input_quantity` and `target_quantity`.
* **SRS Blueprint Topic**: WIP Inventory Allocation, Same-Order WIP Re-use & Stage Fast-Tracking
* **Required User Type / Role**: `STORE_KEEPER`, `PRODUCTION`, `ADMIN`
* **Request Body**:
  | Field | Type | Required | Description | Example |
  | :--- | :--- | :--- | :--- | :--- |
  | `order_id` | `string` | **Yes** | Target order code (can be a future order or the **same order**). | `"ORD-2026-000125"` |
  | `quantity` | `integer` | **Yes** | Quantity of semi-finished pieces to allocate ($\ge 1$). | `10` |
  | `target_stage` | `string` | No | Target production stage (e.g. `PRINTING`, `SEWING`). Defaults to the stage immediately following the WIP item's completed stage. | `"PRINTING"` |
  | `notes` | `string` | No | Optional audit or operational notes. | `"Adding surplus cut blanks to printing"` |

##### Example Request (Allocating Surplus to Same Order at Printing Stage)
```http
POST /api/inventory/wip/1/allocate-to-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "order_id": "ORD-2026-000125",
  "quantity": 10,
  "target_stage": "PRINTING",
  "notes": "Injecting 10 surplus cut blanks back into Printing stage of same order"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "message": "Successfully allocated 10 semi-finished pieces from WIP inventory to ORD-2026-000125.",
  "wip_item": {
    "id": 1,
    "product": 1,
    "product_name": "Premium T-Shirt 220 GSM",
    "brand": 1,
    "brand_name": "Premium Brand",
    "sku": "WIP-PREM-TSHIRT-220-BLA-L-CUT",
    "colour": "Black",
    "size": "L",
    "fabric_gsm": "220 GSM",
    "stage_completed": "CUTTING",
    "stage_completed_display": "Cutting",
    "quantity_on_hand": 10,
    "reserved_quantity": 0,
    "available_quantity": 10,
    "source_order": 1,
    "source_order_code": "ORD-2026-000125",
    "notes": "Surplus 20 cut pieces stored from ORD-2026-000125"
  },
  "movement": {
    "id": 4,
    "wip_item": 1,
    "wip_sku": "WIP-PREM-TSHIRT-220-BLA-L-CUT",
    "movement_type": "ISSUED_TO_ORDER",
    "quantity": -10,
    "order": 1,
    "order_code": "ORD-2026-000125",
    "target_stage": "PRINTING",
    "reference": "Issued 10 pcs to ORD-2026-000125",
    "logged_by": 4,
    "logged_by_name": "store_keeper",
    "notes": "Injecting 10 surplus cut blanks back into Printing stage of same order"
  },
  "order_id": "ORD-2026-000125",
  "start_from_stage": "PRINTING",
  "updated_stage": {
    "id": 2,
    "stage_name": "PRINTING",
    "stage_name_display": "Printing",
    "sequence_order": 2,
    "input_quantity": 110,
    "target_quantity": 110,
    "completed_quantity": 0,
    "damaged_quantity": 0,
    "status": "PENDING"
  }
}
```

---

#### `GET /api/inventory/wip-movements/`
* **Summary**: Audit trail log of WIP inventory movements (`PRODUCED_WIP`, `ALLOCATED_TO_ORDER`, `SCRAPPED`, `ADJUSTMENT`).
* **SRS Blueprint Topic**: WIP Audit Log & Material Tracking
* **Required User Type / Role**: Authenticated staff
* **Query Parameters**:
  - `wip_item`: Filter by WIP Item ID
  - `order`: Filter by Order ID
  - `movement_type`: Filter by movement type (`PRODUCED_WIP`, `ALLOCATED_TO_ORDER`, `SCRAPPED`, `ADJUSTMENT`)
  - `search`: Search by SKU, order ID, or reference

##### Example Request
```http
GET /api/inventory/wip-movements/?movement_type=ALLOCATED_TO_ORDER HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "wip_item": 1,
    "wip_sku": "WIP-PREM-TSHIRT-220-BLA-L-CUT",
    "movement_type": "ALLOCATED_TO_ORDER",
    "quantity": 5,
    "order": 2,
    "order_code": "ORD-2026-000130",
    "target_stage": "PRINTING",
    "reference": "ALLOC-ORD-2026-000130",
    "logged_by": 4,
    "logged_by_name": "store_keeper",
    "notes": "Allocating 5 pre-cut panels directly to Printing stage",
    "created_at": "2026-09-25T14:30:00Z"
  }
]
```

---

#### `GET /api/inventory/resources/`
* **Summary**: List raw material and consumable resources used across production. Filters by resource type (`FABRIC` vs `OTHER`), Brand affiliation, active status, and search keywords.
* **SRS Blueprint Topic**: SRS Section 11 (Inventory Management & Raw Materials Tracking)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`, `ACCOUNTS`, `SALES`, `PRODUCTION`
* **Query Parameters**:
  - `resource_type`: Filter by type (`FABRIC` or `OTHER`)
  - `brand`: Filter by Brand ID
  - `is_active`: Filter by boolean (`true` or `false`)
  - `search`: Case-insensitive text search across name and notes

##### Example Request
```http
GET /api/inventory/resources/?resource_type=FABRIC HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "name": "Single Jersey 100% Cotton 180 GSM",
    "resource_type": "FABRIC",
    "resource_type_display": "Fabric (by kg)",
    "unit_of_measurement": "kg",
    "brand": 1,
    "brand_name": "Premium Brand",
    "current_stock_quantity": "120.00",
    "unit_cost": "1500.00",
    "reorder_level": "30.00",
    "notes": "Premium combed cotton rolls for t-shirt bodies",
    "is_active": true,
    "created_at": "2026-10-09T01:00:00Z",
    "updated_at": "2026-10-09T02:30:00Z"
  },
  {
    "id": 2,
    "name": "Plastisol White Ink",
    "resource_type": "OTHER",
    "resource_type_display": "Other Resource",
    "unit_of_measurement": "Liters",
    "brand": null,
    "brand_name": null,
    "current_stock_quantity": "45.00",
    "unit_cost": "2200.00",
    "reorder_level": "10.00",
    "notes": "Shared screen printing white ink",
    "is_active": true,
    "created_at": "2026-10-09T01:05:00Z",
    "updated_at": "2026-10-09T02:15:00Z"
  }
]
```

---

#### `POST /api/inventory/resources/`
* **Summary**: Create a new raw material or consumable resource.
  - **`FABRIC`**: The system strictly enforces and sets `unit_of_measurement = "kg"`.
  - **`OTHER`**: The user must explicitly type and provide a unit of measurement (e.g. `Liters`, `pieces`, `meters`, `rolls`, `boxes`, `spools`). Cannot be blank.
* **SRS Blueprint Topic**: SRS Section 11 (Resource Master Definition)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`

##### Example Request (Fabric — automatically enforced in kg)
```http
POST /api/inventory/resources/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "name": "Single Jersey 100% Cotton 180 GSM",
  "resource_type": "FABRIC",
  "brand": 1,
  "reorder_level": "40.00",
  "notes": "Premium 180 GSM combed cotton fabric"
}
```

##### Example Request (Other Resource — custom unit required)
```http
POST /api/inventory/resources/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "name": "Horn Buttons 15mm",
  "resource_type": "OTHER",
  "unit_of_measurement": "pieces",
  "reorder_level": "500.00",
  "notes": "Polyester resin buttons for polo plackets"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 3,
  "name": "Horn Buttons 15mm",
  "resource_type": "OTHER",
  "resource_type_display": "Other Resource",
  "unit_of_measurement": "pieces",
  "brand": null,
  "brand_name": null,
  "current_stock_quantity": "0.00",
  "unit_cost": "0.00",
  "reorder_level": "500.00",
  "notes": "Polyester resin buttons for polo plackets",
  "is_active": true,
  "created_at": "2026-10-09T03:15:00Z",
  "updated_at": "2026-10-09T03:15:00Z"
}
```

---

#### `GET /api/inventory/resource-purchases/`
* **Summary**: List raw material purchase transactions recorded as company expenses. Includes total purchase cost, supplier details, invoice reference numbers, purchase dates, and recording staff members.
* **SRS Blueprint Topic**: SRS Section 11 (Resource Acquisition) & Section 15 (Raw Material Expenses)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`, `ACCOUNTS`
* **Query Parameters**:
  - `resource`: Filter by Resource ID
  - `supplier_name`: Filter by supplier name
  - `invoice_number`: Filter by purchase invoice reference

##### Example Request
```http
GET /api/inventory/resource-purchases/?resource=1 HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "resource": 1,
    "resource_name": "Single Jersey 100% Cotton 180 GSM",
    "resource_type": "FABRIC",
    "unit_of_measurement": "kg",
    "quantity": "50.00",
    "unit_cost": "1500.00",
    "total_cost": "75000.00",
    "supplier_name": "Hayleys Fabrics PLC",
    "invoice_number": "INV-HF-9901",
    "purchase_date": "2026-10-09",
    "recorded_by": 4,
    "recorded_by_name": "store_keeper",
    "notes": "Bulk buy 50 kg combed cotton",
    "created_at": "2026-10-09T02:00:00Z"
  }
]
```

---

#### `POST /api/inventory/resource-purchases/`
* **Summary**: Record the purchase of raw materials or consumable resources as a company expense.
  - Automatically computes `total_cost = quantity * unit_cost`.
  - **Stock Auto-Increment**: Automatically increases `resource.current_stock_quantity` by `quantity`.
  - **Unit Cost Auto-Update**: Updates `resource.unit_cost` to the latest purchase cost.
* **SRS Blueprint Topic**: SRS Section 11 & Section 15 (Expense Logging & Stock Receipt)
* **Required User Type / Role**: `STORE_KEEPER`, `ADMIN`, `ACCOUNTS`

##### Example Request
```http
POST /api/inventory/resource-purchases/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "resource_id": 1,
  "quantity": "50.00",
  "unit_cost": "1500.00",
  "supplier_name": "Hayleys Fabrics PLC",
  "invoice_number": "INV-HF-9901",
  "purchase_date": "2026-10-09",
  "notes": "Bulk purchase 50 kg cotton for upcoming orders"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 1,
  "resource": 1,
  "resource_name": "Single Jersey 100% Cotton 180 GSM",
  "resource_type": "FABRIC",
  "unit_of_measurement": "kg",
  "quantity": "50.00",
  "unit_cost": "1500.00",
  "total_cost": "75000.00",
  "supplier_name": "Hayleys Fabrics PLC",
  "invoice_number": "INV-HF-9901",
  "purchase_date": "2026-10-09",
  "recorded_by": 4,
  "recorded_by_name": "store_keeper",
  "notes": "Bulk purchase 50 kg cotton for upcoming orders",
  "created_at": "2026-10-09T02:00:00Z"
}
```

---


### 8. Quotation System

#### `GET /api/quotations/quotations/`
* **Summary**: List customer quotations across both brands with subtotal, tax, discounts, and total amounts.
* **SRS Blueprint Topic**: SRS Section 7 (Quotation System) & Section 16 (Sales/Admin manage; Accounts view)
* **Required User Type / Role**: `SALES`, `ADMIN` (Full CRUD); `ACCOUNTS` (Read-only)
* **Query Parameters**:
  - `brand`: Filter by Brand ID (`1` = Premium Brand, `2` = Standard Brand)
  - `customer`: Filter by Customer ID
  - `status`: Filter by quotation status (`DRAFT`, `SENT`, `APPROVED`, `REJECTED`, `EXPIRED`, `CONVERTED`)

##### Example Request
```http
GET /api/quotations/quotations/?brand=1&status=DRAFT HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "quotation_number": "QT-2026-000001",
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "brand": 1,
    "brand_name": "Premium Brand",
    "inquiry": null,
    "status": "DRAFT",
    "validity_date": "2026-10-31",
    "payment_terms": "50% Advance Deposit on Confirmation, 50% on Delivery",
    "artwork_charges": "10000.00",
    "delivery_charges": "5000.00",
    "discount_amount": "15000.00",
    "tax_rate_percent": "0.00",
    "tax_amount": "0.00",
    "subtotal": "750000.00",
    "total_amount": "750000.00",
    "notes": "Quotation for 500 units Premium 220 GSM screen printed t-shirts",
    "created_by": 2,
    "created_by_name": "sales_lead",
    "created_at": "2026-09-25T07:40:00Z",
    "updated_at": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `POST /api/quotations/quotations/`
* **Summary**: Create a formal quotation proposal with line items, fabric GSM, print method, artwork charges, delivery fees, and discounts. Subtotal and totals are automatically calculated.
* **SRS Blueprint Topic**: SRS Section 7 (Quotation Creation & Automatic Calculation)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/quotations/quotations/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "brand": 1,
  "customer": 1,
  "validity_date": "2026-10-31",
  "payment_terms": "50% Advance Deposit on Confirmation, 50% on Delivery",
  "artwork_charges": "10000.00",
  "delivery_charges": "5000.00",
  "discount_amount": "15000.00",
  "tax_rate_percent": "0.00",
  "notes": "Quotation for 500 units Premium 220 GSM screen printed t-shirts",
  "items": [
    {
      "product_id": 1,
      "quantity": 500,
      "sizes": ["S", "M", "L", "XL", "2XL"],
      "colours": ["Black", "White", "Navy Blue"],
      "fabric_gsm": "220 GSM",
      "printing_method": "3-Colour Screen Printing",
      "unit_price": "1500.00"
    }
  ]
}
```
> **Note**: Each `QuotationItem` can specify multiple sizes (as a list `sizes` or string `size`) and multiple colours (as `colours`/`colors` or string `colour`). The system keeps it as a single line item without splitting it into separate items.

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 2,
  "quotation_number": "QT-2026-000002",
  "customer": 1,
  "customer_name": "Kasun Perera",
  "customer_company": "Apex Global Technologies (Pvt) Ltd",
  "brand": 1,
  "brand_name": "Premium Brand",
  "inquiry": null,
  "status": "DRAFT",
  "validity_date": "2026-10-31",
  "payment_terms": "50% Advance Deposit on Confirmation, 50% on Delivery",
  "artwork_charges": "10000.00",
  "delivery_charges": "5000.00",
  "discount_amount": "15000.00",
  "tax_rate_percent": "0.00",
  "tax_amount": "0.00",
  "subtotal": "750000.00",
  "total_amount": "750000.00",
  "notes": "Quotation for 500 units Premium 220 GSM screen printed t-shirts",
  "created_by": 2,
  "created_by_name": "sales_lead",
  "created_at": "2026-09-27T11:30:00Z",
  "updated_at": "2026-09-27T11:30:00Z"
}
```

---

#### `GET /api/quotations/quotations/{id}/`
* **Summary**: Retrieve detailed quotation proposal with nested item breakdown.
* **SRS Blueprint Topic**: SRS Section 7
* **Required User Type / Role**: `SALES`, `ADMIN`, `ACCOUNTS`

##### Example Request
```http
GET /api/quotations/quotations/2/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 2,
  "quotation_number": "QT-2026-000002",
  "customer": 1,
  "customer_name": "Kasun Perera",
  "customer_company": "Apex Global Technologies (Pvt) Ltd",
  "brand": 1,
  "brand_name": "Premium Brand",
  "status": "DRAFT",
  "validity_date": "2026-10-31",
  "payment_terms": "50% Advance Deposit on Confirmation, 50% on Delivery",
  "subtotal": "750000.00",
  "total_amount": "750000.00",
  "items": [
    {
      "id": 2,
      "product": 1,
      "product_name": "Premium T-Shirt – 220 GSM",
      "quantity": 500,
      "size": "L",
      "colour": "Black",
      "fabric_gsm": "220 GSM",
      "printing_method": "3-Colour Screen Printing",
      "unit_price": "1500.00",
      "total_price": "750000.00"
    }
  ]
}
```

---

#### `POST /api/quotations/quotations/{id}/approve/`
* **Summary**: Client formally accepts the proposal; quotation status transitions to `APPROVED`.
* **SRS Blueprint Topic**: SRS Section 7 (Quotation Acceptance)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/quotations/quotations/2/approve/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 2,
  "quotation_number": "QT-2026-000002",
  "status": "APPROVED",
  "total_amount": "750000.00",
  "items": [
    {
      "id": 2,
      "product": 1,
      "product_name": "Premium T-Shirt – 220 GSM",
      "quantity": 500,
      "size": "L",
      "colour": "Black",
      "unit_price": "1500.00",
      "total_price": "750000.00"
    }
  ]
}
```

---

#### `POST /api/quotations/quotations/{id}/convert-to-order/`
* **Summary**: Convert approved quotation into a live confirmed Order without re-entering data. Copies line items, marks quotation `CONVERTED`, assigns `ORD-YYYY-XXXXXX`, applies configurable `production_process_order` and `start_from_stage`, defaults deposit to 60%, and **automatically reserves blank garments in warehouse stock**.
* **SRS Blueprint Topic**: SRS Section 7 & Section 8 (Seamless Order Conversion & Configurable Workflow)
* **Required User Type / Role**: `SALES`, `ADMIN`
* **Optional Configuration Fields**:
  - `deposit_required`: Decimal amount. If omitted, automatically defaults to **60%** of total order amount.
  - `production_process_order`: Array of stage names (e.g. `["CUTTING", "PRINTING", "EMBROIDERY", "SEWING", "FINISHING", "PACKING"]`). All stages optional; minimum 1 required.
  - `start_from_stage`: Optional stage to begin execution from when utilizing pre-cut/pre-stored WIP inventory.

##### Example Request
```http
POST /api/quotations/quotations/2/convert-to-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "expected_delivery_date": "2026-11-15",
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "deposit_required": "450000.00",
  "production_process_order": [
    "CUTTING",
    "PRINTING",
    "EMBROIDERY",
    "SEWING",
    "FINISHING",
    "PACKING"
  ],
  "start_from_stage": "CUTTING"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 2,
  "order_id": "ORD-2026-000126",
  "brand": 1,
  "brand_name": "Premium Brand",
  "customer": 1,
  "customer_name": "Kasun Perera",
  "customer_company": "Apex Global Technologies (Pvt) Ltd",
  "status": "ORDER_CONFIRMED",
  "expected_delivery_date": "2026-11-15",
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "subtotal": "750000.00",
  "total_amount": "750000.00",
  "deposit_required": "450000.00",
  "paid_amount": "0.00",
  "balance_amount": "750000.00",
  "items": [
    {
      "id": 2,
      "product": 1,
      "product_name": "Premium T-Shirt – 220 GSM",
      "size": "L",
      "colour": "Black",
      "quantity": 500,
      "fabric_gsm": "220 GSM",
      "printing_method": "3-Colour Screen Printing",
      "unit_price": "1500.00",
      "total_price": "750000.00"
    }
  ],
  "stock_reservations": [
    {
      "id": 2,
      "order": 2,
      "order_id_code": "ORD-2026-000126",
      "inventory_item": 1,
      "inventory_sku": "PREM-TSHIRT-220-BLA-L",
      "quantity": 500,
      "status": "RESERVED"
    }
  ]
}
```

#### `POST /api/quotations/quotations/{id}/cancel/`
* **Summary**: Soft-cancellation of a quotation. Marks status as `CANCELLED`, records cancellation reason, cancellation timestamp, and tracks the cancelling user.
* **SRS Blueprint Topic**: SRS Section 7 & Section 16 (Quotation Management & Audit Integrity)
* **Required User Type / Role**: `ADMIN` (Only Admin users can cancel quotations)
* **Body Parameters**:
  - `reason` (string, optional): Reason for quotation cancellation.

##### Example Request
```http
POST /api/quotations/quotations/2/cancel/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "reason": "Customer opted for different apparel line"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Quotation QT-2026-000002 marked as CANCELLED.",
  "quotation": {
    "id": 2,
    "quotation_number": "QT-2026-000002",
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "brand": 1,
    "brand_name": "Premium Brand",
    "status": "CANCELLED",
    "cancellation_reason": "Customer opted for different apparel line",
    "cancelled_at": "2026-10-15T14:00:00Z",
    "cancelled_by": 1,
    "cancelled_by_name": "admin_user",
    "total_amount": "750000.00"
  }
}
```

---

### 9. Order Management (Central Hub & Manufacturing Cost Allocations)

#### `GET /api/orders/orders/`
* **Summary**: List orders across both brands with financial balances and current lifecycle stage.
* **SRS Blueprint Topic**: SRS Section 8 (Order Management) & Section 16
* **Required User Type / Role**: Authenticated staff (All staff can view orders relevant to their role)
* **Query Parameters**:
  - `brand`: Filter by Brand ID (`1` = Premium, `2` = Standard)
  - `status`: Filter by order workflow status (e.g. `PRODUCTION`, `READY_FOR_DELIVERY`)
  - `customer`: Filter by Customer ID
  - `search`: Keyword search matching Order ID, customer contact, company name, or address

##### Example Request
```http
GET /api/orders/orders/?brand=1&status=PRODUCTION HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "order_id": "ORD-2026-000125",
    "brand": 1,
    "brand_name": "Premium Brand",
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "quotation": 1,
    "status": "PRODUCTION",
    "expected_delivery_date": "2026-09-26",
    "total_amount": "750000.00",
    "paid_amount": "375000.00",
    "balance_amount": "375000.00",
    "created_by": 2,
    "created_by_name": "sales_lead",
    "created_at": "2026-09-25T07:40:00Z",
    "updated_at": "2026-09-25T07:40:00Z"
  }
]
```

---

#### `POST /api/orders/orders/`
* **Summary**: Directly create an order with line items without a prior quotation. Supports custom production process sequence, optional processes, starting from stored WIP inventory stage, and **allocated raw material resources** (Fabrics in kg and other materials in custom units).
  - Automatically verifies strict Single-Brand isolation (rejects cross-brand products).
  - Automatically reserves available warehouse blank stock.
  - Automatically deducts allocated resource quantities from inventory.
* **SRS Blueprint Topic**: SRS Section 8 (Direct Order Entry & Configurable Manufacturing Workflow) & Section 11 (Resource Consumption)
* **Required User Type / Role**: `SALES`, `ADMIN`
* **Configurable Production Process Fields**:
  - `production_process_order`: Array of stage names (e.g. `["CUTTING", "PRINTING", "EMBROIDERY", "SEWING", "FINISHING", "PACKING"]` or `["CUTTING", "PRINTING", "SEWING", "PACKING"]`). All stages are optional; at least 1 stage is required. Sequence order is fully customizable (e.g. sewing after printing, embroidery before sewing).
  - `start_from_stage`: Optional stage to begin manufacturing from (e.g. `"PRINTING"` to use pre-cut stored WIP panels and skip cutting).
  - `items[].size`: Garment sizes supported up to `7XL` (`XXS` through `7XL`).
  - `resources`: Optional array of raw materials allocated to this order:
    - `resource_id`: ID of the resource (Fabric or Other)
    - `quantity_used`: Numeric amount (e.g. `50.00` for 50 kg fabric, `10.00` for 10 Liters ink, `500.00` for 500 pcs buttons)
    - `order_item_id`: Optional ID of a specific line item; if omitted, applies to the whole order
    - `notes`: Optional allocation note

##### Example Request
```http
POST /api/orders/orders/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "brand": 1,
  "customer": 1,
  "expected_delivery_date": "2026-11-20",
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "deposit_required": "200000.00",
  "production_process_order": [
    "CUTTING",
    "PRINTING",
    "EMBROIDERY",
    "SEWING",
    "FINISHING",
    "PACKING"
  ],
  "start_from_stage": "CUTTING",
  "items": [
    {
      "product_id": 1,
      "size": "7XL",
      "colour": "White",
      "fabric_gsm": "220 GSM",
      "quantity": 250,
      "printing_method": "Full Color DTF Print",
      "unit_price": "1600.00"
    }
  ],
  "resources": [
    {
      "resource_id": 1,
      "quantity_used": "50.00",
      "notes": "50 kg cotton fabric for 250 units"
    },
    {
      "resource_id": 2,
      "quantity_used": "10.00",
      "notes": "10 Liters DTF textile ink"
    }
  ]
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 3,
  "order_id": "ORD-2026-000127",
  "brand": 1,
  "customer": 1,
  "status": "ORDER_CONFIRMED",
  "total_amount": "400000.00",
  "deposit_required": "200000.00",
  "paid_amount": "0.00",
  "balance_amount": "400000.00"
}
```

---

#### `GET /api/orders/orders/{id}/`
* **Summary**: Central Order Master View (SRS Section 24 Key Design Rule). Returns the complete unified order payload including customer, brand, line items, locked artwork, inventory blank reservations, manufacturing job stages, deliveries, invoices, payment history, recorded expenses, and computed net profit.
* **SRS Blueprint Topic**: SRS Section 8 & Section 24 (Central Order Record Architecture)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
GET /api/orders/orders/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "order_id": "ORD-2026-000125",
  "brand": 1,
  "brand_name": "Premium Brand",
  "customer": 1,
  "customer_name": "Kasun Perera",
  "customer_company": "Apex Global Technologies (Pvt) Ltd",
  "customer_phone": "+94 77 987 6543",
  "quotation": 1,
  "status": "PRODUCTION",
  "expected_delivery_date": "2026-09-26",
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "printing_embroidery_requirements": "3-Colour Front Chest Screen Print & Right Sleeve Embroidery Logo",
  "production_process_order": [
    "CUTTING",
    "PRINTING",
    "EMBROIDERY",
    "SEWING",
    "FINISHING",
    "PACKING"
  ],
  "start_from_stage": "CUTTING",
  "subtotal": "750000.00",
  "artwork_charges": "10000.00",
  "delivery_charges": "5000.00",
  "discount_amount": "15000.00",
  "tax_amount": "0.00",
  "total_amount": "750000.00",
  "deposit_required": "450000.00",
  "paid_amount": "450000.00",
  "balance_amount": "300000.00",
  "items": [
    {
      "id": 1,
      "product": 1,
      "product_name": "Premium T-Shirt – 220 GSM",
      "size": "7XL",
      "colour": "Black",
      "quantity": 500,
      "fabric_gsm": "220 GSM",
      "printing_method": "3-Colour Screen Print",
      "unit_price": "1500.00",
      "total_price": "750000.00"
    }
  ],
  "artworks": [
    {
      "id": 1,
      "title": "Apex Tech Summit 2026 - Master Chest Vector",
      "version": 1,
      "status": "APPROVED",
      "is_locked": true
    }
  ],
  "stock_reservations": [
    {
      "id": 1,
      "inventory_sku": "PREM-TSHIRT-220-BLA-7XL",
      "quantity": 500,
      "status": "RESERVED"
    }
  ],
  "production_job": {
    "id": 1,
    "status": "IN_PROGRESS",
    "stages": [
      {
        "stage_name": "CUTTING",
        "status": "COMPLETED",
        "target_quantity": 500,
        "completed_quantity": 540,
        "damaged_quantity": 10,
        "quantity_to_inventory": 40,
        "quantity_to_next_stage": 500
      },
      {
        "stage_name": "PRINTING",
        "status": "IN_PROGRESS",
        "target_quantity": 500,
        "completed_quantity": 350,
        "damaged_quantity": 5
      },
      {
        "stage_name": "EMBROIDERY",
        "status": "PENDING",
        "target_quantity": 500,
        "completed_quantity": 0
      }
    ]
  },
  "invoices": [
    {
      "invoice_number": "INV-2026-000125",
      "total_amount": "750000.00",
      "deposit_percentage": "60.00",
      "deposit_amount": "450000.00",
      "paid_amount": "450000.00",
      "balance_amount": "300000.00",
      "status": "PARTIALLY_PAID"
    }
  ],
  "bills": [
    {
      "bill_number": "BILL-2026-000001",
      "amount": "450000.00",
      "is_deposit_only": true,
      "deposit_percentage": "60.00",
      "total_order_amount": "750000.00",
      "balance_remaining": "300000.00",
      "notes": "Deposit amount only (60.00%). Balance payable upon delivery."
    }
  ],
  "payments": [
    {
      "payment_id": "PAY-2026-000125",
      "amount": "450000.00",
      "payment_type": "DEPOSIT",
      "payment_method": "BANK_TRANSFER"
    }
  ],
  "profit_summary": {
    "revenue": "750000.00",
    "total_expenses": "475000.00",
    "estimated_profit": "275000.00",
    "profit_margin_percent": 36.67,
    "expense_count": 6
  }
}
```

---

#### `POST /api/orders/orders/{id}/update-status/`
* **Summary**: Progress order status along the 16-stage workflow. Enforces strict department role validation rules and writes mandatory audit log event.
* **SRS Blueprint Topic**: SRS Section 5 (Order Status Lifecycle), Section 16 & Section 17
* **Required User Type / Role**: Enforced by target status (e.g. `QUALITY_CHECK` permitted only for `PRODUCTION` and `ADMIN`)

##### Example Request
```http
POST /api/orders/orders/1/update-status/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "status": "QUALITY_CHECK",
  "notes": "Printing stage completed, proceeding to quality inspection."
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "order_id": "ORD-2026-000125",
  "status": "QUALITY_CHECK",
  "total_amount": "750000.00"
}
```

> **Automated Payment Integration**:
> - Moving status to `DEPOSIT_RECEIVED` automatically adds a `DEPOSIT` payment record (defaulting to `deposit_required` or 60% of total amount, or custom amount/method passed in payload), updates order financial balances, and updates linked invoice financials.
> - Moving status to `PAYMENT_COMPLETED` automatically adds a `BALANCE` or `FULL` payment record for the remaining balance, sets order `balance_amount` to 0.00, and updates linked invoice status to `PAID`.

---

#### `POST /api/orders/orders/{id}/deposit/`
* **Summary**: Explicitly record a deposit for an order, advancing status to `DEPOSIT_RECEIVED` and automatically creating a `DEPOSIT` Payment record.
* **SRS Blueprint Topic**: SRS Section 8, 13 & 14 (Order Depositing & Payment Tracking)
* **Required User Type / Role**: `ADMIN`, `SALES`, `ACCOUNTS`

##### Example Request
```http
POST /api/orders/orders/1/deposit/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "amount": "450000.00",
  "payment_method": "BANK_TRANSFER",
  "reference_number": "DEP-ORD-2026-000125",
  "notes": "Advance deposit received via commercial bank transfer."
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "order_id": "ORD-2026-000125",
  "status": "DEPOSIT_RECEIVED",
  "total_amount": "750000.00",
  "paid_amount": "450000.00",
  "balance_amount": "300000.00",
  "auto_payment": {
    "payment_id": "PAY-2026-000015",
    "amount": "450000.00",
    "payment_type": "DEPOSIT",
    "payment_method": "BANK_TRANSFER"
  }
}
```

---

#### `POST /api/orders/orders/{id}/mark-payment-completed/`
* **Summary**: Mark order as payment completed, transitioning status to `PAYMENT_COMPLETED` and automatically creating a `BALANCE` (or `FULL`) Payment record for the remaining order balance.
* **SRS Blueprint Topic**: SRS Section 8, 13 & 14 (Order Final Settlement)
* **Required User Type / Role**: `ADMIN`, `ACCOUNTS`

##### Example Request
```http
POST /api/orders/orders/1/mark-payment-completed/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "payment_method": "BANK_TRANSFER",
  "reference_number": "BAL-ORD-2026-000125",
  "notes": "Final balance settlement upon delivery."
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "order_id": "ORD-2026-000125",
  "status": "PAYMENT_COMPLETED",
  "total_amount": "750000.00",
  "paid_amount": "750000.00",
  "balance_amount": "0.00",
  "auto_payment": {
    "payment_id": "PAY-2026-000016",
    "amount": "300000.00",
    "payment_type": "BALANCE",
    "payment_method": "BANK_TRANSFER"
  }
}
```

---

#### `GET /api/orders/orders/{id}/timeline/`
* **Summary**: Retrieve chronological audit events specifically associated with this Order ID (Who / What / When / Old Value / New Value).
* **SRS Blueprint Topic**: SRS Section 17 (Audit History by Order ID)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
GET /api/orders/orders/1/timeline/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "user_name": "sales_lead",
    "action": "CREATE_ORDER",
    "order_id": "ORD-2026-000125",
    "field_name": null,
    "old_value": null,
    "new_value": null,
    "timestamp": "2026-09-25T07:40:00Z"
  },
  {
    "id": 2,
    "user_name": "sales_lead",
    "action": "APPROVE_AND_LOCK_ARTWORK",
    "order_id": "ORD-2026-000125",
    "field_name": "is_locked",
    "old_value": "False",
    "new_value": "True",
    "timestamp": "2026-09-25T07:42:00Z"
  },
  {
    "id": 3,
    "user_name": "prod_mgr",
    "action": "ORDER_STATUS_TRANSITION",
    "order_id": "ORD-2026-000125",
    "field_name": "status",
    "old_value": "PRODUCTION",
    "new_value": "QUALITY_CHECK",
    "timestamp": "2026-09-25T11:45:00Z"
  }
]
```

---

#### `POST /api/orders/orders/{id}/upload-document/`
* **Summary**: Attach files to an order (Quotation, PO, Delivery Note, Payment Receipts, Approved Artwork) per SRS Section 19.
* **SRS Blueprint Topic**: SRS Section 19 (Order Document Management)
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
POST /api/orders/orders/1/upload-document/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: multipart/form-data; boundary=----WebKitFormBoundaryOrderDoc
```
```multipart
------WebKitFormBoundaryOrderDoc
Content-Disposition: form-data; name="document_type"

PURCHASE_ORDER
------WebKitFormBoundaryOrderDoc
Content-Disposition: form-data; name="title"

Official Signed PO from Apex Corp
------WebKitFormBoundaryOrderDoc
Content-Disposition: form-data; name="file"; filename="po_apex_2026.pdf"
Content-Type: application/pdf

<binary_data>
------WebKitFormBoundaryOrderDoc
Content-Disposition: form-data; name="notes"

PO #APX-2026-99 authorized by procurement head
------WebKitFormBoundaryOrderDoc--
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 1,
  "order": 1,
  "document_type": "PURCHASE_ORDER",
  "document_type_display": "Purchase Order",
  "title": "Official Signed PO from Apex Corp",
  "file": "/media/order_documents/po_apex_2026.pdf",
  "notes": "PO #APX-2026-99 authorized by procurement head",
  "uploaded_by": 2,
  "uploaded_by_name": "sales_lead",
  "created_at": "2026-09-27T11:45:00Z"
}
```

---

#### `POST /api/orders/orders/{id}/reserve-stock/`
* **Summary**: Explicitly execute automatic warehouse blanks reservation for order line items.
* **SRS Blueprint Topic**: SRS Section 11 (Automatic Stock Reservation)
* **Required User Type / Role**: `STORE_KEEPER`, `SALES`, `ADMIN`

##### Example Request
```http
POST /api/orders/orders/1/reserve-stock/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Stock reserved for ORD-2026-000125"
}
```

---

#### `POST /api/orders/orders/{id}/cancel/`
* **Summary**: Cancel order, update status to `CANCELLED`, and automatically release all reserved blank garments back to warehouse available pool.
* **SRS Blueprint Topic**: SRS Section 8 & Section 11 (Cancellation & Stock Release)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/orders/orders/3/cancel/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Order ORD-2026-000127 cancelled and reserved stock released."
}
```

---

#### `GET /api/orders/orders/{id}/manufacturing-cost/`
* **Summary**: Retrieve real-time manufacturing cost analysis and per-unit profitability for an order.
  - Computes total fabric cost, fabric quantity used in kg, other resources cost, and order expenses (labour, printing, packaging, etc.).
  - Evaluates `is_manufacture_finished` boolean flag (True when all manufacturing stages are completed).
  - Provides item-by-item breakdown with single-unit selling price, single-unit manufacturing cost, unit profit, and unit margin %.
* **SRS Blueprint Topic**: SRS Section 15 (Profit Tracking) & Section 11 (Resource Costing)
* **Required User Type / Role**: `ADMIN`, `ACCOUNTS`, `SALES`

##### Example Request
```http
GET /api/orders/orders/1/manufacturing-cost/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "order_id": "ORD-2026-000125",
  "brand": "Premium Brand",
  "customer": "Apex Global Technologies (Pvt) Ltd",
  "status": "READY_FOR_DELIVERY",
  "is_manufacture_finished": true,
  "production_job_status": "COMPLETED",
  "created_at": "2026-09-25T10:00:00Z",
  "expected_delivery_date": "2026-10-15",
  "total_units_produced": 500,
  "financials": {
    "revenue": "750000.00",
    "subtotal": "750000.00",
    "fabric_cost": "150000.00",
    "fabric_quantity_kg": "100.00",
    "other_resources_cost": "25000.00",
    "total_resources_cost": "175000.00",
    "other_expenses_cost": "100000.00",
    "total_manufacturing_cost": "275000.00",
    "cost_per_unit_average": "550.00",
    "net_profit": "475000.00",
    "profit_margin_percent": 63.33
  },
  "resources_used": [
    {
      "id": 1,
      "resource_id": 1,
      "resource_name": "Single Jersey 100% Cotton 180 GSM",
      "resource_type": "FABRIC",
      "quantity_used": "100.00",
      "unit_of_measurement": "kg",
      "unit_cost": "1500.00",
      "total_cost": "150000.00",
      "order_item_id": null,
      "notes": "100 kg cotton used for order batch"
    },
    {
      "id": 2,
      "resource_id": 2,
      "resource_name": "Plastisol White Ink",
      "resource_type": "OTHER",
      "quantity_used": "10.00",
      "unit_of_measurement": "Liters",
      "unit_cost": "2500.00",
      "total_cost": "25000.00",
      "order_item_id": null,
      "notes": "10 Liters ink for chest screen print"
    }
  ],
  "items_breakdown": [
    {
      "item_id": 1,
      "product_name": "Premium T-Shirt 220 GSM",
      "size": "L",
      "colour": "Black",
      "fabric_gsm": "220 GSM",
      "printing_method": "Screen Printing",
      "quantity": 500,
      "unit_selling_price": "1500.00",
      "total_selling_price": "750000.00",
      "unit_manufacturing_cost": "550.00",
      "total_manufacturing_cost": "275000.00",
      "unit_profit": "950.00",
      "total_profit": "475000.00",
      "profit_margin_percent": 63.33
    }
  ]
}
```

---

#### `GET /api/orders/orders/{id}/resources/`
* **Summary**: List all raw material resources allocated to an order with quantities, unit measurements, unit costs, and total costs.
* **SRS Blueprint Topic**: SRS Section 11 (Order Resource Usage)
* **Required User Type / Role**: `SALES`, `ADMIN`, `STORE_KEEPER`, `ACCOUNTS`, `PRODUCTION`

##### Example Request
```http
GET /api/orders/orders/1/resources/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "order": 1,
    "order_code": "ORD-2026-000125",
    "order_item": null,
    "resource": 1,
    "resource_name": "Single Jersey 100% Cotton 180 GSM",
    "resource_type": "FABRIC",
    "resource_type_display": "Fabric (by kg)",
    "quantity_used": "100.00",
    "unit_of_measurement": "kg",
    "unit_cost": "1500.00",
    "total_cost": "150000.00",
    "notes": "100 kg cotton used for order batch",
    "created_at": "2026-09-25T10:00:00Z"
  }
]
```

---

#### `POST /api/orders/orders/{id}/resources/`
* **Summary**: Allocate an additional raw material resource to an existing order. Automatically deducts the allocated quantity from warehouse resource stock.
* **SRS Blueprint Topic**: SRS Section 11 & Section 8
* **Required User Type / Role**: `SALES`, `ADMIN`, `STORE_KEEPER`

##### Example Request
```http
POST /api/orders/orders/1/resources/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "resource_id": 2,
  "quantity_used": "5.00",
  "notes": "Additional white ink for re-prints"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 3,
  "order": 1,
  "order_code": "ORD-2026-000125",
  "order_item": null,
  "resource": 2,
  "resource_name": "Plastisol White Ink",
  "resource_type": "OTHER",
  "resource_type_display": "Other Resource",
  "quantity_used": "5.00",
  "unit_of_measurement": "Liters",
  "unit_cost": "2200.00",
  "total_cost": "11000.00",
  "notes": "Additional white ink for re-prints",
  "created_at": "2026-09-26T11:00:00Z"
}
```

---

#### `DELETE /api/orders/orders/{id}/resources/{resource_usage_id}/`
* **Summary**: Remove an allocated resource from an order. Automatically restores the quantity back into warehouse inventory stock.
* **SRS Blueprint Topic**: SRS Section 11 (Inventory Stock Reversal)
* **Required User Type / Role**: `SALES`, `ADMIN`, `STORE_KEEPER`

##### Example Request
```http
DELETE /api/orders/orders/1/resources/3/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Resource allocation removed and 5.00 Liters restored to inventory stock."
}
```

---

### 10. Artwork & Approval Locking

#### `POST /api/artworks/artworks/`
* **Summary**: Upload graphic design file for an order specifying Pantone colour codes, dimensions, and garment placement.
* **SRS Blueprint Topic**: SRS Section 9 (Artwork Approval System) & Section 16
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/artworks/artworks/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: multipart/form-data; boundary=----WebKitFormBoundaryArt
```
```multipart
------WebKitFormBoundaryArt
Content-Disposition: form-data; name="order"

1
------WebKitFormBoundaryArt
Content-Disposition: form-data; name="title"

Apex Tech Summit 2026 Master Chest Vector
------WebKitFormBoundaryArt
Content-Disposition: form-data; name="file"; filename="apex_master_chest.ai"
Content-Type: application/illustrator

<binary_data>
------WebKitFormBoundaryArt
Content-Disposition: form-data; name="color_codes"

Pantone 299 C, Pantone 021 C, Pure White
------WebKitFormBoundaryArt
Content-Disposition: form-data; name="dimensions"

10.5 x 11 inches Front Center
------WebKitFormBoundaryArt
Content-Disposition: form-data; name="placement"

Center Chest
------WebKitFormBoundaryArt--
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 2,
  "order": 1,
  "order_code": "ORD-2026-000125",
  "title": "Apex Tech Summit 2026 Master Chest Vector",
  "version": 1,
  "file": "/media/artworks/apex_master_chest.ai",
  "color_codes": "Pantone 299 C, Pantone 021 C, Pure White",
  "dimensions": "10.5 x 11 inches Front Center",
  "placement": "Center Chest",
  "status": "DRAFT",
  "is_locked": false,
  "approved_by": null,
  "approved_at": null,
  "created_at": "2026-09-27T11:50:00Z"
}
```

---

#### `POST /api/artworks/artworks/{id}/approve/`
* **Summary**: Approve artwork. **Permanently locks the artwork (`is_locked = true`)** so factory staff use strictly the approved version. Automatically updates Order status to `ARTWORK_APPROVED`.
* **SRS Blueprint Topic**: SRS Section 9 (Artwork Approval & Locking)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/artworks/artworks/2/approve/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 2,
  "title": "Apex Tech Summit 2026 Master Chest Vector",
  "version": 1,
  "status": "APPROVED",
  "status_display": "Approved",
  "is_locked": true,
  "approved_by": 2,
  "approved_by_name": "sales_lead",
  "approved_at": "2026-09-27T11:55:00Z"
}
```

---

#### `POST /api/artworks/artworks/{id}/request-revision/`
* **Summary**: Customer requests design revisions; unlocks artwork, increments version number, and records change notes.
* **SRS Blueprint Topic**: SRS Section 9 (Artwork Revisions)
* **Required User Type / Role**: `SALES`, `ADMIN`

##### Example Request
```http
POST /api/artworks/artworks/2/request-revision/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "notes": "Please increase font size of 'COLOMBO 2026' by 20% and use darker cyan."
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 2,
  "version": 2,
  "status": "REVISION",
  "is_locked": false,
  "rejection_notes": "Please increase font size of 'COLOMBO 2026' by 20% and use darker cyan."
}
```

---

#### `POST /api/artworks/artworks/{id}/unlock/`
* **Summary**: Emergency override by management to unlock an approved artwork for critical corrections.
* **SRS Blueprint Topic**: SRS Section 9 & Section 16 (Admin Override)
* **Required User Type / Role**: `ADMIN`

##### Example Request
```http
POST /api/artworks/artworks/2/unlock/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Artwork #2 unlocked by Admin"
}
```

---

### 11. Production, Embroidery & Quality Control

#### `POST /api/production/production-jobs/initialize/`
* **Summary**: Initialize production job and generate manufacturing stages dynamically based on the order's configured `production_process_order` and `start_from_stage`.
* **Standard Default Stages**: `Cutting` -> `Printing` -> `Embroidery` -> `Sewing` -> `Finishing` -> `Packing` (6 default stages).
* **Configurable Workflow**: The order can specify custom stage ordering (e.g., sewing after printing, embroidery before sewing), omit optional stages (all stages optional; at least 1 required), or start from a later stage (e.g. starting directly from `PRINTING` when utilizing pre-cut WIP inventory).
* **SRS Blueprint Topic**: SRS Section 10 (Production Stages & Dynamic Order Process)
* **Required User Type / Role**: `PRODUCTION`, `ADMIN`

##### Example Request
```http
POST /api/production/production-jobs/initialize/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "order_id": "ORD-2026-000125"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 1,
  "order": 1,
  "order_code": "ORD-2026-000125",
  "brand": 1,
  "brand_name": "Premium Brand",
  "status": "PENDING",
  "stages": [
    {
      "id": 1,
      "stage_name": "CUTTING",
      "stage_name_display": "Cutting",
      "sequence_order": 1,
      "target_quantity": 500,
      "completed_quantity": 0,
      "damaged_quantity": 0,
      "status": "PENDING"
    },
    {
      "id": 2,
      "stage_name": "PRINTING",
      "stage_name_display": "Printing",
      "sequence_order": 2,
      "target_quantity": 500,
      "completed_quantity": 0,
      "damaged_quantity": 0,
      "status": "PENDING"
    },
    {
      "id": 3,
      "stage_name": "EMBROIDERY",
      "stage_name_display": "Embroidery",
      "sequence_order": 3,
      "target_quantity": 500,
      "completed_quantity": 0,
      "damaged_quantity": 0,
      "status": "PENDING"
    },
    {
      "id": 4,
      "stage_name": "SEWING",
      "stage_name_display": "Sewing",
      "sequence_order": 4,
      "target_quantity": 500,
      "completed_quantity": 0,
      "damaged_quantity": 0,
      "status": "PENDING"
    },
    {
      "id": 5,
      "stage_name": "FINISHING",
      "stage_name_display": "Finishing / Quality Check",
      "sequence_order": 5,
      "target_quantity": 500,
      "completed_quantity": 0,
      "damaged_quantity": 0,
      "status": "PENDING"
    },
    {
      "id": 6,
      "stage_name": "PACKING",
      "stage_name_display": "Packing / Final Inspection",
      "sequence_order": 6,
      "target_quantity": 500,
      "completed_quantity": 0,
      "damaged_quantity": 0,
      "status": "PENDING"
    }
  ]
}
```

---

#### `POST /api/production/production-stages/{id}/start/`
* **Summary**: Start manufacturing work on a stage. If starting the `CUTTING` stage, **reserved blank garments are automatically physically deducted from warehouse inventory**.
* **SRS Blueprint Topic**: SRS Section 10 & Section 11 (Stock Reduction on Production Issuance)
* **Required User Type / Role**: `PRODUCTION`, `ADMIN`

##### Example Request
```http
POST /api/production/production-stages/1/start/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "staff_id": 3,
  "notes": "Starting cutting and fabric issuing on line A"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "stage_name": "CUTTING",
  "status": "IN_PROGRESS",
  "assigned_staff": 3,
  "assigned_staff_name": "prod_mgr",
  "start_time": "2026-09-25T08:45:00Z"
}
```

---

#### `POST /api/production/production-stages/{id}/complete/`
* **Summary**: Record stage completion, completed quantity, damaged quantity, extra output, and reasons.
* **Semi-Finished WIP Count Formula & Output Routing**:
  - **Core Business Rule**: If a production stage made extra pieces and also damaged pieces, the total semi-finished count deposited into WIP inventory is:
    $$\text{total semi-finished count} = \max(0, \text{extra pieces} - \text{damaged pieces})$$
  - **Example**: Cutting made extra 20 pieces as result, but 10 are damaged $\rightarrow$ total semi-finished t-shirt count stored from that production stage into WIP inventory (`WIPInventoryItem`) is $20 - 10 = 10$.
  - `extra_pieces` / `extra_quantity` (*integer*, optional): Extra or surplus pieces produced by this stage before deducting damaged pieces.
  - `damaged_pieces` / `damaged_quantity` (*integer*, optional, default `0`): Number of units damaged during this stage (logged to `DamagedStock`).
  - `quantity_to_inventory` / `semi_finished_count` (*integer*, optional): Total semi-finished count stored into WIP inventory. If `extra_pieces` (or `extra_quantity`) is provided, this is automatically computed as $\max(0, \text{extra pieces} - \text{damaged pieces})$.
  - `quantity_to_next_stage` (*integer*, optional): Number of units passed forward to the next manufacturing stage (subsequent stage target & input quantities automatically adjust; defaults to target quantity if extra pieces were tracked separately).
  - If completing the final stage of the job, Order status automatically advances to `READY_FOR_DELIVERY`.
* **SRS Blueprint Topic**: SRS Section 10 (Production Completion, Damage Tracking & WIP Output Routing)
* **Required User Type / Role**: `PRODUCTION`, `ADMIN`

##### Example Request (Extra Pieces with Damaged Pieces)
```http
POST /api/production/production-stages/1/complete/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "completed_quantity": 100,
  "extra_pieces": 20,
  "damaged_quantity": 10,
  "damaged_reason": "Fabric edge distortion during batch cut",
  "notes": "Cutting made extra 20 pieces, 10 damaged -> net 10 semi-finished t-shirts deposited into WIP inventory"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "stage_name": "CUTTING",
  "stage_name_display": "Cutting",
  "status": "COMPLETED",
  "target_quantity": 100,
  "completed_quantity": 100,
  "extra_quantity": 20,
  "extra_pieces": 20,
  "damaged_quantity": 10,
  "quantity_to_inventory": 10,
  "semi_finished_count": 10,
  "quantity_to_next_stage": 100,
  "damaged_reason": "Fabric edge distortion during batch cut",
  "completion_time": "2026-09-25T11:30:00Z"
}
```

---

#### `POST /api/production/production-stages/{id}/add-wip/`
* **Summary**: Inject stored semi-finished WIP inventory items directly into this production stage on the factory floor.
  - Can allocate surplus semi-finished items produced by the **same order** at an earlier stage (e.g., surplus cut blanks produced in Cutting now added to Sewing) or from another order of the same brand.
  - **Deficit & Missing Items Restriction**: If the preceding production stage produced less than the needed items for the source order because damaged items were greater than extra produced items (`damaged_quantity > extra_quantity`), the subsequent stage is restricted:
    * **Only the missing items count can be brought to this stage** (`missing_quantity = order_needed_quantity - input_quantity`).
    * Exceeding the missing items count will be rejected with `HTTP 400 Bad Request`.
    * Once the missing items count has been brought and fulfilled, no additional items can be brought to this stage.
  - **Multiple Semi-Finished Stocks**: Supports adding from **multiple semi-finished WIP stocks** in a single call via the `items` array, or sequentially across multiple calls until the missing count is satisfied.
  - Automatically deducts the allocated units from each `WIPInventoryItem.quantity_on_hand` and creates individual traceable `WIPStockMovement` records.
* **SRS Blueprint Topic**: SRS Section 10 (Production Execution) & Section 11 (Semi-Finished / WIP Inventory Routing)
* **Required User Type / Role**: `PRODUCTION`, `ADMIN`
* **Path Parameters**:
  | Parameter | Type | Required | Description | Example |
  | :--- | :--- | :--- | :--- | :--- |
  | `id` | `integer` | **Yes** | Database ID of the target `ProductionStage` (e.g. Sewing or Printing). | `4` |
* **Request Body**:
  | Field | Type | Required | Validation & Rules | Description | Example |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | `wip_item_id` | `integer` | No* | Required if `items` is not provided. Must match stage brand. | Primary key ID of single `WIPInventoryItem`. | `1` |
  | `quantity` | `integer` | No* | Min value: $1$. Cannot exceed `available_quantity` or `missing_quantity`. | Quantity of semi-finished garments to inject into this stage. | `5` |
  | `items` | `array` | No* | List of `{wip_item_id, quantity, notes}` objects from multiple semi-finished stocks. Total quantity cannot exceed `missing_quantity`. | Multiple WIP stocks to allocate. | `[{"wip_item_id": 1, "quantity": 2}, {"wip_item_id": 2, "quantity": 1}]` |
  | `notes` | `string` | No | Optional. Max 255 chars. | Operational or audit rationale. | `"Direct injection of missing blanks from multiple WIP stocks"` |

##### Example Request (Single Stock)
```http
POST /api/production/production-stages/4/add-wip/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <production_token>
Content-Type: application/json

{
  "wip_item_id": 1,
  "quantity": 5,
  "notes": "Direct injection of 5 cut blanks into Sewing line for same order"
}
```

##### Example Request (Multiple Semi-Finished Stocks)
```http
POST /api/production/production-stages/4/add-wip/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <production_token>
Content-Type: application/json

{
  "items": [
    {"wip_item_id": 1, "quantity": 2},
    {"wip_item_id": 2, "quantity": 1}
  ],
  "notes": "Bringing 3 missing pieces from multiple cut stocks to fulfill deficit"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "message": "Successfully added 5 semi-finished items from WIP to stage Sewing.",
  "stage": {
    "id": 4,
    "production_job": 1,
    "stage_name": "SEWING",
    "stage_name_display": "Sewing",
    "sequence_order": 4,
    "assigned_staff": 3,
    "assigned_staff_name": "prod_supervisor",
    "start_time": "2026-09-25T11:00:00Z",
    "completion_time": null,
    "target_quantity": 105,
    "input_quantity": 105,
    "completed_quantity": 0,
    "damaged_quantity": 0,
    "quantity_to_next_stage": 0,
    "quantity_to_inventory": 0,
    "damaged_reason": "",
    "status": "IN_PROGRESS",
    "notes": "Direct injection of 5 cut blanks into Sewing line for same order"
  },
  "wip_item": {
    "id": 1,
    "product": 1,
    "product_name": "Premium T-Shirt 220 GSM",
    "brand": 1,
    "brand_name": "Premium Brand",
    "sku": "WIP-PREM-TSHIRT-220-BLA-L-CUT",
    "colour": "Black",
    "size": "L",
    "fabric_gsm": "220 GSM",
    "stage_completed": "CUTTING",
    "stage_completed_display": "Cutting",
    "quantity_on_hand": 5,
    "reserved_quantity": 0,
    "available_quantity": 5,
    "source_order": 1,
    "source_order_code": "ORD-2026-000125",
    "notes": "Surplus 20 cut pieces stored from ORD-2026-000125"
  },
  "movement": {
    "id": 5,
    "wip_item": 1,
    "wip_sku": "WIP-PREM-TSHIRT-220-BLA-L-CUT",
    "movement_type": "ISSUED_TO_ORDER",
    "quantity": -5,
    "order": 1,
    "order_code": "ORD-2026-000125",
    "target_stage": "SEWING",
    "reference": "Stage #4 (Sewing) Added WIP",
    "logged_by": 3,
    "logged_by_name": "prod_supervisor",
    "notes": "Added 5 semi-finished pieces from WIP to stage Sewing on ORD-2026-000125"
  }
}
```

##### Error Responses
```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": "Insufficient available WIP stock. Requested: 15, Available: 5."
}
```
```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": "WIP item brand 'Standard Brand' does not match job brand 'Premium Brand'."
}
```

---

### 12. Delivery & Dispatch Management

#### `GET /api/delivery/deliveries/`
* **Summary**: List delivery records across orders with courier tracking, delivery addresses, and delivery workflow status (`READY`, `DELIVERY_PENDING`, `DISPATCHED`, `OUT_FOR_DELIVERY`, `DELIVERED`).
* **SRS Blueprint Topic**: SRS Section 12 (Delivery Management) & Section 16
* **Required User Type / Role**: Authenticated staff (`DELIVERY`, `ADMIN`, `SALES`)
* **Query Parameters**:
  - `brand`: Filter by Brand ID
  - `status`: Filter by status (`READY`, `DISPATCHED`, `DELIVERED`, etc.)
  - `courier_name`: Filter by courier partner
  - `search`: Search delivery number, order ID, tracking number, or customer name

##### Example Request
```http
GET /api/delivery/deliveries/?status=READY HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "delivery_number": "DEL-2026-000001",
    "order": 1,
    "order_id": "ORD-2026-000125",
    "brand": 1,
    "brand_name": "Premium Brand",
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
    "status": "READY",
    "courier_name": "",
    "tracking_number": "",
    "dispatched_date": null,
    "estimated_delivery_date": null,
    "actual_delivery_date": null
  }
]
```

---

#### `POST /api/delivery/deliveries/`
* **Summary**: Create a delivery record for a completed order.
* **SRS Blueprint Topic**: SRS Section 12 (Delivery Management) & Section 16
* **Required User Type / Role**: `DELIVERY`, `ADMIN`

##### Example Request
```http
POST /api/delivery/deliveries/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "order": 1,
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "status": "READY"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 1,
  "delivery_number": "DEL-2026-000001",
  "order": 1,
  "order_code": "ORD-2026-000125",
  "brand_name": "Premium Brand",
  "customer_name": "Kasun Perera",
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "status": "READY",
  "status_display": "Ready"
}
```

---

#### `POST /api/delivery/deliveries/{id}/dispatch/`
* **Summary**: Dispatch package with courier partner and record tracking number. Advances Order status to `DELIVERY`.
* **SRS Blueprint Topic**: SRS Section 12 (Courier Dispatch)
* **Required User Type / Role**: `DELIVERY`, `ADMIN`

##### Example Request
```http
POST /api/delivery/deliveries/1/dispatch/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "courier_name": "Pronto Logistics Express",
  "tracking_number": "PRN-LK-9948201",
  "estimated_delivery_date": "2026-09-26",
  "delivery_notes": "2 master cartons, contact Kasun Perera on delivery"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "delivery_number": "DEL-2026-000001",
  "status": "DISPATCHED",
  "courier_name": "Pronto Logistics Express",
  "tracking_number": "PRN-LK-9948201",
  "dispatched_date": "2026-09-25T12:00:00Z",
  "estimated_delivery_date": "2026-09-26"
}
```

---

#### `POST /api/delivery/deliveries/{id}/mark-delivered/`
* **Summary**: Confirm successful physical delivery and recipient handover. Advances Order status to `INVOICE`.
* **SRS Blueprint Topic**: SRS Section 12 (Proof of Delivery)
* **Required User Type / Role**: `DELIVERY`, `ADMIN`

##### Example Request
```http
POST /api/delivery/deliveries/1/mark-delivered/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "recipient_name": "Kasun Perera (Head of Procurement)",
  "notes": "Cartons inspected and received in good condition"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "delivery_number": "DEL-2026-000001",
  "status": "DELIVERED",
  "actual_delivery_date": "2026-09-26T09:45:00Z",
  "recipient_name": "Kasun Perera (Head of Procurement)"
}
```

---

#### `GET /api/delivery/deliveries/{id}/delivery-note/`
* **Summary**: Generate printable official delivery note displaying brand identity, customer destination, order number, package quantities, and item breakdown.
* **SRS Blueprint Topic**: SRS Section 12 (Printable Delivery Note)
* **Required User Type / Role**: `DELIVERY`, `ADMIN`, `SALES`

##### Example Request
```http
GET /api/delivery/deliveries/1/delivery-note/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "document_title": "OFFICIAL DELIVERY NOTE",
  "delivery_number": "DEL-2026-000001",
  "order_id": "ORD-2026-000125",
  "brand": {
    "name": "Premium Brand",
    "company": "Your Company (Pvt) Ltd",
    "positioning": "High Quality / Premium (220 GSM)"
  },
  "customer": {
    "company_name": "Apex Global Technologies (Pvt) Ltd",
    "contact_person": "Kasun Perera",
    "phone": "+94 77 987 6543",
    "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya"
  },
  "dispatch_details": {
    "courier_name": "Pronto Logistics Express",
    "tracking_number": "PRN-LK-9948201",
    "dispatched_date": "2026-09-25T12:00:00Z",
    "status": "DELIVERED"
  },
  "items": [
    {
      "product_name": "Premium T-Shirt – 220 GSM",
      "colour": "Black",
      "size": "L",
      "fabric_gsm": "220 GSM",
      "quantity": 500,
      "printing_method": "3-Colour Screen Print"
    }
  ],
  "total_packages_or_pieces": 500,
  "special_instructions": "",
  "issued_at": "2026-09-26T10:00:00Z"
}
```

---

### 13. Billing, Invoices, Deposits & Payments

#### `GET /api/billing/invoices/`
* **Summary**: List customer invoices with financial amounts, deposit percentage, paid/balance status, and payment terms.
* **SRS Blueprint Topic**: SRS Section 13 (Invoicing System) & Section 16 (Accounts/Admin manage; Sales view)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN` (Full CRUD); `SALES` (Read-only)
* **Query Parameters**:
  - `brand`: Filter by Brand ID (`1` = Premium Brand, `2` = Standard Brand)
  - `customer`: Filter by Customer ID
  - `order`: Filter by Order ID
  - `status`: Filter by invoice status (`DRAFT`, `ISSUED`, `PARTIALLY_PAID`, `PAID`, `CANCELLED`)
  - `is_deposit_only`: Filter deposit-only invoices (`true`/`false`)
  - `search`: Search by invoice number, order code, or customer contact

##### Example Request
```http
GET /api/billing/invoices/?brand=1&status=ISSUED HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "invoice_number": "INV-2026-000125",
    "order": 1,
    "order_code": "ORD-2026-000125",
    "quotation": 1,
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "brand": 1,
    "brand_name": "Premium Brand",
    "invoice_date": "2026-09-25",
    "due_date": "2026-10-09",
    "deposit_percentage": "60.00",
    "deposit_amount": "450000.00",
    "payment_terms": "60.00% Deposit (Rs. 450000.00) required to confirm order; balance payable upon completion/delivery.",
    "is_deposit_only": false,
    "subtotal": "750000.00",
    "discount_amount": "15000.00",
    "tax_amount": "0.00",
    "delivery_fee": "5000.00",
    "total_amount": "750000.00",
    "paid_amount": "0.00",
    "balance_amount": "750000.00",
    "status": "ISSUED",
    "status_display": "Issued",
    "cancellation_reason": "",
    "created_at": "2026-09-25T08:30:00Z",
    "updated_at": "2026-09-25T08:30:00Z"
  }
]
```

---

#### `GET /api/billing/invoices/{id}/`
* **Summary**: Retrieve detailed invoice record including line items, associated payments, and generated deposit/final bills.
* **SRS Blueprint Topic**: SRS Section 13 & 14 (Unified Invoice & Receipts View)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`, `SALES`

##### Example Request
```http
GET /api/billing/invoices/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "invoice_number": "INV-2026-000125",
  "order": 1,
  "order_code": "ORD-2026-000125",
  "quotation": 1,
  "customer": 1,
  "customer_name": "Kasun Perera",
  "customer_company": "Apex Global Technologies (Pvt) Ltd",
  "brand": 1,
  "brand_name": "Premium Brand",
  "invoice_date": "2026-09-25",
  "due_date": "2026-10-09",
  "deposit_percentage": "60.00",
  "deposit_amount": "450000.00",
  "payment_terms": "60.00% Deposit (Rs. 450000.00) required to confirm order; balance payable upon completion/delivery.",
  "is_deposit_only": false,
  "subtotal": "750000.00",
  "discount_amount": "15000.00",
  "tax_amount": "0.00",
  "delivery_fee": "5000.00",
  "total_amount": "750000.00",
  "paid_amount": "450000.00",
  "balance_amount": "300000.00",
  "status": "PARTIALLY_PAID",
  "status_display": "Partially Paid",
  "cancellation_reason": "",
  "items": [
    {
      "id": 1,
      "invoice": 1,
      "product_name": "Premium T-Shirt – 220 GSM",
      "description": "Black / 7XL (220 GSM) - 3-Colour Screen Print",
      "quantity": 500,
      "unit_price": "1500.00",
      "total_price": "750000.00"
    }
  ],
  "payments": [
    {
      "id": 1,
      "payment_id": "PAY-2026-000001",
      "order": 1,
      "order_code": "ORD-2026-000125",
      "invoice": 1,
      "customer": 1,
      "customer_name": "Kasun Perera",
      "customer_company": "Apex Global Technologies (Pvt) Ltd",
      "amount": "450000.00",
      "payment_type": "DEPOSIT",
      "payment_type_display": "Advance Deposit",
      "payment_method": "BANK_TRANSFER",
      "payment_method_display": "Bank Transfer",
      "reference_number": "WIRE-DEP-99882",
      "payment_date": "2026-09-25",
      "notes": "Advance 60% wire transfer verified by accounts",
      "recorded_by": 5,
      "recorded_by_name": "accountant",
      "created_at": "2026-09-25T10:15:00Z"
    }
  ],
  "bills": [
    {
      "id": 1,
      "bill_number": "BILL-2026-000001",
      "invoice": 1,
      "invoice_number": "INV-2026-000125",
      "order": 1,
      "order_code": "ORD-2026-000125",
      "customer": 1,
      "customer_name": "Kasun Perera",
      "customer_company": "Apex Global Technologies (Pvt) Ltd",
      "brand": 1,
      "brand_name": "Premium Brand",
      "amount": "450000.00",
      "is_deposit_only": true,
      "deposit_percentage": "60.00",
      "total_order_amount": "750000.00",
      "balance_remaining": "300000.00",
      "bill_date": "2026-09-25",
      "notes": "Deposit amount only (60.00%). Balance payable upon delivery.",
      "created_at": "2026-09-25T10:15:00Z"
    }
  ],
  "created_at": "2026-09-25T08:30:00Z",
  "updated_at": "2026-09-25T10:15:00Z"
}
```

---

#### `POST /api/billing/invoices/generate-from-order/`
* **Summary**: Automatically generate an invoice from order line items with structured payment terms and configurable deposit percentage (default **60.00%**).
* **SRS Blueprint Topic**: SRS Section 13 (Invoicing System) & Section 16 (Accounts/Admin)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`
* **Key Fields**:
  - `deposit_percentage`: Percentage required to start production (defaults to `60.00`). Automatically calculates `deposit_amount` and formats `payment_terms`.

##### Example Request
```http
POST /api/billing/invoices/generate-from-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "order_id": "ORD-2026-000125",
  "due_days": 14,
  "deposit_percentage": 60.00
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 1,
  "invoice_number": "INV-2026-000125",
  "order": 1,
  "order_code": "ORD-2026-000125",
  "customer": 1,
  "customer_name": "Kasun Perera",
  "customer_company": "Apex Global Technologies (Pvt) Ltd",
  "brand": 1,
  "brand_name": "Premium Brand",
  "invoice_date": "2026-09-25",
  "due_date": "2026-10-09",
  "deposit_percentage": "60.00",
  "deposit_amount": "450000.00",
  "payment_terms": "60.00% Deposit (Rs. 450000.00) required to confirm order; balance payable upon completion/delivery.",
  "is_deposit_only": false,
  "subtotal": "750000.00",
  "discount_amount": "15000.00",
  "tax_amount": "0.00",
  "delivery_fee": "5000.00",
  "total_amount": "750000.00",
  "paid_amount": "0.00",
  "balance_amount": "750000.00",
  "status": "ISSUED",
  "items": [
    {
      "id": 1,
      "product_name": "Premium T-Shirt – 220 GSM",
      "description": "Black / L (220 GSM) - 3-Colour Screen Print",
      "quantity": 500,
      "unit_price": "1500.00",
      "total_price": "750000.00"
    }
  ]
}
```

---

#### `POST /api/billing/invoices/{id}/convert-to-order/`
* **Summary**: Converts Invoice to an active Order when the customer agrees and pays the required deposit amount.
* **Automated Actions**:
  1. Activates or creates the Order with configured `production_process_order` and `start_from_stage`.
  2. Automatically records a `Payment` transaction for the deposit amount (`payment_type="DEPOSIT"`).
  3. Automatically creates an official `Bill` / receipt for the deposit amount with `is_deposit_only=True` explicitly stating it is for deposit only.
  4. Automatically advances order status to `DEPOSIT_RECEIVED` and allocates inventory blank garments.
* **SRS Blueprint Topic**: SRS Section 13 & 14 (Automated Invoice Conversion & Deposit Payment Recording)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`

##### Example Request
```http
POST /api/billing/invoices/1/convert-to-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "payment_method": "BANK_TRANSFER",
  "reference_number": "WIRE-DEP-99882",
  "production_process_order": [
    "CUTTING",
    "PRINTING",
    "EMBROIDERY",
    "SEWING",
    "FINISHING",
    "PACKING"
  ],
  "start_from_stage": "CUTTING",
  "notes": "Advance 60% wire transfer verified by accounts"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "message": "Invoice successfully converted to order with automated deposit payment and deposit bill.",
  "order": {
    "order_id": "ORD-2026-000125",
    "status": "DEPOSIT_RECEIVED",
    "total_amount": "750000.00",
    "paid_amount": "450000.00",
    "balance_amount": "300000.00"
  },
  "payment": {
    "payment_id": "PAY-2026-000001",
    "amount": "450000.00",
    "payment_type": "DEPOSIT",
    "payment_method": "BANK_TRANSFER",
    "reference_number": "WIRE-DEP-99882"
  },
  "bill": {
    "bill_number": "BILL-2026-000001",
    "amount": "450000.00",
    "is_deposit_only": true,
    "deposit_percentage": "60.00",
    "total_order_amount": "750000.00",
    "balance_remaining": "300000.00",
    "notes": "Deposit amount only (60.00%). Balance payable upon delivery."
  }
}
```

---

#### `GET /api/billing/bills/`
* **Summary**: List official Bills and Deposit Receipts generated for customers across orders.
* **SRS Blueprint Topic**: SRS Section 13 & 14 (Deposit Billing & Official Receipts)
* **Required User Type / Role**: Authenticated staff (`ACCOUNTS`, `ADMIN`, `SALES`)
* **Query Parameters**:
  - `order`: Filter by Order ID
  - `invoice`: Filter by Invoice ID
  - `customer`: Filter by Customer ID
  - `is_deposit_only`: Filter by deposit-only status (`true`/`false`)
  - `search`: Search by bill number, order code, invoice number, or customer contact

##### Example Request
```http
GET /api/billing/bills/?is_deposit_only=true HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "bill_number": "BILL-2026-000001",
    "invoice": 1,
    "invoice_number": "INV-2026-000125",
    "order": 1,
    "order_code": "ORD-2026-000125",
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "brand": 1,
    "brand_name": "Premium Brand",
    "amount": "450000.00",
    "is_deposit_only": true,
    "deposit_percentage": "60.00",
    "total_order_amount": "750000.00",
    "balance_remaining": "300000.00",
    "bill_date": "2026-09-25",
    "notes": "Deposit amount only (60.00%). Balance payable upon delivery.",
    "created_at": "2026-09-25T10:15:00Z"
  }
]
```

---

#### `GET /api/billing/bills/{id}/`
* **Summary**: Retrieve detailed record of an official customer bill or deposit receipt.
* **SRS Blueprint Topic**: SRS Section 13 & 14 (Customer Deposit Receipt Verification)
* **Required User Type / Role**: Authenticated staff (`ACCOUNTS`, `ADMIN`, `SALES`)

##### Example Request
```http
GET /api/billing/bills/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "bill_number": "BILL-2026-000001",
  "invoice": 1,
  "invoice_number": "INV-2026-000125",
  "order": 1,
  "order_code": "ORD-2026-000125",
  "customer": 1,
  "customer_name": "Kasun Perera",
  "customer_company": "Apex Global Technologies (Pvt) Ltd",
  "brand": 1,
  "brand_name": "Premium Brand",
  "amount": "450000.00",
  "is_deposit_only": true,
  "deposit_percentage": "60.00",
  "total_order_amount": "750000.00",
  "balance_remaining": "300000.00",
  "bill_date": "2026-09-25",
  "notes": "Deposit amount only (60.00%). Balance payable upon delivery.",
  "created_at": "2026-09-25T10:15:00Z"
}
```

#### `POST /api/billing/bills/{id}/cancel/`
* **Summary**: Soft-cancellation of an official bill / deposit receipt. Marks status as `CANCELLED`, records cancellation reason, cancellation timestamp, and tracks the cancelling user.
* **SRS Blueprint Topic**: SRS Section 13, Section 14 & Section 16 (Deposit Bills & Audit Integrity)
* **Required User Type / Role**: `ADMIN` (Only Admin users can cancel bills)
* **Body Parameters**:
  - `reason` (string, optional): Reason for bill cancellation.

##### Example Request
```http
POST /api/billing/bills/1/cancel/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "reason": "Deposit refunded due to order adjustment"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Bill BILL-2026-000001 marked as CANCELLED.",
  "bill": {
    "id": 1,
    "bill_number": "BILL-2026-000001",
    "invoice": 1,
    "invoice_number": "INV-2026-000125",
    "order": 1,
    "order_code": "ORD-2026-000125",
    "customer": 1,
    "amount": "450000.00",
    "is_deposit_only": true,
    "status": "CANCELLED",
    "status_display": "Cancelled",
    "cancellation_reason": "Deposit refunded due to order adjustment",
    "cancelled_at": "2026-10-15T14:10:00Z",
    "cancelled_by": 1,
    "cancelled_by_name": "admin_user"
  }
}
```

---

#### `POST /api/billing/invoices/{id}/cancel/`
* **Summary**: Soft-cancellation of an invoice. Marks status as `CANCELLED` per SRS Section 13 rather than permanently deleting. Sets cancellation reason, timestamp, and cancelling user.
* **SRS Blueprint Topic**: SRS Section 13 (Invoice Cancellation) & Section 16
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`
* **Body Parameters**:
  - `reason` (string, required): Specific reason explaining invoice cancellation.

##### Example Request
```http
POST /api/billing/invoices/1/cancel/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "reason": "Customer requested separate split invoices across 2 business units"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Invoice INV-2026-000125 marked as CANCELLED.",
  "invoice": {
    "id": 1,
    "invoice_number": "INV-2026-000125",
    "order": 1,
    "order_code": "ORD-2026-000125",
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "brand": 1,
    "brand_name": "Premium Brand",
    "total_amount": "750000.00",
    "paid_amount": "0.00",
    "balance_amount": "750000.00",
    "status": "CANCELLED",
    "status_display": "Cancelled",
    "cancellation_reason": "Customer requested separate split invoices across 2 business units",
    "cancelled_at": "2026-10-15T14:15:00Z",
    "cancelled_by": 1,
    "cancelled_by_name": "admin_user"
  }
}
```

---

#### `GET /api/billing/payments/`
* **Summary**: List customer payments across orders with payment type, method, reference numbers, and timestamps.
* **SRS Blueprint Topic**: SRS Section 14 (Payment Ledger & Audit)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`, `SALES`
* **Query Parameters**:
  - `order`: Filter by Order ID
  - `invoice`: Filter by Invoice ID
  - `customer`: Filter by Customer ID
  - `payment_type`: Filter by payment type (`DEPOSIT`, `BALANCE`, `FULL`, `REFUND`)
  - `payment_method`: Filter by payment method (`BANK_TRANSFER`, `CHEQUE`, `CASH`, `CARD`, `ONLINE_PAYMENT`)
  - `search`: Search by payment ID, reference number, or order code

##### Example Request
```http
GET /api/billing/payments/?order=1 HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
[
  {
    "id": 1,
    "payment_id": "PAY-2026-000001",
    "order": 1,
    "order_code": "ORD-2026-000125",
    "invoice": 1,
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "amount": "450000.00",
    "payment_type": "DEPOSIT",
    "payment_type_display": "Advance Deposit",
    "payment_method": "BANK_TRANSFER",
    "payment_method_display": "Bank Transfer",
    "reference_number": "WIRE-DEP-99882",
    "payment_date": "2026-09-25",
    "receipt_file": null,
    "notes": "Advance 60% wire transfer verified by accounts",
    "recorded_by": 5,
    "recorded_by_name": "accountant",
    "created_at": "2026-09-25T10:15:00Z"
  }
]
```

---

#### `GET /api/billing/payments/{id}/`
* **Summary**: Retrieve detailed transaction record for an individual customer payment.
* **SRS Blueprint Topic**: SRS Section 14 (Payment Detail Verification)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`, `SALES`

##### Example Request
```http
GET /api/billing/payments/1/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "id": 1,
  "payment_id": "PAY-2026-000001",
  "order": 1,
  "order_code": "ORD-2026-000125",
  "invoice": 1,
  "customer": 1,
  "customer_name": "Kasun Perera",
  "customer_company": "Apex Global Technologies (Pvt) Ltd",
  "amount": "450000.00",
  "payment_type": "DEPOSIT",
  "payment_type_display": "Advance Deposit",
  "payment_method": "BANK_TRANSFER",
  "payment_method_display": "Bank Transfer",
  "reference_number": "WIRE-DEP-99882",
  "payment_date": "2026-09-25",
  "receipt_file": null,
  "notes": "Advance 60% wire transfer verified by accounts",
  "recorded_by": 5,
  "recorded_by_name": "accountant",
  "created_at": "2026-09-25T10:15:00Z"
}
```

---

#### `POST /api/billing/payments/`
* **Summary**: Record customer payment. Handles separate deposit vs. balance payments per SRS Section 14. Automatically updates order and invoice `paid_amount` and `balance_amount`.
* **SRS Blueprint Topic**: SRS Section 14 (Payment Tracking)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`

##### Example Request
```http
POST /api/billing/payments/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "order": 1,
  "invoice": 1,
  "amount": "375000.00",
  "payment_type": "BALANCE",
  "payment_method": "BANK_TRANSFER",
  "reference_number": "COMM-WIRE-100293",
  "payment_date": "2026-09-26",
  "notes": "Remaining 50% balance settled upon delivery verification"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 2,
  "payment_id": "PAY-2026-000002",
  "order": 1,
  "order_code": "ORD-2026-000125",
  "invoice": 1,
  "customer": 1,
  "customer_name": "Kasun Perera",
  "amount": "375000.00",
  "payment_type": "BALANCE",
  "payment_type_display": "Balance Payment",
  "payment_method": "BANK_TRANSFER",
  "payment_method_display": "Bank Transfer",
  "reference_number": "COMM-WIRE-100293",
  "payment_date": "2026-09-26",
  "notes": "Remaining 50% balance settled upon delivery verification",
  "recorded_by": 5,
  "recorded_by_name": "accountant",
  "created_at": "2026-09-26T11:00:00Z"
}
```

#### `POST /api/billing/payments/{id}/cancel/`
* **Summary**: Soft-cancellation of a payment record. Marks status as `CANCELLED`, records cancellation reason, cancellation timestamp, and cancelling user. **Automatically recalculates Order and Invoice financials** (decreases `paid_amount`, increases `balance_amount`, and reverts `PAYMENT_COMPLETED` or `DEPOSIT_RECEIVED` status as needed). Customer `total_paid` and executive dashboards automatically exclude cancelled payments.
* **SRS Blueprint Topic**: SRS Section 14 & Section 16 (Payment Ledger, Audit & Financial Recalculation)
* **Required User Type / Role**: `ADMIN` (Only Admin users can cancel payment records)
* **Body Parameters**:
  - `reason` (string, optional): Specific reason for payment cancellation (e.g. "Cheque dishonoured", "Transaction reversed").

##### Example Request
```http
POST /api/billing/payments/2/cancel/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "reason": "Cheque bounced - dishonoured by bank"
}
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "status": "Payment PAY-2026-000002 marked as CANCELLED.",
  "payment": {
    "id": 2,
    "payment_id": "PAY-2026-000002",
    "order": 1,
    "order_code": "ORD-2026-000125",
    "invoice": 1,
    "customer": 1,
    "customer_name": "Kasun Perera",
    "customer_company": "Apex Global Technologies (Pvt) Ltd",
    "amount": "375000.00",
    "status": "CANCELLED",
    "status_display": "Cancelled",
    "payment_type": "BALANCE",
    "payment_type_display": "Balance Payment",
    "payment_method": "BANK_TRANSFER",
    "reference_number": "COMM-WIRE-100293",
    "payment_date": "2026-09-26",
    "cancellation_reason": "Cheque bounced - dishonoured by bank",
    "cancelled_at": "2026-10-15T14:20:00Z",
    "cancelled_by": 1,
    "cancelled_by_name": "admin_user",
    "created_at": "2026-09-26T11:00:00Z"
  },
  "order": {
    "order_id": "ORD-2026-000125",
    "paid_amount": "375000.00",
    "balance_amount": "375000.00",
    "status": "INVOICE"
  }
}
```

---

### 14. Analytics, Profit Tracking & Automated Alerts

> **Isolation Note**: `/api/analytics/dashboard/`, `/api/analytics/profit/`, `/api/analytics/alerts/`, and `/api/analytics/reports/` report strictly on **`Zevora Custom`** data only (`Brand.code == "ZEVORA_CUSTOM"`). For Gemora reports, see [Section 24](#24-gemora-complete-report-endpoints-custom-time-periods).

#### `GET /api/analytics/dashboard/`
* **Summary**: Main Executive KPI Dashboard. Aggregates revenue, collection, outstanding balances, order status breakdown, two-brand comparison, and urgent action summaries.
* **SRS Blueprint Topic**: SRS Section 23 (Executive Dashboard) & Section 16
* **Required User Type / Role**: Authenticated staff

##### Example Request
```http
GET /api/analytics/dashboard/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "financial_kpis": {
    "total_revenue": "1500000.00",
    "total_collected": "750000.00",
    "total_outstanding": "750000.00"
  },
  "order_kpis": {
    "total_orders": 3,
    "active_orders": 2,
    "status_breakdown": {
      "ORDER_CONFIRMED": 1,
      "PRODUCTION": 1,
      "READY_FOR_DELIVERY": 1
    }
  },
  "brand_comparison": [
    {
      "brand_id": 1,
      "brand_name": "Premium Brand",
      "positioning": "High Quality / Premium (220 GSM)",
      "revenue": "1100000.00",
      "orders_count": 2
    },
    {
      "brand_id": 2,
      "brand_name": "Standard Brand",
      "positioning": "Low Cost / Standard (160 GSM)",
      "revenue": "400000.00",
      "orders_count": 1
    }
  ],
  "action_alerts_summary": {
    "pending_artwork_approvals": 1,
    "orders_ready_for_delivery": 1,
    "low_stock_items": 1,
    "overdue_invoices": 0,
    "new_inquiries": 1
  }
}
```

---

#### `GET /api/analytics/profit/`
* **Summary**: Profit Tracking Report implementing SRS formula:
  $$\text{Revenue} - \text{T-shirt cost} - \text{Printing cost} - \text{Labour} - \text{Packaging} - \text{Delivery} - \text{Other expenses} = \text{Profit}$$
* **SRS Blueprint Topic**: SRS Section 15 (Profit Tracking) & Section 16 (Accounts/Admin)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`
* **Query Parameters**:
  - `view`: Report aggregation dimension (`by_order`, `by_brand`, `by_month`)
  - `order_id`: Filter profit report for a specific Order ID
  - `brand`: Filter profit report by Brand ID

##### Example Request
```http
GET /api/analytics/profit/?view=by_order&order_id=ORD-2026-000125 HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "profit_by_order": [
    {
      "order_id": "ORD-2026-000125",
      "brand": "Premium Brand",
      "customer": "Apex Global Technologies (Pvt) Ltd",
      "revenue": "750000.00",
      "costs": {
        "TSHIRT_COST": "325000.00",
        "PRINTING_COST": "75000.00",
        "LABOUR": "50000.00",
        "PACKAGING": "15000.00",
        "DELIVERY": "5000.00",
        "OTHER": "5000.00"
      },
      "total_cost": "475000.00",
      "net_profit": "275000.00",
      "profit_margin_percent": 36.67
    }
  ]
}
```

---

#### `GET /api/analytics/alerts/`
* **Summary**: Real-time evaluation of all 6 mandatory automatic alert criteria (Delivery approaching, Payment overdue, Stock below minimum, Artwork approval pending, Deposit pending, Order ready for delivery). Filterable by staff role.
* **SRS Blueprint Topic**: SRS Section 18 (Automatic Alerts & Notifications)
* **Required User Type / Role**: Authenticated staff
* **Query Parameters**:
  - `for_my_role`: Boolean (`true` to filter strictly to the authenticated user's department)

##### Example Request
```http
GET /api/analytics/alerts/?for_my_role=true HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "user_role": "SALES",
  "user_type": "SALES",
  "total_alerts": 1,
  "alerts": [
    {
      "type": "ARTWORK_APPROVAL_PENDING",
      "severity": "WARNING",
      "order_id": "ORD-2026-000126",
      "title": "Artwork Approval Pending: ORD-2026-000126",
      "message": "Order confirmed but awaiting customer design sign-off.",
      "target_role": "Sales"
    }
  ]
}
```

---

#### `GET /api/analytics/reports/`
* **Summary**: Executive sales leaderboard and performance reports including sales by brand, top customers by revenue, best-selling products, and cancellation metrics.
* **SRS Blueprint Topic**: SRS Section 20 (Reports & Analytics) & Section 16 (Sales/Accounts/Admin)
* **Required User Type / Role**: `SALES`, `ACCOUNTS`, `ADMIN`

##### Example Request
```http
GET /api/analytics/reports/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "sales_by_brand": [
    {
      "brand": "Premium Brand",
      "positioning": "High Quality / Premium (220 GSM)",
      "orders_count": 2,
      "total_sales": "1100000.00"
    },
    {
      "brand": "Standard Brand",
      "positioning": "Low Cost / Standard (160 GSM)",
      "orders_count": 1,
      "total_sales": "400000.00"
    }
  ],
  "top_customers": [
    {
      "customer_id": 1,
      "customer_name": "Apex Global Technologies (Pvt) Ltd",
      "contact_person": "Kasun Perera",
      "type": "Corporate",
      "total_purchases": "750000.00",
      "orders_count": 1
    }
  ],
  "top_products": [
    {
      "product_name": "Premium T-Shirt – 220 GSM",
      "brand": "Premium Brand",
      "units_sold": 500,
      "revenue": "750000.00"
    }
  ],
  "cancelled_orders_count": 0
}
```

---

#### `POST /api/analytics/expenses/`
* **Summary**: Log an expense against an order for profit formula tracking (SRS Section 15).
* **SRS Blueprint Topic**: SRS Section 15 (Expense Logging & Profit Formula)
* **Required User Type / Role**: `ACCOUNTS`, `ADMIN`

##### Example Request
```http
POST /api/analytics/expenses/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
Content-Type: application/json
```
```json
{
  "order": 1,
  "expense_type": "PRINTING_COST",
  "amount": "75000.00",
  "description": "Special metallic ink pigments and screen preparation fee",
  "is_actual": true,
  "expense_date": "2026-09-25"
}
```

##### Example Response
```http
HTTP/1.1 201 Created
Content-Type: application/json
```
```json
{
  "id": 7,
  "order": 1,
  "order_code": "ORD-2026-000125",
  "expense_type": "PRINTING_COST",
  "expense_type_display": "Printing / Ink Cost",
  "amount": "75000.00",
  "description": "Special metallic ink pigments and screen preparation fee",
  "is_actual": true,
  "expense_date": "2026-09-25",
  "recorded_by": 5,
  "recorded_by_name": "accountant",
  "created_at": "2026-09-27T12:00:00Z"
}
```

### 15. Manufacturing Cost, Resource Expense & Executive Reports

> **Isolation Note**: `/api/reports/*` endpoints enforce `IsZevoraCustomUser` and cover strictly **`Zevora Custom`** orders and resources. Gemora reports are served separately under `/api/gemora/reports/*` ([Section 24](#24-gemora-complete-report-endpoints-custom-time-periods)).

The Reports module provides real-time financial transparency into order manufacturing expenditures, material allocations, and per-single-unit profitability.

#### Cost & Profit Calculation Principles
1. **Total Manufacturing Cost**:
   $$\text{Manufacturing Cost} = \text{Fabric Cost} + \text{Other Resources Cost} + \text{Other Production Expenses}$$
   - **Fabric Cost**: Total kilograms of fabrics allocated $\times$ unit cost per kg.
   - **Other Resources Cost**: Total custom units of other materials (inks, buttons, threads, zippers, trims) $\times$ unit cost.
   - **Other Production Expenses**: Sum of linked `OrderExpense` entries (labour, screen prep, printing, packaging, delivery, etc.).
2. **Gross Profit & Margin**:
   - $\text{Gross Profit} = \text{Order Revenue} - \text{Total Manufacturing Cost}$
   - $\text{Profit Margin \%} = \left(\frac{\text{Gross Profit}}{\text{Order Revenue}}\right) \times 100$
3. **Manufacture Process Finished Status (`is_manufacture_finished`)**:
   - `true` when the linked `ProductionJob` has status `COMPLETED` or the order has progressed to `READY_FOR_DELIVERY`, `DELIVERY`, `INVOICE`, `PAYMENT_COMPLETED`, or `ORDER_CLOSED`.
   - `false` while still in production, cutting, embroidery, sewing, quality check, or packing.
4. **Per-Item Unit Financials**:
   - Direct materials assigned to an `order_item` are attributed directly.
   - Shared order materials and general expenses are apportioned by quantity weight: $\text{Weight} = \frac{\text{Item Quantity}}{\text{Total Order Units}}$.
   - $\text{Unit Selling Price} = \text{item.unit\_price}$
   - $\text{Unit Manufacturing Cost} = \frac{\text{Item Total Cost}}{\text{item.quantity}}$
   - $\text{Unit Profit} = \text{Unit Selling Price} - \text{Unit Manufacturing Cost}$
   - $\text{Unit Margin \%} = \left(\frac{\text{Unit Profit}}{\text{Unit Selling Price}}\right) \times 100$

---

#### `GET /api/reports/manufacturing-cost/`
* **Summary**: Executive Manufacturing Cost & Profitability Report. Returns aggregate totals across all filtered orders, individual order financials, resources consumed, and line-item per-unit cost/profit breakdowns.
* **SRS Blueprint Topic**: SRS Section 15 (Profit Tracking), Section 20 (Reports) & Section 11 (Resource Costing)
* **Required User Type / Role**: `ADMIN`, `ACCOUNTS`, `SALES`
* **Query Parameters**:
  - `manufacture_finished`: Filter by finished manufacturing status (`true`, `false`, or omitted for all)
  - `brand_id`: Filter by Brand ID
  - `customer_id`: Filter by Customer ID
  - `order_id`: Search by partial/exact order code
  - `date_from`: Orders created on or after date (`YYYY-MM-DD`)
  - `date_to`: Orders created on or before date (`YYYY-MM-DD`)

##### Example Request
```http
GET /api/reports/manufacturing-cost/?manufacture_finished=true HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "report_name": "Order Manufacturing Cost & Profit Report",
  "filters_applied": {
    "manufacture_finished": true,
    "brand_id": null,
    "customer_id": null,
    "order_id": null,
    "date_from": null,
    "date_to": null
  },
  "aggregate_totals": {
    "total_orders_reported": 1,
    "finished_manufacture_orders_count": 1,
    "total_units_manufactured": 500,
    "total_revenue": "750000.00",
    "total_fabric_cost": "150000.00",
    "total_fabric_quantity_kg": "100.00",
    "total_other_resources_cost": "25000.00",
    "total_raw_material_cost": "175000.00",
    "total_other_expenses_cost": "100000.00",
    "total_manufacturing_cost": "275000.00",
    "total_gross_profit": "475000.00",
    "overall_profit_margin_percent": 63.33,
    "average_cost_per_unit": "550.00",
    "average_selling_price_per_unit": "1500.00"
  },
  "orders": [
    {
      "order_id": "ORD-2026-000125",
      "brand": "Premium Brand",
      "customer": "Apex Global Technologies (Pvt) Ltd",
      "status": "READY_FOR_DELIVERY",
      "is_manufacture_finished": true,
      "production_job_status": "COMPLETED",
      "created_at": "2026-09-25T10:00:00Z",
      "expected_delivery_date": "2026-10-15",
      "total_units_produced": 500,
      "financials": {
        "revenue": "750000.00",
        "subtotal": "750000.00",
        "fabric_cost": "150000.00",
        "fabric_quantity_kg": "100.00",
        "other_resources_cost": "25000.00",
        "total_resources_cost": "175000.00",
        "other_expenses_cost": "100000.00",
        "total_manufacturing_cost": "275000.00",
        "cost_per_unit_average": "550.00",
        "net_profit": "475000.00",
        "profit_margin_percent": 63.33
      },
      "resources_used": [
        {
          "id": 1,
          "resource_id": 1,
          "resource_name": "Single Jersey 100% Cotton 180 GSM",
          "resource_type": "FABRIC",
          "quantity_used": "100.00",
          "unit_of_measurement": "kg",
          "unit_cost": "1500.00",
          "total_cost": "150000.00",
          "order_item_id": null,
          "notes": "100 kg cotton used for order batch"
        },
        {
          "id": 2,
          "resource_id": 2,
          "resource_name": "Plastisol White Ink",
          "resource_type": "OTHER",
          "quantity_used": "10.00",
          "unit_of_measurement": "Liters",
          "unit_cost": "2500.00",
          "total_cost": "25000.00",
          "order_item_id": null,
          "notes": "10 Liters ink for chest screen print"
        }
      ],
      "items_breakdown": [
        {
          "item_id": 1,
          "product_name": "Premium T-Shirt 220 GSM",
          "size": "L",
          "colour": "Black",
          "fabric_gsm": "220 GSM",
          "printing_method": "Screen Printing",
          "quantity": 500,
          "unit_selling_price": "1500.00",
          "total_selling_price": "750000.00",
          "unit_manufacturing_cost": "550.00",
          "total_manufacturing_cost": "275000.00",
          "unit_profit": "950.00",
          "total_profit": "475000.00",
          "profit_margin_percent": 63.33
        }
      ]
    }
  ]
}
```

---

#### `GET /api/reports/finished-orders/`
* **Summary**: Convenience endpoint returning all orders whose manufacturing process has fully finished (`is_manufacture_finished = True`). Shows total cost to make each order, per-unit item costs and selling prices, and net profits.
* **SRS Blueprint Topic**: SRS Section 15 & Section 20
* **Required User Type / Role**: `ADMIN`, `ACCOUNTS`, `SALES`
* **Query Parameters**: Same filters as `/api/reports/manufacturing-cost/` (`brand_id`, `customer_id`, `order_id`, `date_from`, `date_to`).

##### Example Request
```http
GET /api/reports/finished-orders/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "report_name": "Order Manufacturing Cost & Profit Report",
  "filters_applied": {
    "manufacture_finished": true
  },
  "aggregate_totals": {
    "total_orders_reported": 1,
    "finished_manufacture_orders_count": 1,
    "total_units_manufactured": 500,
    "total_revenue": "750000.00",
    "total_manufacturing_cost": "275000.00",
    "total_gross_profit": "475000.00",
    "overall_profit_margin_percent": 63.33
  },
  "orders": [
    {
      "order_id": "ORD-2026-000125",
      "brand": "Premium Brand",
      "customer": "Apex Global Technologies (Pvt) Ltd",
      "status": "READY_FOR_DELIVERY",
      "is_manufacture_finished": true,
      "total_units_produced": 500,
      "financials": {
        "revenue": "750000.00",
        "total_manufacturing_cost": "275000.00",
        "net_profit": "475000.00",
        "profit_margin_percent": 63.33,
        "cost_per_unit_average": "550.00"
      }
    }
  ]
}
```

---

#### `GET /api/reports/orders/{order_id}/cost-breakdown/`
* **Summary**: Single order detailed manufacturing cost, resource consumption, customer billing status, and per-unit item profit report. Look up by numeric database ID or string order code (e.g. `ORD-2026-000125`).
* **SRS Blueprint Topic**: SRS Section 15 (Single Order Profit Breakdown)
* **Required User Type / Role**: `ADMIN`, `ACCOUNTS`, `SALES`

##### Example Request
```http
GET /api/reports/orders/ORD-2026-000125/cost-breakdown/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "order_id": "ORD-2026-000125",
  "brand": "Premium Brand",
  "customer": "Apex Global Technologies (Pvt) Ltd",
  "status": "READY_FOR_DELIVERY",
  "is_manufacture_finished": true,
  "production_job_status": "COMPLETED",
  "created_at": "2026-09-25T10:00:00Z",
  "expected_delivery_date": "2026-10-15",
  "total_units_produced": 500,
  "customer_details": {
    "id": 1,
    "company_name": "Apex Global Technologies (Pvt) Ltd",
    "contact_person": "Kasun Perera",
    "email": "kasun@apex.lk",
    "phone": "+94 77 987 6543"
  },
  "brand_details": {
    "id": 1,
    "name": "Premium Brand",
    "positioning": "High Quality / Premium (220 GSM)"
  },
  "billing_status": {
    "subtotal": "750000.00",
    "total_amount": "750000.00",
    "paid_amount": "750000.00",
    "balance_amount": "0.00",
    "deposit_required": "450000.00"
  },
  "financials": {
    "revenue": "750000.00",
    "subtotal": "750000.00",
    "fabric_cost": "150000.00",
    "fabric_quantity_kg": "100.00",
    "other_resources_cost": "25000.00",
    "total_resources_cost": "175000.00",
    "other_expenses_cost": "100000.00",
    "total_manufacturing_cost": "275000.00",
    "cost_per_unit_average": "550.00",
    "net_profit": "475000.00",
    "profit_margin_percent": 63.33
  },
  "resources_used": [
    {
      "id": 1,
      "resource_id": 1,
      "resource_name": "Single Jersey 100% Cotton 180 GSM",
      "resource_type": "FABRIC",
      "quantity_used": "100.00",
      "unit_of_measurement": "kg",
      "unit_cost": "1500.00",
      "total_cost": "150000.00",
      "order_item_id": null,
      "notes": "100 kg cotton used for order batch"
    }
  ],
  "items_breakdown": [
    {
      "item_id": 1,
      "product_name": "Premium T-Shirt 220 GSM",
      "size": "L",
      "colour": "Black",
      "fabric_gsm": "220 GSM",
      "printing_method": "Screen Printing",
      "quantity": 500,
      "unit_selling_price": "1500.00",
      "total_selling_price": "750000.00",
      "unit_manufacturing_cost": "550.00",
      "total_manufacturing_cost": "275000.00",
      "unit_profit": "950.00",
      "total_profit": "475000.00",
      "profit_margin_percent": 63.33
    }
  ]
}
```

---

#### `GET /api/reports/resources-expense/`
* **Summary**: Raw Material Purchases & Resource Expenses Report. Provides breakdown of fabric expenses (in kg) vs other resource expenses (by custom unit), current warehouse inventory stock valuations, and historical consumption in production orders.
* **SRS Blueprint Topic**: SRS Section 11 (Resource Valuation) & Section 15 (Material Cost Accounting)
* **Required User Type / Role**: `ADMIN`, `ACCOUNTS`, `SALES`, `STORE_KEEPER`
* **Query Parameters**:
  - `resource_type`: Filter by type (`FABRIC` or `OTHER`)
  - `resource_id`: Filter by specific Resource ID
  - `date_from`: Purchases on or after date (`YYYY-MM-DD`)
  - `date_to`: Purchases on or before date (`YYYY-MM-DD`)

##### Example Request
```http
GET /api/reports/resources-expense/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <access_token>
```

##### Example Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
```
```json
{
  "report_name": "Resource Purchases & Raw Material Expenses Report",
  "summary": {
    "total_purchases_expense": "175000.00",
    "fabric_purchases": {
      "total_cost": "150000.00",
      "total_quantity_kg": "100.00",
      "avg_cost_per_kg": "1500.00"
    },
    "other_resources_purchases": {
      "total_cost": "25000.00",
      "purchase_count": 2
    },
    "current_inventory": {
      "total_stock_valuation": "115000.00",
      "fabric_in_stock_kg": "60.00",
      "total_active_resources": 3
    },
    "used_in_production_orders": {
      "fabric_used_kg": "40.00",
      "fabric_used_cost": "60000.00",
      "other_resources_used_cost": "10000.00",
      "total_materials_cost_consumed": "70000.00"
    }
  },
  "stock_inventory": [
    {
      "id": 1,
      "name": "Single Jersey 100% Cotton 180 GSM",
      "resource_type": "FABRIC",
      "unit_of_measurement": "kg",
      "current_stock_quantity": "60.00",
      "unit_cost": "1500.00",
      "stock_valuation": "90000.00",
      "reorder_level": "30.00",
      "is_low_stock": false
    }
  ],
  "purchases": [
    {
      "id": 1,
      "resource_id": 1,
      "resource_name": "Single Jersey 100% Cotton 180 GSM",
      "resource_type": "FABRIC",
      "quantity": "100.00",
      "unit_of_measurement": "kg",
      "unit_cost": "1500.00",
      "total_cost": "150000.00",
      "supplier_name": "Hayleys Fabrics PLC",
      "invoice_number": "INV-HF-9901",
      "purchase_date": "2026-09-20",
      "recorded_by": "store_keeper",
      "notes": "100 kg combed cotton fabric rolls"
    }
  ]
}
```

---

### 16. Gemora Shops & Contact Details

> All endpoints under `/api/gemora/*` are strictly isolated to **`Gemora`** (`GEMORA`) users and `Superusers`. Zevora Custom non-superuser users receive `403 Forbidden`.

#### `GET /api/gemora/shops/` & `POST /api/gemora/shops/`
* **Summary**: List or create wholesale buyer shops (replaces `Customer` in Gemora). Tracks contact details, credit limit, optional per-shop `default_payment_stages`, and computed financial totals (`total_order_value`, `total_confirmed_paid`, `total_pending_incoming`, `outstanding_balance`).
* **Required Role**: Read: `ADMIN`, `SALES`, `SALESMAN`, `ACCOUNTS`, `DELIVERY`, `PRODUCTION`, `STORE_KEEPER` | Write: `ADMIN`, `SALES`
* **Query Parameters**: `city`, `district`, `is_active`, `search` (`shop_code`, `shop_name`, `owner_name`, `contact_person`, `phone`, `email`, `city`), `ordering` (`shop_name`, `created_at`, `credit_limit`).

##### Example Request (`POST /api/gemora/shops/`)
```json
{
  "shop_name": "StyleHub Fashion Mart",
  "owner_name": "Nimal Jayasuriya",
  "contact_person": "Nimal Jayasuriya",
  "phone": "+94 77 222 3344",
  "secondary_phone": "+94 11 273 4455",
  "whatsapp": "+94 77 222 3344",
  "email": "orders@stylehub.lk",
  "address": "120 Galle Road, Dehiwala",
  "city": "Dehiwala",
  "district": "Colombo",
  "postal_code": "10350",
  "business_registration_no": "BR-445566",
  "tax_number": "VAT-99001122",
  "credit_limit": "500000.00",
  "default_payment_stages": [
    {"stage_name": "Advance Deposit", "percentage": 40},
    {"stage_name": "Pre-Dispatch", "percentage": 30},
    {"stage_name": "Final Settlement", "percentage": 30}
  ]
}
```

##### Example Response (`201 Created`)
```json
{
  "id": 1,
  "shop_code": "SHP-2027-000001",
  "shop_name": "StyleHub Fashion Mart",
  "owner_name": "Nimal Jayasuriya",
  "contact_person": "Nimal Jayasuriya",
  "phone": "+94 77 222 3344",
  "secondary_phone": "+94 11 273 4455",
  "whatsapp": "+94 77 222 3344",
  "email": "orders@stylehub.lk",
  "address": "120 Galle Road, Dehiwala",
  "city": "Dehiwala",
  "district": "Colombo",
  "postal_code": "10350",
  "business_registration_no": "BR-445566",
  "tax_number": "VAT-99001122",
  "credit_limit": "500000.00",
  "default_payment_stages": [
    {"stage_name": "Advance Deposit", "percentage": 40},
    {"stage_name": "Pre-Dispatch", "percentage": 30},
    {"stage_name": "Final Settlement", "percentage": 30}
  ],
  "notes": "",
  "is_active": true,
  "total_order_value": "0.00",
  "total_confirmed_paid": "0.00",
  "total_pending_incoming": "0.00",
  "outstanding_balance": "0.00",
  "contacts": []
}
```

#### Additional Shop Endpoints
| Method & Path | Description |
|---|---|
| `GET/PATCH/DELETE /api/gemora/shops/{id}/` | Retrieve, update, or soft-delete a shop |
| `POST /api/gemora/shops/{id}/add-contact/` | Add a contact person (`name`, `designation`, `phone`, `whatsapp`, `email`, `is_primary`, `notes`) |
| `GET /api/gemora/shops/{id}/order-requests/` | List all order requests for the shop |
| `GET /api/gemora/shops/{id}/payments/` | List all incoming payments & cheques for the shop |
| `GET /api/gemora/shops/{id}/samples/` | List all sample requests & delivery statuses for the shop |
| `GET/POST/PATCH/DELETE /api/gemora/shop-contacts/` | Direct CRUD on shop contacts (filter: `shop`, `is_primary`) |

---

### 17. Gemora Products, Style Numbers, Variants & Barcodes

#### `GET /api/gemora/products/` & `POST /api/gemora/products/`
* **Summary**: Manage wholesale products identified by unique `style_number`. Responses include nested `variants` (with `stock` summary) and `has_stock_created`.
* **Required Role**: Read: `ADMIN`, `PRODUCT_MANAGER`, `SALESMAN`, `SALES`, `STORE_KEEPER`, `PRODUCTION`, `ACCOUNTS`, `DELIVERY` | Write: `ADMIN`, `PRODUCT_MANAGER`
* **Categories**: `TSHIRT`, `SHIRT`, `POLO`, `DRESS`, `TROUSERS`, `DENIM`, `HOODIE`, `JACKET`, `ACTIVEWEAR`, `KIDS`, `OTHER`
* **Query Parameters**: `category`, `is_active`, `style_number`, `search` (`style_number`, `name`, `fabric_details`, `gsm`), `ordering` (`style_number`, `name`, `wholesale_price`, `created_at`).

##### Example Request (`POST /api/gemora/products/`)
```json
{
  "style_number": "GM-1001",
  "name": "Gemora Classic Linen Shirt",
  "category": "SHIRT",
  "fabric_details": "100% Breathable Linen Blend",
  "gsm": "180 GSM",
  "wholesale_price": "2200.00",
  "estimated_unit_cost": "1250.00",
  "description": "Tailored wholesale linen shirt."
}
```

#### `POST /api/gemora/products/{id}/add-variant/` & `/api/gemora/variants/`
* **Summary**: Create size + color variants for a product. Each variant gets a unique `sku` and unique EAN-13 `barcode` (auto-generated if omitted). Unique constraint on `(product, size, color)`.
* **Fields**: `product`, `size`, `color`, `sku` (optional auto), `barcode` (optional auto), `wholesale_price` (optional override), `estimated_unit_cost` (optional override), `is_active`.
* **Read-only computed**: `effective_price`, `effective_cost`, nested `stock`.

##### Example Request (`POST /api/gemora/products/1/add-variant/`)
```json
{
  "size": "M",
  "color": "Black"
}
```

#### `GET /api/gemora/variants/by-barcode/?barcode=<BARCODE>`
* **Summary**: Barcode scanner lookup returning variant details, product `style_number`, pricing, and live stock summary (`404` if not found).

---

### 18. Gemora Stock & Extra Cutting Management

#### `GET /api/gemora/stocks/` & `POST /api/gemora/stocks/`
* **Summary**: Variant-level finished stock management (`OneToOne` with `GemoraProductVariant`). Creating stock with `quantity_on_hand > 0` logs an initial `INWARD` movement.
* **Required Role**: Read: `ADMIN`, `STORE_KEEPER`, `SALESMAN`, `SALES`, `PRODUCTION`, `PRODUCT_MANAGER`, `ACCOUNTS` | Write: `ADMIN`, `STORE_KEEPER`
* **Computed Fields**: `available_quantity = max(0, quantity_on_hand - reserved_quantity)`, `is_low_stock = quantity_on_hand <= reorder_level`.
* **Query Parameters**: `variant`, `variant__product`, `variant__size`, `variant__color`, `warehouse_location`, `search` (`variant__sku`, `variant__barcode`, `variant__product__style_number`, `variant__product__name`).

| Method & Path | Payload / Description |
|---|---|
| `GET /api/gemora/stocks/low-stock/` | List variants where `quantity_on_hand <= reorder_level` |
| `POST /api/gemora/stocks/{id}/receive-stock/` | `{"quantity": 50, "unit_cost": "1250.00", "reference": "PO-12", "notes": "..."}` (inward stock) |
| `POST /api/gemora/stocks/{id}/adjust-stock/` | `{"quantity": -5, "reference": "COUNT", "notes": "Cycle count"}` (signed delta, cannot go negative) |
| `POST /api/gemora/stocks/{id}/report-damaged/` | `{"quantity": 2, "reason": "Water damage"}` |
| `GET /api/gemora/stock-reservations/` | Read-only reservation ledger (filter: `order_request`, `stock`, `status`: `RESERVED\|ISSUED\|RELEASED`) |
| `GET /api/gemora/stock-movements/` | Read-only movement ledger (filter: `stock`, `movement_type`, `order_request`) |

#### Extra Cutting Management (`/api/gemora/extra-cuttings/`)
* **Required Role**: Write: `ADMIN`, `STORE_KEEPER`, `PRODUCTION` | Read: `PRODUCT_MANAGER`, `ACCOUNTS` (**blocked** for `SALESMAN`).
* **Batch ID**: Auto-generated `XCUT-YYYY-XXXXXX`.
* **Statuses**: `AVAILABLE`, `PARTIALLY_USED`, `FULLY_USED`, `SCRAPPED`.

| Method & Path | Description |
|---|---|
| `GET/POST /api/gemora/extra-cuttings/` | List or record extra cutting batch (`product`, optional `variant`, `size`, `color`, `stage_completed`, `fabric_resource`, `quantity_cut`, `estimated_cost`, `notes`) |
| `POST /api/gemora/extra-cuttings/{id}/allocate-to-production/` | `{"quantity": 10, "target_stage": "SEWING", "order_request": 1, "notes": "..."}` |
| `POST /api/gemora/extra-cuttings/{id}/convert-to-stock/` | `{"quantity": 10, "variant": 1, "notes": "..."}` (increments finished `GemoraStock` + logs both ledgers) |
| `POST /api/gemora/extra-cuttings/{id}/mark-damaged/` | `{"quantity": 2, "reason": "Defect"}` |

---

### 19. Gemora Sample Management

> **Strict Rule**: A `GemoraSample` can **only** be created **after** stock exists for that product (or selected variant). Otherwise creation fails with `400 Bad Request`.

* **Required Role**: Manage: `ADMIN`, `PRODUCT_MANAGER`, `STORE_KEEPER`, `SALES` | Read: `PRODUCTION`, `DELIVERY` (**blocked** for `SALESMAN`).

#### `GET /api/gemora/samples/` & `POST /api/gemora/samples/`
* **Payload**: `{"product": 1, "variant": 1, "quantity_created": 10, "quantity_available": 10, "notes": "Showroom samples"}` (`variant` optional). Auto-generates `sample_code` (`GSMP-YYYY-XXXXXX`).

#### `GET /api/gemora/sample-requests/` & `POST /api/gemora/sample-requests/`
* **Summary**: Marks shop-requested samples (`is_requested: true`, `status: "REQUESTED"`) and decrements `sample.quantity_available`. Emits `SAMPLE` notification.
* **Query Parameters**: `shop`, `sample`, `sample__product`, `status` (`REQUESTED`, `APPROVED`, `DELIVERED`, `RETURNED`, `CANCELLED`), `is_requested`, `is_delivered`.
* **Actions**:
  - `POST /api/gemora/sample-requests/{id}/approve/`
  - `POST /api/gemora/sample-requests/{id}/mark-delivered/` — sets `is_delivered: true`, `status: "DELIVERED"`, `delivered_at`, `delivered_by`; accepts `received_by_name`, `delivery_notes`.
  - `POST /api/gemora/sample-requests/{id}/mark-returned/` — restores `sample.quantity_available`; accepts `shop_feedback`.
  - `POST /api/gemora/sample-requests/{id}/cancel/` — restores `sample.quantity_available` if not yet delivered.

---

### 20. Gemora Suppliers, Resources & Supply Date Management

* **Required Role**: Manage: `ADMIN`, `STORE_KEEPER` | Read: `PRODUCTION`, `ACCOUNTS` (**blocked** for `SALESMAN`).

| Module | Endpoints & Notes |
|---|---|
| **Suppliers** | `GET/POST/PATCH/DELETE /api/gemora/suppliers/` (`GSUP-YYYY-XXXXXX`, soft-delete, computed `total_supplied_amount`, `total_paid_confirmed`, `total_pending_payable`, `outstanding_payable`) |
| **Resources** | `GET/POST/PATCH /api/gemora/resources/` (`resource_type`: `FABRIC\|ACCESSORY\|TRIM\|PACKAGING\|CONSUMABLE\|OTHER`; `FABRIC` enforces `unit_of_measurement="kg"`). Also `GET /api/gemora/resources/low-stock/` |
| **Supplies (Supply Dates)** | `GET/POST/PATCH /api/gemora/resource-supplies/` (`GSPLY-YYYY-XXXXXX`; `expected_supply_date`, `actual_supply_date`, `payment_due_date`, `status`: `SCHEDULED\|IN_TRANSIT\|RECEIVED\|DELAYED\|CANCELLED`, `payment_status`: `UNPAID\|PARTIALLY_PAID\|PAID`) |

#### Resource Supply Actions
- `POST /api/gemora/resource-supplies/{id}/mark-received/` — accepts optional `actual_supply_date`; increments `resource.current_stock_quantity` and updates `unit_cost` **once** (guarded by `stock_applied=true`).
- `POST /api/gemora/resource-supplies/{id}/mark-delayed/` — sets `status="DELAYED"`, optionally updates `expected_supply_date`, emits warning `SUPPLY` notification.
- `POST /api/gemora/resource-supplies/{id}/cancel/` — sets `status="CANCELLED"`, zeroes `balance_amount`.
- `GET /api/gemora/resource-supplies/upcoming-supplies/?days=14` — returns open/delayed supplies due within `days`.

---

### 21. Gemora Salesman Shop Requests, Production & Delivery

#### Order Requests (`/api/gemora/order-requests/`)
* **Required Role**:
  - `POST`: `ADMIN`, `SALES`, `SALESMAN` (auto-reserves matching stock upon creation).
  - `GET`: `ADMIN`, `SALES`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY` see all; `SALESMAN` sees **only requests created by themselves**.
  - `approve`, `reject`, `cancel`: **`ADMIN` / `Superuser` only**.
* **Statuses**: `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `IN_PRODUCTION`, `READY_FOR_DELIVERY`, `DELIVERY`, `DELIVERED`, `COMPLETED`, `CANCELLED`.
* **Request Number**: Auto-generated `GMR-YYYY-XXXXXX`.

##### Example Request (`POST /api/gemora/order-requests/`)
```json
{
  "shop": 1,
  "expected_delivery_date": "2027-01-15",
  "production_process_order": ["CUTTING", "SEWING", "PACKING"],
  "start_from_stage": "",
  "discount_amount": "0.00",
  "tax_amount": "0.00",
  "delivery_charges": "0.00",
  "notes": "Urgent wholesale replenishment",
  "items": [
    {
      "product": 1,
      "variant": 1,
      "quantity": 50
    }
  ],
  "payment_stages": [
    {"stage_name": "Advance 40%", "percentage": 40, "due_date": "2027-01-03"},
    {"stage_name": "Pre-Dispatch 30%", "percentage": 30, "due_date": "2027-01-10"},
    {"stage_name": "Final 30%", "percentage": 30, "due_date": "2027-01-20"}
  ]
}
```
> If `payment_stages` is omitted, Gemora copies `shop.default_payment_stages` if configured. If only `product` (no `variant`) is given, stock reservation allocates across matching variants (`size`/`color` optional).

| Method & Path | Role | Description |
|---|---|---|
| `POST /api/gemora/order-requests/{id}/approve/` | `ADMIN` | Marks `APPROVED` and initializes `GemoraProductionJob` + stages (same workflow as Zevora Custom) |
| `POST /api/gemora/order-requests/{id}/reject/` | `ADMIN` | Marks `REJECTED`, releases reserved stock (`{"reason": "..."}`) |
| `POST /api/gemora/order-requests/{id}/cancel/` | `ADMIN` | Marks `CANCELLED`, releases reserved stock (`{"reason": "..."}`) |
| `POST /api/gemora/order-requests/{id}/set-payment-stages/` | `ADMIN`, `ACCOUNTS` | Replace unpaid stage schedule (`{"stages": [...]}`) |
| `POST /api/gemora/order-requests/{id}/allocate-resource/` | `ADMIN`, `PRODUCTION` | Deduct & allocate a `GemoraResource` to this order/job |

#### Production (`/api/gemora/production-jobs/`, `/api/gemora/production-stages/`)
* **Required Role**: Manage: `ADMIN`, `PRODUCTION` | Read: `SALES`, `DELIVERY`, `STORE_KEEPER` (**blocked** for `SALESMAN`).
* **Stages**: `CUTTING`, `PRINTING`, `EMBROIDERY`, `SEWING`, `FINISHING`, `SEWING_FINISHING`, `QUALITY_CHECK`, `PACKING`.

| Method & Path | Description |
|---|---|
| `GET /api/gemora/production-jobs/` | List production jobs with nested stages |
| `POST /api/gemora/production-jobs/initialize/` | Initialize job manually (`{"request_number": "GMR-..."}` or `{"order_request_id": 1}`) |
| `POST /api/gemora/production-stages/{id}/start/` | Starts stage; transitions job → `IN_PROGRESS`, order → `IN_PRODUCTION`; on `CUTTING` issues reserved stock from `GemoraStock` |
| `POST /api/gemora/production-stages/{id}/complete/` | Accepts `completed_quantity`, `extra_quantity`/`extra_pieces`, `damaged_quantity`/`damaged_pieces`, `damaged_reason`, `quantity_to_inventory`, `quantity_to_next_stage`, `notes`. Routes `max(0, extra - damaged)` into `GemoraExtraCuttingStock`. Sets `missing_quantity`/`is_missing_restricted` on next stage if deficit. Final stage sets order → `READY_FOR_DELIVERY` and auto-creates `GemoraDelivery(status="READY")` |
| `POST /api/gemora/production-stages/{id}/add-extra-cutting/` | Pull extra cutting pieces into this stage (`{"extra_cutting_id": 1, "quantity": 5}` or `{"allocations": [...]}`), honoring `missing_quantity` guard |

#### Delivery (`/api/gemora/deliveries/`)
* **Required Role**: Manage: `ADMIN`, `DELIVERY` | Read: `SALES`, `ACCOUNTS` (**blocked** for `SALESMAN`).
* **Delivery Number**: Auto-generated `GDEL-YYYY-XXXXXX`.

| Method & Path | Description |
|---|---|
| `GET/POST/PATCH /api/gemora/deliveries/` | List, create, or update deliveries (filter: `status`, `shop`, `courier_name`, `order_request`) |
| `POST /api/gemora/deliveries/{id}/dispatch/` | `{"courier_name": "Gemora Fleet", "tracking_number": "TRK-1", "estimated_delivery_date": "2027-01-15", "delivery_notes": "..."}` → sets order to `DELIVERY` |
| `POST /api/gemora/deliveries/{id}/out-for-delivery/` | Marks delivery `OUT_FOR_DELIVERY` |
| `POST /api/gemora/deliveries/{id}/mark-delivered/` | `{"recipient_name": "Nimal", "notes": "Signed"}` → sets order to `COMPLETED` (if `balance_amount == 0`) else `DELIVERED` |
| `GET /api/gemora/deliveries/{id}/delivery-note/` | Returns printable official Gemora Delivery Note with shop info, style numbers, variants, barcodes, and total pieces |

---

### 22. Gemora Stage Payments, Incoming/Supplier Payments, Cheques & Cost Management

> **Critical Payment Confirmation Rule**: Both `GemoraIncomingPayment` (`GINP-YYYY-XXXXXX`) and `GemoraSupplierPayment` (`GOUT-YYYY-XXXXXX`) are **ALWAYS created with `confirmation_status: "PENDING"` and `is_money_on_account: false`**. Balances (`paid_amount`) are **NOT** credited until explicitly confirmed with `{"money_on_account": true}`.

#### Payment Stages (`/api/gemora/payment-stages/`)
* **Required Role**: Manage: `ADMIN`, `ACCOUNTS` | Read: `SALES` (**blocked** for `SALESMAN`).
* **Statuses**: `PENDING`, `AWAITING_CONFIRMATION`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`.
* Tracks per-shop/per-order `stage_number`, `stage_name`, `percentage`, `expected_amount`, `paid_amount` (confirmed only), `pending_amount`, `due_date`.

#### Incoming Shop Payments (`/api/gemora/incoming-payments/`)
* **Required Role**: `GET`/`POST`: `ADMIN`, `ACCOUNTS` (`SALES` read-only) | `confirm`, `mark-bounced`, `cancel`: `ADMIN`, `ACCOUNTS` only.
* When `payment_method == "CHEQUE"`, `cheque_details` is **required** and atomically creates a linked `GemoraCheque(direction="INCOMING")`. Emits `PAYMENTS_INCOMING` notification.

##### Example Request (`POST /api/gemora/incoming-payments/`)
```json
{
  "order_request": 1,
  "payment_stage": 1,
  "amount": "44000.00",
  "payment_method": "CHEQUE",
  "reference_number": "CHQ-IN-001",
  "payment_date": "2027-01-01",
  "cheque_details": {
    "cheque_number": "789456",
    "bank_name": "Commercial Bank",
    "branch_name": "Dehiwala",
    "account_holder_name": "StyleHub Fashion Mart",
    "cheque_date": "2027-01-10",
    "available_date": "2027-01-10"
  }
}
```
* **Actions**:
  - `POST /api/gemora/incoming-payments/{id}/confirm/` — `{"money_on_account": true, "bank_account_reference": "BOC-001", "notes": "Credited"}` (returns `400` if `money_on_account` is `false`). Auto-clears linked cheque.
  - `POST /api/gemora/incoming-payments/{id}/mark-bounced/` — `{"reason": "Insufficient funds"}` (marks linked cheque `BOUNCED`, critical `PAYMENTS_INCOMING` notification).
  - `POST /api/gemora/incoming-payments/{id}/cancel/` — `{"reason": "..."}`.

#### Supplier Outgoing Payments (`/api/gemora/supplier-payments/`)
* **Required Role**: Strictly `ADMIN`, `ACCOUNTS`.
* Same creation flow (`supplier`, optional `resource_supply`, `amount`, `payment_method`, `due_date`, optional `cheque_details` creating `GemoraCheque(direction="OUTGOING")`). Emits `PAYMENTS_OUTGOING` notification.
* **Actions**: `confirm` (requires `money_on_account: true`), `mark-bounced`, `cancel`.

#### Cheque Management (`/api/gemora/cheques/`)
* **Required Role**: Strictly `ADMIN`, `ACCOUNTS`.
* **Cheque Record ID**: Auto-generated `GCHQ-YYYY-XXXXXX`.
* **Future-dated cheques**: Automatically sets `is_post_dated: true` and initial status `POST_DATED_HOLDING` when `available_date > issue_date`.
* **Statuses**: `RECEIVED_OR_ISSUED`, `POST_DATED_HOLDING`, `DEPOSITED`, `AVAILABLE_FOR_CLEARANCE`, `CLEARED`, `BOUNCED`, `CANCELLED`.
* **Query Parameters**: `direction` (`INCOMING\|OUTGOING`), `status`, `is_post_dated`, `shop`, `supplier`, `search`, `ordering` (`available_date`, `cheque_date`, `amount`, `status`).

| Method & Path | Description |
|---|---|
| `POST /api/gemora/cheques/{id}/deposit/` | Marks cheque `DEPOSITED` (optional `deposited_date`) |
| `POST /api/gemora/cheques/{id}/mark-cleared/` | Requires `{"money_on_account": true}`; sets `CLEARED` + auto-confirms linked incoming or supplier payment |
| `POST /api/gemora/cheques/{id}/mark-bounced/` | Marks cheque and linked payment `BOUNCED`; emits critical notification |
| `GET /api/gemora/cheques/upcoming/?days=7&direction=INCOMING\|OUTGOING` | Lists uncleared cheques whose `available_date` is due/overdue within `days` |

#### Cost Management (`/api/gemora/costs/`)
* **Required Role**: Strictly `ADMIN`, `ACCOUNTS`.
* **Cost Number**: Auto-generated `GCST-YYYY-XXXXXX`.
* **Categories (`cost_category`)**: `BUSINESS`, `RESOURCES`, `PRODUCTION`.
* **Estimated vs Actual**: `is_estimated: true|false`.
* **Query Parameters**: `cost_category`, `is_estimated`, `order_request`, `production_job`, `supplier`, `date_from`, `date_to`, `search`, `ordering`.

---

### 23. Gemora Notifications & Live Alerts Filtering

Both endpoints are completely isolated from Zevora Custom (`IsGemoraUser` enforced) and support the **`filter`** query parameter:
- `all` (default)
- `payments_incoming` (also accepts `"payments incoming"`, `"incoming"`, `"incoming_payments"`)
- `payments_outgoing` (also accepts `"payments outgoing"`, `"outgoing"`, `"outgoing_payments"`)

#### Persistent Notifications (`/api/gemora/notifications/`)
* `GET /api/gemora/notifications/?filter=all|payments_incoming|payments_outgoing`
  - Additional filters: `is_read`, `category` (`PAYMENTS_INCOMING`, `PAYMENTS_OUTGOING`, `SUPPLY`, `STOCK`, `ORDER_REQUEST`, `PRODUCTION`, `DELIVERY`, `SAMPLE`, `GENERAL`), `severity` (`INFO`, `WARNING`, `CRITICAL`), `target_role`.
  - Non-admin roles see notifications targeted to their role (or untargeted).
* `POST /api/gemora/notifications/{id}/mark_as_read/`
* `POST /api/gemora/notifications/mark_all_read/`

#### Live Dynamic Alerts Engine (`/api/gemora/alerts/`)
* `GET /api/gemora/alerts/?filter=all|payments_incoming|payments_outgoing`
* Evaluates in real time:
  - Incoming cheques maturing within 7 days or overdue (`PAYMENTS_INCOMING`)
  - Unconfirmed incoming payments awaiting money-on-account verification (`PAYMENTS_INCOMING`)
  - Overdue shop payment stages (`PAYMENTS_INCOMING`)
  - Outgoing supplier cheques maturing within 7 days or overdue (`PAYMENTS_OUTGOING`)
  - Overdue unpaid supplier supplies (`PAYMENTS_OUTGOING`)
  - Upcoming/delayed resource supply dates (`SUPPLY`)
  - Low finished stock variants (`STOCK`)

---

### 24. Gemora Complete Report Endpoints (Custom Time Periods)

* **Required Role**: Strictly `ADMIN`, `ACCOUNTS` (and `Superuser`). `SALESMAN` and all Zevora Custom users receive `403 Forbidden`.
* **Shared Custom Time-Period Parameters (all 7 endpoints)**:
  - `date_from=YYYY-MM-DD` and `date_to=YYYY-MM-DD` (any custom period; validated `date_from <= date_to`).
  - OR preset `period`: `today`, `last_7_days`, `last_30_days`, `this_month`, `last_month`, `this_quarter`, `this_year`, `all_time` (explicit `date_from`/`date_to` take precedence).

| # | Endpoint | Summary |
|---|---|---|
| 1 | `GET /api/gemora/reports/dashboard/` | Executive KPIs (shops, orders, units, income, pending incoming/outgoing, costs, profits, low stock, sample requests, active deliveries, `orders_by_status`) |
| 2 | `GET /api/gemora/reports/payments/` | **Arrived incoming**, **pending incoming** (unconfirmed + unrecorded balance, no double-count), **outgoing paid** (confirmed supplier + direct actual cost outflows), **pending outgoing**, cheque summaries, net/projected cash flow |
| 3 | `GET /api/gemora/reports/cost-income-profit/` | Estimated & actual costs (`BUSINESS`, `RESOURCES`, `PRODUCTION`), estimated/arrived/pending income, variances, estimated/accrual/cash profit & margins, per-order breakdown |
| 4 | `GET /api/gemora/reports/growth/` | Period-over-period growth vs previous equal-length period (or explicit `compare_from` & `compare_to`), time series via `granularity=daily\|weekly\|monthly\|quarterly\|yearly`, leaderboards (`top_shops`, `top_products_by_style`, `top_salesmen`) |
| 5 | `GET /api/gemora/reports/stock-and-cutting/` | Variant stock counts, reserved vs available, valuation, low-stock items, extra cutting totals, sample request/delivery counts |
| 6 | `GET /api/gemora/reports/suppliers-and-supplies/` | Supplier payables, supply date on-time vs late rate, delayed count, resource stock valuation |
| 7 | `GET /api/gemora/reports/production-and-delivery/` | Production jobs by status, completed/damaged/extra units, deliveries by status |

##### Example Response (`GET /api/gemora/reports/payments/?date_from=2027-01-01&date_to=2027-01-31`)
```json
{
  "brand": "Gemora",
  "report_name": "Gemora Complete Payments Report",
  "period_filter": {"period": "custom", "date_from": "2027-01-01", "date_to": "2027-01-31"},
  "summary": {
    "arrived_incoming_total": "50000.00",
    "pending_incoming_total": "50000.00",
    "outgoing_payments_total": "15000.00",
    "pending_outgoing_total": "10000.00",
    "net_arrived_cash_flow": "35000.00",
    "projected_net_cash_flow": "75000.00"
  },
  "arrived_incoming_payments": {"total_amount": "50000.00", "count": 1, "by_method": {"CHEQUE": "50000.00"}, "records": []},
  "pending_incoming_payments": {
    "unconfirmed_recorded_payments_total": "0.00",
    "unrecorded_order_balance_total": "50000.00",
    "total_pending_incoming": "50000.00",
    "unconfirmed_payments": [],
    "unpaid_order_balances": []
  },
  "outgoing_payments": {
    "confirmed_supplier_payments_total": "0.00",
    "direct_cost_entries_total": "15000.00",
    "total_outgoing_payments": "15000.00",
    "supplier_payments": [],
    "direct_cost_outflows": []
  },
  "pending_outgoing_payments": {
    "unconfirmed_supplier_payments_total": "4000.00",
    "unrecorded_supply_balance_total": "6000.00",
    "total_pending_outgoing": "10000.00",
    "unconfirmed_supplier_payments": [],
    "unpaid_supply_balances": []
  },
  "cheques_summary": {"incoming": {}, "outgoing": {}}
}
```

##### Example Response (`GET /api/gemora/reports/cost-income-profit/?date_from=2027-01-01&date_to=2027-01-31`)
```json
{
  "brand": "Gemora",
  "report_name": "Gemora Estimated Cost, Income & Profit Report",
  "period_filter": {"period": "custom", "date_from": "2027-01-01", "date_to": "2027-01-31"},
  "income": {
    "estimated_income": "100000.00",
    "actual_arrived_income": "50000.00",
    "pending_income": "50000.00"
  },
  "estimated_costs": {
    "business_cost": "0.00",
    "resources_cost": "0.00",
    "production_cost": "8000.00",
    "order_items_estimated_cost": "50000.00",
    "total_estimated_cost": "58000.00"
  },
  "actual_costs": {
    "business_cost": "15000.00",
    "resources_cost": "10000.00",
    "resources_breakdown": {"manual_resource_cost_entries": "0.00", "resource_supplies_total": "10000.00"},
    "production_cost": "0.00",
    "total_actual_cost": "25000.00"
  },
  "variances": {
    "business_cost_variance": "15000.00",
    "resources_cost_variance": "-40000.00",
    "production_cost_variance": "-8000.00",
    "total_cost_variance": "-33000.00"
  },
  "profit": {
    "estimated_profit": "42000.00",
    "estimated_profit_margin_percent": 42.0,
    "actual_accrual_profit": "75000.00",
    "actual_accrual_margin_percent": 75.0,
    "actual_cash_profit": "25000.00",
    "actual_cash_margin_percent": 50.0
  },
  "orders_breakdown": []
}
```

---

## 🏃 Complete End-to-End Workflow Scenario (Zevora Custom)

This scenario walks through an entire production run of **500 Premium 220 GSM screen-printed t-shirts** for client **Apex Global Technologies (Pvt) Ltd** under **Premium Brand**.

---

### Step 1: Customer Submits Website Quote Request
* **Department / Actor**: External Prospective Customer
* **Action**: Submits online request-a-quote form.
```http
POST /api/public/request-a-quote/ HTTP/1.1
Host: api.avenor.com
Content-Type: application/json

{
  "brand": 1,
  "name": "Kasun Perera",
  "company_name": "Apex Global Technologies (Pvt) Ltd",
  "email": "procurement@apextech.com",
  "phone": "+94 77 987 6543",
  "product_name": "Premium T-Shirt 220 GSM",
  "quantity": 500,
  "fabric_gsm": "220 GSM",
  "printing_method": "3-Colour Front Screen Print",
  "requirements": "500 black t-shirts size L for annual tech summit."
}
```
* **Result**: Generates Inquiry `#1` with status `NEW`.

---

### Step 2: Sales Converts Inquiry & Drafts Quotation
* **Department / Actor**: Sales Department (`SALES`)
* **Action**: Converts inquiry into a registered customer profile and prepares formal quotation proposal `QT-2026-000001`.
```http
POST /api/quotations/quotations/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <sales_token>
Content-Type: application/json

{
  "brand": 1,
  "customer": 1,
  "validity_date": "2026-10-31",
  "payment_terms": "60% Advance Deposit on Confirmation, 40% on Delivery",
  "artwork_charges": "10000.00",
  "delivery_charges": "5000.00",
  "discount_amount": "15000.00",
  "notes": "500 units Premium 220 GSM Screen Printed & Embroidered T-Shirts",
  "items": [
    {
      "product_id": 1,
      "quantity": 500,
      "size": "7XL",
      "colour": "Black",
      "fabric_gsm": "220 GSM",
      "printing_method": "3-Colour Screen Printing",
      "unit_price": "1500.00"
    }
  ]
}
```
* **Result**: Quotation `#1` created with total amount `Rs. 750,000.00`.

---

### Step 3: Customer Approves Proposal & Order Workflow is Configured
* **Department / Actor**: Sales Department (`SALES`)
* **Action**: Approves quotation and converts it into live Order `ORD-2026-000125` specifying the custom manufacturing process sequence (including Embroidery) and defaulting to a 60% deposit:
```http
POST /api/quotations/quotations/1/convert-to-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <sales_token>
Content-Type: application/json

{
  "expected_delivery_date": "2026-09-26",
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "deposit_required": "450000.00",
  "production_process_order": [
    "CUTTING",
    "PRINTING",
    "EMBROIDERY",
    "SEWING",
    "FINISHING",
    "PACKING"
  ],
  "start_from_stage": "CUTTING"
}
```
* **Result**:
  - Order `ORD-2026-000125` confirmed (`status="ORDER_CONFIRMED"`).
  - 500 Black 7XL blanks **automatically reserved** in warehouse stock (`status="RESERVED"`).
  - Production process order locked to 6 custom stages.

---

### Step 4: Invoice Generated & Converted to Order with Deposit Bill
* **Department / Actor**: Accounts Department (`ACCOUNTS`)
* **Action 1**: Generates invoice from order with structured 60% deposit terms:
```http
POST /api/billing/invoices/generate-from-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <accounts_token>
Content-Type: application/json

{
  "order_id": "ORD-2026-000125",
  "due_days": 14,
  "deposit_percentage": 60.00
}
```
* **Result**: Generates Invoice `INV-2026-000125` with `deposit_percentage=60.00` and `deposit_amount=450000.00`.

* **Action 2**: Converts Invoice to Order upon customer deposit settlement:
```http
POST /api/billing/invoices/1/convert-to-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <accounts_token>
Content-Type: application/json

{
  "payment_method": "BANK_TRANSFER",
  "reference_number": "WIRE-DEP-99882",
  "notes": "60% advance deposit received via direct bank transfer"
}
```
* **Result**:
  - Automatically records `Payment` `PAY-2026-000001` for `Rs. 450,000.00` (`payment_type="DEPOSIT"`).
  - Automatically creates official `Bill` `BILL-2026-000001` flagged `is_deposit_only=True` (`notes="Deposit amount only (60.00%). Balance payable upon delivery."`).
  - Order status advances to `DEPOSIT_RECEIVED` with `paid_amount=450000.00` and `balance_amount=300000.00`.

---

### Step 5: Artwork Uploaded, Approved & Locked
* **Department / Actor**: Sales / Graphic Design (`SALES`)
* **Action**: Client reviews and signs off on digital print proof. Artwork is approved and locked.
```http
POST /api/artworks/artworks/1/approve/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <sales_token>
```
* **Result**:
  - Artwork `is_locked = true` (factory floor safe; cannot be modified by staff).
  - Order status automatically updates to `ARTWORK_APPROVED`.

---

### Step 6: Manufacturing Floor Execution & WIP Output Routing
* **Department / Actor**: Production Department (`PRODUCTION`)
* **Action 1**: Initialize production job and generate 6 custom manufacturing stages (Cutting, Printing, Embroidery, Sewing, Finishing, Packing):
```http
POST /api/production/production-jobs/initialize/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <production_token>
Content-Type: application/json

{
  "order_id": "ORD-2026-000125"
}
```
* **Action 2**: Start `Cutting` stage:
```http
POST /api/production/production-stages/1/start/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <production_token>
Content-Type: application/json

{
  "staff_id": 3,
  "notes": "Issued fabric rolls from warehouse to cutting line."
}
```
* **Automatic Consequence**: Reserved warehouse blanks are physically deducted from inventory on-hand count and movement type `ISSUED_PRODUCTION` is logged.

* **Action 3**: Complete `Cutting` with surplus output routing:
  - Needed for order: 500 shirts.
  - Cut from available fabric: 540 shirts.
  - Damaged: 10 shirts.
  - Good output: 530 shirts.
  - User decides: Pass 500 shirts to next stage (`Printing`), and store extra 30 shirts in **WIP Inventory** for future use!
```http
POST /api/production/production-stages/1/complete/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <production_token>
Content-Type: application/json

{
  "completed_quantity": 530,
  "damaged_quantity": 10,
  "damaged_reason": "Fabric edge alignment fraying during rotary blade cut",
  "quantity_to_inventory": 30,
  "quantity_to_next_stage": 500,
  "notes": "Needed 500, cut 540, 10 damaged. 500 forwarded to Printing; 30 surplus stored in WIP inventory."
}
```
* **Automatic Consequence**:
  - `WIPInventoryItem` created/updated with 30 units (`stage_completed="CUTTING"`).
  - Next stage (`Printing`) target quantity set to 500.

* **Action 4**: Progress through `Printing`, `Embroidery`, `Sewing`, `Finishing`, and complete `Packing`:
```http
POST /api/production/production-stages/6/complete/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <production_token>
Content-Type: application/json

{
  "completed_quantity": 495,
  "damaged_quantity": 5,
  "damaged_reason": "Embroidery needle thread tension pull defect",
  "notes": "Packed into 2 master cartons. Ready for dispatch."
}
```
* **Automatic Consequence**: Order status automatically updates to `READY_FOR_DELIVERY`.

---

### Step 7: Fast-Tracking a Future Order from Stored WIP Inventory
* **Department / Actor**: Sales & Store Keeper (`SALES`, `STORE_KEEPER`)
* **Action 1**: In a future order, a client requests 30 shirts. User chooses to use the already stored cut blanks and start directly from `PRINTING`:
```http
POST /api/orders/orders/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <sales_token>
Content-Type: application/json

{
  "brand": 1,
  "customer": 1,
  "expected_delivery_date": "2026-10-15",
  "delivery_address": "Apex Tech Park, Nawala Road, Rajagiriya",
  "production_process_order": [
    "PRINTING",
    "EMBROIDERY",
    "SEWING",
    "FINISHING",
    "PACKING"
  ],
  "start_from_stage": "PRINTING",
  "items": [
    {
      "product_id": 1,
      "size": "7XL",
      "colour": "Black",
      "quantity": 30,
      "fabric_gsm": "220 GSM",
      "printing_method": "Screen Printing",
      "unit_price": "1500.00"
    }
  ]
}
```
* **Action 2**: Store Keeper allocates the 30 stored cut pieces from WIP Inventory:
```http
POST /api/inventory/wip/1/allocate-to-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <store_keeper_token>
Content-Type: application/json

{
  "order_id": "ORD-2026-000130",
  "quantity": 30,
  "notes": "Allocating pre-cut blanks stored from prior production run"
}
```
* **Result**:
  - 30 cut blanks deducted from `WIPInventoryItem`.
  - When production initializes, stages start directly from `PRINTING`, completely bypassing `CUTTING`!

---

### Step 8: Dispatch & Proof of Delivery
* **Department / Actor**: Delivery Department (`DELIVERY`)
* **Action 1**: List deliveries and view delivery note:
```http
GET /api/delivery/deliveries/1/delivery-note/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <delivery_token>
```
* **Action 2**: Dispatch with logistics courier:
```http
POST /api/delivery/deliveries/1/dispatch/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <delivery_token>
Content-Type: application/json

{
  "courier_name": "Pronto Logistics Express",
  "tracking_number": "PRN-LK-9948201",
  "estimated_delivery_date": "2026-09-26"
}
```
* **Action 3**: Mark delivered upon client signature:
```http
POST /api/delivery/deliveries/1/mark-delivered/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <delivery_token>
Content-Type: application/json

{
  "recipient_name": "Kasun Perera (Head of Procurement)",
  "notes": "Goods inspected and accepted in good order."
}
```
* **Automatic Consequence**: Order status automatically transitions to `INVOICE`.

---

### Step 9: Final Invoicing & Balance Settlement
* **Department / Actor**: Accounts Department (`ACCOUNTS`)
* **Action 1**: Auto-generate invoice from order:
```http
POST /api/billing/invoices/generate-from-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <accounts_token>
Content-Type: application/json

{
  "order_id": "ORD-2026-000125",
  "due_days": 14
}
```
* **Action 2**: Record final balance settlement:
```http
POST /api/billing/payments/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <accounts_token>
Content-Type: application/json

{
  "order": 1,
  "invoice": 1,
  "amount": "375000.00",
  "payment_type": "BALANCE",
  "payment_method": "BANK_TRANSFER",
  "reference_number": "WIRE-BAL-99102",
  "payment_date": "2026-09-26"
}
```
* **Result**:
  - Order balance becomes `Rs. 0.00`.
  - Order status advances to `PAYMENT_COMPLETED` and `ORDER_CLOSED`.

---

### Step 9: Net Profit Audit & Activity History
* **Department / Actor**: Management & Accounts (`ADMIN`, `ACCOUNTS`)
* **Action 1**: Check audited profit:
```http
GET /api/analytics/profit/?view=by_order&order_id=ORD-2026-000125 HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <accounts_token>
```
* **Calculation**:
  $$\text{Revenue (Rs. 750,000)} - \text{Expenses (Rs. 475,000)} = \text{Net Profit (Rs. 275,000.00)}$$
  **Net Profit Margin**: $36.67\%$
* **Action 2**: Verify complete chronological audit history:
```http
GET /api/orders/orders/1/timeline/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```
* **Result**: Shows every timestamped status progression and staff action from inquiry to closure.

---

### Step 10: Manufacturing Cost, Finished Manufacture & Single-Unit Profit Analysis via Reports
* **Department / Actor**: Executive Management (`ADMIN`, `ACCOUNTS`)
* **Action 1**: Verify finished manufacturing status and single-unit economics:
```http
GET /api/reports/orders/ORD-2026-000125/cost-breakdown/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```
* **Verified Financial Breakdown**:
  - `is_manufacture_finished`: `true` (Manufacturing completed and passed Quality Check).
  - Total Order Revenue: `Rs. 750,000.00`
  - Total Fabric Cost: `Rs. 150,000.00` (100.00 kg cotton fabric @ Rs. 1,500.00/kg)
  - Other Resources Cost: `Rs. 25,000.00` (10.00 Liters white ink @ Rs. 2,500.00/L)
  - Other Production Expenses: `Rs. 100,000.00` (Screen preparation, labour, packaging)
  - **Total Manufacturing Cost**: `Rs. 275,000.00`
  - **Net Profit**: `Rs. 475,000.00` (Profit Margin: **63.33%**)
* **Line Item Single-Unit Economics**:
  - `unit_selling_price`: `Rs. 1,500.00` per unit
  - `unit_manufacturing_cost`: `Rs. 550.00` per unit
  - `unit_profit`: `Rs. 950.00` profit per unit
  - `profit_margin_percent`: **63.33%**
* **Action 2**: Run Executive Finished Orders Manufacturing Report across all closed runs:
```http
GET /api/reports/finished-orders/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```
* **Result**: Management has complete visibility over total manufacturing costs, per-unit costs, and realized profits across all finished orders.




---

## 🏪 Complete End-to-End Wholesale Workflow Scenario (Gemora)

1. **Authenticate as Superuser or Gemora Product Manager** (`POST /api/auth/token/`):
   - Response includes `"brand_code": "GEMORA"`, `"accessible_brands": ["GEMORA"]`.
2. **Create Product with Style Number & Variant with Auto Barcode**:
   - `POST /api/gemora/products/` (`style_number: "GM-2001"`)
   - `POST /api/gemora/products/1/add-variant/` (`size: "L"`, `color: "Navy"`) → returns unique EAN-13 `barcode`.
3. **Create Stock First (Prerequisite for Samples)**:
   - Attempting `POST /api/gemora/samples/` before stock exists returns `400 Bad Request`.
   - `POST /api/gemora/stocks/` (`variant: 1`, `quantity_on_hand: 100`, `unit_cost: "1000.00"`).
4. **Create Sample & Track Shop Request / Delivery**:
   - `POST /api/gemora/samples/` (`product: 1`, `variant: 1`, `quantity_created: 5`, `quantity_available: 5`).
   - `POST /api/gemora/sample-requests/` (`sample: 1`, `shop: 1`, `quantity: 2`) → `is_requested: true`, `status: "REQUESTED"`.
   - `POST /api/gemora/sample-requests/1/mark-delivered/` (`received_by_name: "Kamal"`) → `is_delivered: true`, `status: "DELIVERED"`, sample available drops to `3`.
5. **Salesman Submits Shop Order Request (Auto-Reserves Stock)**:
   - Salesman (`role: "SALESMAN"`, `brand_code: "GEMORA"`) logs in; scans barcode via `GET /api/gemora/variants/by-barcode/?barcode=...`.
   - `POST /api/gemora/order-requests/` for `quantity: 40` with custom `payment_stages` → `stock.reserved_quantity` increases to `40`, `stock.available_quantity` drops to `60`.
   - Salesman attempting `approve` or viewing `/api/gemora/costs/` or `/api/gemora/reports/payments/` gets `403 Forbidden`.
6. **Gemora Admin Approves → Production Runs → Extra Cutting Captured**:
   - `POST /api/gemora/order-requests/1/approve/` → initializes `GemoraProductionJob` with configured stages.
   - `POST /api/gemora/production-stages/{cutting_id}/start/` → issues reserved stock (`on_hand: 60`, `reserved: 0`).
   - `POST /api/gemora/production-stages/{cutting_id}/complete/` (`completed_quantity: 50`, `extra_quantity: 10`, `damaged_quantity: 2`) → creates `GemoraExtraCuttingStock` batch with `quantity_available: 8`.
   - Complete remaining stages → order moves to `READY_FOR_DELIVERY` and auto-creates `GemoraDelivery(status="READY")`.
7. **Delivery Workflow & Official Gemora Delivery Note**:
   - `POST /api/gemora/deliveries/1/dispatch/` → `POST .../out-for-delivery/` → `POST .../mark-delivered/`.
   - `GET /api/gemora/deliveries/1/delivery-note/` returns Gemora-branded delivery note with shop contact, style number, barcode, and quantities.
8. **Stage Payment, Post-Dated Cheque & Money-on-Account Confirmation**:
   - `POST /api/gemora/incoming-payments/` with `payment_method: "CHEQUE"` and future `available_date` → created `PENDING` (`is_post_dated: true`, `paid_amount` stays `0.00`).
   - `POST /api/gemora/incoming-payments/1/confirm/` with `{"money_on_account": false}` → rejected (`400`).
   - `POST /api/gemora/cheques/1/mark-cleared/` with `{"money_on_account": true}` → cheque `CLEARED`, payment `CONFIRMED`, order & stage `paid_amount` updated.
9. **Suppliers, Supply Date Management & Outgoing Supplier Payment**:
   - `POST /api/gemora/resource-supplies/` with `expected_supply_date` and `payment_due_date`.
   - `POST /api/gemora/resource-supplies/1/mark-received/` → updates resource stock once.
   - `POST /api/gemora/supplier-payments/` → `PENDING` until confirmed with `money_on_account: true`.
10. **Filter Notifications & Generate Custom-Period Reports**:
    - `GET /api/gemora/notifications/?filter=payments_incoming` and `?filter=payments_outgoing` and `?filter=all` (also `/api/gemora/alerts/?filter=...`).
    - `GET /api/gemora/reports/payments/?date_from=2027-01-01&date_to=2027-01-31`
    - `GET /api/gemora/reports/cost-income-profit/?date_from=2027-01-01&date_to=2027-01-31`
    - `GET /api/gemora/reports/growth/?date_from=2027-01-01&date_to=2027-01-31&granularity=daily`
