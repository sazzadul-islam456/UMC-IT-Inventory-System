
import express from 'express';

import {
    createRequisition,
    getAllRequisitions,
    getRequisitionById,
    departmentApproval,
    adminApproval
} from '../controllerstwo/requisitionController.js';

import authMiddleware from '../middleware/authMiddleware.js';
import authorizeRoles from '../middleware/authorizeRoles.js';

const router = express.Router();

// CREATE REQUISITION
router.post(
    '/',
    authMiddleware,
    authorizeRoles('admin', 'user', 'department_head'),
    createRequisition
);

// GET ALL REQUISITIONS
router.get(
    '/',
    authMiddleware,
    authorizeRoles('admin', 'user', 'department_head'),
    getAllRequisitions
);

// GET SINGLE REQUISITION
router.get(
    '/:id',
    authMiddleware,
    authorizeRoles('admin', 'user', 'department_head'),
    getRequisitionById
);

// DEPARTMENT HEAD APPROVAL
router.patch(
    '/:id/department-approval',
    authMiddleware,
    authorizeRoles('department_head'),
    departmentApproval
);

// ADMIN FINAL APPROVAL
router.patch(
    '/:id/admin-approval',
    authMiddleware,
    authorizeRoles('admin'),
    adminApproval
);

export default router;
