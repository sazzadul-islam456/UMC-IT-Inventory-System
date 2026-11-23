
import mongoose from 'mongoose';

// REQUISITION MODEL - Search: REQUISITION MODEL

const requisitionItemSchema = new mongoose.Schema(
    {
        productName: {
            type: String,
            required: true,
            trim: true
        },

        productCode: {
            type: String,
            trim: true,
            default: ''
        },

        description: {
            type: String,
            trim: true,
            default: ''
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        },

        unit: {
            type: String,
            trim: true,
            default: 'Pcs'
        }
    },
    { _id: true }
);

const approvalSchema = new mongoose.Schema(
    {
        stage: {
            type: String,
            enum: ['department', 'admin'],
            required: true
        },

        action: {
            type: String,
            enum: ['approved', 'rejected'],
            required: true
        },

        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        comments: {
            type: String,
            trim: true,
            default: ''
        },

        actionDate: {
            type: Date,
            default: Date.now
        }
    },
    { _id: true }
);

const requisitionSchema = new mongoose.Schema(
    {
        requisitionNumber: {
            type: String,
            unique: true,
            required: true,
            trim: true
        },

        requester: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
            required: true
        },

        items: {
            type: [requisitionItemSchema],
            validate: {
                validator: function (items) {
                    return items && items.length > 0;
                },
                message: 'At least one product is required'
            }
        },

        purpose: {
            type: String,
            required: true,
            trim: true
        },

        priority: {
            type: String,
            enum: ['Low', 'Normal', 'High', 'Urgent'],
            default: 'Normal'
        },

        status: {
            type: String,
            enum: [
                'Pending Department Approval',
                'Pending Admin Approval',
                'Approved',
                'Rejected',
                'Partially Issued',
                'Completed'
            ],
            default: 'Pending Department Approval'
        },

        approvalHistory: {
            type: [approvalSchema],
            default: []
        },

        departmentApprovedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        departmentApprovedAt: {
            type: Date,
            default: null
        },

        adminApprovedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        adminApprovedAt: {
            type: Date,
            default: null
        },

        rejectionReason: {
            type: String,
            trim: true,
            default: ''
        }
    },
    {
        timestamps: true
    }
);

requisitionSchema.index({ requester: 1, createdAt: -1 });
requisitionSchema.index({ department: 1, status: 1 });
requisitionSchema.index({ status: 1, createdAt: -1 });

const Requisition = mongoose.model(
    'Requisition',
    requisitionSchema
);

export default Requisition;
