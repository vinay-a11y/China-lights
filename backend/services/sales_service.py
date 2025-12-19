"""
Sales Service - Handles sales order creation and invoice generation
"""
from typing import List, Optional
from datetime import datetime, timedelta, timezone
from motor.motor_asyncio import AsyncIOMotorDatabase
import uuid

from services.inventory_service import InventoryService


class SalesService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.inventory_service = InventoryService(db)
    
    async def generate_order_number(self) -> str:
        """Generate a unique order number"""
        today = datetime.now(timezone.utc).strftime("%Y%m%d")
        
        # Count orders today
        count = await self.db.sales_orders.count_documents({
            "order_number": {"$regex": f"^SO-{today}"}
        })
        
        return f"SO-{today}-{count + 1:04d}"
    
    async def generate_invoice_number(self) -> str:
        """Generate a unique invoice number"""
        today = datetime.now(timezone.utc).strftime("%Y%m%d")
        
        # Count invoices today
        count = await self.db.invoices.count_documents({
            "invoice_number": {"$regex": f"^INV-{today}"}
        })
        
        return f"INV-{today}-{count + 1:04d}"
    
    async def create_sales_order(
        self,
        customer_id: str,
        customer_name: str,
        items: List[dict],
        notes: Optional[str],
        created_by: str,
        tax_percent: float = 18.0
    ) -> dict:
        """
        Create a sales order and reserve inventory.
        Items should have: product_id, product_sku, product_name, quantity, unit_price, discount_percent
        """
        # First validate all items have sufficient stock
        for item in items:
            available = await self.inventory_service.check_availability(
                item["product_id"],
                item["quantity"]
            )
            if not available:
                raise ValueError(
                    f"Insufficient stock for {item['product_name']} (SKU: {item['product_sku']})"
                )
        
        # Process items and allocate inventory
        processed_items = []
        subtotal = 0.0
        
        for item in items:
            # Calculate item subtotal
            item_subtotal = item["quantity"] * item["unit_price"]
            discount = item_subtotal * (item.get("discount_percent", 0) / 100)
            item_subtotal -= discount
            
            # Allocate inventory (FIFO)
            allocations = await self.inventory_service.stock_out(
                item["product_id"],
                item["quantity"],
                ""  # Will update with order_id later
            )
            
            processed_items.append({
                "id": str(uuid.uuid4()),
                "product_id": item["product_id"],
                "product_sku": item["product_sku"],
                "product_name": item["product_name"],
                "quantity": item["quantity"],
                "unit_price": item["unit_price"],
                "discount_percent": item.get("discount_percent", 0),
                "subtotal": item_subtotal,
                "batch_allocations": allocations
            })
            
            subtotal += item_subtotal
        
        # Calculate totals
        tax_amount = subtotal * (tax_percent / 100)
        grand_total = subtotal + tax_amount
        
        order_number = await self.generate_order_number()
        now = datetime.now(timezone.utc)
        
        order_doc = {
            "id": str(uuid.uuid4()),
            "order_number": order_number,
            "customer_id": customer_id,
            "customer_name": customer_name,
            "items": processed_items,
            "status": "confirmed",
            "subtotal": round(subtotal, 2),
            "tax_percent": tax_percent,
            "tax_amount": round(tax_amount, 2),
            "grand_total": round(grand_total, 2),
            "notes": notes,
            "created_at": now.isoformat(),
            "created_by": created_by
        }
        
        await self.db.sales_orders.insert_one(order_doc)
        
        return order_doc
    
    async def create_invoice(self, sales_order_id: str) -> dict:
        """Generate an invoice from a sales order"""
        # Get the sales order
        order = await self.db.sales_orders.find_one(
            {"id": sales_order_id},
            {"_id": 0}
        )
        
        if not order:
            raise ValueError("Sales order not found")
        
        if order["status"] == "cancelled":
            raise ValueError("Cannot create invoice for cancelled order")
        
        # Check if invoice already exists
        existing = await self.db.invoices.find_one({"sales_order_id": sales_order_id})
        if existing:
            raise ValueError("Invoice already exists for this order")
        
        # Get customer details
        customer = await self.db.customers.find_one(
            {"id": order["customer_id"]},
            {"_id": 0}
        )
        
        if not customer:
            raise ValueError("Customer not found")
        
        # Calculate GST split (CGST + SGST for intrastate)
        subtotal = order["subtotal"]
        cgst_percent = 9.0
        sgst_percent = 9.0
        cgst_amount = subtotal * (cgst_percent / 100)
        sgst_amount = subtotal * (sgst_percent / 100)
        grand_total = subtotal + cgst_amount + sgst_amount
        
        invoice_number = await self.generate_invoice_number()
        now = datetime.now(timezone.utc)
        due_date = now + timedelta(days=30)
        
        invoice_doc = {
            "id": str(uuid.uuid4()),
            "invoice_number": invoice_number,
            "sales_order_id": sales_order_id,
            "order_number": order["order_number"],
            "customer_id": customer["id"],
            "customer_name": customer["name"],
            "customer_address": customer["address"],
            "customer_gst": customer.get("gst_number"),
            "items": order["items"],
            "subtotal": round(subtotal, 2),
            "cgst_percent": cgst_percent,
            "cgst_amount": round(cgst_amount, 2),
            "sgst_percent": sgst_percent,
            "sgst_amount": round(sgst_amount, 2),
            "grand_total": round(grand_total, 2),
            "payment_status": "pending",
            "invoice_date": now.isoformat(),
            "due_date": due_date.isoformat(),
            "created_at": now.isoformat()
        }
        
        await self.db.invoices.insert_one(invoice_doc)
        
        # Update order status
        await self.db.sales_orders.update_one(
            {"id": sales_order_id},
            {"$set": {"status": "confirmed"}}
        )
        
        return invoice_doc
    
    async def update_payment_status(
        self,
        invoice_id: str,
        payment_status: str
    ) -> dict:
        """Update invoice payment status"""
        result = await self.db.invoices.find_one_and_update(
            {"id": invoice_id},
            {"$set": {"payment_status": payment_status}},
            return_document=True
        )
        
        if not result:
            raise ValueError("Invoice not found")
        
        # Remove _id before returning
        result.pop("_id", None)
        return result
    
    async def get_monthly_sales(self) -> float:
        """Get total sales for current month"""
        now = datetime.now(timezone.utc)
        start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        pipeline = [
            {
                "$match": {
                    "invoice_date": {"$gte": start_of_month.isoformat()},
                    "payment_status": {"$ne": "cancelled"}
                }
            },
            {
                "$group": {
                    "_id": None,
                    "total": {"$sum": "$grand_total"}
                }
            }
        ]
        
        result = await self.db.invoices.aggregate(pipeline).to_list(1)
        if not result:
            return 0.0
        
        return result[0]["total"]
    
    async def get_pending_invoices_count(self) -> int:
        """Get count of pending invoices"""
        count = await self.db.invoices.count_documents({
            "payment_status": "pending"
        })
        return count
