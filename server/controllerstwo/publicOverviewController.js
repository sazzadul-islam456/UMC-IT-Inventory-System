
import StockItem from '../models/StockItem.js';
import StockUnit from '../models/StockUnit.js';
import Asset from '../models/Asset.js';

// PUBLIC INVENTORY OVERVIEW CONTROLLER

export const getPublicInventoryOverview = async (req, res) => {
    try {
        const [stockStatus, assetStatus, totalStockItems] =
            await Promise.all([
                StockUnit.aggregate([
                    {
                        $group: {
                            _id: '$status',
                            quantity: { $sum: 1 }
                        }
                    }
                ]),

                Asset.aggregate([
                    {
                        $group: {
                            _id: '$status',
                            quantity: { $sum: 1 }
                        }
                    }
                ]),

                StockItem.countDocuments({
                    isActive: true
                })
            ]);

        // CONVERT STATUS ARRAYS TO OBJECTS
        const getStatusCount = (data) => {
            const result = {};

            data.forEach(item => {
                result[item._id] = item.quantity;
            });

            return result;
        };

        const stockCounts = getStatusCount(stockStatus);
        const assetCounts = getStatusCount(assetStatus);

        // PUBLIC STOCK SUMMARY
        const stock = {
            totalStockItems,
            totalUnits: stockStatus.reduce(
                (sum, item) => sum + item.quantity,
                0
            ),
            available: stockCounts.Available || 0,
            assigned: stockCounts.Assigned || 0,
            damaged: stockCounts.Damaged || 0,
            underRepair: stockCounts['Under Repair'] || 0,
            returned: stockCounts.Returned || 0
        };

        // PUBLIC ASSET SUMMARY
        const assets = {
            total: assetStatus.reduce(
                (sum, item) => sum + item.quantity,
                0
            ),
            available: assetCounts.Available || 0,
            assigned: assetCounts.Assigned || 0,
            damaged: assetCounts.Damaged || 0,
            underRepair: assetCounts['Under Repair'] || 0,
            returned: assetCounts.Returned || 0
        };

        return res.status(200).json({
            success: true,
            reportDate: new Date().toLocaleDateString('en-GB', {
                timeZone: 'Asia/Dhaka'
            }),
            stock,
            assets
        });

    } catch (error) {
        console.error('PUBLIC OVERVIEW ERROR:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to load inventory overview.'
        });
    }
};
