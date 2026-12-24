import { useState, useEffect, useMemo, useRef } from 'react';
import {
    Users,
    ShieldCheck,
    UserCheck,
    UserX,
    UserPlus,
    Download,
    RefreshCw,
    Search,
    X,
    Phone,
    PencilLine,
    Trash2,
    CheckCircle2,
    AlertTriangle,
    Loader2,
    ChevronLeft,
    ChevronRight,
    Plus,
    UserCog
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import AdminSidebar from '../../components/AdminSidebar.jsx';

import API_BASE_URL from '../../api.js';

const USERS_API_URL = `${API_BASE_URL}/users`;

// SCROLL REVEAL HOOK
const useInView = (options = { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }) => {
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
        const duration = 750;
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

const UserManagement = () => {
    const { user } = useAuth();
    const loggedInUserId = user?._id;

    const [userStats, setUserStats] = useState({
        totalUsers: 0,
        totalAdmins: 0,
        normalUsers: 0
    });

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [whatsappNumber, setWhatsappNumber] = useState('');
    const [role, setRole] = useState('user');
    const [departmentId, setDepartmentId] = useState('');
    const [departments, setDepartments] = useState([]);
    const [departmentsLoading, setDepartmentsLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const [users, setUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [usersError, setUsersError] = useState('');

    const [editingUser, setEditingUser] = useState(null);
    const [editForm, setEditForm] = useState({
        name: '',
        email: '',
        whatsappNumber: '',
        role: 'user',
        departmentId: ''
    });
    const [editLoading, setEditLoading] = useState(false);
    const [editError, setEditError] = useState('');

    const [deletingUser, setDeletingUser] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [sortOrder, setSortOrder] = useState('newest');
    const [currentPage, setCurrentPage] = useState(1);
    const usersPerPage = 8;

    // Get Authentication Token
    const getToken = () => {
        const token = localStorage.getItem('pos-token');

        if (!token) {
            throw new Error('Please login again.');
        }

        return token;
    };

    // WhatsApp Link Helper
    const getWhatsAppLink = (number) => {
        const digits = String(number || '').replace(/\D/g, '');

        if (!digits) return '';

        const internationalNumber = digits.startsWith('0')
            ? `88${digits}`
            : digits;

        return `https://wa.me/${internationalNumber}`;
    };

    // Load User Statistics
    const fetchUserStats = async () => {
        try {
            const token = getToken();

            const response = await fetch(`${USERS_API_URL}/stats`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load user statistics');
            }

            setUserStats(data);
        } catch (err) {
            console.error('User statistics error:', err.message);
        }
    };

    // Load Departments for Department Head
    const fetchDepartments = async () => {
        setDepartmentsLoading(true);

        try {
            const token = getToken();

            const response = await fetch(`${API_BASE_URL}/departments`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load departments');
            }

            const departmentList = Array.isArray(data)
                ? data
                : Array.isArray(data.departments)
                    ? data.departments
                    : Array.isArray(data.data)
                        ? data.data
                        : [];

            setDepartments(departmentList);
        } catch (err) {
            console.error('Department loading error:', err.message);
        } finally {
            setDepartmentsLoading(false);
        }
    };

    // Load All Users
    const fetchAllUsers = async () => {
        setUsersLoading(true);
        setUsersError('');

        try {
            const token = getToken();

            const response = await fetch(USERS_API_URL, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load users');
            }

            setUsers(data.users || []);
        } catch (err) {
            setUsersError(err.message);
        } finally {
            setUsersLoading(false);
        }
    };

    // Initial Data Load
    useEffect(() => {
        fetchUserStats();
        fetchAllUsers();
        fetchDepartments();
    }, []);

    // Create New User
    const handleCreateUser = async (e) => {
        e.preventDefault();

        setMessage('');
        setError('');
        setLoading(true);

        try {
            const token = getToken();

            const response = await fetch(USERS_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    whatsappNumber,
                    role,
                    department: role === 'department_head' ? departmentId : ''
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to create user');
            }

            setMessage('User created successfully!');

            setName('');
            setEmail('');
            setPassword('');
            setWhatsappNumber('');
            setRole('user');
            setDepartmentId('');

            await fetchUserStats();
            await fetchAllUsers();

            setCurrentPage(1);

            setTimeout(() => {
                setMessage('');
            }, 3000);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Open Edit User Modal
    const handleOpenEdit = (selectedUser) => {
        setEditingUser(selectedUser);

        setEditForm({
            name: selectedUser.name || '',
            email: selectedUser.email || '',
            whatsappNumber: selectedUser.whatsappNumber || '',
            role: selectedUser.role || 'user',
            departmentId:
                selectedUser.department?._id ||
                selectedUser.department ||
                ''
        });

        setEditError('');
    };

    // Update Edit Form
    const handleEditChange = (e) => {
        const { name, value } = e.target;

        setEditForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Update User
    const handleUpdateUser = async (e) => {
        e.preventDefault();

        if (!editingUser) return;

        setEditError('');
        setEditLoading(true);

        try {
            const token = getToken();

            const response = await fetch(`${USERS_API_URL}/${editingUser._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...editForm,
                    department: editForm.role === 'department_head'
                        ? editForm.departmentId
                        : ''
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to update user');
            }

            setEditingUser(null);

            await fetchUserStats();
            await fetchAllUsers();
        } catch (err) {
            setEditError(err.message);
        } finally {
            setEditLoading(false);
        }
    };

    // Open Delete Confirmation
    const handleOpenDelete = (selectedUser) => {
        setDeletingUser(selectedUser);
        setDeleteError('');
    };

    // Delete User
    const handleDeleteUser = async () => {
        if (!deletingUser) return;

        setDeleteError('');
        setDeleteLoading(true);

        try {
            const token = getToken();

            const response = await fetch(`${USERS_API_URL}/${deletingUser._id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to delete user');
            }

            setDeletingUser(null);
            setCurrentPage(1);

            await fetchUserStats();
            await fetchAllUsers();
        } catch (err) {
            setDeleteError(err.message);
        } finally {
            setDeleteLoading(false);
        }
    };

    // User Search and Filtering
    const filteredUsers = useMemo(() => {
        const search = searchTerm.toLowerCase().trim();

        let result = users.filter((item) => {
            const matchesSearch =
                item.name?.toLowerCase().includes(search) ||
                item.email?.toLowerCase().includes(search) ||
                item.whatsappNumber?.toLowerCase().includes(search);

            const matchesRole =
                roleFilter === 'all' || item.role === roleFilter;

            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'active'
                    ? item.isActive !== false
                    : item.isActive === false);

            return matchesSearch && matchesRole && matchesStatus;
        });

        result = [...result].sort((a, b) => {
            const dateA = new Date(a.createdAt || 0).getTime();
            const dateB = new Date(b.createdAt || 0).getTime();

            if (sortOrder === 'newest') return dateB - dateA;
            if (sortOrder === 'oldest') return dateA - dateB;

            if (sortOrder === 'name') {
                return (a.name || '').localeCompare(b.name || '');
            }

            return 0;
        });

        return result;
    }, [users, searchTerm, roleFilter, statusFilter, sortOrder]);

    // Pagination
    const totalPages = Math.max(
        1,
        Math.ceil(filteredUsers.length / usersPerPage)
    );

    const paginatedUsers = filteredUsers.slice(
        (currentPage - 1) * usersPerPage,
        currentPage * usersPerPage
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, roleFilter, statusFilter, sortOrder]);

    // User Status Statistics
    const activeUsers = users.filter(
        (item) => item.isActive !== false
    ).length;

    const inactiveUsers = users.filter(
        (item) => item.isActive === false
    ).length;

    // Export Users as CSV
    const handleExportUsers = () => {
        if (filteredUsers.length === 0) {
            alert('No users available to export.');
            return;
        }

        const headers = [
            'Name',
            'Email',
            'WhatsApp Number',
            'Role',
            'Status',
            'Created Date'
        ];

        const rows = filteredUsers.map((item) => [
            item.name || '',
            item.email || '',
            item.whatsappNumber || '',
            item.role || '',
            item.isActive === false ? 'Inactive' : 'Active',
            item.createdAt
                ? new Date(item.createdAt).toLocaleDateString()
                : ''
        ]);

        const csvContent = [
            headers,
            ...rows
        ].map((row) =>
            row.map((value) =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(',')
        ).join('\n');

        const blob = new Blob(
            ['\uFEFF' + csvContent],
            { type: 'text/csv;charset=utf-8;' }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = 'UMC-Users.csv';
        link.click();

        URL.revokeObjectURL(url);
    };

    // Reusable Stat Card (DARK THEME)
    const StatCard = ({ title, value, Icon, color, description, accentBar, delay = 0 }) => (
        <ScrollReveal
            delay={delay}
            className="group bg-[#212b42] p-5 sm:p-6 rounded-3xl border border-white/5 hover:border-white/15 hover:bg-[#26324d] hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
        >
            <div className={`absolute left-0 top-0 h-1 w-full opacity-80 ${accentBar}`} />

            <div className="relative flex justify-between items-start">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${color}`}>
                    <Icon className="h-6 w-6" strokeWidth={2} />
                </div>

                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-[#141a2b] border border-white/5 px-3 py-1.5 rounded-full">
                    Overview
                </span>
            </div>

            <h2 className="relative text-3xl font-extrabold text-white mt-5">
                <AnimatedNumber value={value} />
            </h2>

            <p className="relative text-sm font-bold text-slate-200 mt-1">
                {title}
            </p>

            <p className="relative text-xs text-slate-500 mt-1.5">
                {description}
            </p>
        </ScrollReveal>
    );

    const inputClass = "w-full px-4 py-3 rounded-2xl border border-white/10 bg-[#141a2b] text-white placeholder:text-slate-500 focus:border-amber-400 outline-none transition-all duration-200 text-sm";
    const selectClass = "w-full px-4 py-3 rounded-2xl border border-white/10 bg-[#141a2b] text-white focus:border-amber-400 outline-none text-sm transition-all duration-200";

    return (
        <div className="min-h-screen bg-[#141a2b] text-white flex">
            <AdminSidebar />

            <main className="flex-1 lg:ml-64 min-w-0">
                {/* Header */}
                <header className="bg-[#1a2236]/95 border-b border-white/5 px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between sticky top-0 z-20 backdrop-blur">
                    <div className="group flex items-center gap-3.5 min-w-0">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                            <UserCog className="h-6 w-6" strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] sm:text-xs text-amber-400 font-bold tracking-[0.16em]">
                                UNITED MEDICAL COLLEGE / ADMIN
                            </p>

                            <h2 className="text-lg sm:text-xl font-extrabold text-white mt-0.5 truncate">
                                User Management
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block text-right">
                            <p className="text-sm font-semibold text-white">
                                {user?.name || 'Administrator'}
                            </p>

                            <p className="text-xs text-slate-400">
                                System Admin
                            </p>
                        </div>

                        <div className="w-10 h-10 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-bold uppercase shadow-lg shadow-amber-400/20">
                            {user?.name?.charAt(0) || 'A'}
                        </div>
                    </div>
                </header>

                <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
                    {/* Page Heading */}
                    <ScrollReveal className="mb-7">
                        <div className="inline-flex items-center gap-2 text-xs text-amber-400 font-bold mb-3 bg-amber-400/10 border border-amber-400/20 px-3 py-1.5 rounded-full">
                            <span className="w-2 h-2 rounded-full bg-amber-400" />
                            USER ADMINISTRATION
                        </div>

                        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                            User Management
                        </h1>

                        <p className="text-sm text-slate-400 mt-1.5">
                            Create, search and manage system users.
                        </p>
                    </ScrollReveal>

                    {/* Statistics */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-7">
                        <StatCard
                            delay={0}
                            title="Total Users"
                            value={userStats.totalUsers}
                            Icon={Users}
                            accentBar="bg-amber-400"
                            color="bg-amber-500/20 text-amber-300"
                            description="All registered users"
                        />

                        <StatCard
                            delay={60}
                            title="Administrators"
                            value={userStats.totalAdmins}
                            Icon={ShieldCheck}
                            accentBar="bg-blue-400"
                            color="bg-blue-500/20 text-blue-300"
                            description="Admin accounts"
                        />

                        <StatCard
                            delay={120}
                            title="Active Users"
                            value={activeUsers}
                            Icon={UserCheck}
                            accentBar="bg-emerald-400"
                            color="bg-emerald-500/20 text-emerald-300"
                            description="Active accounts"
                        />

                        <StatCard
                            delay={180}
                            title="Inactive Users"
                            value={inactiveUsers}
                            Icon={UserX}
                            accentBar="bg-rose-400"
                            color="bg-rose-500/20 text-rose-300"
                            description="Inactive accounts"
                        />
                    </div>

                    {/* Add New User Form */}
                    <ScrollReveal delay={100} className="bg-[#212b42] rounded-3xl border border-white/5 p-5 sm:p-6">
                        <div className="mb-6 group flex items-center gap-3.5">
                            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                <UserPlus className="h-6 w-6" strokeWidth={2.2} />
                            </div>

                            <div>
                                <h2 className="text-lg font-bold text-white">
                                    Add New User
                                </h2>

                                <p className="text-xs text-slate-400 mt-1">
                                    Only administrators can create accounts.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleCreateUser}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">Full Name</label>
                                    <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter full name" required className={inputClass} />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">Email Address</label>
                                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter email address" required className={inputClass} />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">Password</label>
                                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create password" minLength={6} required className={inputClass} />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">WhatsApp Number</label>
                                    <input type="tel" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="+8801XXXXXXXXX" className={inputClass} />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">User Role</label>
                                    <select value={role} onChange={(e) => setRole(e.target.value)} className={selectClass}>
                                        <option value="user">Normal User</option>
                                        <option value="admin">Administrator</option>
                                        <option value="department_head">Department Head</option>
                                        <option value="employee">Employee</option>
                                        <option value="customer">Customer</option>
                                    </select>
                                </div>

                                {role === 'department_head' && (
                                    <div className="user-fade-in">
                                        <label className="block text-sm font-semibold text-slate-300 mb-2">Select Department</label>
                                        <select
                                            value={departmentId}
                                            onChange={(e) => setDepartmentId(e.target.value)}
                                            required
                                            className={selectClass}
                                        >
                                            <option value="">Select Department</option>
                                            {departments.map((department) => (
                                                <option key={department._id} value={department._id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                        </select>
                                        {departmentsLoading && (
                                            <p className="text-xs text-slate-400 mt-2">Loading departments...</p>
                                        )}
                                        {!departmentsLoading && departments.length === 0 && (
                                            <p className="text-xs text-rose-400 mt-2">No departments found. Please add a department first.</p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {message && (
                                <div className="user-fade-in mt-5 flex items-center gap-2.5 p-4 rounded-2xl bg-emerald-500/10 text-emerald-300 text-sm border border-emerald-400/25">
                                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                                    {message}
                                </div>
                            )}

                            {error && (
                                <div className="user-fade-in mt-5 flex items-center gap-2.5 p-4 rounded-2xl bg-rose-500/10 text-rose-300 text-sm border border-rose-400/25">
                                    <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
                                    {error}
                                </div>
                            )}

                            <div className="mt-7 flex justify-end">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="group inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 px-7 py-3 rounded-2xl font-extrabold text-sm shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="h-5 w-5 animate-spin" />
                                            Creating...
                                        </>
                                    ) : (
                                        <>
                                            <Plus className="h-5 w-5 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />
                                            Create User
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </ScrollReveal>

                    {/* All Users */}
                    <ScrollReveal delay={140} className="mt-8 bg-[#212b42] rounded-3xl border border-white/5 overflow-hidden">
                        <div className="p-5 sm:p-6 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="h-6 w-1.5 rounded-full bg-amber-400" />
                                    <h2 className="text-lg font-bold text-white">All Users</h2>
                                </div>
                                <p className="text-xs text-slate-400 mt-1 ml-4">Search, filter and view registered users</p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={handleExportUsers}
                                    disabled={filteredUsers.length === 0}
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-40"
                                >
                                    <Download className="h-4 w-4" />
                                    Export CSV
                                </button>

                                <button
                                    onClick={() => { fetchUserStats(); fetchAllUsers(); }}
                                    disabled={usersLoading}
                                    className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-white/10 bg-[#141a2b] text-amber-400 hover:border-amber-400 hover:bg-amber-400/10 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
                                >
                                    <RefreshCw className={`h-4 w-4 transition-transform duration-500 ${usersLoading ? 'animate-spin' : 'group-hover:rotate-180'}`} />
                                    {usersLoading ? 'Loading...' : 'Refresh'}
                                </button>
                            </div>
                        </div>

                        {/* Search and Filters */}
                        <div className="p-5 sm:p-6 bg-[#1a2236] border-b border-white/5">
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 mb-2">Search Users</label>
                                    <div className="group relative">
                                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-all duration-300 group-focus-within:scale-110 group-focus-within:text-amber-400" />
                                        <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Name, email or WhatsApp..." className="w-full pl-10 pr-4 py-3 rounded-2xl border border-white/10 bg-[#141a2b] text-white placeholder:text-slate-500 focus:border-amber-400 outline-none text-sm transition-all" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-400 mb-2">Filter by Role</label>
                                    <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={selectClass}>
                                        <option value="all">All Roles</option>
                                        <option value="admin">Administrator</option>
                                        <option value="department_head">Department Head</option>
                                        <option value="user">Normal User</option>
                                        <option value="employee">Employee</option>
                                        <option value="customer">Customer</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-400 mb-2">Filter by Status</label>
                                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
                                        <option value="all">All Status</option>
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-400 mb-2">Sort Users</label>
                                    <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={selectClass}>
                                        <option value="newest">Newest First</option>
                                        <option value="oldest">Oldest First</option>
                                        <option value="name">Name A - Z</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4">
                                <p className="text-xs text-slate-400">
                                    Found <span className="font-bold text-amber-400">{filteredUsers.length}</span> matching users out of <span className="font-bold text-white">{users.length}</span>
                                </p>

                                <button onClick={() => { setSearchTerm(''); setRoleFilter('all'); setStatusFilter('all'); setSortOrder('newest'); }} className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300 text-left transition">
                                    <X className="h-3.5 w-3.5" />
                                    Clear All Filters
                                </button>
                            </div>
                        </div>

                        {usersError && (
                            <div className="m-5 p-4 rounded-2xl bg-rose-500/10 text-rose-300 text-sm border border-rose-400/25">
                                <p className="font-semibold flex items-center gap-2">
                                    <AlertTriangle className="h-4 w-4" />
                                    Unable to load users
                                </p>
                                <p className="mt-1">{usersError}</p>
                                <button onClick={fetchAllUsers} className="mt-3 font-semibold underline">Try Again</button>
                            </div>
                        )}

                        {usersLoading ? (
                            <div className="p-10">
                                <div className="flex justify-center mb-4">
                                    <Loader2 className="w-10 h-10 text-amber-400 animate-spin" />
                                </div>

                                <p className="text-center text-slate-400 text-sm animate-pulse">Loading users...</p>

                                <div className="mt-6 space-y-3 max-w-xl mx-auto">
                                    {[1, 2, 3].map((item) => (
                                        <div key={item} className="h-12 rounded-xl bg-white/5 animate-pulse" />
                                    ))}
                                </div>
                            </div>
                        ) : users.length === 0 ? (
                            <div className="group p-12 text-center">
                                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#141a2b] text-slate-500 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <Users className="h-9 w-9" />
                                </div>
                                <h3 className="font-bold text-slate-200">No Users Found</h3>
                                <p className="text-sm text-slate-500 mt-2">Create your first user to get started.</p>
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="group p-12 text-center">
                                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#141a2b] text-slate-500 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <Search className="h-9 w-9" />
                                </div>
                                <h3 className="font-bold text-slate-200">No Matching Users</h3>
                                <p className="text-sm text-slate-500 mt-2">Try changing your search or filters.</p>

                                <button onClick={() => { setSearchTerm(''); setRoleFilter('all'); setStatusFilter('all'); }} className="mt-4 px-5 py-2.5 border border-amber-400/25 bg-amber-500/10 text-amber-300 rounded-xl text-sm font-bold hover:bg-amber-500/20 transition active:scale-95">
                                    Clear Filters
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left min-w-[1200px]">
                                        <thead className="bg-[#1a2236] border-b border-white/5">
                                            <tr>
                                                {['#', 'User', 'Email', 'WhatsApp Number', 'Role', 'Status', 'Created Date', 'Actions'].map((heading) => (
                                                    <th key={heading} className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">{heading}</th>
                                                ))}
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-white/5">
                                            {paginatedUsers.map((rowUser, index) => {
                                                const isLoggedInAdmin = String(rowUser._id) === String(loggedInUserId);
                                                const whatsappLink = getWhatsAppLink(rowUser.whatsappNumber);

                                                return (
                                                    <tr key={rowUser._id} className="hover:bg-white/5 transition-colors">
                                                        <td className="px-6 py-4 text-sm text-slate-500 font-medium">{(currentPage - 1) * usersPerPage + index + 1}</td>

                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold uppercase shrink-0">
                                                                    {rowUser.name?.charAt(0) || 'U'}
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-bold text-white">{rowUser.name}</p>
                                                                    <p className="text-xs text-slate-500">User Account</p>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        <td className="px-6 py-4 text-sm text-slate-300">{rowUser.email}</td>

                                                        <td className="px-6 py-4 text-sm">
                                                            {whatsappLink ? (
                                                                <a href={whatsappLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 font-semibold">
                                                                    <Phone className="h-4 w-4" />
                                                                    {rowUser.whatsappNumber}
                                                                </a>
                                                            ) : (
                                                                <span className="text-slate-500">N/A</span>
                                                            )}
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                                                                rowUser.role === 'admin'
                                                                    ? 'border border-amber-400/25 bg-amber-500/15 text-amber-300'
                                                                    : rowUser.role === 'department_head'
                                                                        ? 'border border-blue-400/25 bg-blue-500/15 text-blue-300'
                                                                        : rowUser.role === 'employee'
                                                                            ? 'border border-violet-400/25 bg-violet-500/15 text-violet-300'
                                                                            : rowUser.role === 'customer'
                                                                                ? 'border border-orange-400/25 bg-orange-500/15 text-orange-300'
                                                                                : 'border border-white/10 bg-white/10 text-slate-300'
                                                            }`}>
                                                                {rowUser.role === 'admin'
                                                                    ? 'Administrator'
                                                                    : rowUser.role === 'department_head'
                                                                        ? 'Department Head'
                                                                        : rowUser.role?.charAt(0).toUpperCase() + rowUser.role?.slice(1)}
                                                            </span>
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                                                                rowUser.isActive === false
                                                                    ? 'border border-rose-400/25 bg-rose-500/15 text-rose-300'
                                                                    : 'border border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                                                            }`}>
                                                                <span className={`w-1.5 h-1.5 rounded-full ${
                                                                    rowUser.isActive === false ? 'bg-rose-400' : 'bg-emerald-400'
                                                                }`} />
                                                                {rowUser.isActive === false ? 'Inactive' : 'Active'}
                                                            </span>
                                                        </td>

                                                        <td className="px-6 py-4 text-sm text-slate-400 whitespace-nowrap">
                                                            {rowUser.createdAt ? new Date(rowUser.createdAt).toLocaleDateString() : 'N/A'}
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-2">
                                                                <button onClick={() => handleOpenEdit(rowUser)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-400/25 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95">
                                                                    <PencilLine className="h-4 w-4" />
                                                                    Edit
                                                                </button>

                                                                <button onClick={() => handleOpenDelete(rowUser)} disabled={isLoggedInAdmin} title={isLoggedInAdmin ? 'You cannot delete your own account' : 'Delete user'} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-400/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed">
                                                                    <Trash2 className="h-4 w-4" />
                                                                    Delete
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Pagination */}
                                <div className="px-5 sm:px-6 py-4 border-t border-white/5 bg-[#1a2236]/60 flex flex-col sm:flex-row items-center justify-between gap-4">
                                    <p className="text-xs text-slate-400">
                                        Showing <span className="font-bold text-white">{filteredUsers.length === 0 ? 0 : (currentPage - 1) * usersPerPage + 1}</span> to <span className="font-bold text-white">{Math.min(currentPage * usersPerPage, filteredUsers.length)}</span> of <span className="font-bold text-white">{filteredUsers.length}</span> users
                                    </p>

                                    <div className="flex items-center gap-2">
                                        <button onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))} disabled={currentPage === 1} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/10 bg-[#141a2b] text-sm font-semibold text-slate-300 hover:bg-white/5 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition active:scale-95">
                                            <ChevronLeft className="h-4 w-4" />
                                            Previous
                                        </button>

                                        <span className="text-xs text-slate-400 px-2">Page <span className="font-bold text-white">{currentPage}</span> of <span className="font-bold text-white">{totalPages}</span></span>

                                        <button onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))} disabled={currentPage === totalPages} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/10 bg-[#141a2b] text-sm font-semibold text-slate-300 hover:bg-white/5 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition active:scale-95">
                                            Next
                                            <ChevronRight className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </ScrollReveal>
                </div>

                {/* Footer */}
                <footer className="px-5 sm:px-8 py-5 border-t border-white/5 bg-[#1a2236]/60 text-center">
                    <p className="text-xs text-slate-500">
                        © 2026 United Medical College | IT Asset Management System
                    </p>
                </footer>
            </main>

            {/* Edit User Modal */}
            {editingUser && (
                <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="user-fade-in bg-[#212b42] border border-white/10 text-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between bg-[#1a2236]">
                            <div>
                                <h2 className="text-xl font-extrabold text-white">Edit User</h2>
                                <p className="text-xs text-slate-400 mt-1">Update user account information</p>
                            </div>

                            <button onClick={() => setEditingUser(null)} disabled={editLoading} className="w-9 h-9 rounded-xl bg-white/5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300 flex items-center justify-center transition-all duration-200 hover:rotate-90">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUpdateUser} className="p-6">
                            <div className="space-y-5">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">Full Name</label>
                                    <input type="text" name="name" value={editForm.name} onChange={handleEditChange} required className={inputClass} />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">Email Address</label>
                                    <input type="email" name="email" value={editForm.email} onChange={handleEditChange} required className={inputClass} />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">WhatsApp Number</label>
                                    <input type="tel" name="whatsappNumber" value={editForm.whatsappNumber} onChange={handleEditChange} placeholder="+8801XXXXXXXXX" className={inputClass} />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-300 mb-2">User Role</label>
                                    <select name="role" value={editForm.role} onChange={handleEditChange} disabled={String(editingUser._id) === String(loggedInUserId)} className={selectClass + " disabled:opacity-60"}>
                                        <option value="user">Normal User</option>
                                        <option value="admin">Administrator</option>
                                        <option value="department_head">Department Head</option>
                                        <option value="employee">Employee</option>
                                        <option value="customer">Customer</option>
                                    </select>

                                    {editForm.role === 'department_head' && (
                                        <div className="mt-4">
                                            <label className="block text-sm font-semibold text-slate-300 mb-2">Select Department</label>
                                            <select
                                                name="departmentId"
                                                value={editForm.departmentId}
                                                onChange={handleEditChange}
                                                required
                                                className={selectClass}
                                            >
                                                <option value="">Select Department</option>
                                                {departments.map((department) => (
                                                    <option key={department._id} value={department._id}>
                                                        {department.name}
                                                    </option>
                                                ))}
                                            </select>
                                            {departmentsLoading && (
                                                <p className="text-xs text-slate-400 mt-2">Loading departments...</p>
                                            )}
                                        </div>
                                    )}

                                    {String(editingUser._id) === String(loggedInUserId) && (
                                        <p className="text-xs text-amber-400 mt-2">
                                            Your own administrator role cannot be changed here.
                                        </p>
                                    )}
                                </div>
                            </div>

                            {editError && (
                                <div className="mt-5 flex items-center gap-2 p-4 rounded-2xl bg-rose-500/10 text-rose-300 text-sm border border-rose-400/25">
                                    <AlertTriangle className="h-4 w-4 shrink-0" />
                                    {editError}
                                </div>
                            )}

                            <div className="flex justify-end gap-3 mt-7">
                                <button type="button" onClick={() => setEditingUser(null)} disabled={editLoading} className="px-5 py-3 rounded-2xl border border-white/10 bg-[#141a2b] text-slate-300 hover:bg-white/5 hover:text-white text-sm font-semibold transition active:scale-95">
                                    Cancel
                                </button>

                                <button type="submit" disabled={editLoading} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold disabled:opacity-50 transition shadow-lg shadow-amber-400/15 active:scale-95">
                                    {editLoading ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Updating...
                                        </>
                                    ) : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingUser && (
                <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="user-fade-in bg-[#212b42] border border-white/10 text-white w-full max-w-md rounded-3xl shadow-2xl p-6">
                        <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-4">
                            <Trash2 className="h-8 w-8" />
                        </div>

                        <h2 className="text-xl font-extrabold text-white text-center">Delete User?</h2>

                        <p className="text-sm text-slate-400 text-center mt-3 leading-6">
                            Are you sure you want to delete <span className="font-bold text-white">{deletingUser.name}</span>? This action cannot be undone.
                        </p>

                        <div className="mt-5 p-4 bg-[#141a2b] rounded-2xl border border-white/5">
                            <p className="text-sm font-semibold text-white">{deletingUser.name}</p>
                            <p className="text-xs text-slate-400 mt-1">{deletingUser.email}</p>

                            {deletingUser.whatsappNumber && (
                                <p className="text-xs text-emerald-400 mt-1">WhatsApp: {deletingUser.whatsappNumber}</p>
                            )}
                        </div>

                        {deleteError && (
                            <div className="mt-4 flex items-center gap-2 p-4 rounded-2xl bg-rose-500/10 text-rose-300 text-sm border border-rose-400/25">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                {deleteError}
                            </div>
                        )}

                        <div className="flex gap-3 mt-7">
                            <button onClick={() => setDeletingUser(null)} disabled={deleteLoading} className="flex-1 px-4 py-3 rounded-2xl border border-white/10 bg-[#141a2b] text-slate-300 hover:bg-white/5 hover:text-white text-sm font-semibold disabled:opacity-50 transition active:scale-95">
                                Cancel
                            </button>

                            <button onClick={handleDeleteUser} disabled={deleteLoading} className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold disabled:opacity-50 transition active:scale-95">
                                {deleteLoading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Deleting...
                                    </>
                                ) : 'Yes, Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ANIMATIONS */}
            <style>{`
                @keyframes userFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(12px) scale(0.99);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                .user-fade-in {
                    animation: userFadeIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
                }
            `}</style>
        </div>
    );
};

export default UserManagement;