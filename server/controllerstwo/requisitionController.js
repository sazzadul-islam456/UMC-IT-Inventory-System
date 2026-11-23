
import mongoose from 'mongoose';
import Requisition from '../models/Requisition.js';
import Department from '../models/Department.js';

// REQUISITION CONTROLLERS - Search: REQUISITION CONTROLLERS


// COMMON POPULATE OPTIONS
const populateRequisition = (query) => {
    return query
        .populate('requester', 'name email role')
        .populate('department', 'name')
        .populate('departmentApprovedBy', 'name email role')
        .populate('adminApprovedBy', 'name email role')
        .populate('approvalHistory.approvedBy', 'name email role');
};


// CHECK REQUISITION VIEW PERMISSION
const canViewRequisition = (user, requisition) => {
    // Admin can view all requisitions
    if (user.role === 'admin') {
        return true;
    }

    // Requester can view own requisition
    const requesterId = requisition.requester?._id
        ? requisition.requester._id.toString()
        : requisition.requester.toString();

    if (requesterId === user._id.toString()) {
        return true;
    }

    // Department Head can view own department requisitions
    const requisitionDepartmentId = requisition.department?._id
        ? requisition.department._id.toString()
        : requisition.department.toString();

    if (
        user.role === 'department_head' &&
        user.department &&
        user.department.toString() === requisitionDepartmentId
    ) {
        return true;
    }

    return false;
};


// CREATE REQUISITION
export const createRequisition = async (req, res) => {
    try {
        const {
            department,
            items,
            purpose,
            priority = 'Normal'
        } = req.body;

        // CHECK USER ROLE
        if (
            !['admin', 'user', 'department_head'].includes(req.user.role)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You are not allowed to submit a requisition'
            });
        }

        // REQUIRED FIELD VALIDATION
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'At least one product is required'
            });
        }

        if (
            !purpose ||
            typeof purpose !== 'string' ||
            !purpose.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Requisition purpose is required'
            });
        }

        // PRIORITY VALIDATION
        const allowedPriorities = [
            'Low',
            'Normal',
            'High',
            'Urgent'
        ];

        if (!allowedPriorities.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid requisition priority'
            });
        }

        // DEPARTMENT VALIDATION
        let departmentId = department;

        // Department Head can submit only for own department
        if (req.user.role === 'department_head') {
            if (!req.user.department) {
                return res.status(400).json({
                    success: false,
                    message: 'Your account has no assigned department'
                });
            }

            departmentId = req.user.department;
        }

        if (!departmentId) {
            return res.status(400).json({
                success: false,
                message: 'Department is required'
            });
        }

        if (!mongoose.isValidObjectId(departmentId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid department ID'
            });
        }

        const selectedDepartment = await Department.findOne({
            _id: departmentId,
            isActive: true
        });

        if (!selectedDepartment) {
            return res.status(404).json({
                success: false,
                message: 'Department not found or inactive'
            });
        }

        // PRODUCT VALIDATION
        const validatedItems = [];

        for (const item of items) {
            if (!item || typeof item !== 'object') {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid product information'
                });
            }

            if (
                !item.productName ||
                typeof item.productName !== 'string' ||
                !item.productName.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Every product must have a valid product name'
                });
            }

            const quantity = Number(item.quantity);

            if (
                !Number.isSafeInteger(quantity) ||
                quantity < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Product quantity must be a positive whole number'
                });
            }

            if (
                item.productCode !== undefined &&
                typeof item.productCode !== 'string'
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Product code must be text'
                });
            }

            if (
                item.description !== undefined &&
                typeof item.description !== 'string'
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Product description must be text'
                });
            }

            if (
                item.unit !== undefined &&
                typeof item.unit !== 'string'
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Product unit must be text'
                });
            }

            validatedItems.push({
                productName: item.productName.trim(),
                productCode: item.productCode?.trim() || '',
                description: item.description?.trim() || '',
                quantity,
                unit: item.unit?.trim() || 'Pcs'
            });
        }

        // GENERATE REQUISITION NUMBER
        const requisitionNumber =
            `REQ-${new Date().getFullYear()}-${new mongoose.Types.ObjectId().toString().slice(-8).toUpperCase()}`;

        // CREATE REQUISITION
        const requisition = await Requisition.create({
            requisitionNumber,
            requester: req.user._id,
            department: selectedDepartment._id,
            items: validatedItems,
            purpose: purpose.trim(),
            priority,
            status: 'Pending Department Approval'
        });

        const populatedRequisition = await populateRequisition(
            Requisition.findById(requisition._id)
        );

        return res.status(201).json({
            success: true,
            message: 'Requisition submitted successfully',
            requisition: populatedRequisition
        });

    } catch (error) {
        console.error('CREATE REQUISITION ERROR:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to create requisition',
            error: error.message
        });
    }
};


// GET ALL REQUISITIONS
export const getAllRequisitions = async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === 'admin') {
            // Admin can view all requisitions
            filter = {};

        } else if (req.user.role === 'department_head') {
            // Department Head can view own department requisitions
            if (!req.user.department) {
                return res.status(403).json({
                    success: false,
                    message: 'Your account has no assigned department'
                });
            }

            filter = {
                department: req.user.department
            };

        } else {
            // Normal user can view own requisitions
            filter = {
                requester: req.user._id
            };
        }

        const requisitions = await populateRequisition(
            Requisition.find(filter).sort({ createdAt: -1 })
        );

        return res.status(200).json({
            success: true,
            count: requisitions.length,
            requisitions
        });

    } catch (error) {
        console.error('GET ALL REQUISITIONS ERROR:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch requisitions',
            error: error.message
        });
    }
};


// GET REQUISITION BY ID
export const getRequisitionById = async (req, res) => {
    try {
        const { id } = req.params;

        // MONGODB ID VALIDATION
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid requisition ID'
            });
        }

        const requisition = await populateRequisition(
            Requisition.findById(id)
        );

        if (!requisition) {
            return res.status(404).json({
                success: false,
                message: 'Requisition not found'
            });
        }

        // ACCESS PERMISSION
        if (!canViewRequisition(req.user, requisition)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to view this requisition'
            });
        }

        return res.status(200).json({
            success: true,
            requisition
        });

    } catch (error) {
        console.error('GET REQUISITION BY ID ERROR:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch requisition',
            error: error.message
        });
    }
};


// DEPARTMENT HEAD APPROVAL
export const departmentApproval = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, comments = '' } = req.body;

        // ROLE VALIDATION
        if (req.user.role !== 'department_head') {
            return res.status(403).json({
                success: false,
                message: 'Only Department Heads can perform department approval'
            });
        }

        if (!req.user.department) {
            return res.status(403).json({
                success: false,
                message: 'Your account has no assigned department'
            });
        }

        // ID VALIDATION
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid requisition ID'
            });
        }

        // ACTION VALIDATION
        if (!['approved', 'rejected'].includes(action)) {
            return res.status(400).json({
                success: false,
                message: 'Action must be approved or rejected'
            });
        }

        if (typeof comments !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Comments must be text'
            });
        }

        if (action === 'rejected' && !comments.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Rejection reason is required'
            });
        }

        const requisition = await Requisition.findById(id);

        if (!requisition) {
            return res.status(404).json({
                success: false,
                message: 'Requisition not found'
            });
        }

        // DEPARTMENT MATCH VALIDATION
        if (
            requisition.department.toString() !==
            req.user.department.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: 'You can only approve requisitions of your own department'
            });
        }

        // PREVENT SELF APPROVAL
        if (
            requisition.requester.toString() ===
            req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: 'You cannot approve your own requisition'
            });
        }

        // CHECK CURRENT STATUS
        if (requisition.status !== 'Pending Department Approval') {
            return res.status(409).json({
                success: false,
                message: 'This requisition is not waiting for department approval'
            });
        }

        // ATOMIC APPROVAL UPDATE
        const updatedRequisition = await Requisition.findOneAndUpdate(
            {
                _id: id,
                department: req.user.department,
                requester: { $ne: req.user._id },
                status: 'Pending Department Approval'
            },
            {
                $set: {
                    status: action === 'approved'
                        ? 'Pending Admin Approval'
                        : 'Rejected',

                    departmentApprovedBy: action === 'approved'
                        ? req.user._id
                        : null,

                    departmentApprovedAt: action === 'approved'
                        ? new Date()
                        : null,

                    rejectionReason: action === 'rejected'
                        ? comments.trim()
                        : ''
                },

                $push: {
                    approvalHistory: {
                        stage: 'department',
                        action,
                        approvedBy: req.user._id,
                        comments: comments.trim(),
                        actionDate: new Date()
                    }
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedRequisition) {
            return res.status(409).json({
                success: false,
                message: 'Requisition status changed. Please refresh and try again.'
            });
        }

        const populatedRequisition = await populateRequisition(
            Requisition.findById(updatedRequisition._id)
        );

        return res.status(200).json({
            success: true,
            message: action === 'approved'
                ? 'Department approval completed. Sent to Admin for final approval.'
                : 'Requisition rejected by Department Head',
            requisition: populatedRequisition
        });

    } catch (error) {
        console.error('DEPARTMENT APPROVAL ERROR:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to process department approval',
            error: error.message
        });
    }
};


// ADMIN FINAL APPROVAL
export const adminApproval = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, comments = '' } = req.body;

        // ROLE VALIDATION
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Only Admin can perform final approval'
            });
        }

        // ID VALIDATION
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid requisition ID'
            });
        }

        // ACTION VALIDATION
        if (!['approved', 'rejected'].includes(action)) {
            return res.status(400).json({
                success: false,
                message: 'Action must be approved or rejected'
            });
        }

        if (typeof comments !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Comments must be text'
            });
        }

        if (action === 'rejected' && !comments.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Rejection reason is required'
            });
        }

        const requisition = await Requisition.findById(id);

        if (!requisition) {
            return res.status(404).json({
                success: false,
                message: 'Requisition not found'
            });
        }

        // CHECK DEPARTMENT APPROVAL
        if (requisition.status !== 'Pending Admin Approval') {
            return res.status(409).json({
                success: false,
                message: 'Department Head approval is required before Admin final approval'
            });
        }

        // ATOMIC ADMIN APPROVAL UPDATE
        const updatedRequisition = await Requisition.findOneAndUpdate(
            {
                _id: id,
                status: 'Pending Admin Approval'
            },
            {
                $set: {
                    status: action === 'approved'
                        ? 'Approved'
                        : 'Rejected',

                    adminApprovedBy: action === 'approved'
                        ? req.user._id
                        : null,

                    adminApprovedAt: action === 'approved'
                        ? new Date()
                        : null,

                    rejectionReason: action === 'rejected'
                        ? comments.trim()
                        : ''
                },

                $push: {
                    approvalHistory: {
                        stage: 'admin',
                        action,
                        approvedBy: req.user._id,
                        comments: comments.trim(),
                        actionDate: new Date()
                    }
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedRequisition) {
            return res.status(409).json({
                success: false,
                message: 'Requisition status changed. Please refresh and try again.'
            });
        }

        const populatedRequisition = await populateRequisition(
            Requisition.findById(updatedRequisition._id)
        );

        return res.status(200).json({
            success: true,
            message: action === 'approved'
                ? 'Requisition approved successfully'
                : 'Requisition rejected by Admin',
            requisition: populatedRequisition
        });

    } catch (error) {
        console.error('ADMIN APPROVAL ERROR:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to process admin approval',
            error: error.message
        });
    }
};
