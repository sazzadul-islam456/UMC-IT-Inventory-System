import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
    ArrowLeft,
    Building2,
    Plus,
    X,
    CheckCircle2,
    Search,
    Pencil,
    ClipboardList,
    AlertTriangle,
    Trash2,
    Check
} from 'lucide-react';

import AdminSidebar from '../../components/AdminSidebar.jsx';

import API_BASE_URL from '../../api.js';

// DEPARTMENT MANAGEMENT PAGE - Search: DEPARTMENT MANAGEMENT PAGE

const API_URL = `${API_BASE_URL}/departments`;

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
const StatCard = ({ title, value, subtitle, icon: Icon, iconBg, iconColor, accent, delay = 0 }) => {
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

                    <h2 className="mt-2.5 text-3xl font-extrabold text-white">
                        <AnimatedNumber value={value} trigger={isInView} />
                    </h2>

                    <p className="mt-1.5 text-xs text-slate-500">
                        {subtitle}
                    </p>
                </div>

                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${iconBg} ${iconColor} transition-all duration-300 group-hover:scale-110 group-hover:rotate-6`}>
                    <Icon className="h-5 w-5" />
                </div>
            </div>
        </div>
    );
};

const DepartmentManagement = () => {
    const navigate = useNavigate();

    // DEPARTMENT STATE - Search: DEPARTMENT STATE
    const [departments, setDepartments] = useState([]);
    const [editingId, setEditingId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);

    // DEPARTMENT FORM STATE - Search: DEPARTMENT FORM STATE
    const [formData, setFormData] = useState({
        name: '',
        description: ''
    });

    // DEPARTMENT API HEADERS - Search: DEPARTMENT API HEADERS
    const getHeaders = () => ({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('pos-token')}`
    });

    // LOAD DEPARTMENTS - Search: LOAD DEPARTMENTS
    const fetchDepartments = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await fetch(`${API_URL}?refresh=${Date.now()}`, {
                method: 'GET',
                headers: getHeaders(),
                cache: 'no-store'
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load departments');
            }

            setDepartments(data.departments || []);

        } catch (err) {
            setError(err.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    // DEPARTMENT INITIAL LOAD - Search: DEPARTMENT INITIAL LOAD
    useEffect(() => {
        fetchDepartments();
    }, []);

    // HANDLE DEPARTMENT INPUT - Search: HANDLE DEPARTMENT INPUT
    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // RESET DEPARTMENT FORM - Search: RESET DEPARTMENT FORM
    const resetForm = () => {
        setFormData({
            name: '',
            description: ''
        });

        setEditingId(null);
    };

    // ADD OR UPDATE DEPARTMENT - Search: ADD OR UPDATE DEPARTMENT
    const handleSaveDepartment = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            alert('Department name is required');
            return;
        }

        setSaving(true);

        try {
            const isEditing = Boolean(editingId);

            const response = await fetch(
                isEditing ? `${API_URL}/${editingId}` : API_URL,
                {
                    method: isEditing ? 'PUT' : 'POST',
                    headers: getHeaders(),
                    body: JSON.stringify({
                        name: formData.name.trim(),
                        description: formData.description.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to save department');
            }

            alert(isEditing
                ? 'Department updated successfully!'
                : 'Department created successfully!'
            );

            resetForm();
            setShowForm(false);

            await fetchDepartments();

        } catch (err) {
            alert(err.message);
        } finally {
            setSaving(false);
        }
    };

    // EDIT DEPARTMENT - Search: EDIT DEPARTMENT
    const handleEditDepartment = (department) => {
        setEditingId(department._id);

        setFormData({
            name: department.name || '',
            description: department.description || ''
        });

        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    };

    // DELETE DEPARTMENT - Search: DELETE DEPARTMENT
    const handleDeleteDepartment = async (id) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this department?'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to delete department');
            }

            alert('Department deleted successfully!');

            await fetchDepartments();

        } catch (err) {
            alert(err.message);
        }
    };

    // FILTER DEPARTMENTS - Search: FILTER DEPARTMENTS
    const filteredDepartments = departments.filter(department => {
        const searchText = search.toLowerCase();

        return (
            department.name?.toLowerCase().includes(searchText) ||
            department.description?.toLowerCase().includes(searchText)
        );
    });

    // DEPARTMENT STATISTICS - Search: DEPARTMENT STATISTICS
    const activeDepartments = departments.filter(
        department => department.isActive
    ).length;

    const totalDepartments = departments.length;

    return (
        <div className="min-h-screen bg-[#141a2b] text-white p-4 md:p-6 lg:p-8 lg:ml-64">
            <AdminSidebar />

            <div className="mx-auto max-w-[1600px]">
                {/* DEPARTMENT PAGE HEADER - Search: DEPARTMENT PAGE HEADER */}
                <ScrollReveal className="mb-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#2a3859] to-[#171f33] p-6 text-white md:p-8">

                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

                        <div>
                            <button
                                onClick={() => navigate('/admin/dashboard')}
                                className="group mb-5 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#141a2b]/60 px-3.5 py-2 text-sm font-medium text-slate-300 transition-all duration-200 hover:border-amber-400/50 hover:bg-amber-400/10 hover:text-amber-300"
                            >
                                <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
                                Back to Dashboard
                            </button>

                            <div className="group flex items-center gap-3.5">

                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <Building2 className="h-6 w-6" />
                                </div>

                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                                        United Medical College
                                    </p>

                                    <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white md:text-3xl">
                                        Department Management
                                    </h1>
                                </div>

                            </div>

                            <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300">
                                Manage departments, organize institutional units and maintain department information from one place.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">

                            <div className="rounded-2xl border border-white/10 bg-[#141a2b]/60 px-5 py-4 backdrop-blur">
                                <p className="text-xs font-medium text-slate-400">
                                    Department Overview
                                </p>

                                <p className="mt-1 text-2xl font-extrabold text-white">
                                    <AnimatedNumber value={totalDepartments} trigger={!loading} />
                                    <span className="ml-2 text-sm font-medium text-amber-400">
                                        Departments
                                    </span>
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    if (showForm) {
                                        setShowForm(false);
                                        resetForm();
                                    } else {
                                        resetForm();
                                        setShowForm(true);
                                    }
                                }}
                                className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95"
                            >
                                {showForm ? (
                                    <>
                                        <X className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
                                        Close Form
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
                                        Add Department
                                    </>
                                )}
                            </button>

                        </div>

                    </div>
                </ScrollReveal>

                {/* DEPARTMENT STATISTICS CARDS - Search: DEPARTMENT STATISTICS CARDS */}
                <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

                    <StatCard
                        title="Total Departments"
                        value={totalDepartments}
                        subtitle="Registered departments"
                        icon={Building2}
                        iconBg="bg-blue-500/20"
                        iconColor="text-blue-300"
                        accent="bg-blue-400"
                        delay={0}
                    />

                    <StatCard
                        title="Active Departments"
                        value={activeDepartments}
                        subtitle="Currently available"
                        icon={CheckCircle2}
                        iconBg="bg-emerald-500/20"
                        iconColor="text-emerald-300"
                        accent="bg-emerald-400"
                        delay={80}
                    />

                    <StatCard
                        title="Search Results"
                        value={filteredDepartments.length}
                        subtitle="Matching departments"
                        icon={Search}
                        iconBg="bg-violet-500/20"
                        iconColor="text-violet-300"
                        accent="bg-violet-400"
                        delay={160}
                    />

                </div>

                {/* ADD DEPARTMENT FORM - Search: ADD DEPARTMENT FORM */}
                {showForm && (
                    <div className="dept-fade-in mb-8 overflow-hidden rounded-3xl border border-white/10 bg-[#212b42] shadow-xl">

                        <div className="group border-b border-white/5 bg-[#1a2236] px-6 py-5 md:px-8">

                            <div className="flex items-center gap-3">

                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    {editingId ? <Pencil className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                                </div>

                                <div>
                                    <h2 className="text-xl font-bold text-white">
                                        {editingId ? 'Edit Department' : 'Add New Department'}
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-400">
                                        Enter department information below
                                    </p>
                                </div>

                            </div>
                        </div>

                        <form onSubmit={handleSaveDepartment} className="p-6 md:p-8">

                            <div className="mb-6">

                                <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                                    Department Information
                                </h3>

                                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Department Name *
                                        </label>

                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="e.g. IT Department"
                                            required
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-amber-400"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Description
                                        </label>

                                        <input
                                            type="text"
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            placeholder="Enter department description"
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-amber-400"
                                        />
                                    </div>

                                </div>
                            </div>

                            <div className="flex flex-wrap gap-3 border-t border-white/5 pt-6">

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="group inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving ? (
                                        'Saving...'
                                    ) : editingId ? (
                                        <>
                                            <Check className="h-4 w-4 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" />
                                            Update Department
                                        </>
                                    ) : (
                                        <>
                                            <Plus className="h-4 w-4 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-90" />
                                            Save Department
                                        </>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowForm(false);
                                        resetForm();
                                    }}
                                    className="rounded-2xl border border-white/10 bg-[#141a2b] px-7 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white active:scale-95"
                                >
                                    Cancel
                                </button>

                            </div>

                        </form>
                    </div>
                )}

                {/* DEPARTMENT TABLE - Search: DEPARTMENT TABLE */}
                <ScrollReveal delay={120} className="overflow-hidden rounded-3xl border border-white/5 bg-[#212b42]">

                    <div className="flex flex-col gap-5 border-b border-white/5 p-5 md:p-6 lg:flex-row lg:items-center lg:justify-between">

                        <div>
                            <div className="group flex items-center gap-3">

                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <ClipboardList className="h-5 w-5" />
                                </div>

                                <div>
                                    <h2 className="text-lg font-bold text-white">
                                        All Departments
                                    </h2>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {filteredDepartments.length} departments found
                                    </p>
                                </div>

                            </div>
                        </div>

                        <div className="group relative w-full lg:max-w-md">

                            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-transform duration-300 group-focus-within:scale-110 group-focus-within:rotate-6 group-focus-within:text-amber-400" />

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search department name..."
                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] py-3 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                            />

                        </div>
                    </div>

                    {loading ? (
                        <div className="p-16 text-center">

                            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-amber-400" />

                            <p className="animate-pulse text-sm font-medium text-slate-400">
                                Loading departments...
                            </p>

                        </div>
                    ) : error ? (
                        <div className="group p-10 text-center">

                            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                <AlertTriangle className="h-7 w-7" />
                            </div>

                            <p className="mb-4 font-medium text-rose-300">
                                {error}
                            </p>

                            <button
                                onClick={fetchDepartments}
                                className="rounded-2xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-all hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95"
                            >
                                Try Again
                            </button>

                        </div>
                    ) : filteredDepartments.length === 0 ? (
                        <div className="group dept-fade-in p-16 text-center">

                            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#141a2b] text-slate-500 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                <Building2 className="h-10 w-10" />
                            </div>

                            <h3 className="text-lg font-bold text-slate-200">
                                No Departments Found
                            </h3>

                            <p className="mt-2 text-sm text-slate-500">
                                {search
                                    ? 'Try searching with another department name.'
                                    : 'Add a new department to get started.'}
                            </p>

                            {!search && (
                                <button
                                    onClick={() => {
                                        resetForm();
                                        setShowForm(true);
                                    }}
                                    className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-all hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add Department
                                </button>
                            )}

                        </div>
                    ) : (
                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[750px] text-left">

                                <thead className="border-b border-white/5 bg-[#1a2236] text-xs uppercase tracking-wider text-slate-400">

                                    <tr>
                                        <th className="px-6 py-4 font-bold">#</th>
                                        <th className="px-5 py-4 font-bold">Department</th>
                                        <th className="px-5 py-4 font-bold">Description</th>
                                        <th className="px-5 py-4 text-center font-bold">Status</th>
                                        <th className="px-5 py-4 text-center font-bold">Action</th>
                                    </tr>

                                </thead>

                                <tbody className="divide-y divide-white/5">

                                    {filteredDepartments.map((department, index) => (

                                        <tr
                                            key={department._id}
                                            className="group dept-fade-in transition duration-200 hover:bg-white/5"
                                            style={{ animationDelay: `${Math.min(index * 40, 350)}ms` }}
                                        >

                                            <td className="px-6 py-4 text-sm font-semibold text-slate-500">
                                                {index + 1}
                                            </td>

                                            <td className="px-5 py-4">

                                                <div className="flex items-center gap-3">

                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                                        <Building2 className="h-5 w-5" />
                                                    </div>

                                                    <div>
                                                        <p className="font-bold text-white">
                                                            {department.name}
                                                        </p>

                                                        <p className="mt-1 text-xs text-slate-500">
                                                            Department
                                                        </p>
                                                    </div>

                                                </div>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-300">
                                                {department.description || 'No description'}
                                            </td>

                                            <td className="px-5 py-4 text-center">

                                                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
                                                    department.isActive
                                                        ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                                                        : 'border-rose-400/25 bg-rose-500/15 text-rose-300'
                                                }`}>

                                                    <span className={`h-1.5 w-1.5 rounded-full ${
                                                        department.isActive
                                                            ? 'bg-emerald-400'
                                                            : 'bg-rose-400'
                                                    }`} />

                                                    {department.isActive ? 'Active' : 'Inactive'}

                                                </span>

                                            </td>

                                            {/* DEPARTMENT ACTION BUTTONS - Search: DEPARTMENT ACTION BUTTONS */}
                                            <td className="px-5 py-4">

                                                <div className="flex items-center justify-center gap-2">

                                                    <button
                                                        onClick={() => handleEditDepartment(department)}
                                                        title="Edit Department"
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400/20 bg-blue-500/15 px-3 py-2 text-xs font-bold text-blue-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-500/25 active:scale-95"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                        Edit
                                                    </button>

                                                    <button
                                                        onClick={() => handleDeleteDepartment(department._id)}
                                                        title="Delete Department"
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/20 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-500/25 active:scale-95"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                        Delete
                                                    </button>

                                                </div>
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>
                        </div>
                    )}

                    {/* DEPARTMENT TABLE FOOTER - Search: DEPARTMENT TABLE FOOTER */}
                    {!loading && !error && filteredDepartments.length > 0 && (
                        <div className="flex flex-col gap-2 border-t border-white/5 bg-[#1a2236]/60 px-6 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">

                            <p>
                                Showing{' '}
                                <span className="font-bold text-white">
                                    {filteredDepartments.length}
                                </span>{' '}
                                of{' '}
                                <span className="font-bold text-white">
                                    {departments.length}
                                </span>{' '}
                                departments
                            </p>

                            <p>
                                United Medical College · IT Inventory Management
                            </p>

                        </div>
                    )}

                </ScrollReveal>
            </div>

            {/* ANIMATIONS */}
            <style>{`
                @keyframes deptFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(12px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                .dept-fade-in {
                    animation: deptFadeIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
                }
            `}</style>
        </div>
    );
};

export default DepartmentManagement;