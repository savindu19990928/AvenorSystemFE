# Avenor Promotional T-Shirt Management System
# Product Manager Role, Catalog CRUD, Admin Order Editing, Bill Item Adjustments & Post-Completion Special Discounts — New Features API Documentation

This document describes **only the new features, endpoints, schemas, permissions, validation rules, and audit logging additions** introduced to the **Avenor Promotional T-Shirt Management System API** (`v2026.3`).

For baseline endpoints and full system architecture, see [API_DOCUMENTATION.md](API_DOCUMENTATION.md) and [REPORTS_API_DOCUMENTATION.md](REPORTS_API_DOCUMENTATION.md).

---

## 📑 Table of Contents
1. [Summary of New Changes](#-summary-of-new-changes)
2. [Authentication & Standard Error Envelope](#-authentication--standard-error-envelope)
3. [New Staff User Type: Product Manager (`PRODUCT_MANAGER`)](#-new-staff-user-type-product-manager-product_manager)
   - [3.1 Role Definition & Permissions Summary](#31-role-definition--permissions-summary)
   - [3.2 Updated Module Permission Matrix (New Features)](#32-updated-module-permission-matrix-new-features)
   - [3.3 Creating, Filtering & Authenticating as `PRODUCT_MANAGER`](#33-creating-filtering--authenticating-as-product_manager)
4. [Products Full CRUD API Reference (`ADMIN` & `PRODUCT_MANAGER`)](#-products-full-crud-api-reference-admin--product_manager)
   - [4.1 List Products (with `?include_deleted=true`) — `GET /api/catalog/products/`](#41-list-products-with-include_deletedtrue)
   - [4.2 Create Product — `POST /api/catalog/products/`](#42-create-product)
   - [4.3 Retrieve Product Details — `GET /api/catalog/products/{id}/`](#43-retrieve-product-details)
   - [4.4 Full Update Product — `PUT /api/catalog/products/{id}/`](#44-full-update-product)
   - [4.5 Partial Update Product — `PATCH /api/catalog/products/{id}/`](#45-partial-update-product)
   - [4.6 Soft-Delete Product — `DELETE /api/catalog/products/{id}/`](#46-soft-delete-product)
   - [4.7 Restore Soft-Deleted Product — `POST /api/catalog/products/{id}/restore/`](#47-restore-soft-deleted-product)
5. [Product Specifications Full CRUD API Reference (`ADMIN` & `PRODUCT_MANAGER`)](#-product-specifications-full-crud-api-reference-admin--product_manager)
   - [5.1 Nested: List / Create Specifications for a Product — `/api/catalog/products/{id}/specifications/`](#51-nested-list--create-specifications-for-a-product)
   - [5.2 Nested: Retrieve / Update / Delete a Specific Product Specification — `/api/catalog/products/{id}/specifications/{spec_id}/`](#52-nested-retrieve--update--delete-a-specific-product-specification)
   - [5.3 Flat Collection: List / Create Specifications — `/api/catalog/specifications/`](#53-flat-collection-list--create-specifications)
   - [5.4 Flat Detail: Retrieve / Update / Delete Specification — `/api/catalog/specifications/{id}/`](#54-flat-detail-retrieve--update--delete-specification)
6. [Admin-Only Order Editing API Reference (`ADMIN`)](#-admin-only-order-editing-api-reference-admin)
   - [6.1 Include Soft-Deleted Orders in Listing — `GET /api/orders/orders/?include_deleted=true`](#61-include-soft-deleted-orders-in-listing)
   - [6.2 Comprehensive Full/Partial Order Edit — `PUT`/`PATCH /api/orders/orders/{id}/` & `/api/orders/orders/{id}/admin-edit/`](#62-comprehensive-fullpartial-order-edit)
   - [6.3 Edit Order Financial Charges, Discounts & Deposit — `PATCH`/`PUT`/`POST /api/orders/orders/{id}/edit-financials/`](#63-edit-order-financials)
   - [6.4 Edit Order Customer, Quotation & Delivery Details — `PATCH`/`PUT`/`POST /api/orders/orders/{id}/edit-details/`](#64-edit-order-details)
   - [6.5 Edit Order Workflow & Production Stages — `PATCH`/`PUT`/`POST /api/orders/orders/{id}/edit-workflow/`](#65-edit-order-workflow)
   - [6.6 Restore Soft-Deleted Order — `POST /api/orders/orders/{id}/restore/`](#66-restore-soft-deleted-order)
   - [6.7 Order Line Items & Post-Production Count Adjustments — `/items/`, `/adjust-quantity/` & `/item-adjustments/`](#67-order-line-items-management)
   - [6.8 Edit Allocated Order Resources — `GET`/`PUT`/`PATCH /api/orders/orders/{id}/resources/{resource_usage_id}/`](#68-edit-allocated-order-resources)
   - [6.9 Edit & Delete Order Documents — `/api/orders/orders/{id}/documents/{doc_id}/` & `/api/orders/order-documents/{id}/`](#69-edit--delete-order-documents)
7. [Bill Item Adjustment Ledger & Post-Completion Special Discounts](#-bill-item-adjustment-ledger--post-completion-special-discounts)
   - [7.1 Post-Creation Item Adjustment Tracking & Automatic Bill Synchronization](#71-post-creation-item-adjustment-tracking--automatic-bill-synchronization)
   - [7.2 Fetch & Filter Bills with Item Adjustments & Discounts — `GET /api/billing/bills/` & `GET /api/billing/bills/{id}/`](#72-fetch--filter-bills-with-item-adjustments--discounts)
   - [7.3 Generate Official Bill from Order — `POST /api/billing/bills/generate-from-order/` & `POST /api/billing/bills/`](#73-generate-official-bill-from-order)
   - [7.4 Grant Special Discount After Order Completion (`ADMIN`) — Order, Bill & Invoice Endpoints](#74-grant-special-discount-after-order-completion-admin)
8. [Complete Audit Logging & Inspection Reference](#-complete-audit-logging--inspection-reference)
   - [8.1 Enhanced Audit Log Filtering (`GET /api/core/audit-logs/` & `GET /api/orders/orders/{id}/timeline/`)](#81-enhanced-audit-log-filtering)
   - [8.2 Catalog Audit Action Codes](#82-catalog-audit-action-codes)
   - [8.3 Order Admin Edit, Billing & Special Discount Audit Action Codes](#83-order-admin-edit-billing--special-discount-audit-action-codes)

---

## 🚀 Summary of New Changes

1. **New Staff User Type: `PRODUCT_MANAGER` (`Product Manager`)**
   - Added `PRODUCT_MANAGER` as the **7th** designated staff role (`User.RoleChoices.PRODUCT_MANAGER`).
   - Grants full CRUD permissions on **Products** and **Product Specifications** (`manage_catalog`, `manage_products`, `manage_product_specifications`, `view_catalog`, `view_brands`).
   - Strictly isolated from Brands creation/deletion, User administration, Audit logs, Customers, Quotations, Orders, Inventory, Production, Delivery, and Billing (`403 Forbidden`).
2. **Full Product & Product Specification CRUD with Mandatory Audit Logging**
   - Both **`ADMIN`** and **`PRODUCT_MANAGER`** can Create, Read, Update (`PUT`), Partially Update (`PATCH`), Soft-Delete (`DELETE`), and Restore (`/restore/`) **Products**.
   - Both **`ADMIN`** and **`PRODUCT_MANAGER`** can Create, Read, Update (`PUT`), Partially Update (`PATCH`), and Delete (`DELETE`) **Product Specifications** via both nested (`/api/catalog/products/{id}/specifications/...`) and flat (`/api/catalog/specifications/...`) routes.
   - All authenticated staff retain read-only (`GET`) access to active catalog items and specifications.
   - Every mutation writes per-field before/after entries (`old_value`, `new_value`, `field_name`, `brand_name`, `user`, `ip_address`) to `AuditLog`.
3. **Expanded Admin-Only Order Editing Capabilities with Full Audit Trail**
   - **`ADMIN`** users (including superusers) now have dedicated and comprehensive endpoints to edit every aspect of an `Order` after creation:
     - Standard REST `PUT`/`PATCH /api/orders/orders/{id}/` and `PUT`/`PATCH /api/orders/orders/{id}/admin-edit/` (with optional atomic `items` replacement).
     - `PATCH`/`PUT`/`POST /api/orders/orders/{id}/edit-financials/` (charges, discounts, tax, required deposit, automatic total/balance recalculation).
     - `PATCH`/`PUT`/`POST /api/orders/orders/{id}/edit-details/` (customer, quotation, delivery date/address, print/embroidery specs, instructions).
     - `PATCH`/`PUT`/`POST /api/orders/orders/{id}/edit-workflow/` (status override, custom `production_process_order`, `start_from_stage`, automatic `ProductionJob` creation on `PRODUCTION`).
     - `POST /api/orders/orders/{id}/restore/` + `GET /api/orders/orders/?include_deleted=true` (soft-deleted order recovery).
     - `GET`/`POST /api/orders/orders/{id}/items/` and `GET`/`PUT`/`PATCH`/`DELETE /api/orders/orders/{id}/items/{item_id}/` (individual line item CRUD with strict two-brand enforcement & order financial recalculation).
     - `GET`/`PUT`/`PATCH /api/orders/orders/{id}/resources/{resource_usage_id}/` (modify allocated raw material quantity/unit cost/notes with real-time warehouse stock delta deduction/restoration).
     - `GET`/`PUT`/`PATCH`/`DELETE /api/orders/orders/{id}/documents/{doc_id}/` and `PUT`/`PATCH`/`DELETE /api/orders/order-documents/{id}/` (Admin document edit & removal + audit logging on `POST` uploads).
   - Non-admin roles (`SALES`, `PRODUCT_MANAGER`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY`) receive `403 Forbidden` on all Admin order editing operations.
4. **Post-Creation Order Item Adjustment Ledger & Automatic Bill Synchronization**
   - Every item change performed after order creation (both before and after production starts) is persisted in `OrderItemAdjustment` across 4 explicit categories:
     - `ADDED_ITEM`: New line items added later to the order.
     - `REMOVED_ITEM`: Existing line items completely removed later from the order.
     - `ADDED_TO_EXISTING_QTY`: Extra quantity added later to an existing item count (e.g. adding `+2` shirts via `/adjust-quantity/`, `/items/{item_id}/`, or `/admin-edit/` after production started).
     - `REMOVED_FROM_EXISTING_QTY`: Quantity deducted later from an existing item count.
   - New endpoints: `POST /api/orders/orders/{id}/items/{item_id}/adjust-quantity/`, `GET /api/orders/orders/{id}/item-adjustments/`, `POST /api/billing/bills/generate-from-order/`, and `POST /api/billing/bills/`.
   - Active Bills automatically synchronize and return `items`, `added_items`, `removed_items`, `added_to_existing_items`, `removed_from_existing_items`, `item_adjustments`, and `item_adjustments_summary` whenever fetching (`GET /api/billing/bills/` or `GET /api/billing/bills/{id}/`) or generating a bill.
5. **Post-Completion Admin Special Discount (Stackable on Regular Discount)**
   - **`ADMIN`** users can grant another special discount **after order completion** (`READY_FOR_DELIVERY`, `DELIVERY`, `PAYMENT_COMPLETED`, `ORDER_CLOSED`, completed `ProductionJob`, or `DELIVERED` delivery — `CANCELLED` or incomplete orders are rejected with `400 Bad Request`).
   - Dedicated endpoints on Order (`POST`/`PATCH`/`PUT /api/orders/orders/{id}/special-discount/`), Bill (`.../bills/{id}/special-discount/`), and Invoice (`.../invoices/{id}/special-discount/`), plus support inside `/edit-financials/` and `/admin-edit/`.
   - Preserves regular `discount_amount`, exposes `special_discount_amount`, `total_discount_amount`, and `overpaid_amount` across Order/Bill/Invoice responses, and logs `ADMIN_APPLY_ORDER_SPECIAL_DISCOUNT`.

---

## 🔒 Authentication & Standard Error Envelope

All endpoints documented below (except public `/api/auth/roles/`) require a valid JWT Bearer access token:

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

### Standard Error Statuses Used in These Endpoints
| Status Code | Meaning | Common Cause |
|---|---|---|
| `400 Bad Request` | Validation / Business Rule Error | Cross-brand product or quotation mixing, duplicate SKU/code (including soft-deleted duplicates), negative totals/prices, insufficient raw material stock, invalid workflow stage, changing brand of a referenced product. |
| `401 Unauthorized` | Unauthenticated | Missing, invalid, or expired JWT Bearer token. |
| `403 Forbidden` | Permission Denied | Authenticated user lacks `PRODUCT_MANAGER`/`ADMIN` (for catalog writes) or `ADMIN` (for order edits). |
| `404 Not Found` | Resource Missing | Target Product, Specification, Order, Item, Resource allocation, or Document does not exist (or Product/Order is soft-deleted without `?include_deleted=true` / `/restore/`). |

### Two-Brand Separation Invariant
All catalog updates and Admin order edits strictly preserve two-brand isolation (`Premium Brand` vs `Standard Brand`):
- Order items added or replaced via Admin order edit endpoints must belong to the target order's brand.
- Changing an order's `brand` fails (`400 Bad Request`) if existing order items belong to the old brand unless `items` are replaced in the same `admin-edit` / `PUT` / `PATCH` request.
- Changing a product's `brand` fails (`400 Bad Request`) once the product is already referenced by any `OrderItem`, `QuotationItem`, `InventoryItem`, or `WIPInventoryItem`.

---

## 👤 New Staff User Type: Product Manager (`PRODUCT_MANAGER`)

### 3.1 Role Definition & Permissions Summary

| Property | Value |
|---|---|
| `role` / `user_type` | `PRODUCT_MANAGER` |
| `title` / `user_type_display` | `Product Manager` |
| Recommended Access | `Full CRUD management for products and product specifications` |
| Assigned Modules | `["catalog"]` |
| Granted Permissions | `["manage_catalog", "manage_products", "manage_product_specifications", "view_catalog", "view_brands"]` |
| Helper Property on `User` | `user.is_product_manager` |

`User.ROLE_PERMISSIONS[ADMIN]` has also been updated to explicitly list `"manage_catalog"`, `"manage_products"`, `"manage_product_specifications"`, and `"edit_orders"`.

### 3.2 Updated Module Permission Matrix (New Features)

| Operation / Endpoint Group | `ADMIN` | `PRODUCT_MANAGER` | `SALES` | `PRODUCTION` | `STORE_KEEPER` | `ACCOUNTS` | `DELIVERY` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Read Products & Specifications (`GET /api/catalog/*`) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create / Update / Soft-Delete / Restore Products | ✅ | ✅ | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) |
| Create / Update / Delete Product Specifications | ✅ | ✅ | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) |
| Write Brands (`POST`/`PUT`/`PATCH`/`DELETE /api/core/brands/`) | ✅ | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) |
| Admin Order Editing (`PUT`/`PATCH`, `/admin-edit/`, `/edit-*`, `/items/`, `/adjust-quantity/`, `/resources/` edit, `/documents/` edit/delete, `/restore/`) | ✅ | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) |
| View Order Item Adjustments (`GET /api/orders/orders/{id}/item-adjustments/`) | ✅ | ❌ (`403`) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Fetch / Generate Bills (`GET` / `POST /api/billing/bills/` & `/generate-from-order/`) | ✅ | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ✅ | ❌ (`403`) |
| Grant Post-Completion Special Discount (`/special-discount/` on Order, Bill, Invoice) | ✅ | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) |
| View Audit Logs (`GET /api/core/audit-logs/`) | ✅ | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) |

---

### 3.3 Creating, Filtering & Authenticating as `PRODUCT_MANAGER`

#### Create a Product Manager Account — `POST /api/core/users/`
* **Required Role**: `ADMIN`

```http
POST /api/core/users/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "username": "product_manager",
  "email": "catalog@avenor.com",
  "first_name": "Dilani",
  "last_name": "Wijesinghe",
  "password": "StrongPassword123!",
  "user_type": "PRODUCT_MANAGER",
  "department": "Merchandising & Catalog",
  "phone": "+94 77 555 8899"
}
```
```http
HTTP/1.1 201 Created
```
```json
{
  "id": 8,
  "username": "product_manager",
  "email": "catalog@avenor.com",
  "first_name": "Dilani",
  "last_name": "Wijesinghe",
  "role": "PRODUCT_MANAGER",
  "user_type": "PRODUCT_MANAGER",
  "user_type_display": "Product Manager",
  "role_display": "Product Manager",
  "phone": "+94 77 555 8899",
  "department": "Merchandising & Catalog",
  "is_active": true,
  "permissions": [
    "manage_catalog",
    "manage_products",
    "manage_product_specifications",
    "view_catalog",
    "view_brands"
  ],
  "date_joined": "2026-11-29 10:00:00"
}
```

#### Filter Staff by User Type — `GET /api/core/users/?user_type=PRODUCT_MANAGER` (or `?role=PRODUCT_MANAGER`)
* **Required Role**: `ADMIN`

#### Login & JWT Claims — `POST /api/auth/token/`
Returns JWT `access` / `refresh` tokens containing `"role": "PRODUCT_MANAGER"`, `"user_type": "PRODUCT_MANAGER"`, `"user_type_display": "Product Manager"` inside both the token claims and response `user` object.

#### Updated Role Discovery Endpoints (Now Returns 7 Roles)
- `GET /api/auth/roles/` (AllowAny)
- `GET /api/auth/user-types/` (AllowAny)
- `GET /api/core/users/roles/` (Authenticated)
- `GET /api/core/users/user-types/` (Authenticated)

Each now returns all **7** roles including:
```json
{
  "role": "PRODUCT_MANAGER",
  "user_type": "PRODUCT_MANAGER",
  "title": "Product Manager",
  "recommended_access": "Full CRUD management for products and product specifications",
  "modules": ["catalog"],
  "permissions": [
    "manage_catalog",
    "manage_products",
    "manage_product_specifications",
    "view_catalog",
    "view_brands"
  ]
}
```

---

## 📦 Products Full CRUD API Reference (`ADMIN` & `PRODUCT_MANAGER`)

All write endpoints below accept both **`ADMIN`** and **`PRODUCT_MANAGER`** roles. All other authenticated roles receive `403 Forbidden` on write methods while keeping read (`GET`) access.

### 4.1 List Products (with `?include_deleted=true`)
#### `GET /api/catalog/products/`
* **Required Role**: Any authenticated staff (`include_deleted=true` honored only for `ADMIN` and `PRODUCT_MANAGER`)
* **Query Parameters**:
  - `brand` (int): Filter by Brand ID
  - `product_type` (string): `TSHIRT`, `POLO`, `OVERSIZED`, `HOODIE`, `CAP`, `OTHER`
  - `is_active` (bool): `true` or `false`
  - `default_gsm` (string): e.g. `220 GSM`
  - `include_deleted` (bool string): Pass `true` as `ADMIN` or `PRODUCT_MANAGER` to include soft-deleted products so their IDs can be restored via `/restore/`
  - `search` (string): Matches `name`, `code`, `default_gsm`, `fabric_composition`
  - `ordering` (string): `brand`, `name`, `base_price`, `created_at`

```http
GET /api/catalog/products/?include_deleted=true&brand=1 HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_or_admin_token>
```

---

### 4.2 Create Product
#### `POST /api/catalog/products/`
* **Required Role**: `ADMIN`, `PRODUCT_MANAGER`
* **Audit Action Logged**: `CREATE_PRODUCT` (`model_name: "Product"`)
* **Validation Rules**:
  - `base_price` must be `>= 0`.
  - `code` must be unique across all products (including soft-deleted products; soft-deleted collision returns `400` prompting restore).
  - `(brand, name)` must be unique across all products (including soft-deleted products).

```http
POST /api/catalog/products/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_token>
Content-Type: application/json
```
```json
{
  "brand": 1,
  "name": "Premium Hoodie 320 GSM",
  "code": "HOOD-PREM-320",
  "product_type": "HOODIE",
  "default_gsm": "320 GSM",
  "fabric_composition": "80% Cotton 20% Polyester Fleece",
  "base_price": "4500.00",
  "description": "Heavy winter corporate hoodie with fleece lining.",
  "is_active": true
}
```
```http
HTTP/1.1 201 Created
```
```json
{
  "id": 12,
  "brand": 1,
  "brand_name": "Premium Brand",
  "name": "Premium Hoodie 320 GSM",
  "code": "HOOD-PREM-320",
  "product_type": "HOODIE",
  "default_gsm": "320 GSM",
  "fabric_composition": "80% Cotton 20% Polyester Fleece",
  "base_price": "4500.00",
  "description": "Heavy winter corporate hoodie with fleece lining.",
  "is_active": true,
  "created_at": "2026-11-29 10:15:00",
  "updated_at": "2026-11-29 10:15:00",
  "specifications": []
}
```

---

### 4.3 Retrieve Product Details
#### `GET /api/catalog/products/{id}/`
* **Required Role**: Any authenticated staff
* Returns full `ProductDetailSerializer` payload including nested `specifications[]`.

---

### 4.4 Full Update Product
#### `PUT /api/catalog/products/{id}/`
* **Required Role**: `ADMIN`, `PRODUCT_MANAGER`
* **Audit Action Logged**: `UPDATE_PRODUCT` (one `AuditLog` entry created per modified field across `brand`, `name`, `code`, `product_type`, `default_gsm`, `fabric_composition`, `base_price`, `description`, `is_active`).
* **Validation Rules**:
  - Changing `brand` is rejected (`400 Bad Request`) if the product is referenced by `OrderItem`, `QuotationItem`, `InventoryItem`, or `WIPInventoryItem`.

```http
PUT /api/catalog/products/12/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_token>
Content-Type: application/json
```
```json
{
  "brand": 1,
  "name": "Premium Hoodie 340 GSM Deluxe",
  "code": "HOOD-PREM-320",
  "product_type": "HOODIE",
  "default_gsm": "340 GSM",
  "fabric_composition": "100% Organic Cotton Fleece",
  "base_price": "5100.00",
  "description": "Upgraded fabric weight and cuffs.",
  "is_active": true
}
```

---

### 4.5 Partial Update Product
#### `PATCH /api/catalog/products/{id}/`
* **Required Role**: `ADMIN`, `PRODUCT_MANAGER`
* **Audit Action Logged**: `UPDATE_PRODUCT` (one `AuditLog` record per changed field with exact `old_value` and `new_value`).

```http
PATCH /api/catalog/products/12/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_token>
Content-Type: application/json
```
```json
{
  "base_price": "4800.00",
  "is_active": false
}
```
```http
HTTP/1.1 200 OK
```
```json
{
  "id": 12,
  "brand": 1,
  "brand_name": "Premium Brand",
  "name": "Premium Hoodie 340 GSM Deluxe",
  "code": "HOOD-PREM-320",
  "product_type": "HOODIE",
  "default_gsm": "340 GSM",
  "fabric_composition": "100% Organic Cotton Fleece",
  "base_price": "4800.00",
  "description": "Upgraded fabric weight and cuffs.",
  "is_active": false,
  "created_at": "2026-11-29 10:15:00",
  "updated_at": "2026-11-29 10:20:00",
  "specifications": []
}
```

---

### 4.6 Soft-Delete Product
#### `DELETE /api/catalog/products/{id}/`
* **Required Role**: `ADMIN`, `PRODUCT_MANAGER`
* **Behavior**: Marks `is_deleted = True` and sets `deleted_at` (preserves historical OrderItem / QuotationItem / Inventory foreign-key integrity). Excluded from default `/api/catalog/products/` and `/api/catalog/specifications/` queries until restored.
* **Audit Action Logged**: `SOFT_DELETE_PRODUCT` (`field_name: "is_deleted"`, `old_value: "False"`, `new_value: "True"`).

```http
DELETE /api/catalog/products/12/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_token>
```
```http
HTTP/1.1 204 No Content
```

---

### 4.7 Restore Soft-Deleted Product
#### `POST /api/catalog/products/{id}/restore/`
* **Required Role**: `ADMIN`, `PRODUCT_MANAGER`
* **Behavior**: Clears `is_deleted = False` and `deleted_at = null`. If the product is already active (not deleted), returns `200 OK` without duplicating audit events.
* **Audit Action Logged**: `RESTORE_PRODUCT` (`field_name: "is_deleted"`, `old_value: "True"`, `new_value: "False"`).

```http
POST /api/catalog/products/12/restore/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_token>
Content-Type: application/json
```
```http
HTTP/1.1 200 OK
```
```json
{
  "id": 12,
  "brand": 1,
  "brand_name": "Premium Brand",
  "name": "Premium Hoodie 340 GSM Deluxe",
  "code": "HOOD-PREM-320",
  "product_type": "HOODIE",
  "default_gsm": "340 GSM",
  "fabric_composition": "100% Organic Cotton Fleece",
  "base_price": "4800.00",
  "description": "Upgraded fabric weight and cuffs.",
  "is_active": false,
  "created_at": "2026-11-29 10:15:00",
  "updated_at": "2026-11-29 10:25:00",
  "specifications": []
}
```

---

## 🎨 Product Specifications Full CRUD API Reference (`ADMIN` & `PRODUCT_MANAGER`)

Product Specifications represent concrete variant SKUs (`size`, `colour`, `gsm`, `additional_price`, `sku`) belonging to a `Product`.

### Key Serializer Enhancements
- `ProductSpecificationSerializer` now returns enriched read-only metadata: `product_name`, `product_code`, `brand`, `brand_name`.
- **`sku` is optional on create & update**:
  - If omitted or blank on creation, auto-generates `{PRODUCT_CODE_UPPER}-{COLOUR[:3].UPPER()}-{SIZE.UPPER()}` (e.g., `HOOD-PREM-320-NAV-7XL`).
  - If `"sku": ""` is passed on `PUT`/`PATCH`, automatically regenerates the SKU from updated `colour`/`size`.
  - Pre-validates auto-generated SKU uniqueness and `(product, size, colour)` uniqueness, returning clean `400 Bad Request` messages instead of database integrity errors.
- **`gsm` fallback**: If omitted/blank on creation, defaults to `product.default_gsm`.
- **`additional_price`**: Validated `>= 0`.
- **Sizes**: Supports all standard sizes including `XXS`, `XS`, `S`, `M`, `L`, `XL`, `2XL`, `3XL`, `4XL`, `5XL`, `6XL`, and `7XL`.

---

### 5.1 Nested: List / Create Specifications for a Product

#### `GET /api/catalog/products/{id}/specifications/`
* **Required Role**: Any authenticated staff
* Lists all specifications attached to Product `{id}` (returns a JSON array directly, not paginated).

#### `POST /api/catalog/products/{id}/specifications/`
* **Required Role**: `ADMIN`, `PRODUCT_MANAGER`
* **Audit Action Logged**: `CREATE_PRODUCT_SPECIFICATION`
* **Note**: `product` in body may be omitted (inferred from `{id}`). If `product` is provided and does not match `{id}`, returns `400 Bad Request`.

```http
POST /api/catalog/products/12/specifications/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_token>
Content-Type: application/json
```
```json
{
  "size": "7XL",
  "colour": "Navy",
  "additional_price": "350.00"
}
```
```http
HTTP/1.1 201 Created
```
```json
{
  "id": 45,
  "product": 12,
  "product_name": "Premium Hoodie 340 GSM Deluxe",
  "product_code": "HOOD-PREM-320",
  "brand": 1,
  "brand_name": "Premium Brand",
  "size": "7XL",
  "colour": "Navy",
  "gsm": "340 GSM",
  "additional_price": "350.00",
  "sku": "HOOD-PREM-320-NAV-7XL"
}
```

---

### 5.2 Nested: Retrieve / Update / Delete a Specific Product Specification

| Method | Endpoint | Required Role | Description & Audit Action |
|---|---|---|---|
| `GET` | `/api/catalog/products/{id}/specifications/{spec_id}/` | Any authenticated staff | Retrieve single specification (`404` if `{spec_id}` does not belong to `{id}`). |
| `PUT` | `/api/catalog/products/{id}/specifications/{spec_id}/` | `ADMIN`, `PRODUCT_MANAGER` | Full replacement update of specification. Logs `UPDATE_PRODUCT_SPECIFICATION` per changed field. |
| `PATCH` | `/api/catalog/products/{id}/specifications/{spec_id}/` | `ADMIN`, `PRODUCT_MANAGER` | Partial update (e.g. surcharge, GSM, SKU, size, colour). Logs `UPDATE_PRODUCT_SPECIFICATION` per changed field. |
| `DELETE` | `/api/catalog/products/{id}/specifications/{spec_id}/` | `ADMIN`, `PRODUCT_MANAGER` | Hard-deletes specification and logs `DELETE_PRODUCT_SPECIFICATION` with full deleted snapshot in `details`. |

#### Example Partial Update (`PATCH`)
```http
PATCH /api/catalog/products/12/specifications/45/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_token>
Content-Type: application/json
```
```json
{
  "additional_price": "450.00",
  "gsm": "360 GSM"
}
```
```http
HTTP/1.1 200 OK
```
```json
{
  "id": 45,
  "product": 12,
  "product_name": "Premium Hoodie 340 GSM Deluxe",
  "product_code": "HOOD-PREM-320",
  "brand": 1,
  "brand_name": "Premium Brand",
  "size": "7XL",
  "colour": "Navy",
  "gsm": "360 GSM",
  "additional_price": "450.00",
  "sku": "HOOD-PREM-320-NAV-7XL"
}
```

#### Example Delete (`DELETE`)
```http
DELETE /api/catalog/products/12/specifications/45/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```
```http
HTTP/1.1 204 No Content
```

---

### 5.3 Flat Collection: List / Create Specifications

#### `GET /api/catalog/specifications/`
* **Required Role**: Any authenticated staff
* Automatically excludes specifications whose parent product is soft-deleted (`product__is_deleted=False`).
* **Query Parameters**:
  - `product` (int): Filter by Product ID
  - `product__brand` (int): Filter by Brand ID
  - `size` (string), `colour` (string), `gsm` (string)
  - `search` (string): Searches `sku`, `size`, `colour`, `product__name`, `product__code`
  - `ordering` (string): `id`, `product`, `size`, `colour`, `sku`, `additional_price`

#### `POST /api/catalog/specifications/`
* **Required Role**: `ADMIN`, `PRODUCT_MANAGER`
* **Audit Action Logged**: `CREATE_PRODUCT_SPECIFICATION`
* Same serializer validation as nested `POST`; `product` ID is required in body.

```http
POST /api/catalog/specifications/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <product_manager_token>
Content-Type: application/json
```
```json
{
  "product": 12,
  "size": "L",
  "colour": "Charcoal",
  "gsm": "340 GSM",
  "additional_price": "0.00",
  "sku": "HOOD-340-CHR-L-CUSTOM"
}
```

---

### 5.4 Flat Detail: Retrieve / Update / Delete Specification

| Method | Endpoint | Required Role | Description & Audit Action |
|---|---|---|---|
| `GET` | `/api/catalog/specifications/{id}/` | Any authenticated staff | Retrieve single specification. |
| `PUT` | `/api/catalog/specifications/{id}/` | `ADMIN`, `PRODUCT_MANAGER` | Full update (`sku: ""` regenerates SKU). Logs `UPDATE_PRODUCT_SPECIFICATION` per changed field. |
| `PATCH` | `/api/catalog/specifications/{id}/` | `ADMIN`, `PRODUCT_MANAGER` | Partial update. Logs `UPDATE_PRODUCT_SPECIFICATION` per changed field. |
| `DELETE` | `/api/catalog/specifications/{id}/` | `ADMIN`, `PRODUCT_MANAGER` | Delete specification and log `DELETE_PRODUCT_SPECIFICATION`. |

---

## 🛠 Admin-Only Order Editing API Reference (`ADMIN`)

All endpoints in Section 6 are strictly restricted to **`ADMIN`** users (including superusers). All non-admin staff (`SALES`, `PRODUCT_MANAGER`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY`) receive **`403 Forbidden`** when attempting write/edit/restore operations.

### Summary of New Admin Order Editing Endpoints

| Endpoint | Methods | Purpose | Audit Action(s) Logged |
|---|---|---|---|
| `/api/orders/orders/?include_deleted=true` | `GET` | Include soft-deleted orders in list (Admin only) | — |
| `/api/orders/orders/{id}/` | `PUT`, `PATCH` | Full or partial Order edit (smart `items[]` diffing tracks added/removed/qty deltas) | `ADMIN_EDIT_ORDER`, `ADMIN_REPLACE_ORDER_ITEMS` |
| `/api/orders/orders/{id}/admin-edit/` | `PUT`, `PATCH` | Dedicated comprehensive Admin order editor (smart `items[]` diffing + Bill sync) | `ADMIN_EDIT_ORDER`, `ADMIN_REPLACE_ORDER_ITEMS` |
| `/api/orders/orders/{id}/edit-financials/` | `PATCH`, `PUT`, `POST` | Edit charges (`artwork_charges`, `delivery_charges`, `discount_amount`, `special_discount_amount`, `tax_amount`) & `deposit_required` + Bill sync | `ADMIN_EDIT_ORDER_FINANCIALS` |
| `/api/orders/orders/{id}/special-discount/` | `POST`, `PATCH`, `PUT` | Grant or stack post-completion special discount (`amount`/`additional_amount`, `mode=set|add`, `reason`) + Bill & Invoice sync | `ADMIN_APPLY_ORDER_SPECIAL_DISCOUNT` |
| `/api/orders/orders/{id}/edit-details/` | `PATCH`, `PUT`, `POST` | Edit `customer`, `quotation`, `expected_delivery_date`, `delivery_address`, print/embroidery requirements, instructions | `ADMIN_EDIT_ORDER_DETAILS` |
| `/api/orders/orders/{id}/edit-workflow/` | `PATCH`, `PUT`, `POST` | Override `status`, `production_process_order`, `start_from_stage` | `ADMIN_EDIT_ORDER_WORKFLOW` |
| `/api/orders/orders/{id}/restore/` | `POST` | Restore a soft-deleted order (`is_deleted = False`) | `ADMIN_RESTORE_ORDER` |
| `/api/orders/orders/{id}/items/` | `GET`, `POST` | `GET`: list items (all readers); `POST`: Admin adds item, records `ADDED_ITEM` adjustment, syncs Bills & Invoices | `ADMIN_ADD_ORDER_ITEM`, `ADMIN_EDIT_ORDER` |
| `/api/orders/orders/{id}/items/{item_id}/` | `GET`, `PUT`, `PATCH`, `DELETE` | `PUT`/`PATCH` (`quantity`, `add_quantity`, `remove_quantity`) records existing count deltas; `DELETE` records `REMOVED_ITEM`; syncs Bills | `ADMIN_UPDATE_ORDER_ITEM`, `ADMIN_DELETE_ORDER_ITEM`, `ADMIN_EDIT_ORDER` |
| `/api/orders/orders/{id}/items/{item_id}/adjust-quantity/` | `POST` | Dedicated endpoint to add or remove count on an existing line item (`add_quantity` / `remove_quantity` / `quantity`) + sync Bills | `ADMIN_UPDATE_ORDER_ITEM`, `ADMIN_EDIT_ORDER` |
| `/api/orders/orders/{id}/item-adjustments/` | `GET` | Retrieve categorized post-creation adjustment ledger for an Order | — |
| `/api/orders/orders/{id}/resources/{resource_usage_id}/` | `GET`, `PUT`, `PATCH` *(+ existing `DELETE`)* | `PUT`/`PATCH`: Admin updates allocated quantity (with warehouse stock delta), `unit_cost`, `order_item`, `notes` | `ADMIN_EDIT_ORDER_RESOURCE` |
| `/api/orders/orders/{id}/documents/{doc_id}/` | `GET`, `PUT`, `PATCH`, `DELETE` | `PUT`/`PATCH`/`DELETE`: Admin edits/deletes attached order document | `ADMIN_UPDATE_ORDER_DOCUMENT`, `ADMIN_DELETE_ORDER_DOCUMENT` |
| `/api/orders/order-documents/{id}/` | `PUT`, `PATCH`, `DELETE` | Flat endpoint Admin edit/delete restriction + audit logging | `ADMIN_UPDATE_ORDER_DOCUMENT`, `ADMIN_DELETE_ORDER_DOCUMENT` |
| `/api/billing/bills/` & `/api/billing/bills/generate-from-order/` | `GET`, `POST` | Fetch bills (with itemized adjustments & special discount) or generate official bill from Order (`ADMIN` / `ACCOUNTS`) | `GENERATE_BILL` |
| `/api/billing/bills/{id}/special-discount/` | `POST`, `PATCH`, `PUT` | Grant/stack post-completion special discount via a Bill (`ADMIN` only) + sync Order/Bills/Invoices | `ADMIN_APPLY_ORDER_SPECIAL_DISCOUNT` |
| `/api/billing/invoices/{id}/special-discount/` | `POST`, `PATCH`, `PUT` | Grant/stack post-completion special discount via an Invoice (`ADMIN` only) + sync Order/Bills/Invoices | `ADMIN_APPLY_ORDER_SPECIAL_DISCOUNT` |

---

### 6.1 Include Soft-Deleted Orders in Listing
#### `GET /api/orders/orders/?include_deleted=true`
* **Required Role**: `ADMIN` (non-admin callers passing `include_deleted=true` still see only active non-deleted orders)
* Allows administrators to find soft-deleted orders before calling `POST /api/orders/orders/{id}/restore/`.

---

### 6.2 Comprehensive Full/Partial Order Edit
#### `PUT /api/orders/orders/{id}/`
#### `PATCH /api/orders/orders/{id}/`
#### `PUT /api/orders/orders/{id}/admin-edit/`
#### `PATCH /api/orders/orders/{id}/admin-edit/`
* **Required Role**: `ADMIN`
* **Method Semantics**: `PUT` performs a full `AdminOrderEditSerializer` update (requiring mandatory relations `brand` and `customer`), while `PATCH` accepts any subset of fields.
* **Editable Fields**:
  - Relations (supports both FK names and `*_id` aliases): `brand` / `brand_id`, `customer` / `customer_id`, `quotation` / `quotation_id`
  - Logistics & Details: `expected_delivery_date`, `delivery_address`, `printing_embroidery_requirements`, `special_instructions`
  - Financials: `artwork_charges`, `delivery_charges`, `discount_amount`, `special_discount_amount`, `special_discount_reason`, `tax_amount`, `deposit_required`
  - Workflow: `status`, `production_process_order`, `start_from_stage`
  - Line Items (optional): `items[]` (supports optional `"id"` / `"order_item_id"` or variant-signature matching to update existing items in place and record `ADDED_TO_EXISTING_QTY` / `REMOVED_FROM_EXISTING_QTY`; unmatched incoming entries record `ADDED_ITEM` and omitted existing items record `REMOVED_ITEM`)
  - Audit metadata (write-only): `reason`, `notes`
* **Automatic Behavior & Validations**:
  - Rejects (`400`) if any item in `items[]` belongs to a different brand than the target `brand`.
  - Rejects (`400`) if changing `brand` without replacing conflicting existing items.
  - Rejects (`400`) if `quotation` belongs to a different brand than the target `brand`.
  - Rejects (`400`) if `special_discount_amount > 0` is supplied before the order is completed.
  - Rejects (`400`) if `discount_amount + special_discount_amount` would cause projected `total_amount < 0`.
  - Rejects (`400`) invalid stages in `production_process_order` or `start_from_stage`.
  - Automatically recalculates `subtotal`, `total_amount`, and `balance_amount = max(0, total_amount - paid_amount)`, and synchronizes all active Bills and Invoices.
  - If `brand` changes and a `ProductionJob` already exists, syncs `production_job.brand`.
  - If `status` becomes `PRODUCTION` and no `ProductionJob` exists, creates `ProductionJob` automatically.
  - Logs `ADMIN_REPLACE_ORDER_ITEMS` (with full before/after JSON item summaries) and per-field `ADMIN_EDIT_ORDER` entries.

##### Example Request (`PATCH /api/orders/orders/15/admin-edit/`)
```http
PATCH /api/orders/orders/15/admin-edit/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "customer_id": 4,
  "delivery_address": "World Trade Center, East Tower, Colombo 01",
  "artwork_charges": "2000.00",
  "discount_amount": "1500.00",
  "status": "PRODUCTION",
  "items": [
    {
      "product_id": 2,
      "quantity": 100,
      "sizes": ["M", "L", "XL"],
      "colours": ["Black", "Navy"],
      "printing_method": "DTF",
      "unit_price": "2200.00"
    }
  ],
  "reason": "Client upgraded corporate polo order and confirmed delivery tower"
}
```
* **Response**: `200 OK` with full updated `OrderDetailSerializer` payload (`subtotal`, `total_amount`, `balance_amount`, updated `items`, `production_job`, etc.).

---

### 6.3 Edit Order Financials
#### `PATCH /api/orders/orders/{id}/edit-financials/` *(also accepts `PUT`, `POST`)*
* **Required Role**: `ADMIN`
* **Editable Fields**:
  - `artwork_charges` (`decimal >= 0.00`)
  - `delivery_charges` (`decimal >= 0.00`)
  - `discount_amount` (`decimal >= 0.00`)
  - `special_discount_amount` (`decimal >= 0.00`; allowed only after order completion — rejected with `400 Bad Request` earlier)
  - `special_discount_reason` (optional string)
  - `tax_amount` (`decimal >= 0.00`)
  - `deposit_required` (`decimal >= 0.00`)
  - `reason` / `notes` (optional string logged in `AuditLog.details`)
* **Recalculation Formula**:
  $$\text{total\_discount\_amount} = \text{discount\_amount} + \text{special\_discount\_amount}$$
  $$\text{total\_amount} = \max\bigl(0,\ \text{subtotal} + \text{artwork\_charges} + \text{delivery\_charges} + \text{tax\_amount} - \text{discount\_amount} - \text{special\_discount\_amount}\bigr)$$
  $$\text{balance\_amount} = \max(0,\ \text{total\_amount} - \text{paid\_amount})$$
  $$\text{overpaid\_amount} = \max(0,\ \text{paid\_amount} - \text{total\_amount})$$
  *(Rejects with `400 Bad Request` if combined discounts would make projected total negative before clamping. Automatically syncs active Bills & Invoices.)*
* **Audit Action Logged**: `ADMIN_EDIT_ORDER_FINANCIALS` per changed field (`artwork_charges`, `delivery_charges`, `discount_amount`, `special_discount_amount`, `special_discount_reason`, `tax_amount`, `deposit_required`, `subtotal`, `total_amount`, `balance_amount`).

```http
PATCH /api/orders/orders/15/edit-financials/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "delivery_charges": "1500.00",
  "tax_amount": "2500.00",
  "discount_amount": "1000.00",
  "deposit_required": "130000.00",
  "reason": "Updated island-wide courier quote and VAT adjustment"
}
```

---

### 6.4 Edit Order Details
#### `PATCH /api/orders/orders/{id}/edit-details/` *(also accepts `PUT`, `POST`)*
* **Required Role**: `ADMIN`
* **Editable Fields**:
  - `customer` / `customer_id`
  - `quotation` / `quotation_id` (`null` allowed to unlink quotation; validated to match order's `brand`)
  - `expected_delivery_date` (`YYYY-MM-DD` or `null`)
  - `delivery_address` (string)
  - `printing_embroidery_requirements` (string)
  - `special_instructions` (string)
  - `reason` / `notes` (optional string)
* **Audit Action Logged**: `ADMIN_EDIT_ORDER_DETAILS` per modified field.

```http
PATCH /api/orders/orders/15/edit-details/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "expected_delivery_date": "2026-12-20",
  "delivery_address": "Kandy City Centre, Loading Bay 2",
  "printing_embroidery_requirements": "Left chest 3D embroidery + woven neck label",
  "special_instructions": "Pack 25 units per carton sorted by size",
  "reason": "Client requested updated delivery hub"
}
```

---

### 6.5 Edit Order Workflow
#### `PATCH /api/orders/orders/{id}/edit-workflow/` *(also accepts `PUT`, `POST`)*
* **Required Role**: `ADMIN`
* **Editable Fields**:
  - `status`: Any valid `Order.OrderStatus` choice
  - `production_process_order`: Non-empty list of valid stages (`CUTTING`, `PRINTING`, `EMBROIDERY`, `SEWING`, `FINISHING`, `PACKING`)
  - `start_from_stage`: Valid stage name or `""`
  - `reason` / `notes` (optional string)
* **Behavior Note**: Direct administrative override — updates fields without auto-creating `Payment` records (unlike `/update-status/` or `/deposit/`). Auto-initializes `ProductionJob` when transitioning to `PRODUCTION` if none exists.
* **Audit Action Logged**: `ADMIN_EDIT_ORDER_WORKFLOW` per modified field.

```http
PATCH /api/orders/orders/15/edit-workflow/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "production_process_order": ["PRINTING", "FINISHING", "PACKING"],
  "start_from_stage": "PRINTING",
  "status": "PRODUCTION",
  "reason": "Pre-cut WIP garments allocated; skipping cutting stage"
}
```

---

### 6.6 Restore Soft-Deleted Order
#### `POST /api/orders/orders/{id}/restore/`
* **Required Role**: `ADMIN`
* **Behavior**: Queries `Order.all_objects` and restores a soft-deleted order (`is_deleted = False`, `deleted_at = null`).
* **Audit Action Logged**: `ADMIN_RESTORE_ORDER` (`field_name: "is_deleted"`, `old_value: "True"`, `new_value: "False"`, `details.reason` if supplied).

```http
POST /api/orders/orders/15/restore/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "reason": "Order reinstated following client PO confirmation"
}
```

---

### 6.7 Order Line Items Management

#### List or Add Order Line Items — `GET` / `POST /api/orders/orders/{id}/items/`
* `GET` — Required Role: Any order reader (`ADMIN`, `SALES`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY`).
* `POST` — Required Role: **`ADMIN` only** (`403 Forbidden` for non-admins).
  - Supports `product` / `product_id`, `quantity`, `size` / `sizes`, `colour` / `color` / `colours` / `colors`, `fabric_gsm` (optional; falls back to `product.default_gsm`), `printing_method`, `unit_price`, and `reason` / `notes`.
  - Rejects (`400 Bad Request`) if `product.brand != order.brand`.
  - Automatically recalculates order `subtotal`, `total_amount`, `balance_amount`.
  - Logs `ADMIN_ADD_ORDER_ITEM` (on `OrderItem`) and `ADMIN_EDIT_ORDER` (for recalculated `Order` financials).

```http
POST /api/orders/orders/15/items/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "product_id": 5,
  "quantity": 25,
  "sizes": ["2XL", "3XL"],
  "colours": ["Charcoal"],
  "printing_method": "Embroidery",
  "unit_price": "2600.00",
  "reason": "Client added 25 oversized executive polos"
}
```

#### Retrieve, Edit, or Remove Single Line Item — `GET` / `PUT` / `PATCH` / `DELETE /api/orders/orders/{id}/items/{item_id}/`
* `GET` — Any order reader.
* `PUT` / `PATCH` — **`ADMIN` only**:
  - Synchronizes `size <-> sizes` and `colour <-> colours` cleanly when either is edited.
  - Supports absolute `quantity` **OR** relative adjustments via `add_quantity` (`add_count`) and `remove_quantity` (`remove_count`) — rejects `remove_quantity >= item.quantity` with `400 Bad Request`.
  - Records `OrderItemAdjustment` (`ADDED_TO_EXISTING_QTY` or `REMOVED_FROM_EXISTING_QTY`) with `after_production_started` flag when quantity changes.
  - Enforces same-brand rule if `product` is changed.
  - Recalculates item `total_price` and order `subtotal`, `total_amount`, `balance_amount`, and synchronizes active Bills and Invoices.
  - Logs `ADMIN_UPDATE_ORDER_ITEM` per changed item field and `ADMIN_EDIT_ORDER` for order total changes.
* `DELETE` — **`ADMIN` only**:
  - Records an `OrderItemAdjustment` (`REMOVED_ITEM`) before deleting, removes the line item, recalculates order `subtotal`, `total_amount`, `balance_amount` (accepts optional `{"reason": "..."}`), and synchronizes active Bills and Invoices.
  - Logs `ADMIN_DELETE_ORDER_ITEM` (with full deleted item snapshot) and `ADMIN_EDIT_ORDER`.

```http
DELETE /api/orders/orders/15/items/24/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "reason": "Client removed extra oversized batch"
}
```
```http
HTTP/1.1 200 OK
```
```json
{
  "status": "Order item #24 removed from order ORD-2026-000125.",
  "order_subtotal": "200000.00",
  "order_total_amount": "200000.00",
  "order_balance_amount": "200000.00"
}
```

#### Adjust Existing Line Item Count (Shortcut) — `POST /api/orders/orders/{id}/items/{item_id}/adjust-quantity/`
* **Required Role**: **`ADMIN` only** (`403 Forbidden` for non-admins).
* Designed specifically for post-creation / mid-production count updates on an existing line item (e.g., adding 2 shirts after production started).
* **Body Options** (provide one of):
  - `add_quantity` / `add_count` (int `>= 1`) — adds N units to existing `item.quantity`.
  - `remove_quantity` / `remove_count` (int `>= 1`) — subtracts N units (must leave `>= 1`; to remove the item entirely, use `DELETE /items/{item_id}/`).
  - `quantity` (int `>= 1`) — sets new absolute quantity directly.
  - Optional `reason` / `notes` string.

```http
POST /api/orders/orders/15/items/24/adjust-quantity/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "add_quantity": 2,
  "reason": "Added 2 extra shirts after production started"
}
```
```http
HTTP/1.1 200 OK
```
```json
{
  "item": {
    "id": 24,
    "product": 5,
    "product_name": "Executive Pique Polo",
    "size": "L",
    "colour": "Black",
    "quantity": 12,
    "unit_price": "2000.00",
    "total_price": "24000.00"
  },
  "adjustment": {
    "id": 3,
    "order_item_id": 24,
    "product_id": 5,
    "product_name": "Executive Pique Polo",
    "adjustment_type": "ADDED_TO_EXISTING_QTY",
    "adjustment_type_display": "Added to Existing Item Count",
    "previous_quantity": 10,
    "new_quantity": 12,
    "quantity_delta": 2,
    "added_quantity": 2,
    "removed_quantity": 0,
    "unit_price": "2000.00",
    "previous_total_price": "20000.00",
    "new_total_price": "24000.00",
    "amount_delta": "4000.00",
    "order_status_at_change": "PRODUCTION",
    "after_production_started": true,
    "reason": "Added 2 extra shirts after production started"
  },
  "order_subtotal": "24000.00",
  "order_total_amount": "24000.00",
  "order_balance_amount": "12000.00"
}
```

#### List Order Item Adjustments — `GET /api/orders/orders/{id}/item-adjustments/`
* **Required Role**: Any order reader (`ADMIN`, `SALES`, `PRODUCTION`, `STORE_KEEPER`, `ACCOUNTS`, `DELIVERY`).
* Returns `order_id`, `order_status`, `has_started_production`, `added_items`, `removed_items`, `added_to_existing_items`, `removed_from_existing_items`, `all_adjustments`, and `summary` for that Order.

---

### 6.8 Edit Allocated Order Resources
#### `GET` / `PUT` / `PATCH /api/orders/orders/{id}/resources/{resource_usage_id}/` *(alongside existing `DELETE`)*
* `GET` — Any order reader.
* `PUT` / `PATCH` — **`ADMIN` only** (`403 Forbidden` for all other roles):
  - **Editable Fields**:
    - `quantity_used` (`decimal >= 0.01`): Computes stock delta `new_qty - old_qty`:
      - If increased (`delta > 0`): verifies `Resource.current_stock_quantity >= delta` (`400 Bad Request` if insufficient), then deducts `delta` from warehouse stock.
      - If decreased (`delta < 0`): immediately restores `abs(delta)` back to `Resource.current_stock_quantity`.
    - `unit_cost` (`decimal >= 0.00`): Overrides allocation cost per unit (explicit `0.00` is preserved) and recalculates `total_cost = quantity_used * unit_cost`.
    - `order_item` / `order_item_id` (`int` or `null`): Reassign resource cost to a specific `OrderItem` or share across the whole order (`null`); validates the item belongs to this order.
    - `notes` (string) & `reason` (string, audit detail).
  - **Audit Action Logged**: `ADMIN_EDIT_ORDER_RESOURCE` per modified field (`quantity_used`, `unit_cost`, `total_cost`, `order_item`, `notes`).

```http
PATCH /api/orders/orders/15/resources/7/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "quantity_used": "30.00",
  "unit_cost": "2500.00",
  "notes": "Adjusted fabric allocation for extra 2XL/3XL cut loss",
  "reason": "Measured actual cutting room draw"
}
```

---

### 6.9 Edit & Delete Order Documents
#### Nested Order Document Detail — `GET` / `PUT` / `PATCH` / `DELETE /api/orders/orders/{id}/documents/{doc_id}/`
#### Flat Order Document Detail — `PUT` / `PATCH` / `DELETE /api/orders/order-documents/{id}/`
* `GET` — Any order reader.
* `PUT` / `PATCH` / `DELETE` (both nested and flat endpoints) — **`ADMIN` only** (`403 Forbidden` for non-admin roles).
* **Editable Fields**: `document_type`, `title`, `file` (multipart if replacing file), `notes`.
* **Audit Actions Logged**:
  - `PUT`/`PATCH` -> `ADMIN_UPDATE_ORDER_DOCUMENT` per changed field (`document_type`, `title`, `file`, `notes`).
  - `DELETE /api/orders/orders/{id}/documents/{doc_id}/` -> Returns `200 OK` (`{"status": "Order document #<id> deleted from order <order_id>."}`) and logs `ADMIN_DELETE_ORDER_DOCUMENT`.
  - `DELETE /api/orders/order-documents/{id}/` -> Returns `204 No Content` and logs `ADMIN_DELETE_ORDER_DOCUMENT`.
  - Direct `POST /api/orders/order-documents/` -> `ATTACH_ORDER_DOCUMENT`.

```http
PATCH /api/orders/orders/15/documents/3/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "title": "Client Signed PO - Final Revision",
  "notes": "Verified by finance & ops manager"
}
```

---

## 🧾 Bill Item Adjustment Ledger & Post-Completion Special Discounts

### 7.1 Post-Creation Item Adjustment Tracking & Automatic Bill Synchronization

Whenever order line items are modified after creation (through `POST /items/`, `PUT`/`PATCH`/`DELETE /items/{item_id}/`, `POST /items/{item_id}/adjust-quantity/`, `PUT`/`PATCH /orders/{id}/`, or `PUT`/`PATCH /orders/{id}/admin-edit/`), the backend automatically:
1. Persists an `OrderItemAdjustment` ledger record classified as one of:
   - `ADDED_ITEM` (*Added Later Item*) — completely new line item added after order creation.
   - `REMOVED_ITEM` (*Removed Later Item*) — existing line item deleted later from the order.
   - `ADDED_TO_EXISTING_QTY` (*Added to Existing Item Count*) — quantity increased on an existing line item (for example, adding `+2` shirts after production started).
   - `REMOVED_FROM_EXISTING_QTY` (*Removed from Existing Item Count*) — quantity decreased on an existing line item.
2. Flags `after_production_started = true` automatically whenever the order has entered `PRODUCTION`, `QUALITY_CHECK`, `PACKING`, `READY_FOR_DELIVERY`, `DELIVERY`, `PAYMENT_COMPLETED`, `ORDER_CLOSED`, or already has a `ProductionJob` / `DELIVERED` delivery.
3. Recomputes `Order` financial totals (`subtotal`, `total_amount`, `balance_amount`) and **synchronizes all active (non-cancelled) `Bill` and `Invoice` records** (`items_snapshot`, `item_adjustments_data`, charges, discounts, `paid_amount`, `total_order_amount`, and `balance_remaining`).

> **Note**: Direct `PUT`/`PATCH` mutations on `/api/billing/bills/{id}/` are blocked (`405 Method Not Allowed`) so Bill numbers and adjustment history remain tamper-proof. Bills update automatically from Order edits or via `/api/billing/bills/{id}/special-discount/` and `/cancel/`.

---

### 7.2 Fetch & Filter Bills with Item Adjustments & Discounts
#### `GET /api/billing/bills/`
#### `GET /api/billing/bills/{id}/`
* **Required Role**: `ADMIN`, `ACCOUNTS` (`CanManageBilling`; all other roles receive `403 Forbidden`).
* **Query Parameters (`GET /api/billing/bills/`)**:
  - `order` (int): Filter by Order primary key
  - `order__order_id` or `order_code` (string): Filter by human-readable Order code (e.g. `?order_code=ORD-2026-000125`)
  - `invoice` (int), `customer` (int), `brand` (int), `is_deposit_only` (bool), `status` (`ISSUED` | `CANCELLED`)
  - `search` (string): Matches `bill_number`, `order__order_id`, `invoice__invoice_number`, `customer__company_name`
* **Fields Included in Every Bill Response**:
  - Financial breakdown: `subtotal`, `artwork_charges`, `delivery_charges`, `tax_amount`, `discount_amount`, `special_discount_amount`, `special_discount_reason`, `special_discount_applied_at`, `special_discount_applied_by`, `special_discount_applied_by_name`, `total_discount_amount`, `paid_amount`, `total_order_amount`, `balance_remaining`, `overpaid_amount`
  - Line-item & adjustment breakdown:
    - `items`: Current active order line items on the bill (`items_snapshot`)
    - `added_items`: All `ADDED_ITEM` events
    - `removed_items`: All `REMOVED_ITEM` events
    - `added_to_existing_items`: All `ADDED_TO_EXISTING_QTY` events (including `previous_quantity`, `new_quantity`, `quantity_delta`, `added_quantity`, `amount_delta`, `after_production_started`)
    - `removed_from_existing_items`: All `REMOVED_FROM_EXISTING_QTY` events (including `removed_quantity`, `amount_delta`, `after_production_started`)
    - `item_adjustments`: Chronological list of all adjustment events
    - `item_adjustments_summary`: Pre-aggregated counts, quantities, amounts, net deltas, and `adjustments_after_production_count`

```http
GET /api/billing/bills/12/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <accounts_or_admin_token>
```
```http
HTTP/1.1 200 OK
```
```json
{
  "id": 12,
  "bill_number": "BIL-2026-000012",
  "invoice": 5,
  "invoice_number": "INV-2026-000005",
  "order": 15,
  "order_code": "ORD-2026-000125",
  "order_status": "PRODUCTION",
  "customer": 4,
  "customer_name": "Nimal Perera",
  "customer_company": "Lanka Apparel Pvt Ltd",
  "brand": 1,
  "brand_name": "Premium Brand",
  "amount": "12000.00",
  "is_deposit_only": true,
  "deposit_percentage": "60.00",
  "subtotal": "31500.00",
  "artwork_charges": "0.00",
  "delivery_charges": "0.00",
  "tax_amount": "0.00",
  "discount_amount": "0.00",
  "special_discount_amount": "0.00",
  "special_discount_reason": "",
  "special_discount_applied_at": null,
  "special_discount_applied_by": null,
  "special_discount_applied_by_name": null,
  "total_discount_amount": "0.00",
  "paid_amount": "12000.00",
  "total_order_amount": "31500.00",
  "balance_remaining": "19500.00",
  "overpaid_amount": "0.00",
  "items": [
    {
      "id": 24,
      "product_id": 5,
      "product_name": "Executive Pique Polo",
      "size": "L",
      "colour": "Black",
      "sizes": ["L"],
      "colours": ["Black"],
      "fabric_gsm": "220 GSM",
      "printing_method": "Embroidery",
      "quantity": 12,
      "unit_price": "2000.00",
      "total_price": "24000.00"
    },
    {
      "id": 28,
      "product_id": 6,
      "product_name": "Premium Crewneck Tee",
      "size": "XL",
      "colour": "Navy",
      "sizes": ["XL"],
      "colours": ["Navy"],
      "fabric_gsm": "220 GSM",
      "printing_method": "DTF",
      "quantity": 3,
      "unit_price": "2500.00",
      "total_price": "7500.00"
    }
  ],
  "added_items": [
    {
      "id": 3,
      "order_item_id": 28,
      "product_id": 6,
      "product_name": "Premium Crewneck Tee",
      "size": "XL",
      "colour": "Navy",
      "adjustment_type": "ADDED_ITEM",
      "adjustment_type_display": "Added Later Item",
      "previous_quantity": 0,
      "new_quantity": 3,
      "quantity_delta": 3,
      "added_quantity": 3,
      "removed_quantity": 0,
      "unit_price": "2500.00",
      "previous_total_price": "0.00",
      "new_total_price": "7500.00",
      "amount_delta": "7500.00",
      "order_status_at_change": "PRODUCTION",
      "after_production_started": true,
      "reason": "Client added 3 extra oversized tees mid-production",
      "changed_by": 1,
      "changed_by_name": "admin",
      "created_at": "2026-11-29 19:15:00"
    }
  ],
  "removed_items": [
    {
      "id": 5,
      "order_item_id": 29,
      "product_id": 6,
      "product_name": "Premium Crewneck Tee",
      "size": "2XL",
      "colour": "White",
      "adjustment_type": "REMOVED_ITEM",
      "adjustment_type_display": "Removed Later Item",
      "previous_quantity": 4,
      "new_quantity": 0,
      "quantity_delta": -4,
      "added_quantity": 0,
      "removed_quantity": 4,
      "unit_price": "2500.00",
      "previous_total_price": "10000.00",
      "new_total_price": "0.00",
      "amount_delta": "-10000.00",
      "order_status_at_change": "PRODUCTION",
      "after_production_started": true,
      "reason": "Cancelled temporary 2XL add-on batch",
      "changed_by": 1,
      "changed_by_name": "admin",
      "created_at": "2026-11-29 19:17:00"
    }
  ],
  "added_to_existing_items": [
    {
      "id": 1,
      "order_item_id": 24,
      "product_id": 5,
      "product_name": "Executive Pique Polo",
      "size": "L",
      "colour": "Black",
      "adjustment_type": "ADDED_TO_EXISTING_QTY",
      "adjustment_type_display": "Added to Existing Item Count",
      "previous_quantity": 10,
      "new_quantity": 12,
      "quantity_delta": 2,
      "added_quantity": 2,
      "removed_quantity": 0,
      "unit_price": "2000.00",
      "previous_total_price": "20000.00",
      "new_total_price": "24000.00",
      "amount_delta": "4000.00",
      "order_status_at_change": "PRODUCTION",
      "after_production_started": true,
      "reason": "Added 2 extra shirts after production started",
      "changed_by": 1,
      "changed_by_name": "admin",
      "created_at": "2026-11-29 19:10:00"
    }
  ],
  "removed_from_existing_items": [
    {
      "id": 2,
      "order_item_id": 24,
      "product_id": 5,
      "product_name": "Executive Pique Polo",
      "size": "L",
      "colour": "Black",
      "adjustment_type": "REMOVED_FROM_EXISTING_QTY",
      "adjustment_type_display": "Removed from Existing Item Count",
      "previous_quantity": 12,
      "new_quantity": 11,
      "quantity_delta": -1,
      "added_quantity": 0,
      "removed_quantity": 1,
      "unit_price": "2000.00",
      "previous_total_price": "24000.00",
      "new_total_price": "22000.00",
      "amount_delta": "-2000.00",
      "order_status_at_change": "PRODUCTION",
      "after_production_started": true,
      "reason": "Removed 1 damaged piece count from existing item",
      "changed_by": 1,
      "changed_by_name": "admin",
      "created_at": "2026-11-29 19:12:00"
    }
  ],
  "item_adjustments": ["... chronological list of all 4 categories ..."],
  "item_adjustments_summary": {
    "has_adjustments": true,
    "total_adjustment_events": 6,
    "added_later_items_count": 2,
    "added_later_items_quantity": 7,
    "added_later_items_amount": "17500.00",
    "removed_later_items_count": 1,
    "removed_later_items_quantity": 4,
    "removed_later_items_amount": "10000.00",
    "added_to_existing_count": 2,
    "added_to_existing_quantity": 3,
    "added_to_existing_amount": "6000.00",
    "removed_from_existing_count": 1,
    "removed_from_existing_quantity": 1,
    "removed_from_existing_amount": "2000.00",
    "net_quantity_delta": 5,
    "net_amount_delta": "11500.00",
    "adjustments_after_production_count": 6
  },
  "bill_date": "2026-11-29",
  "notes": "Deposit amount only (60.00%). Balance payable upon delivery.",
  "status": "ISSUED",
  "status_display": "Issued",
  "created_at": "2026-11-29 18:55:00"
}
```

---

### 7.3 Generate Official Bill from Order
#### `POST /api/billing/bills/generate-from-order/` *(also `POST /api/billing/bills/`)*
* **Required Role**: `ADMIN`, `ACCOUNTS` (`403 Forbidden` for all other roles).
* **Audit Action Logged**: `GENERATE_BILL` (`model_name: "Bill"`).
* **Request Fields**:
  - `order_id` (or alias `order`): Required (`ORD-YYYY-XXXXXX` code or numeric primary key).
  - `invoice_id` (or alias `invoice`, optional): Link specific active Invoice; defaults to latest non-cancelled Invoice on the order if present (`null` otherwise).
  - `is_deposit_only` (bool, default `false`): When `true`, bills `deposit_percentage` of `total_order_amount`. When `false`, bills remaining `balance_amount` (if partially paid) or full `total_order_amount`.
  - `deposit_percentage` (decimal `0.00–100.00`, optional): Overrides deposit % when `is_deposit_only=true`.
  - `amount` (decimal `>= 0.00`, optional): Explicit override of `bill.amount`.
  - `bill_date` (`YYYY-MM-DD`, optional): Defaults to today.
  - `notes` (string, optional).

```http
POST /api/billing/bills/generate-from-order/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <accounts_or_admin_token>
Content-Type: application/json
```
```json
{
  "order_id": "ORD-2026-000125",
  "is_deposit_only": false,
  "notes": "Final balance bill including post-production additions"
}
```
* **Response**: `201 Created` returning the full `BillSerializer` object (including `items`, `added_items`, `removed_items`, `added_to_existing_items`, `removed_from_existing_items`, `item_adjustments_summary`, `special_discount_amount`, `total_discount_amount`, `balance_remaining`, and `overpaid_amount`).

---

### 7.4 Grant Special Discount After Order Completion (`ADMIN`)
#### `POST` / `PATCH` / `PUT /api/orders/orders/{id}/special-discount/`
#### `POST` / `PATCH` / `PUT /api/billing/bills/{id}/special-discount/`
#### `POST` / `PATCH` / `PUT /api/billing/invoices/{id}/special-discount/`
*(Also configurable via `special_discount_amount` / `special_discount_reason` on `PATCH`/`PUT /api/orders/orders/{id}/edit-financials/` and `/admin-edit/`)*

* **Required Role**: **`ADMIN` only** (`403 Forbidden` for `ACCOUNTS`, `SALES`, `PRODUCT_MANAGER`, `PRODUCTION`, `STORE_KEEPER`, `DELIVERY`).
* **Eligibility Guard (`400 Bad Request` if not met)**:
  - Order must NOT be `CANCELLED` (and if calling via Bill or Invoice, the Bill/Invoice must not be `CANCELLED`).
  - Order must be completed (`order.is_order_completed == True`), meaning:
    - Order status is `READY_FOR_DELIVERY`, `DELIVERY`, `PAYMENT_COMPLETED`, or `ORDER_CLOSED`, **OR**
    - Its linked `ProductionJob.status == "COMPLETED"`, **OR**
    - A linked `Delivery` has `status == "DELIVERED"`.
  - Attempting to grant a special discount before completion (e.g., while `ORDER_CONFIRMED`, `DEPOSIT_RECEIVED`, `PRODUCTION`, or early deposit `INVOICE`) is rejected with `400 Bad Request`.
* **Stacking Semantics**:
  - `special_discount_amount` is stored separately from regular `discount_amount` so original order discounts remain intact.
  - $\text{total\_discount\_amount} = \text{discount\_amount} + \text{special\_discount\_amount}$.
  - Rejects (`400 Bad Request`) if `discount_amount + special_discount_amount` exceeds `subtotal + artwork_charges + delivery_charges + tax_amount`.
  - If an order was already fully paid (e.g. `paid_amount = 19000.00`, `total_amount` reduced to `17000.00`), `balance_amount` / `balance_remaining` clamps to `"0.00"` and `overpaid_amount` reports `"2000.00"` across the Order, active Bills, and active Invoices.
* **Request Body Options**:
  - `amount` (or alias `special_discount_amount`, `decimal >= 0.00`): Target amount when `mode="set"` (default), or delta when `mode="add"`.
  - `additional_amount` (`decimal >= 0.01`): Automatically forces `mode="add"` and adds on top of existing `special_discount_amount` (allowing multiple special discount grants sequentially).
  - `mode`: `"set"` (default) or `"add"`.
  - `reason` (or aliases `special_discount_reason`, `notes`, optional): Logged in `Order`/`Bill`/`Invoice.special_discount_reason` (appended with `" | "` in `add` mode) and in `AuditLog.details`.
* **Audit Action Logged**: `ADMIN_APPLY_ORDER_SPECIAL_DISCOUNT` (`model_name: "Order"`, `details.triggered_via` set to `"bill"` or `"invoice"` when called from billing endpoints).

##### Example 1 — Set Initial Special Discount After Payment Completed (`POST /api/orders/orders/15/special-discount/`)
```http
POST /api/orders/orders/15/special-discount/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "amount": "1500.00",
  "reason": "Post-completion VIP loyalty concession"
}
```
```http
HTTP/1.1 200 OK
```
```json
{
  "id": 15,
  "order_id": "ORD-2026-000125",
  "status": "PAYMENT_COMPLETED",
  "subtotal": "20000.00",
  "discount_amount": "1000.00",
  "special_discount_amount": "1500.00",
  "special_discount_reason": "Post-completion VIP loyalty concession",
  "total_discount_amount": "2500.00",
  "total_amount": "17500.00",
  "paid_amount": "19000.00",
  "balance_amount": "0.00",
  "overpaid_amount": "1500.00",
  "is_order_completed": true
}
```

##### Example 2 — Stack Another Special Discount via Bill (`POST /api/billing/bills/12/special-discount/`)
```http
POST /api/billing/bills/12/special-discount/ HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
Content-Type: application/json
```
```json
{
  "additional_amount": "500.00",
  "reason": "Goodwill packaging adjustment"
}
```
```http
HTTP/1.1 200 OK
```
```json
{
  "id": 12,
  "bill_number": "BIL-2026-000012",
  "order_code": "ORD-2026-000125",
  "discount_amount": "1000.00",
  "special_discount_amount": "2000.00",
  "special_discount_reason": "Post-completion VIP loyalty concession | Goodwill packaging adjustment",
  "total_discount_amount": "3000.00",
  "paid_amount": "19000.00",
  "total_order_amount": "17000.00",
  "balance_remaining": "0.00",
  "overpaid_amount": "2000.00"
}
```

---

## 📜 Complete Audit Logging & Inspection Reference

### 8.1 Enhanced Audit Log Filtering
#### `GET /api/core/audit-logs/` *(Admin only)*
Filter parameters now support **`object_id`** and **`field_name`** in addition to existing filters:
- `action`, `model_name`, `object_id`, `field_name`, `order_id`, `brand_name`, `user`
- Searchable (`?search=...`) across `object_repr`, `field_name`, `order_id`, `old_value`, `new_value`.

```http
GET /api/core/audit-logs/?model_name=Product&object_id=12 HTTP/1.1
Host: api.avenor.com
Authorization: Bearer <admin_token>
```

#### `GET /api/orders/orders/{id}/timeline/` *(Authenticated order readers)*
Returns every chronological `AuditLog` entry matching `order_id` (including all Admin edits, item add/edit/delete, special discounts, resource edits, document edits/deletes, and restore actions).

```json
[
  {
    "id": 42,
    "user": 1,
    "user_name": "admin",
    "user_role": "ADMIN",
    "action": "ADMIN_EDIT_ORDER_FINANCIALS",
    "model_name": "Order",
    "object_id": "15",
    "object_repr": "ORD-2026-000125",
    "order_id": "ORD-2026-000125",
    "brand_name": "Premium Brand",
    "field_name": "discount_amount",
    "old_value": "0.00",
    "new_value": "1000.00",
    "details": {
      "reason": "Updated island-wide courier quote and VAT adjustment",
      "changed_fields": {
        "delivery_charges": {"old": "0.00", "new": "1500.00"},
        "discount_amount": {"old": "0.00", "new": "1000.00"},
        "tax_amount": {"old": "0.00", "new": "2500.00"},
        "total_amount": {"old": "20000.00", "new": "23000.00"},
        "balance_amount": {"old": "20000.00", "new": "23000.00"}
      }
    },
    "ip_address": "127.0.0.1",
    "timestamp": "2026-11-29 10:42:10"
  }
]
```

---

### 8.2 Catalog Audit Action Codes

| `action` | `model_name` | Trigger Endpoint(s) | Captured Fields / Details |
|---|---|---|---|
| `CREATE_PRODUCT` | `Product` | `POST /api/catalog/products/` | `brand_id`, `name`, `code`, `product_type`, `default_gsm`, `fabric_composition`, `base_price`, `is_active` |
| `UPDATE_PRODUCT` | `Product` | `PUT`/`PATCH /api/catalog/products/{id}/` | Per-field log across `brand`, `name`, `code`, `product_type`, `default_gsm`, `fabric_composition`, `base_price`, `description`, `is_active` |
| `SOFT_DELETE_PRODUCT` | `Product` | `DELETE /api/catalog/products/{id}/` | `is_deleted`: `False` -> `True` |
| `RESTORE_PRODUCT` | `Product` | `POST /api/catalog/products/{id}/restore/` | `is_deleted`: `True` -> `False` |
| `CREATE_PRODUCT_SPECIFICATION` | `ProductSpecification` | `POST .../specifications/` | `product_id`, `product_name`, `product_code`, `size`, `colour`, `gsm`, `additional_price`, `sku` |
| `UPDATE_PRODUCT_SPECIFICATION` | `ProductSpecification` | `PUT`/`PATCH .../specifications/{id}/` | Per-field log across `product`, `size`, `colour`, `gsm`, `additional_price`, `sku` |
| `DELETE_PRODUCT_SPECIFICATION` | `ProductSpecification` | `DELETE .../specifications/{id}/` | `details.deleted_specification` full snapshot |

---

### 8.3 Order Admin Edit, Billing & Special Discount Audit Action Codes

| `action` | `model_name` | Trigger Endpoint(s) | Captured Fields / Details |
|---|---|---|---|
| `ADMIN_EDIT_ORDER` | `Order` | `PUT`/`PATCH /orders/{id}/`, `/admin-edit/`, or item add/edit/delete financial side-effects | Per-field diff + optional `reason` / `trigger` |
| `ADMIN_REPLACE_ORDER_ITEMS` | `OrderItem` | `PUT`/`PATCH /orders/{id}/` or `/admin-edit/` with `items[]` | `old_value` & `new_value` JSON snapshots of items + `reason` |
| `ADMIN_EDIT_ORDER_FINANCIALS` | `Order` | `/edit-financials/` | Per-field diff for charges, `discount_amount`, `special_discount_amount`, `deposit_required`, `subtotal`, `total_amount`, `balance_amount` |
| `ADMIN_APPLY_ORDER_SPECIAL_DISCOUNT` | `Order` | `/orders/{id}/special-discount/`, `/bills/{id}/special-discount/`, `/invoices/{id}/special-discount/` | Per-field diff (`special_discount_amount`, `special_discount_reason`, `total_amount`, `balance_amount`, `status`) + `mode`, `total_discount_amount`, `overpaid_amount`, `triggered_via` |
| `ADMIN_EDIT_ORDER_DETAILS` | `Order` | `/edit-details/` | Per-field diff for `customer`, `quotation`, `expected_delivery_date`, `delivery_address`, requirements, instructions |
| `ADMIN_EDIT_ORDER_WORKFLOW` | `Order` | `/edit-workflow/` | Per-field diff for `status`, `production_process_order`, `start_from_stage` |
| `ADMIN_RESTORE_ORDER` | `Order` | `POST /orders/{id}/restore/` | `is_deleted`: `True` -> `False` + `reason` |
| `ADMIN_ADD_ORDER_ITEM` | `OrderItem` | `POST /orders/{id}/items/` | Added item summary + `reason` (also recorded in `OrderItemAdjustment`) |
| `ADMIN_UPDATE_ORDER_ITEM` | `OrderItem` | `PUT`/`PATCH /orders/{id}/items/{item_id}/`, `/adjust-quantity/` | Per-field diff across variant, qty, GSM, printing method, unit/total price (also recorded in `OrderItemAdjustment`) |
| `ADMIN_DELETE_ORDER_ITEM` | `OrderItem` | `DELETE /orders/{id}/items/{item_id}/` | `details.deleted_item` snapshot + `reason` (also recorded in `OrderItemAdjustment`) |
| `ADMIN_EDIT_ORDER_RESOURCE` | `OrderResource` | `PUT`/`PATCH /orders/{id}/resources/{resource_usage_id}/` | Per-field diff for `quantity_used`, `unit_cost`, `total_cost`, `order_item`, `notes` |
| `ATTACH_ORDER_DOCUMENT` | `OrderDocument` | `POST /orders/{id}/upload-document/`, `POST /order-documents/` | `document_type`, `title`, `order_id` |
| `ADMIN_UPDATE_ORDER_DOCUMENT` | `OrderDocument` | `PUT`/`PATCH /orders/{id}/documents/{doc_id}/`, `/order-documents/{id}/` | Per-field diff for `document_type`, `title`, `file`, `notes` |
| `ADMIN_DELETE_ORDER_DOCUMENT` | `OrderDocument` | `DELETE /orders/{id}/documents/{doc_id}/`, `/order-documents/{id}/` | `document_type`, `title` |
| `GENERATE_BILL` | `Bill` | `POST /api/billing/bills/`, `POST /api/billing/bills/generate-from-order/` | `amount`, `is_deposit_only`, `total_order_amount`, `balance_remaining`, `adjustment_events` |
| `RESERVE_ORDER_STOCK` | `Order` | `POST /orders/{id}/reserve-stock/` | `reservation_count` |
