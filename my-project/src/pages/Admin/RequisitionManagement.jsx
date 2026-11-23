
import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/AdminSidebar.jsx';
import API_BASE_URL from '../../api.js';

// PRODUCT REQUISITION MANAGEMENT - Search: PRODUCT REQUISITION MANAGEMENT

const RequisitionManagement = () => {
    const [requisitions, setRequisitions] = useState([]);
    const [departments, setDepartments] = useState([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [showForm, setShowForm] = useState(false);

    const [user, setUser] = useState(null);

    const [departmentId, setDepartmentId] = useState('');
    const [purpose, setPurpose] = useState('');
    const [priority, setPriority] = useState('Normal');

    const [items, setItems] = useState([
        {
            productName: '',
            productCode: '',
            description: '',
            quantity: 1,
            unit: 'Pcs'
        }
    ]);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');

    const token = localStorage.getItem('pos-token');

    const API_URL = `${API_BASE_URL}/requisitions`;

    const userRole = user?.role;

    const isAdmin = userRole === 'admin';
    const isDepartmentHead = userRole === 'department_head';

    const canSubmit = [
        'admin',
        'user',
        'department_head'
    ].includes(userRole);

    // LOAD CURRENT USER
    useEffect(() => {
        try {
            const savedUser = localStorage.getItem('pos-user');

            if (savedUser) {
                setUser(JSON.parse(savedUser));
            }
        } catch (error) {
            console.error('Failed to load user information:', error);
        }
    }, []);

    // LOAD REQUISITIONS AND DEPARTMENTS
    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const headers = {
                Authorization: `Bearer ${token}`
            };

            const requests = [
                fetch(API_URL, { headers })
            ];

            if (!isDepartmentHead) {
                requests.push(
                    fetch(`${API_BASE_URL}/departments`, { headers })
                );
            }

            const responses = await Promise.all(requests);

            const requisitionData = await responses[0].json();

            if (!responses[0].ok) {
                throw new Error(
                    requisitionData.message || 'Failed to load requisitions'
                );
            }

            setRequisitions(requisitionData.requisitions || []);

            if (!isDepartmentHead && responses[1]) {
                const departmentData = await responses[1].json();

                if (responses[1].ok) {
                    setDepartments(departmentData.departments || []);
                }
            }

        } catch (error) {
            console.error('Requisition loading error:', error);
            setError(error.message || 'Failed to load data');

        } finally {
            setLoading(false);
        }
    }, [API_URL, token, isDepartmentHead]);

    useEffect(() => {
        if (user) {
            loadData();
        }
    }, [user, loadData]);

    // HANDLE ITEM CHANGE
    const handleItemChange = (index, field, value) => {
        setItems((previousItems) =>
            previousItems.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, [field]: value }
                    : item
            )
        );
    };

    // ADD PRODUCT ROW
    const addItem = () => {
        setItems((previousItems) => [
            ...previousItems,
            {
                productName: '',
                productCode: '',
                description: '',
                quantity: 1,
                unit: 'Pcs'
            }
        ]);
    };

    // REMOVE PRODUCT ROW
    const removeItem = (index) => {
        if (items.length === 1) return;

        setItems((previousItems) =>
            previousItems.filter((_, itemIndex) => itemIndex !== index)
        );
    };

    // RESET FORM
    const resetForm = () => {
        setDepartmentId('');
        setPurpose('');
        setPriority('Normal');

        setItems([
            {
                productName: '',
                productCode: '',
                description: '',
                quantity: 1,
                unit: 'Pcs'
            }
        ]);
    };

    // CREATE REQUISITION
    const handleSubmit = async (event) => {
        event.preventDefault();

        setError('');
        setSuccess('');

        if (!isDepartmentHead && !departmentId) {
            setError('Please select a department');
            return;
        }

        if (!purpose.trim()) {
            setError('Please enter the requisition purpose');
            return;
        }

        const invalidItem = items.some((item) =>
            !item.productName.trim() ||
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) < 1
        );

        if (invalidItem) {
            setError('Please provide valid product names and quantities');
            return;
        }

        try {
            setSubmitting(true);

            const selectedDepartment = isDepartmentHead
                ? (
                    typeof user?.department === 'object'
                        ? user.department?._id
                        : user?.department
                )
                : departmentId;

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    department: selectedDepartment,
                    items: items.map((item) => ({
                        productName: item.productName.trim(),
                        productCode: item.productCode.trim(),
                        description: item.description.trim(),
                        quantity: Number(item.quantity),
                        unit: item.unit
                    })),
                    purpose: purpose.trim(),
                    priority
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Failed to submit requisition'
                );
            }

            setSuccess('Requisition submitted successfully');

            resetForm();
            setShowForm(false);

            await loadData();

        } catch (error) {
            console.error('Create requisition error:', error);
            setError(error.message);

        } finally {
            setSubmitting(false);
        }
    };

    // APPROVE OR REJECT REQUISITION
    const handleApproval = async (requisition, stage, action) => {
        setError('');
        setSuccess('');

        let comments = '';

        if (action === 'rejected') {
            comments = window.prompt(
                'Please enter the reason for rejection:'
            );

            if (comments === null) return;

            if (!comments.trim()) {
                setError('Rejection reason is required');
                return;
            }
        } else {
            const confirmed = window.confirm(
                `Are you sure you want to ${action} this requisition?`
            );

            if (!confirmed) return;

            comments = window.prompt(
                'Optional approval comments:'
            );

            if (comments === null) {
                comments = '';
            }
        }

        try {
            const endpoint = stage === 'department'
                ? 'department-approval'
                : 'admin-approval';

            const response = await fetch(
                `${API_URL}/${requisition._id}/${endpoint}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        action,
                        comments: comments.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Approval action failed'
                );
            }

            setSuccess(data.message || 'Action completed successfully');

            await loadData();

        } catch (error) {
            console.error('Approval error:', error);
            setError(error.message);
        }
    };

    // STATUS BADGE
    const getStatusStyle = (status) => {
        const styles = {
            'Pending Department Approval':
                'bg-amber-100 text-amber-800',

            'Pending Admin Approval':
                'bg-blue-100 text-blue-800',

            'Approved':
                'bg-emerald-100 text-emerald-800',

            'Rejected':
                'bg-red-100 text-red-800',

            'Partially Issued':
                'bg-purple-100 text-purple-800',

            'Completed':
                'bg-green-100 text-green-800'
        };

        return styles[status] || 'bg-slate-100 text-slate-700';
    };

    // FILTER REQUISITIONS
    const filteredRequisitions = requisitions.filter((item) => {
        const searchText = search.toLowerCase();

        const matchesSearch =
            item.requisitionNumber?.toLowerCase().includes(searchText) ||
            item.requester?.name?.toLowerCase().includes(searchText) ||
            item.department?.name?.toLowerCase().includes(searchText);

        const matchesStatus =
            statusFilter === 'All' || item.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // STATISTICS
    const totalRequisitions = requisitions.length;

    const pendingDepartment = requisitions.filter(
        (item) => item.status === 'Pending Department Approval'
    ).length;

    const pendingAdmin = requisitions.filter(
        (item) => item.status === 'Pending Admin Approval'
    ).length;

    const approvedRequisitions = requisitions.filter(
        (item) => item.status === 'Approved'
    ).length;

    const formatDate = (date) => {
        if (!date) return 'N/A';

        return new Date(date).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    return (
        <div className="min-h-screen bg-slate-100">
            <AdminSidebar />

            <main className="min-h-screen p-4 pt-20 sm:p-6 lg:ml-64 lg:p-8">

                {/* PAGE HEADER */}
                <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="mb-1 text-xs font-bold uppercase tracking-widest text-orange-600">
                            UMC IT PORTAL
                        </p>

                        <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">
                            Product Requisition
                        </h1>

                        <p className="mt-2 text-sm text-slate-500">
                            Manage product requisitions and approval workflow
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={loadData}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                        >
                            ↻ Refresh
                        </button>

                        {canSubmit && (
                            <button
                                type="button"
                                onClick={() => {
                                    setError('');
                                    setSuccess('');
                                    setShowForm(!showForm);
                                }}
                                className="rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition-colors hover:bg-orange-600"
                            >
                                + New Requisition
                            </button>
                        )}
                    </div>
                </div>

                {/* ALERT MESSAGES */}
                {error && (
                    <div className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={() => setError('')}
                            className="font-bold"
                        >
                            ✕
                        </button>
                    </div>
                )}

                {success && (
                    <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                        <span>{success}</span>

                        <button
                            type="button"
                            onClick={() => setSuccess('')}
                            className="font-bold"
                        >
                            ✕
                        </button>
                    </div>
                )}

                {/* STATISTICS */}
                <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">
                            Total Requisitions
                        </p>

                        <h2 className="mt-3 text-3xl font-bold text-slate-800">
                            {totalRequisitions}
                        </h2>

                        <p className="mt-2 text-xs text-slate-400">
                            All accessible requisitions
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">
                            Pending Department
                        </p>

                        <h2 className="mt-3 text-3xl font-bold text-amber-600">
                            {pendingDepartment}
                        </h2>

                        <p className="mt-2 text-xs text-slate-400">
                            Awaiting department approval
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">
                            Pending Admin
                        </p>

                        <h2 className="mt-3 text-3xl font-bold text-blue-600">
                            {pendingAdmin}
                        </h2>

                        <p className="mt-2 text-xs text-slate-400">
                            Awaiting final approval
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">
                            Approved
                        </p>

                        <h2 className="mt-3 text-3xl font-bold text-emerald-600">
                            {approvedRequisitions}
                        </h2>

                        <p className="mt-2 text-xs text-slate-400">
                            Final approved requisitions
                        </p>
                    </div>

                </div>

                {/* CREATE REQUISITION FORM */}
                {showForm && canSubmit && (
                    <div className="mb-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                        <div className="flex items-center justify-between border-b border-slate-200 bg-[#101d36] px-5 py-5 sm:px-7">
                            <div>
                                <h2 className="text-lg font-bold text-white">
                                    Create New Requisition
                                </h2>

                                <p className="mt-1 text-xs text-slate-300">
                                    Submit a new product request
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="text-xl text-white hover:text-orange-400"
                            >
                                ✕
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-6 p-5 sm:p-7"
                        >

                            {/* DEPARTMENT AND PRIORITY */}
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                                {!isDepartmentHead ? (
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                                            Select Department *
                                        </label>

                                        <select
                                            value={departmentId}
                                            onChange={(event) =>
                                                setDepartmentId(event.target.value)
                                            }
                                            required
                                            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                        >
                                            <option value="">
                                                Select Department
                                            </option>

                                            {departments.map((department) => (
                                                <option
                                                    key={department._id}
                                                    value={department._id}
                                                >
                                                    {department.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                ) : (
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                                            Department
                                        </label>

                                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                                            {typeof user?.department === 'object'
                                                ? user.department?.name || 'Assigned Department'
                                                : 'Your Assigned Department'}
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                                        Priority *
                                    </label>

                                    <select
                                        value={priority}
                                        onChange={(event) =>
                                            setPriority(event.target.value)
                                        }
                                        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                    >
                                        <option value="Low">Low</option>
                                        <option value="Normal">Normal</option>
                                        <option value="High">High</option>
                                        <option value="Urgent">Urgent</option>
                                    </select>
                                </div>

                            </div>

                            {/* PURPOSE */}
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Requisition Purpose *
                                </label>

                                <textarea
                                    value={purpose}
                                    onChange={(event) =>
                                        setPurpose(event.target.value)
                                    }
                                    required
                                    rows={3}
                                    placeholder="Explain why these products are required..."
                                    className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                />
                            </div>

                            {/* PRODUCT ITEMS */}
                            <div>
                                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h3 className="font-bold text-slate-800">
                                            Requested Products
                                        </h3>

                                        <p className="mt-1 text-xs text-slate-500">
                                            Add products and required quantities
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={addItem}
                                        className="rounded-lg bg-[#101d36] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-600"
                                    >
                                        + Add Product
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    {items.map((item, index) => (
                                        <div
                                            key={index}
                                            className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                                        >
                                            <div className="mb-4 flex items-center justify-between">
                                                <h4 className="text-sm font-bold text-slate-700">
                                                    Product #{index + 1}
                                                </h4>

                                                {items.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem(index)}
                                                        className="text-xs font-bold text-red-600 hover:text-red-800"
                                                    >
                                                        Remove
                                                    </button>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                                                <div>
                                                    <label className="mb-2 block text-xs font-semibold text-slate-600">
                                                        Product Name *
                                                    </label>

                                                    <input
                                                        type="text"
                                                        value={item.productName}
                                                        onChange={(event) =>
                                                            handleItemChange(
                                                                index,
                                                                'productName',
                                                                event.target.value
                                                            )
                                                        }
                                                        required
                                                        placeholder="Enter product name"
                                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="mb-2 block text-xs font-semibold text-slate-600">
                                                        Product Code
                                                    </label>

                                                    <input
                                                        type="text"
                                                        value={item.productCode}
                                                        onChange={(event) =>
                                                            handleItemChange(
                                                                index,
                                                                'productCode',
                                                                event.target.value
                                                            )
                                                        }
                                                        placeholder="Optional product code"
                                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="mb-2 block text-xs font-semibold text-slate-600">
                                                        Quantity *
                                                    </label>

                                                    <input
                                                        type="number"
                                                        min="1"
                                                        step="1"
                                                        value={item.quantity}
                                                        onChange={(event) =>
                                                            handleItemChange(
                                                                index,
                                                                'quantity',
                                                                event.target.value
                                                            )
                                                        }
                                                        required
                                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="mb-2 block text-xs font-semibold text-slate-600">
                                                        Unit
                                                    </label>

                                                    <select
                                                        value={item.unit}
                                                        onChange={(event) =>
                                                            handleItemChange(
                                                                index,
                                                                'unit',
                                                                event.target.value
                                                            )
                                                        }
                                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                                                    >
                                                        <option value="Pcs">Pcs</option>
                                                        <option value="Box">Box</option>
                                                        <option value="Set">Set</option>
                                                        <option value="Pair">Pair</option>
                                                        <option value="Pack">Pack</option>
                                                        <option value="Roll">Roll</option>
                                                        <option value="Other">Other</option>
                                                    </select>
                                                </div>

                                                <div className="md:col-span-2">
                                                    <label className="mb-2 block text-xs font-semibold text-slate-600">
                                                        Product Description
                                                    </label>

                                                    <input
                                                        type="text"
                                                        value={item.description}
                                                        onChange={(event) =>
                                                            handleItemChange(
                                                                index,
                                                                'description',
                                                                event.target.value
                                                            )
                                                        }
                                                        placeholder="Optional product details"
                                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                                                    />
                                                </div>

                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* FORM ACTIONS */}
                            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5">

                                <button
                                    type="button"
                                    onClick={() => {
                                        resetForm();
                                        setShowForm(false);
                                    }}
                                    className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {submitting
                                        ? 'Submitting...'
                                        : 'Submit Requisition'}
                                </button>

                            </div>

                        </form>
                    </div>
                )}

                {/* REQUISITION HISTORY */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                    <div className="border-b border-slate-200 px-5 py-5 sm:px-7">
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                            <div>
                                <h2 className="text-lg font-bold text-slate-800">
                                    Requisition History
                                </h2>

                                <p className="mt-1 text-xs text-slate-500">
                                    View and manage submitted requisitions
                                </p>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row">

                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search requisition..."
                                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-orange-500"
                                />

                                <select
                                    value={statusFilter}
                                    onChange={(event) =>
                                        setStatusFilter(event.target.value)
                                    }
                                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-500"
                                >
                                    <option value="All">All Status</option>
                                    <option value="Pending Department Approval">
                                        Pending Department
                                    </option>
                                    <option value="Pending Admin Approval">
                                        Pending Admin
                                    </option>
                                    <option value="Approved">Approved</option>
                                    <option value="Rejected">Rejected</option>
                                    <option value="Partially Issued">
                                        Partially Issued
                                    </option>
                                    <option value="Completed">Completed</option>
                                </select>

                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="p-12 text-center">
                            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-orange-500" />

                            <p className="text-sm text-slate-500">
                                Loading requisitions...
                            </p>
                        </div>
                    ) : filteredRequisitions.length === 0 ? (
                        <div className="px-5 py-16 text-center">
                            <div className="mb-4 text-5xl">📄</div>

                            <h3 className="font-bold text-slate-700">
                                No Requisitions Found
                            </h3>

                            <p className="mt-2 text-sm text-slate-400">
                                No requisition records match your search.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-200">

                            {filteredRequisitions.map((requisition) => {
                                const canDepartmentApprove =
                                    isDepartmentHead &&
                                    requisition.status === 'Pending Department Approval' &&
                                    requisition.requester?._id !== user?._id;

                                const canAdminApprove =
                                    isAdmin &&
                                    requisition.status === 'Pending Admin Approval';

                                return (
                                    <div
                                        key={requisition._id}
                                        className="p-5 transition-colors hover:bg-slate-50 sm:p-7"
                                    >

                                        {/* REQUISITION HEADER */}
                                        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">

                                            <div>
                                                <div className="flex flex-wrap items-center gap-3">
                                                    <h3 className="text-base font-bold text-[#101d36]">
                                                        {requisition.requisitionNumber}
                                                    </h3>

                                                    <span
                                                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${getStatusStyle(requisition.status)}`}
                                                    >
                                                        {requisition.status}
                                                    </span>
                                                </div>

                                                <p className="mt-2 text-xs text-slate-500">
                                                    Submitted on {formatDate(requisition.createdAt)}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap gap-2">
                                                <span className={`rounded-lg px-3 py-2 text-xs font-bold ${
                                                    requisition.priority === 'Urgent'
                                                        ? 'bg-red-100 text-red-700'
                                                        : requisition.priority === 'High'
                                                            ? 'bg-orange-100 text-orange-700'
                                                            : 'bg-slate-100 text-slate-600'
                                                }`}>
                                                    {requisition.priority} Priority
                                                </span>
                                            </div>

                                        </div>

                                        {/* REQUESTER DETAILS */}
                                        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">

                                            <div>
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                    Requested By
                                                </p>

                                                <p className="mt-1 text-sm font-semibold text-slate-700">
                                                    {requisition.requester?.name || 'N/A'}
                                                </p>

                                                <p className="text-xs text-slate-500">
                                                    {requisition.requester?.email || ''}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                    Department
                                                </p>

                                                <p className="mt-1 text-sm font-semibold text-slate-700">
                                                    {requisition.department?.name || 'N/A'}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                    Total Products
                                                </p>

                                                <p className="mt-1 text-sm font-semibold text-slate-700">
                                                    {requisition.items?.length || 0} Product(s)
                                                </p>
                                            </div>

                                        </div>

                                        {/* PURPOSE */}
                                        <div className="mt-5">
                                            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Purpose
                                            </p>

                                            <p className="text-sm leading-6 text-slate-600">
                                                {requisition.purpose}
                                            </p>
                                        </div>

                                        {/* PRODUCT TABLE */}
                                        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
                                            <table className="w-full min-w-[600px] text-left text-sm">

                                                <thead className="bg-[#101d36] text-white">
                                                    <tr>
                                                        <th className="px-4 py-3 text-xs font-semibold">
                                                            Product
                                                        </th>

                                                        <th className="px-4 py-3 text-xs font-semibold">
                                                            Product Code
                                                        </th>

                                                        <th className="px-4 py-3 text-xs font-semibold">
                                                            Description
                                                        </th>

                                                        <th className="px-4 py-3 text-center text-xs font-semibold">
                                                            Quantity
                                                        </th>
                                                    </tr>
                                                </thead>

                                                <tbody className="divide-y divide-slate-100">
                                                    {requisition.items?.map((item) => (
                                                        <tr key={item._id}>
                                                            <td className="px-4 py-3 font-semibold text-slate-700">
                                                                {item.productName}
                                                            </td>

                                                            <td className="px-4 py-3 text-slate-500">
                                                                {item.productCode || '—'}
                                                            </td>

                                                            <td className="px-4 py-3 text-slate-500">
                                                                {item.description || '—'}
                                                            </td>

                                                            <td className="px-4 py-3 text-center font-bold text-slate-700">
                                                                {item.quantity} {item.unit}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>

                                            </table>
                                        </div>

                                        {/* APPROVAL HISTORY */}
                                        {(requisition.departmentApprovedBy ||
                                            requisition.adminApprovedBy ||
                                            requisition.approvalHistory?.length > 0) && (
                                            <div className="mt-5 rounded-xl border border-slate-200 p-4">

                                                <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                                                    Approval History
                                                </h4>

                                                <div className="space-y-3">
                                                    {requisition.approvalHistory?.map((approval) => (
                                                        <div
                                                            key={approval._id}
                                                            className="flex flex-col justify-between gap-2 border-l-2 border-orange-400 pl-3 sm:flex-row sm:items-center"
                                                        >
                                                            <div>
                                                                <p className="text-sm font-semibold text-slate-700">
                                                                    {approval.stage === 'department'
                                                                        ? 'Department Approval'
                                                                        : 'Admin Final Approval'}
                                                                </p>

                                                                <p className="text-xs text-slate-500">
                                                                    By: {approval.approvedBy?.name || 'N/A'}
                                                                </p>

                                                                {approval.comments && (
                                                                    <p className="mt-1 text-xs text-slate-500">
                                                                        Comments: {approval.comments}
                                                                    </p>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center gap-2">
                                                                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                                                    approval.action === 'approved'
                                                                        ? 'bg-emerald-100 text-emerald-700'
                                                                        : 'bg-red-100 text-red-700'
                                                                }`}>
                                                                    {approval.action}
                                                                </span>

                                                                <span className="text-xs text-slate-400">
                                                                    {formatDate(approval.actionDate)}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                            </div>
                                        )}

                                        {/* REJECTION REASON */}
                                        {requisition.status === 'Rejected' &&
                                            requisition.rejectionReason && (
                                            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                                                <p className="text-xs font-bold uppercase text-red-700">
                                                    Rejection Reason
                                                </p>

                                                <p className="mt-1 text-sm text-red-600">
                                                    {requisition.rejectionReason}
                                                </p>
                                            </div>
                                        )}

                                        {/* APPROVAL ACTIONS */}
                                        {(canDepartmentApprove || canAdminApprove) && (
                                            <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5">

                                                {canDepartmentApprove && (
                                                    <>
                                                        <span className="mr-auto self-center text-xs font-semibold text-amber-700">
                                                            Department approval required
                                                        </span>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleApproval(
                                                                    requisition,
                                                                    'department',
                                                                    'rejected'
                                                                )
                                                            }
                                                            className="rounded-xl border border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-50"
                                                        >
                                                            Reject
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleApproval(
                                                                    requisition,
                                                                    'department',
                                                                    'approved'
                                                                )
                                                            }
                                                            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                                                        >
                                                            Approve & Forward
                                                        </button>
                                                    </>
                                                )}

                                                {canAdminApprove && (
                                                    <>
                                                        <span className="mr-auto self-center text-xs font-semibold text-blue-700">
                                                            Final admin approval required
                                                        </span>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleApproval(
                                                                    requisition,
                                                                    'admin',
                                                                    'rejected'
                                                                )
                                                            }
                                                            className="rounded-xl border border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-50"
                                                        >
                                                            Reject
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleApproval(
                                                                    requisition,
                                                                    'admin',
                                                                    'approved'
                                                                )
                                                            }
                                                            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                                                        >
                                                            Final Approve
                                                        </button>
                                                    </>
                                                )}

                                            </div>
                                        )}

                                    </div>
                                );
                            })}

                        </div>
                    )}

                    {/* HISTORY FOOTER */}
                    {!loading && filteredRequisitions.length > 0 && (
                        <div className="border-t border-slate-200 bg-slate-50 px-5 py-4">
                            <p className="text-xs text-slate-500">
                                Showing {filteredRequisitions.length} of {requisitions.length} requisitions
                            </p>
                        </div>
                    )}

                </div>

            </main>
        </div>
    );
};

export default RequisitionManagement;
