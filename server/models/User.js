
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        whatsappNumber: {
            type: String,
            trim: true
        },

        role: {
            type: String,
            enum: ['admin', 'user', 'employee', 'customer', 'department_head'],
            default: 'customer'
        },

        // Department Head Department Reference
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
            required: function () {
                return this.role === 'department_head';
            },
            default: null
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model('User', userSchema);

export default User;
