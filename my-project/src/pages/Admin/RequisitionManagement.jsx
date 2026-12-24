import { useState, useEffect, useCallback, useRef } from 'react';
import {
    RefreshCw,
    Plus,
    X,
    FileText,
    Clock,
    ShieldCheck,
    CheckCircle2,
    Search,
    Trash2,
    Check,
    XCircle,
    AlertCircle,
    Building2,
    User,
    Package,
    ClipboardList
} from 'lucide-react';
import AdminSidebar from '../../components/AdminSidebar.jsx';
import API_BASE_URL from '../../api.js';

// PRODUCT REQUISITION MANAGEMENT - Search: PRODUCT REQUISITION MANAGEMENT

// SCROLL REVEAL HOOK
const useInView = (options = { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }) => {
    const ref = useRef(null);
    const [isInView, setIsInView] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsInView(true);
                observer.unobserve(element);
            }
        }, options);

        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return [ref, isInView];
};

// SCROLL REVEAL WRAPPER
const ScrollReveal = ({ children, delay = 0, className = '', direction = 'up' }) => {
    const [ref, isInView] = useInView();

    const directionClasses = {
        up: 'translate-y-6',
        down: '-translate-y-6',
        left: 'translate-x-6',
        right: '-translate-x-6',
        zoom: 'scale-95'
    };

    return (
        <div
            ref={ref}
            className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isInView
                    ? 'opacity-100 translate-y-0 translate-x-0 scale-100'
                    : `opacity-0 ${directionClasses[direction] || 'translate-y-6'}`
            } ${className}`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            {children}
        </div>
    );
};

// SMOOTH ANIMATED NUMBER COUNTER
const AnimatedNumber = ({ value, trigger = true }) => {
    const target = Number(value) || 0;
    const [display, setDisplay] = useState(0);

    useEffect(() => {
        if (!trigger) return;
        if (target === 0) {
            setDisplay(0);
            return;
        }
        const duration = 800;
        const startTime = performance.now();

        const animate = (now) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 4);
            setDisplay(Math.round(target * eased));
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        const frameId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frameId);
    }, [target, trigger]);

    return <>{display.toLocaleString()}</>;
};

// DARK BENTO STAT CARD
const StatCard = ({ title, value, subtitle, icon: Icon, valueColor, accent, iconBg, iconColor, delay = 0 }) => {
    const [ref, isInView] = useInView({ threshold: 0.1 });

    return (
        <div
            ref={ref}
            className={`group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d] ${
                isInView
                    ? 'opacity-100 translate-y-0 scale-100'
                    : 'opacity-0 translate-y-6 scale-[0.97]'
            }`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            <div className={`absolute left-0 top-0 h-1 w-full ${accent || 'bg-amber-400'} opacity-80`} />

            <div className="relative z-10 flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-400">
                        {title}
                    </p>

                    <h2 className={`mt-2.5 text-3xl font-extrabold ${valueColor}`}>
                        <AnimatedNumber value={value} trigger={isInView} />
                    </h2>

                    <p className="mt-1.5 text-xs text-slate-500">
                        {subtitle}
                    </p>
                </div>

                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconBg} ${iconColor} transition-all duration-300 group-hover:scale-110 group-hover:rotate-6`}>
                    <Icon className="h-5 w-5" strokeWidth={2} />
                </div>
            </div>
        </div>
    );
};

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

    // STATUS BADGE (DARK THEME)
    const getStatusStyle = (status) => {
        const styles = {
            'Pending Department Approval':
                'border border-amber-400/25 bg-amber-500/15 text-amber-300',

            'Pending Admin Approval':
                'border border-blue-400/25 bg-blue-500/15 text-blue-300',

            'Approved':
                'border border-emerald-400/25 bg-emerald-500/15 text-emerald-300',

            'Rejected':
                'border border-rose-400/25 bg-rose-500/15 text-rose-300',

            'Partially Issued':
                'border border-violet-400/25 bg-violet-500/15 text-violet-300',

            'Completed':
                'border border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
        };

        return styles[status] || 'border border-white/10 bg-white/10 text-slate-300';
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
        <div className="min-h-screen bg-[#141a2b] text-white">
            <AdminSidebar />

            <main className="min-h-screen p-4 pt-20 sm:p-6 lg:ml-64 lg:p-8 lg:pt-8">
                <div className="mx-auto max-w-[1600px]">

                    {/* PAGE HEADER */}
                    <ScrollReveal className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <div className="mb-2 flex items-center gap-2">
                                <span className="relative flex h-2.5 w-2.5">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400"></span>
                                </span>
                                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                                    UMC IT PORTAL
                                </p>
                            </div>

                            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                                Product Requisition
                            </h1>

                            <p className="mt-2 text-sm text-slate-400">
                                Manage product requisitions and approval workflow
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={loadData}
                                className="group inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-[#212b42] px-4 py-3 text-sm font-bold text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400 hover:bg-amber-400 hover:text-slate-950 active:scale-95"
                            >
                                <RefreshCw className={`h-4 w-4 transition-transform duration-500 group-hover:rotate-180 ${loading ? 'animate-spin' : ''}`} strokeWidth={2} />
                                Refresh
                            </button>

                            {canSubmit && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setError('');
                                        setSuccess('');
                                        setShowForm(!showForm);
                                    }}
                                    className="group inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95"
                                >
                                    {showForm ? (
                                        <>
                                            <X className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />
                                            Close Form
                                        </>
                                    ) : (
                                        <>
                                            <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />
                                            New Requisition
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </ScrollReveal>

                    {/* ALERT MESSAGES */}
                    {error && (
                        <div className="req-fade-in mb-5 flex items-center justify-between rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            <span className="flex items-center gap-2.5">
                                <AlertCircle className="h-5 w-5 shrink-0" />
                                {error}
                            </span>

                            <button
                                type="button"
                                onClick={() => setError('')}
                                className="rounded-lg p-1 transition-colors hover:bg-rose-500/20"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="req-fade-in mb-5 flex items-center justify-between rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                            <span className="flex items-center gap-2.5">
                                <CheckCircle2 className="h-5 w-5 shrink-0" />
                                {success}
                            </span>

                            <button
                                type="button"
                                onClick={() => setSuccess('')}
                                className="rounded-lg p-1 transition-colors hover:bg-emerald-500/20"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}

                    {/* STATISTICS */}
                    <div className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                        <StatCard
                            title="Total Requisitions"
                            value={totalRequisitions}
                            subtitle="All accessible requisitions"
                            icon={FileText}
                            valueColor="text-white"
                            accent="bg-slate-400"
                            iconBg="bg-slate-500/20"
                            iconColor="text-slate-300"
                            delay={0}
                        />

                        <StatCard
                            title="Pending Department"
                            value={pendingDepartment}
                            subtitle="Awaiting department approval"
                            icon={Clock}
                            valueColor="text-amber-400"
                            accent="bg-amber-400"
                            iconBg="bg-amber-500/20"
                            iconColor="text-amber-300"
                            delay={80}
                        />

                        <StatCard
                            title="Pending Admin"
                            value={pendingAdmin}
                            subtitle="Awaiting final approval"
                            icon={ShieldCheck}
                            valueColor="text-blue-400"
                            accent="bg-blue-400"
                            iconBg="bg-blue-500/20"
                            iconColor="text-blue-300"
                            delay={160}
                        />

                        <StatCard
                            title="Approved"
                            value={approvedRequisitions}
                            subtitle="Final approved requisitions"
                            icon={CheckCircle2}
                            valueColor="text-emerald-400"
                            accent="bg-emerald-400"
                            iconBg="bg-emerald-500/20"
                            iconColor="text-emerald-300"
                            delay={240}
                        />

                    </div>

                    {/* CREATE REQUISITION FORM */}
                    {showForm && canSubmit && (
                        <div className="req-fade-in mb-7 overflow-hidden rounded-3xl border border-white/10 bg-[#212b42] shadow-xl">

                            <div className="flex items-center justify-between border-b border-white/5 bg-[#1a2236] px-5 py-5 sm:px-7">
                                <div className="group flex items-center gap-3.5">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                        <FileText className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-white">
                                            Create New Requisition
                                        </h2>

                                        <p className="mt-1 text-xs text-slate-400">
                                            Submit a new product request
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="rounded-xl p-2 text-slate-300 transition-all duration-300 hover:rotate-90 hover:bg-white/10 hover:text-white"
                                >
                                    <X className="h-5 w-5" />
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
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Select Department *
                                            </label>

                                            <select
                                                value={departmentId}
                                                onChange={(event) =>
                                                    setDepartmentId(event.target.value)
                                                }
                                                required
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400"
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
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Department
                                            </label>

                                            <div className="rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm font-semibold text-slate-200">
                                                {typeof user?.department === 'object'
                                                    ? user.department?.name || 'Assigned Department'
                                                    : 'Your Assigned Department'}
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Priority *
                                        </label>

                                        <select
                                            value={priority}
                                            onChange={(event) =>
                                                setPriority(event.target.value)
                                            }
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400"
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
                                    <label className="mb-2 block text-sm font-semibold text-slate-300">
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
                                        className="w-full resize-y rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                    />
                                </div>

                                {/* PRODUCT ITEMS */}
                                <div>
                                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h3 className="font-bold text-white">
                                                Requested Products
                                            </h3>

                                            <p className="mt-1 text-xs text-slate-400">
                                                Add products and required quantities
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={addItem}
                                            className="group inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/15 px-4 py-2 text-xs font-bold text-amber-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-400 hover:text-slate-950 active:scale-95"
                                        >
                                            <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />
                                            Add Product
                                        </button>
                                    </div>

                                    <div className="space-y-4">
                                        {items.map((item, index) => (
                                            <div
                                                key={index}
                                                className="req-fade-in rounded-2xl border border-white/5 bg-[#141a2b] p-4"
                                            >
                                                <div className="mb-4 flex items-center justify-between">
                                                    <h4 className="text-sm font-bold text-amber-400">
                                                        Product #{index + 1}
                                                    </h4>

                                                    {items.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeItem(index)}
                                                            className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-400 transition-colors hover:text-rose-300"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                            Remove
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                                                    <div>
                                                        <label className="mb-2 block text-xs font-semibold text-slate-400">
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
                                                            className="w-full rounded-xl border border-white/10 bg-[#212b42] px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-xs font-semibold text-slate-400">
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
                                                            className="w-full rounded-xl border border-white/10 bg-[#212b42] px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-xs font-semibold text-slate-400">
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
                                                            className="w-full rounded-xl border border-white/10 bg-[#212b42] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-xs font-semibold text-slate-400">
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
                                                            className="w-full rounded-xl border border-white/10 bg-[#212b42] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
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
                                                        <label className="mb-2 block text-xs font-semibold text-slate-400">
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
                                                            className="w-full rounded-xl border border-white/10 bg-[#212b42] px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400"
                                                        />
                                                    </div>

                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* FORM ACTIONS */}
                                <div className="flex flex-wrap justify-end gap-3 border-t border-white/5 pt-5">

                                    <button
                                        type="button"
                                        onClick={() => {
                                            resetForm();
                                            setShowForm(false);
                                        }}
                                        className="rounded-2xl border border-white/10 bg-[#141a2b] px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white active:scale-95"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="group inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <Check className="h-4 w-4 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" strokeWidth={2.5} />
                                        {submitting
                                            ? 'Submitting...'
                                            : 'Submit Requisition'}
                                    </button>

                                </div>

                            </form>
                        </div>
                    )}

                    {/* REQUISITION HISTORY */}
                    <ScrollReveal delay={120} className="overflow-hidden rounded-3xl border border-white/5 bg-[#212b42]">

                        <div className="border-b border-white/5 px-5 py-5 sm:px-7">
                            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                <div className="group flex items-center gap-3.5">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                        <ClipboardList className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-white">
                                            Requisition History
                                        </h2>

                                        <p className="mt-1 text-xs text-slate-400">
                                            View and manage submitted requisitions
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-3 sm:flex-row">

                                    <div className="group relative">
                                        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-transform duration-300 group-focus-within:scale-110 group-focus-within:rotate-6 group-focus-within:text-amber-400" />
                                        <input
                                            type="search"
                                            value={search}
                                            onChange={(event) =>
                                                setSearch(event.target.value)
                                            }
                                            placeholder="Search requisition..."
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400"
                                        />
                                    </div>

                                    <select
                                        value={statusFilter}
                                        onChange={(event) =>
                                            setStatusFilter(event.target.value)
                                        }
                                        className="rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-2.5 text-sm text-white outline-none focus:border-amber-400"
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
                                <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-amber-400" />

                                <p className="animate-pulse text-sm text-slate-400">
                                    Loading requisitions...
                                </p>
                            </div>
                        ) : filteredRequisitions.length === 0 ? (
                            <div className="group req-fade-in px-5 py-16 text-center">
                                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#141a2b] text-slate-500 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <FileText className="h-10 w-10" />
                                </div>

                                <h3 className="font-bold text-slate-200">
                                    No Requisitions Found
                                </h3>

                                <p className="mt-2 text-sm text-slate-500">
                                    No requisition records match your search.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-white/5">

                                {filteredRequisitions.map((requisition, index) => {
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
                                            className="req-fade-in p-5 transition-colors hover:bg-white/[0.03] sm:p-7"
                                            style={{ animationDelay: `${Math.min(index * 45, 350)}ms` }}
                                        >

                                            {/* REQUISITION HEADER */}
                                            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">

                                                <div>
                                                    <div className="flex flex-wrap items-center gap-3">
                                                        <h3 className="font-mono text-base font-bold text-amber-400">
                                                            {requisition.requisitionNumber}
                                                        </h3>

                                                        <span
                                                            className={`rounded-full px-3 py-1 text-[10px] font-bold ${getStatusStyle(requisition.status)}`}
                                                        >
                                                            {requisition.status}
                                                        </span>
                                                    </div>

                                                    <p className="mt-2 text-xs text-slate-400">
                                                        Submitted on {formatDate(requisition.createdAt)}
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap gap-2">
                                                    <span className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                                                        requisition.priority === 'Urgent'
                                                            ? 'border-rose-400/25 bg-rose-500/15 text-rose-300'
                                                            : requisition.priority === 'High'
                                                                ? 'border-amber-400/25 bg-amber-500/15 text-amber-300'
                                                                : 'border-white/10 bg-[#141a2b] text-slate-300'
                                                    }`}>
                                                        {requisition.priority} Priority
                                                    </span>
                                                </div>

                                            </div>

                                            {/* REQUESTER DETAILS */}
                                            <div className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-white/5 bg-[#141a2b] p-4 sm:grid-cols-3">

                                                <div className="group flex items-start gap-3">
                                                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#212b42] text-blue-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                                        <User className="h-5 w-5" />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                                            Requested By
                                                        </p>

                                                        <p className="mt-0.5 text-sm font-semibold text-white">
                                                            {requisition.requester?.name || 'N/A'}
                                                        </p>

                                                        <p className="text-xs text-slate-400">
                                                            {requisition.requester?.email || ''}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="group flex items-start gap-3">
                                                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#212b42] text-violet-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                                        <Building2 className="h-5 w-5" />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                                            Department
                                                        </p>

                                                        <p className="mt-0.5 text-sm font-semibold text-white">
                                                            {requisition.department?.name || 'N/A'}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="group flex items-start gap-3">
                                                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#212b42] text-emerald-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                                        <Package className="h-5 w-5" />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                                            Total Products
                                                        </p>

                                                        <p className="mt-0.5 text-sm font-semibold text-white">
                                                            {requisition.items?.length || 0} Product(s)
                                                        </p>
                                                    </div>
                                                </div>

                                            </div>

                                            {/* PURPOSE */}
                                            <div className="mt-5">
                                                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                                                    Purpose
                                                </p>

                                                <p className="text-sm leading-6 text-slate-300">
                                                    {requisition.purpose}
                                                </p>
                                            </div>

                                            {/* PRODUCT TABLE */}
                                            <div className="mt-5 overflow-x-auto rounded-2xl border border-white/5">
                                                <table className="w-full min-w-[600px] text-left text-sm">

                                                    <thead className="bg-[#1a2236] text-slate-300">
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

                                                    <tbody className="divide-y divide-white/5 bg-[#141a2b]/60">
                                                        {requisition.items?.map((item) => (
                                                            <tr key={item._id} className="transition-colors hover:bg-white/5">
                                                                <td className="px-4 py-3 font-semibold text-white">
                                                                    {item.productName}
                                                                </td>

                                                                <td className="px-4 py-3 text-slate-400">
                                                                    {item.productCode || '—'}
                                                                </td>

                                                                <td className="px-4 py-3 text-slate-400">
                                                                    {item.description || '—'}
                                                                </td>

                                                                <td className="px-4 py-3 text-center font-bold text-amber-400">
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
                                                <div className="mt-5 rounded-2xl border border-white/5 bg-[#141a2b] p-4">

                                                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                                                        Approval History
                                                    </h4>

                                                    <div className="space-y-3">
                                                        {requisition.approvalHistory?.map((approval) => (
                                                            <div
                                                                key={approval._id}
                                                                className="flex flex-col justify-between gap-2 border-l-2 border-amber-400 pl-3 sm:flex-row sm:items-center"
                                                            >
                                                                <div>
                                                                    <p className="text-sm font-semibold text-white">
                                                                        {approval.stage === 'department'
                                                                            ? 'Department Approval'
                                                                            : 'Admin Final Approval'}
                                                                    </p>

                                                                    <p className="text-xs text-slate-400">
                                                                        By: {approval.approvedBy?.name || 'N/A'}
                                                                    </p>

                                                                    {approval.comments && (
                                                                        <p className="mt-1 text-xs text-slate-300">
                                                                            Comments: {approval.comments}
                                                                        </p>
                                                                    )}
                                                                </div>

                                                                <div className="flex items-center gap-2">
                                                                    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                                                                        approval.action === 'approved'
                                                                            ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                                                                            : 'border-rose-400/25 bg-rose-500/15 text-rose-300'
                                                                    }`}>
                                                                        {approval.action}
                                                                    </span>

                                                                    <span className="text-xs text-slate-500">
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
                                                <div className="mt-4 rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4">
                                                    <p className="text-xs font-bold uppercase text-rose-300">
                                                        Rejection Reason
                                                    </p>

                                                    <p className="mt-1 text-sm text-rose-200">
                                                        {requisition.rejectionReason}
                                                    </p>
                                                </div>
                                            )}

                                            {/* APPROVAL ACTIONS */}
                                            {(canDepartmentApprove || canAdminApprove) && (
                                                <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-white/5 pt-5">

                                                    {canDepartmentApprove && (
                                                        <>
                                                            <span className="mr-auto self-center text-xs font-semibold text-amber-400">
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
                                                                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/15 px-5 py-2.5 text-sm font-bold text-rose-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-500/25 active:scale-95"
                                                            >
                                                                <XCircle className="h-4 w-4" />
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
                                                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500 active:scale-95"
                                                            >
                                                                <Check className="h-4 w-4" strokeWidth={2.5} />
                                                                Approve & Forward
                                                            </button>
                                                        </>
                                                    )}

                                                    {canAdminApprove && (
                                                        <>
                                                            <span className="mr-auto self-center text-xs font-semibold text-blue-400">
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
                                                                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/15 px-5 py-2.5 text-sm font-bold text-rose-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-500/25 active:scale-95"
                                                            >
                                                                <XCircle className="h-4 w-4" />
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
                                                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500 active:scale-95"
                                                            >
                                                                <Check className="h-4 w-4" strokeWidth={2.5} />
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
                            <div className="border-t border-white/5 bg-[#1a2236]/60 px-5 py-4">
                                <p className="text-xs text-slate-400">
                                    Showing {filteredRequisitions.length} of {requisitions.length} requisitions
                                </p>
                            </div>
                        )}

                    </ScrollReveal>
                </div>
            </main>

            {/* ANIMATIONS */}
            <style>{`
                @keyframes reqFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(12px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                .req-fade-in {
                    animation: reqFadeIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
                }
            `}</style>
        </div>
    );
};

export default RequisitionManagement;