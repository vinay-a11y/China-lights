"""
Pydantic Models for LED Lighting ERP System
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
from enum import Enum
import uuid


def generate_uuid():
    return str(uuid.uuid4())


def utc_now():
    return datetime.now(timezone.utc)


# Enums
class UserRole(str, Enum):
    ADMIN = "admin"
    WAREHOUSE = "warehouse"
    SALES = "sales"


class BeamType(str, Enum):
    SPOT = "spot"
    FLOOD = "flood"
    COMBO = "combo"


class ProductStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    DISCONTINUED = "discontinued"


class PaymentStatus(str, Enum):
    PENDING = "pending"
    PAID = "paid"
    PARTIAL = "partial"
    OVERDUE = "overdue"


class OrderStatus(str, Enum):
    DRAFT = "draft"
    CONFIRMED = "confirmed"
    SHIPPED = "shipped"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"


class CustomerType(str, Enum):
    DEALER = "dealer"
    DIRECT = "direct"


# User Models
class UserBase(BaseModel):
    username: str
    email: str
    full_name: str
    role: UserRole = UserRole.SALES


class UserCreate(UserBase):
    password: str


class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    is_active: bool = True
    created_at: datetime = Field(default_factory=utc_now)


class UserInDB(User):
    hashed_password: str


class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    full_name: str
    role: UserRole
    is_active: bool


# Auth Models
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class TokenData(BaseModel):
    user_id: Optional[str] = None
    role: Optional[str] = None


class LoginRequest(BaseModel):
    username: str
    password: str


# Product Models
class ProductBase(BaseModel):
    sku: str
    name: str
    wattage: float
    beam_type: BeamType
    voltage: str
    cost_price: float
    selling_price: float
    warranty_months: int = 12
    description: Optional[str] = None


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    wattage: Optional[float] = None
    beam_type: Optional[BeamType] = None
    voltage: Optional[str] = None
    cost_price: Optional[float] = None
    selling_price: Optional[float] = None
    warranty_months: Optional[int] = None
    description: Optional[str] = None
    status: Optional[ProductStatus] = None


class Product(ProductBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    status: ProductStatus = ProductStatus.ACTIVE
    created_at: datetime = Field(default_factory=utc_now)


# Supplier Models
class SupplierBase(BaseModel):
    name: str
    contact_person: str
    email: str
    phone: str
    address: str
    gst_number: Optional[str] = None


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    gst_number: Optional[str] = None
    is_active: Optional[bool] = None


class Supplier(SupplierBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    is_active: bool = True
    created_at: datetime = Field(default_factory=utc_now)


# Import Models
class ImportItemBase(BaseModel):
    product_id: str
    product_sku: str
    product_name: str
    quantity: int
    unit_cost: float
    landed_cost: float


class ImportItemCreate(ImportItemBase):
    pass


class ImportItem(ImportItemBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    batch_number: str = ""


class ImportBase(BaseModel):
    supplier_id: str
    supplier_name: str
    invoice_number: str
    import_date: datetime
    notes: Optional[str] = None


class ImportCreate(ImportBase):
    items: List[ImportItemCreate]


class Import(ImportBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    items: List[ImportItem] = []
    total_quantity: int = 0
    total_cost: float = 0.0
    created_at: datetime = Field(default_factory=utc_now)
    created_by: str = ""


# Inventory Models
class InventoryBase(BaseModel):
    product_id: str
    product_sku: str
    product_name: str
    batch_number: str
    import_id: str
    quantity: int
    unit_cost: float


class Inventory(InventoryBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    available_quantity: int = 0
    reserved_quantity: int = 0
    created_at: datetime = Field(default_factory=utc_now)


class InventorySummary(BaseModel):
    product_id: str
    product_sku: str
    product_name: str
    total_quantity: int
    available_quantity: int
    reserved_quantity: int
    avg_unit_cost: float


# Customer Models
class CustomerBase(BaseModel):
    name: str
    customer_type: CustomerType
    email: str
    phone: str
    address: str
    gst_number: Optional[str] = None
    credit_limit: float = 0.0


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    customer_type: Optional[CustomerType] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    gst_number: Optional[str] = None
    credit_limit: Optional[float] = None
    is_active: Optional[bool] = None


class Customer(CustomerBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    is_active: bool = True
    created_at: datetime = Field(default_factory=utc_now)


# Sales Models
class SalesItemBase(BaseModel):
    product_id: str
    product_sku: str
    product_name: str
    quantity: int
    unit_price: float
    discount_percent: float = 0.0


class SalesItemCreate(SalesItemBase):
    pass


class SalesItem(SalesItemBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    subtotal: float = 0.0
    batch_allocations: List[dict] = []


class SalesOrderBase(BaseModel):
    customer_id: str
    customer_name: str
    notes: Optional[str] = None


class SalesOrderCreate(SalesOrderBase):
    items: List[SalesItemCreate]


class SalesOrder(SalesOrderBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    order_number: str = ""
    items: List[SalesItem] = []
    status: OrderStatus = OrderStatus.DRAFT
    subtotal: float = 0.0
    tax_percent: float = 18.0
    tax_amount: float = 0.0
    grand_total: float = 0.0
    created_at: datetime = Field(default_factory=utc_now)
    created_by: str = ""


# Invoice Models
class InvoiceBase(BaseModel):
    sales_order_id: str
    customer_id: str
    customer_name: str
    customer_address: str
    customer_gst: Optional[str] = None


class InvoiceCreate(BaseModel):
    sales_order_id: str


class Invoice(InvoiceBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=generate_uuid)
    invoice_number: str = ""
    items: List[SalesItem] = []
    subtotal: float = 0.0
    cgst_percent: float = 9.0
    cgst_amount: float = 0.0
    sgst_percent: float = 9.0
    sgst_amount: float = 0.0
    grand_total: float = 0.0
    payment_status: PaymentStatus = PaymentStatus.PENDING
    invoice_date: datetime = Field(default_factory=utc_now)
    due_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=utc_now)


# Dashboard Stats
class DashboardStats(BaseModel):
    total_products: int = 0
    total_suppliers: int = 0
    total_customers: int = 0
    total_inventory_value: float = 0.0
    total_sales_this_month: float = 0.0
    pending_invoices: int = 0
    low_stock_items: int = 0
    recent_orders: List[dict] = []
    recent_imports: List[dict] = []
