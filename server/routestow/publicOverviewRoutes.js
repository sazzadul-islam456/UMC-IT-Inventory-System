
import express from 'express';

import {
    getPublicInventoryOverview
} from '../controllerstwo/publicOverviewController.js';

// PUBLIC INVENTORY OVERVIEW ROUTES

const router = express.Router();

// PUBLIC READ-ONLY INVENTORY SUMMARY
router.get('/', getPublicInventoryOverview);

export default router;
