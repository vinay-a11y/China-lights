"""
Inventory Service - Handles stock operations with batch tracking
"""
from typing import List, Optional
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorDatabase


class InventoryService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
    
    async def stock_in(
        self,
        product_id: str,
        product_sku: str,
        product_name: str,
        batch_number: str,
        import_id: str,
        quantity: int,
        unit_cost: float
    ) -> dict:
        """Add stock from an import"""
        inventory_doc = {
            "id": f"inv-{batch_number}",
            "product_id": product_id,
            "product_sku": product_sku,
            "product_name": product_name,
            "batch_number": batch_number,
            "import_id": import_id,
            "quantity": quantity,
            "available_quantity": quantity,
            "reserved_quantity": 0,
            "unit_cost": unit_cost,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await self.db.inventory.insert_one(inventory_doc)
        return inventory_doc
    
    async def stock_out(
        self,
        product_id: str,
        quantity: int,
        order_id: str
    ) -> List[dict]:
        """
        Deduct stock using FIFO (First In, First Out) method.
        Returns list of batch allocations.
        Raises ValueError if insufficient stock.
        """
        # Get available batches sorted by creation date (FIFO)
        batches = await self.db.inventory.find(
            {
                "product_id": product_id,
                "available_quantity": {"$gt": 0}
            }
        ).sort("created_at", 1).to_list(None)
        
        # Calculate total available
        total_available = sum(b["available_quantity"] for b in batches)
        
        if total_available < quantity:
            raise ValueError(
                f"Insufficient stock. Available: {total_available}, Requested: {quantity}"
            )
        
        remaining = quantity
        allocations = []
        
        for batch in batches:
            if remaining <= 0:
                break
            
            available = batch["available_quantity"]
            deduct = min(available, remaining)
            
            # Update the batch
            new_available = available - deduct
            await self.db.inventory.update_one(
                {"id": batch["id"]},
                {
                    "$set": {"available_quantity": new_available},
                    "$inc": {"reserved_quantity": deduct}
                }
            )
            
            allocations.append({
                "batch_number": batch["batch_number"],
                "quantity": deduct,
                "unit_cost": batch["unit_cost"]
            })
            
            remaining -= deduct
        
        return allocations
    
    async def get_product_inventory(self, product_id: str) -> List[dict]:
        """Get all inventory batches for a product"""
        batches = await self.db.inventory.find(
            {"product_id": product_id},
            {"_id": 0}
        ).sort("created_at", 1).to_list(None)
        return batches
    
    async def get_inventory_summary(self) -> List[dict]:
        """Get inventory summary grouped by product"""
        pipeline = [
            {
                "$group": {
                    "_id": "$product_id",
                    "product_sku": {"$first": "$product_sku"},
                    "product_name": {"$first": "$product_name"},
                    "total_quantity": {"$sum": "$quantity"},
                    "available_quantity": {"$sum": "$available_quantity"},
                    "reserved_quantity": {"$sum": "$reserved_quantity"},
                    "total_cost": {"$sum": {"$multiply": ["$quantity", "$unit_cost"]}},
                    "total_qty_for_avg": {"$sum": "$quantity"}
                }
            },
            {
                "$project": {
                    "_id": 0,
                    "product_id": "$_id",
                    "product_sku": 1,
                    "product_name": 1,
                    "total_quantity": 1,
                    "available_quantity": 1,
                    "reserved_quantity": 1,
                    "avg_unit_cost": {
                        "$cond": {
                            "if": {"$eq": ["$total_qty_for_avg", 0]},
                            "then": 0,
                            "else": {"$divide": ["$total_cost", "$total_qty_for_avg"]}
                        }
                    }
                }
            },
            {"$sort": {"product_name": 1}}
        ]
        
        results = await self.db.inventory.aggregate(pipeline).to_list(None)
        return results
    
    async def get_low_stock_items(self, threshold: int = 10) -> List[dict]:
        """Get products with low available stock"""
        pipeline = [
            {
                "$group": {
                    "_id": "$product_id",
                    "product_sku": {"$first": "$product_sku"},
                    "product_name": {"$first": "$product_name"},
                    "available_quantity": {"$sum": "$available_quantity"}
                }
            },
            {
                "$match": {"available_quantity": {"$lte": threshold}}
            },
            {
                "$project": {
                    "_id": 0,
                    "product_id": "$_id",
                    "product_sku": 1,
                    "product_name": 1,
                    "available_quantity": 1
                }
            }
        ]
        
        results = await self.db.inventory.aggregate(pipeline).to_list(None)
        return results
    
    async def check_availability(self, product_id: str, quantity: int) -> bool:
        """Check if requested quantity is available"""
        pipeline = [
            {"$match": {"product_id": product_id}},
            {"$group": {"_id": None, "total": {"$sum": "$available_quantity"}}}
        ]
        
        result = await self.db.inventory.aggregate(pipeline).to_list(1)
        if not result:
            return False
        
        return result[0]["total"] >= quantity
    
    async def get_total_inventory_value(self) -> float:
        """Calculate total inventory value"""
        pipeline = [
            {
                "$group": {
                    "_id": None,
                    "total_value": {
                        "$sum": {"$multiply": ["$available_quantity", "$unit_cost"]}
                    }
                }
            }
        ]
        
        result = await self.db.inventory.aggregate(pipeline).to_list(1)
        if not result:
            return 0.0
        
        return result[0]["total_value"]
