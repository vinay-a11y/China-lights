"""
LED Lighting ERP System - Main FastAPI Server
"""
from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import uuid

from models import (
    User, UserCreate, UserResponse, UserInDB, UserRole,
    Token, LoginRequest, TokenData,
    Product, ProductCreate, ProductUpdate, ProductStatus,
    Supplier, SupplierCreate, SupplierUpdate,
    Import, ImportCreate, ImportItem,
    Inventory, InventorySummary,
    Customer, CustomerCreate, CustomerUpdate, CustomerType,
    SalesOrder, SalesOrderCreate, SalesItem,
    Invoice, InvoiceCreate, PaymentStatus,
    DashboardStats
)
from auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_user, require_admin, require_warehouse, require_sales, require_any_role
)
from services.inventory_service import InventoryService
from services.sales_service import SalesService


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Services
inventory_service = InventoryService(db)
sales_service = SalesService(db)

# Create the main app
app = FastAPI(title="Lumina ERP - LED Lighting Management System")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=UserResponse)
async def register_user(user_data: UserCreate, current_user: TokenData = Depends(require_admin)):
    """Register a new user (Admin only)"""
    # Check if username exists
    existing = await db.users.find_one({"username": user_data.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Check if email exists
    existing_email = await db.users.find_one({"email": user_data.email})
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    user_dict = user_data.model_dump()
    user_dict["id"] = str(uuid.uuid4())
    user_dict["hashed_password"] = get_password_hash(user_data.password)
    user_dict["is_active"] = True
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    del user_dict["password"]
    
    await db.users.insert_one(user_dict)
    
    return UserResponse(
        id=user_dict["id"],
        username=user_dict["username"],
        email=user_dict["email"],
        full_name=user_dict["full_name"],
        role=user_dict["role"],
        is_active=user_dict["is_active"]
    )


@api_router.post("/auth/login", response_model=Token)
async def login(login_data: LoginRequest):
    """Login and get JWT token"""
    user = await db.users.find_one({"username": login_data.username}, {"_id": 0})
    
    if not user or not verify_password(login_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is disabled"
        )
    
    access_token = create_access_token(
        data={"sub": user["id"], "role": user["role"]}
    )
    
    return Token(
        access_token=access_token,
        user=UserResponse(
            id=user["id"],
            username=user["username"],
            email=user["email"],
            full_name=user["full_name"],
            role=user["role"],
            is_active=user["is_active"]
        )
    )


@api_router.get("/auth/me", response_model=UserResponse)
async def get_current_user_info(current_user: TokenData = Depends(get_current_user)):
    """Get current user info"""
    user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(
        id=user["id"],
        username=user["username"],
        email=user["email"],
        full_name=user["full_name"],
        role=user["role"],
        is_active=user["is_active"]
    )


@api_router.get("/users", response_model=List[UserResponse])
async def list_users(current_user: TokenData = Depends(require_admin)):
    """List all users (Admin only)"""
    users = await db.users.find({}, {"_id": 0, "hashed_password": 0}).to_list(1000)
    return [UserResponse(**u) for u in users]


# ==================== PRODUCT ROUTES ====================

@api_router.post("/products", response_model=Product)
async def create_product(
    product_data: ProductCreate,
    current_user: TokenData = Depends(require_any_role)
):
    """Create a new product"""
    # Check if SKU exists
    existing = await db.products.find_one({"sku": product_data.sku})
    if existing:
        raise HTTPException(status_code=400, detail="SKU already exists")
    
    product_dict = product_data.model_dump()
    product_dict["id"] = str(uuid.uuid4())
    product_dict["status"] = "active"
    product_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.products.insert_one(product_dict)
    product_dict.pop("_id", None)
    
    return Product(**product_dict)


@api_router.get("/products", response_model=List[Product])
async def list_products(
    status: Optional[str] = None,
    current_user: TokenData = Depends(require_any_role)
):
    """List all products"""
    query = {}
    if status:
        query["status"] = status
    
    products = await db.products.find(query, {"_id": 0}).to_list(1000)
    return [Product(**p) for p in products]


@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str, current_user: TokenData = Depends(require_any_role)):
    """Get a product by ID"""
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return Product(**product)


@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(
    product_id: str,
    product_data: ProductUpdate,
    current_user: TokenData = Depends(require_any_role)
):
    """Update a product"""
    update_dict = {k: v for k, v in product_data.model_dump().items() if v is not None}
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.products.find_one_and_update(
        {"id": product_id},
        {"$set": update_dict},
        return_document=True
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Product not found")
    
    result.pop("_id", None)
    return Product(**result)


@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: TokenData = Depends(require_admin)):
    """Delete a product (Admin only)"""
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}


# ==================== SUPPLIER ROUTES ====================

@api_router.post("/suppliers", response_model=Supplier)
async def create_supplier(
    supplier_data: SupplierCreate,
    current_user: TokenData = Depends(require_warehouse)
):
    """Create a new supplier"""
    supplier_dict = supplier_data.model_dump()
    supplier_dict["id"] = str(uuid.uuid4())
    supplier_dict["is_active"] = True
    supplier_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.suppliers.insert_one(supplier_dict)
    supplier_dict.pop("_id", None)
    
    return Supplier(**supplier_dict)


@api_router.get("/suppliers", response_model=List[Supplier])
async def list_suppliers(current_user: TokenData = Depends(require_any_role)):
    """List all suppliers"""
    suppliers = await db.suppliers.find({}, {"_id": 0}).to_list(1000)
    return [Supplier(**s) for s in suppliers]


@api_router.get("/suppliers/{supplier_id}", response_model=Supplier)
async def get_supplier(supplier_id: str, current_user: TokenData = Depends(require_any_role)):
    """Get a supplier by ID"""
    supplier = await db.suppliers.find_one({"id": supplier_id}, {"_id": 0})
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return Supplier(**supplier)


@api_router.put("/suppliers/{supplier_id}", response_model=Supplier)
async def update_supplier(
    supplier_id: str,
    supplier_data: SupplierUpdate,
    current_user: TokenData = Depends(require_warehouse)
):
    """Update a supplier"""
    update_dict = {k: v for k, v in supplier_data.model_dump().items() if v is not None}
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.suppliers.find_one_and_update(
        {"id": supplier_id},
        {"$set": update_dict},
        return_document=True
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Supplier not found")
    
    result.pop("_id", None)
    return Supplier(**result)


# ==================== IMPORT ROUTES ====================

@api_router.post("/imports", response_model=Import)
async def create_import(
    import_data: ImportCreate,
    current_user: TokenData = Depends(require_warehouse)
):
    """Create a new import and add stock to inventory"""
    import_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    batch_prefix = now.strftime("%Y%m%d")
    
    # Process items and add to inventory
    processed_items = []
    total_quantity = 0
    total_cost = 0.0
    
    for idx, item in enumerate(import_data.items):
        batch_number = f"B-{batch_prefix}-{import_id[:8]}-{idx + 1:03d}"
        
        item_dict = item.model_dump()
        item_dict["id"] = str(uuid.uuid4())
        item_dict["batch_number"] = batch_number
        
        processed_items.append(item_dict)
        total_quantity += item.quantity
        total_cost += item.landed_cost * item.quantity
        
        # Add to inventory
        await inventory_service.stock_in(
            product_id=item.product_id,
            product_sku=item.product_sku,
            product_name=item.product_name,
            batch_number=batch_number,
            import_id=import_id,
            quantity=item.quantity,
            unit_cost=item.landed_cost
        )
    
    import_dict = import_data.model_dump()
    import_dict["id"] = import_id
    import_dict["items"] = processed_items
    import_dict["total_quantity"] = total_quantity
    import_dict["total_cost"] = round(total_cost, 2)
    import_dict["created_at"] = now.isoformat()
    import_dict["created_by"] = current_user.user_id
    import_dict["import_date"] = import_dict["import_date"].isoformat()
    
    await db.imports.insert_one(import_dict)
    import_dict.pop("_id", None)
    
    return import_dict


@api_router.get("/imports", response_model=List[dict])
async def list_imports(current_user: TokenData = Depends(require_any_role)):
    """List all imports"""
    imports = await db.imports.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return imports


@api_router.get("/imports/{import_id}")
async def get_import(import_id: str, current_user: TokenData = Depends(require_any_role)):
    """Get an import by ID"""
    import_doc = await db.imports.find_one({"id": import_id}, {"_id": 0})
    if not import_doc:
        raise HTTPException(status_code=404, detail="Import not found")
    return import_doc


# ==================== INVENTORY ROUTES ====================

@api_router.get("/inventory", response_model=List[dict])
async def get_inventory(current_user: TokenData = Depends(require_any_role)):
    """Get inventory summary by product"""
    return await inventory_service.get_inventory_summary()


@api_router.get("/inventory/detailed", response_model=List[dict])
async def get_detailed_inventory(current_user: TokenData = Depends(require_warehouse)):
    """Get detailed inventory with batches"""
    inventory = await db.inventory.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return inventory


@api_router.get("/inventory/product/{product_id}", response_model=List[dict])
async def get_product_inventory(
    product_id: str,
    current_user: TokenData = Depends(require_any_role)
):
    """Get inventory for a specific product"""
    return await inventory_service.get_product_inventory(product_id)


@api_router.get("/inventory/low-stock", response_model=List[dict])
async def get_low_stock(
    threshold: int = 10,
    current_user: TokenData = Depends(require_any_role)
):
    """Get low stock items"""
    return await inventory_service.get_low_stock_items(threshold)


# ==================== CUSTOMER ROUTES ====================

@api_router.post("/customers", response_model=Customer)
async def create_customer(
    customer_data: CustomerCreate,
    current_user: TokenData = Depends(require_sales)
):
    """Create a new customer"""
    customer_dict = customer_data.model_dump()
    customer_dict["id"] = str(uuid.uuid4())
    customer_dict["is_active"] = True
    customer_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.customers.insert_one(customer_dict)
    customer_dict.pop("_id", None)
    
    return Customer(**customer_dict)


@api_router.get("/customers", response_model=List[Customer])
async def list_customers(
    customer_type: Optional[str] = None,
    current_user: TokenData = Depends(require_any_role)
):
    """List all customers"""
    query = {}
    if customer_type:
        query["customer_type"] = customer_type
    
    customers = await db.customers.find(query, {"_id": 0}).to_list(1000)
    return [Customer(**c) for c in customers]


@api_router.get("/customers/{customer_id}", response_model=Customer)
async def get_customer(customer_id: str, current_user: TokenData = Depends(require_any_role)):
    """Get a customer by ID"""
    customer = await db.customers.find_one({"id": customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return Customer(**customer)


@api_router.put("/customers/{customer_id}", response_model=Customer)
async def update_customer(
    customer_id: str,
    customer_data: CustomerUpdate,
    current_user: TokenData = Depends(require_sales)
):
    """Update a customer"""
    update_dict = {k: v for k, v in customer_data.model_dump().items() if v is not None}
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.customers.find_one_and_update(
        {"id": customer_id},
        {"$set": update_dict},
        return_document=True
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    result.pop("_id", None)
    return Customer(**result)


# ==================== SALES ORDER ROUTES ====================

@api_router.post("/sales-orders", response_model=dict)
async def create_sales_order(
    order_data: SalesOrderCreate,
    current_user: TokenData = Depends(require_sales)
):
    """Create a new sales order"""
    try:
        order = await sales_service.create_sales_order(
            customer_id=order_data.customer_id,
            customer_name=order_data.customer_name,
            items=[item.model_dump() for item in order_data.items],
            notes=order_data.notes,
            created_by=current_user.user_id
        )
        return order
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@api_router.get("/sales-orders", response_model=List[dict])
async def list_sales_orders(
    status: Optional[str] = None,
    current_user: TokenData = Depends(require_any_role)
):
    """List all sales orders"""
    query = {}
    if status:
        query["status"] = status
    
    orders = await db.sales_orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return orders


@api_router.get("/sales-orders/{order_id}")
async def get_sales_order(order_id: str, current_user: TokenData = Depends(require_any_role)):
    """Get a sales order by ID"""
    order = await db.sales_orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Sales order not found")
    return order


@api_router.put("/sales-orders/{order_id}/status")
async def update_order_status(
    order_id: str,
    status: str,
    current_user: TokenData = Depends(require_sales)
):
    """Update sales order status"""
    valid_statuses = ["draft", "confirmed", "shipped", "delivered", "cancelled"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    result = await db.sales_orders.find_one_and_update(
        {"id": order_id},
        {"$set": {"status": status}},
        return_document=True
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Sales order not found")
    
    result.pop("_id", None)
    return result


# ==================== INVOICE ROUTES ====================

@api_router.post("/invoices", response_model=dict)
async def create_invoice(
    invoice_data: InvoiceCreate,
    current_user: TokenData = Depends(require_sales)
):
    """Create an invoice from a sales order"""
    try:
        invoice = await sales_service.create_invoice(invoice_data.sales_order_id)
        return invoice
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@api_router.get("/invoices", response_model=List[dict])
async def list_invoices(
    payment_status: Optional[str] = None,
    current_user: TokenData = Depends(require_any_role)
):
    """List all invoices"""
    query = {}
    if payment_status:
        query["payment_status"] = payment_status
    
    invoices = await db.invoices.find(query, {"_id": 0}).sort("invoice_date", -1).to_list(1000)
    return invoices


@api_router.get("/invoices/{invoice_id}")
async def get_invoice(invoice_id: str, current_user: TokenData = Depends(require_any_role)):
    """Get an invoice by ID"""
    invoice = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice


@api_router.put("/invoices/{invoice_id}/payment-status")
async def update_invoice_payment_status(
    invoice_id: str,
    payment_status: str,
    current_user: TokenData = Depends(require_sales)
):
    """Update invoice payment status"""
    valid_statuses = ["pending", "paid", "partial", "overdue"]
    if payment_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    try:
        invoice = await sales_service.update_payment_status(invoice_id, payment_status)
        return invoice
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ==================== DASHBOARD ROUTES ====================

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: TokenData = Depends(require_any_role)):
    """Get dashboard statistics"""
    # Counts
    total_products = await db.products.count_documents({"status": "active"})
    total_suppliers = await db.suppliers.count_documents({"is_active": True})
    total_customers = await db.customers.count_documents({"is_active": True})
    
    # Inventory value
    total_inventory_value = await inventory_service.get_total_inventory_value()
    
    # Monthly sales
    total_sales_this_month = await sales_service.get_monthly_sales()
    
    # Pending invoices
    pending_invoices = await sales_service.get_pending_invoices_count()
    
    # Low stock items
    low_stock_items = await inventory_service.get_low_stock_items(10)
    
    # Recent orders (last 5)
    recent_orders = await db.sales_orders.find(
        {},
        {"_id": 0, "id": 1, "order_number": 1, "customer_name": 1, "grand_total": 1, "status": 1, "created_at": 1}
    ).sort("created_at", -1).to_list(5)
    
    # Recent imports (last 5)
    recent_imports = await db.imports.find(
        {},
        {"_id": 0, "id": 1, "supplier_name": 1, "invoice_number": 1, "total_cost": 1, "created_at": 1}
    ).sort("created_at", -1).to_list(5)
    
    return DashboardStats(
        total_products=total_products,
        total_suppliers=total_suppliers,
        total_customers=total_customers,
        total_inventory_value=round(total_inventory_value, 2),
        total_sales_this_month=round(total_sales_this_month, 2),
        pending_invoices=pending_invoices,
        low_stock_items=len(low_stock_items),
        recent_orders=recent_orders,
        recent_imports=recent_imports
    )


# ==================== SEED DATA ROUTE ====================

@api_router.post("/seed")
async def seed_database():
    """Seed database with sample data"""
    # Check if already seeded
    existing_admin = await db.users.find_one({"username": "admin"})
    if existing_admin:
        return {"message": "Database already seeded"}
    
    now = datetime.now(timezone.utc)
    
    # Create users
    users = [
        {
            "id": str(uuid.uuid4()),
            "username": "admin",
            "email": "admin@lumina.com",
            "full_name": "System Administrator",
            "role": "admin",
            "hashed_password": get_password_hash("admin123"),
            "is_active": True,
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "username": "warehouse",
            "email": "warehouse@lumina.com",
            "full_name": "Warehouse Manager",
            "role": "warehouse",
            "hashed_password": get_password_hash("warehouse123"),
            "is_active": True,
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "username": "sales",
            "email": "sales@lumina.com",
            "full_name": "Sales Executive",
            "role": "sales",
            "hashed_password": get_password_hash("sales123"),
            "is_active": True,
            "created_at": now.isoformat()
        }
    ]
    await db.users.insert_many(users)
    
    # Create products
    products = [
        {
            "id": str(uuid.uuid4()),
            "sku": "LED-SPOT-50W",
            "name": "Pro Spotlight 50W",
            "wattage": 50,
            "beam_type": "spot",
            "voltage": "220V AC",
            "cost_price": 450.00,
            "selling_price": 799.00,
            "warranty_months": 24,
            "description": "High-intensity spotlight for commercial use",
            "status": "active",
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "sku": "LED-FLOOD-100W",
            "name": "Industrial Flood Light 100W",
            "wattage": 100,
            "beam_type": "flood",
            "voltage": "220V AC",
            "cost_price": 850.00,
            "selling_price": 1499.00,
            "warranty_months": 36,
            "description": "Wide-area flood light for warehouses",
            "status": "active",
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "sku": "LED-COMBO-75W",
            "name": "Hybrid Combo Light 75W",
            "wattage": 75,
            "beam_type": "combo",
            "voltage": "110-220V AC",
            "cost_price": 650.00,
            "selling_price": 1199.00,
            "warranty_months": 24,
            "description": "Versatile spot-flood combo",
            "status": "active",
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "sku": "LED-PANEL-40W",
            "name": "Slim Panel Light 40W",
            "wattage": 40,
            "beam_type": "flood",
            "voltage": "220V AC",
            "cost_price": 320.00,
            "selling_price": 599.00,
            "warranty_months": 12,
            "description": "Ultra-thin ceiling panel",
            "status": "active",
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "sku": "LED-STRIP-24V",
            "name": "Premium LED Strip 5m",
            "wattage": 14.4,
            "beam_type": "flood",
            "voltage": "24V DC",
            "cost_price": 180.00,
            "selling_price": 349.00,
            "warranty_months": 12,
            "description": "Flexible LED strip for accent lighting",
            "status": "active",
            "created_at": now.isoformat()
        }
    ]
    await db.products.insert_many(products)
    
    # Create suppliers
    suppliers = [
        {
            "id": str(uuid.uuid4()),
            "name": "BrightTech Imports",
            "contact_person": "Rajesh Kumar",
            "email": "rajesh@brighttech.com",
            "phone": "+91-9876543210",
            "address": "45 Industrial Area, Phase 2, Noida",
            "gst_number": "09ABCDE1234F1Z5",
            "is_active": True,
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Shenzhen LED Co.",
            "contact_person": "Wang Li",
            "email": "wang@shenzhenled.cn",
            "phone": "+86-755-12345678",
            "address": "Building 8, LED Industrial Park, Shenzhen",
            "gst_number": None,
            "is_active": True,
            "created_at": now.isoformat()
        }
    ]
    await db.suppliers.insert_many(suppliers)
    
    # Create customers
    customers = [
        {
            "id": str(uuid.uuid4()),
            "name": "Metro Electricals",
            "customer_type": "dealer",
            "email": "purchase@metroelec.com",
            "phone": "+91-11-45678901",
            "address": "23 Chandni Chowk, Delhi",
            "gst_number": "07XYZAB5678C1D2",
            "credit_limit": 500000.00,
            "is_active": True,
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Green Building Solutions",
            "customer_type": "direct",
            "email": "projects@greenbuilding.in",
            "phone": "+91-80-98765432",
            "address": "Tech Park Road, Bangalore",
            "gst_number": "29PQRST9012E3F4",
            "credit_limit": 200000.00,
            "is_active": True,
            "created_at": now.isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Sharma Lighting House",
            "customer_type": "dealer",
            "email": "orders@sharmalighting.com",
            "phone": "+91-141-2345678",
            "address": "MI Road, Jaipur",
            "gst_number": "08LMNOP3456G7H8",
            "credit_limit": 300000.00,
            "is_active": True,
            "created_at": now.isoformat()
        }
    ]
    await db.customers.insert_many(customers)
    
    # Create sample imports and inventory
    batch_date = now.strftime("%Y%m%d")
    import_id = str(uuid.uuid4())
    
    import_items = []
    for idx, product in enumerate(products[:3]):
        batch_number = f"B-{batch_date}-{import_id[:8]}-{idx + 1:03d}"
        qty = (idx + 1) * 50
        
        import_items.append({
            "id": str(uuid.uuid4()),
            "product_id": product["id"],
            "product_sku": product["sku"],
            "product_name": product["name"],
            "quantity": qty,
            "unit_cost": product["cost_price"],
            "landed_cost": product["cost_price"] * 1.1,
            "batch_number": batch_number
        })
        
        # Add to inventory
        await db.inventory.insert_one({
            "id": f"inv-{batch_number}",
            "product_id": product["id"],
            "product_sku": product["sku"],
            "product_name": product["name"],
            "batch_number": batch_number,
            "import_id": import_id,
            "quantity": qty,
            "available_quantity": qty,
            "reserved_quantity": 0,
            "unit_cost": product["cost_price"] * 1.1,
            "created_at": now.isoformat()
        })
    
    sample_import = {
        "id": import_id,
        "supplier_id": suppliers[0]["id"],
        "supplier_name": suppliers[0]["name"],
        "invoice_number": "INV-BT-2024-001",
        "import_date": now.isoformat(),
        "items": import_items,
        "total_quantity": sum(i["quantity"] for i in import_items),
        "total_cost": sum(i["quantity"] * i["landed_cost"] for i in import_items),
        "notes": "Initial stock import",
        "created_at": now.isoformat(),
        "created_by": users[0]["id"]
    }
    await db.imports.insert_one(sample_import)
    
    return {
        "message": "Database seeded successfully",
        "data": {
            "users": len(users),
            "products": len(products),
            "suppliers": len(suppliers),
            "customers": len(customers),
            "imports": 1
        },
        "credentials": {
            "admin": {"username": "admin", "password": "admin123"},
            "warehouse": {"username": "warehouse", "password": "warehouse123"},
            "sales": {"username": "sales", "password": "sales123"}
        }
    }


# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {"message": "Lumina ERP API", "version": "1.0.0"}


@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
