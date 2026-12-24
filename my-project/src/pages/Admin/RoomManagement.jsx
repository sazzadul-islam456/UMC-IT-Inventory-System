import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
    DoorOpen,
    ArrowLeft,
    Plus,
    X,
    CheckCircle2,
    Search,
    PencilLine,
    Trash2,
    ClipboardList,
    AlertTriangle,
    Check,
    Building2,
    Hash,
    Layers3,
    UserCheck2,
    RefreshCw
} from 'lucide-react';
import AdminSidebar from '../../components/AdminSidebar.jsx';
import API_BASE_URL from '../../api.js';

// ROOM MANAGEMENT PAGE - Search: ROOM MANAGEMENT PAGE
const API_URL = `${API_BASE_URL}/rooms`;
const DEPARTMENT_API_URL = `${API_BASE_URL}/departments`;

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

const RoomManagement = () => {
    const navigate = useNavigate();

    // ROOM STATE - Search: ROOM STATE
    const [rooms, setRooms] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [editingId, setEditingId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [departmentLoading, setDepartmentLoading] = useState(false);

    const [error, setError] = useState('');
    const [departmentError, setDepartmentError] = useState('');

    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);

    // ROOM FORM STATE - Search: ROOM FORM STATE
    const [formData, setFormData] = useState({
        name: '',
        roomNumber: '',
        floorLevel: '',
        department: '',
        inCharge: '',
        description: '',
        isActive: true
    });

    // ROOM API HEADERS - Search: ROOM API HEADERS
    const getHeaders = () => ({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('pos-token')}`
    });

    // SAFE API RESPONSE - Search: SAFE API RESPONSE
    const readResponse = async (response) => {
        const text = await response.text();

        try {
            return text ? JSON.parse(text) : {};
        } catch {
            throw new Error(
                `Invalid server response (${response.status}). Check backend API.`
            );
        }
    };

    // LOAD ROOMS AND DEPARTMENTS - Search: LOAD ROOMS AND DEPARTMENTS
    const fetchRoomData = useCallback(async () => {
        setLoading(true);
        setError('');
        setDepartmentLoading(true);
        setDepartmentError('');

        try {
            const [roomResponse, departmentResponse] = await Promise.all([
                fetch(`${API_URL}?refresh=${Date.now()}`, {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                }),
                fetch(`${DEPARTMENT_API_URL}?refresh=${Date.now()}`, {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                })
            ]);

            const roomData = await readResponse(roomResponse);
            const departmentData = await readResponse(departmentResponse);

            if (!roomResponse.ok) {
                throw new Error(
                    roomData.message || 'Failed to load rooms'
                );
            }

            if (!departmentResponse.ok) {
                throw new Error(
                    departmentData.message || 'Failed to load departments'
                );
            }

            setRooms(roomData.rooms || []);

            setDepartments(
                (departmentData.departments || []).filter(
                    department => department.isActive
                )
            );

        } catch (err) {
            setError(err.message || 'Something went wrong');
            setDepartmentError(err.message || 'Failed to load departments');

        } finally {
            setLoading(false);
            setDepartmentLoading(false);
        }
    }, []);

    // ROOM INITIAL LOAD - Search: ROOM INITIAL LOAD
    useEffect(() => {
        fetchRoomData();
    }, [fetchRoomData]);

    // HANDLE ROOM INPUT - Search: HANDLE ROOM INPUT
    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // RESET ROOM FORM - Search: RESET ROOM FORM
    const resetForm = () => {
        setFormData({
            name: '',
            roomNumber: '',
            floorLevel: '',
            department: '',
            inCharge: '',
            description: '',
            isActive: true
        });

        setEditingId(null);
    };

    // ADD OR UPDATE ROOM - Search: ADD OR UPDATE ROOM
    const handleSaveRoom = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            alert('Room name is required');
            return;
        }

        if (!formData.department) {
            alert('Please select a department');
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
                        roomNumber: formData.roomNumber.trim(),
                        floorLevel: formData.floorLevel.trim(),
                        department: formData.department,
                        inCharge: formData.inCharge.trim(),
                        description: formData.description.trim(),
                        isActive: formData.isActive
                    })
                }
            );

            const data = await readResponse(response);

            if (!response.ok) {
                throw new Error(data.message || 'Failed to save room');
            }

            alert(
                isEditing
                    ? 'Room updated successfully!'
                    : 'Room created successfully!'
            );

            resetForm();
            setShowForm(false);

            await fetchRoomData();

        } catch (err) {
            alert(err.message || 'Failed to save room');

        } finally {
            setSaving(false);
        }
    };

    // EDIT ROOM - Search: EDIT ROOM
    const handleEditRoom = (room) => {
        setEditingId(room._id);

        setFormData({
            name: room.name || '',
            roomNumber: room.roomNumber || '',
            floorLevel: room.floorLevel || '',
            department: room.department?._id || '',
            inCharge: room.inCharge || '',
            description: room.description || '',
            isActive: room.isActive ?? true
        });

        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    };

    // DELETE ROOM - Search: DELETE ROOM
    const handleDeleteRoom = async (id) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this room?'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await readResponse(response);

            if (!response.ok) {
                throw new Error(data.message || 'Failed to delete room');
            }

            alert('Room deleted successfully!');

            await fetchRoomData();

        } catch (err) {
            alert(err.message || 'Failed to delete room');
        }
    };

    // FILTER ROOMS - Search: FILTER ROOMS
    const filteredRooms = rooms.filter(room => {
        const searchText = search.toLowerCase();

        return (
            room.name?.toLowerCase().includes(searchText) ||
            room.roomNumber?.toLowerCase().includes(searchText) ||
            room.floorLevel?.toLowerCase().includes(searchText) ||
            room.inCharge?.toLowerCase().includes(searchText) ||
            room.department?.name?.toLowerCase().includes(searchText)
        );
    });

    // ROOM STATISTICS - Search: ROOM STATISTICS
    const activeRooms = rooms.filter(room => room.isActive).length;
    const totalRooms = rooms.length;

    return (
        <div className="min-h-screen bg-[#141a2b] text-white p-4 md:p-6 lg:p-8 lg:ml-64">
            <AdminSidebar />

            <div className="mx-auto max-w-[1600px]">
                {/* ROOM PAGE HEADER - Search: ROOM PAGE HEADER */}
                <ScrollReveal className="mb-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#2a3859] to-[#171f33] p-6 text-white md:p-8">

                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

                        <div>
                            <button
                                onClick={() => navigate('/admin/dashboard')}
                                className="group mb-5 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#141a2b]/60 px-3.5 py-2 text-sm font-medium text-slate-300 transition-all duration-200 hover:border-amber-400/50 hover:bg-amber-400/10 hover:text-amber-300 active:scale-95"
                            >
                                <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
                                Back to Dashboard
                            </button>

                            <div className="group flex items-center gap-4">

                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <DoorOpen className="h-7 w-7" strokeWidth={2.1} />
                                </div>

                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                                        United Medical College
                                    </p>

                                    <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white md:text-3xl">
                                        Room Management
                                    </h1>
                                </div>

                            </div>

                            <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300">
                                Manage rooms, assign departments and maintain room information from one place.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">

                            <div className="rounded-2xl border border-white/10 bg-[#141a2b]/60 px-5 py-4 backdrop-blur">
                                <p className="text-xs font-medium text-slate-400">
                                    Room Overview
                                </p>

                                <p className="mt-1 text-2xl font-extrabold text-white">
                                    <AnimatedNumber value={totalRooms} />
                                    <span className="ml-2 text-sm font-medium text-amber-400">
                                        Rooms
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
                                className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95"
                            >
                                {showForm ? (
                                    <>
                                        <X className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />
                                        Close Form
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />
                                        Add Room
                                    </>
                                )}
                            </button>

                        </div>

                    </div>
                </ScrollReveal>

                {/* ROOM STATISTICS CARDS - Search: ROOM STATISTICS CARDS */}
                <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

                    <ScrollReveal delay={0} className="group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d]">

                        <div className="absolute left-0 top-0 h-1 w-full bg-blue-400 opacity-80" />

                        <div className="relative flex items-start justify-between">

                            <div>
                                <p className="text-sm font-medium text-slate-400">
                                    Total Rooms
                                </p>

                                <h2 className="mt-2.5 text-3xl font-extrabold text-white">
                                    <AnimatedNumber value={totalRooms} />
                                </h2>

                                <p className="mt-1.5 text-xs text-slate-500">
                                    Registered rooms
                                </p>
                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                <DoorOpen className="h-5 w-5" strokeWidth={2} />
                            </div>

                        </div>
                    </ScrollReveal>

                    <ScrollReveal delay={80} className="group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d]">

                        <div className="absolute left-0 top-0 h-1 w-full bg-emerald-400 opacity-80" />

                        <div className="relative flex items-start justify-between">

                            <div>
                                <p className="text-sm font-medium text-slate-400">
                                    Active Rooms
                                </p>

                                <h2 className="mt-2.5 text-3xl font-extrabold text-emerald-400">
                                    <AnimatedNumber value={activeRooms} />
                                </h2>

                                <p className="mt-1.5 text-xs text-slate-500">
                                    Currently available
                                </p>
                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                            </div>

                        </div>
                    </ScrollReveal>

                    <ScrollReveal delay={160} className="group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d]">

                        <div className="absolute left-0 top-0 h-1 w-full bg-violet-400 opacity-80" />

                        <div className="relative flex items-start justify-between">

                            <div>
                                <p className="text-sm font-medium text-slate-400">
                                    Search Results
                                </p>

                                <h2 className="mt-2.5 text-3xl font-extrabold text-white">
                                    <AnimatedNumber value={filteredRooms.length} />
                                </h2>

                                <p className="mt-1.5 text-xs text-slate-500">
                                    Matching rooms
                                </p>
                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                <Search className="h-5 w-5" strokeWidth={2} />
                            </div>

                        </div>
                    </ScrollReveal>

                </div>

                {/* ADD ROOM FORM - Search: ADD ROOM FORM */}
                {showForm && (
                    <div className="room-mgmt-fade-in mb-8 overflow-hidden rounded-3xl border border-white/10 bg-[#212b42] shadow-xl">

                        <div className="border-b border-white/5 bg-[#1a2236] px-6 py-5 md:px-8">

                            <div className="group flex items-center gap-3.5">

                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    {editingId ? (
                                        <PencilLine className="h-5 w-5" />
                                    ) : (
                                        <Plus className="h-5 w-5" strokeWidth={2.5} />
                                    )}
                                </div>

                                <div>
                                    <h2 className="text-xl font-bold text-white">
                                        {editingId ? 'Edit Room' : 'Add New Room'}
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-400">
                                        Enter room information below
                                    </p>
                                </div>

                            </div>
                        </div>

                        <form onSubmit={handleSaveRoom} className="p-6 md:p-8">

                            <div className="mb-6">

                                <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                                    Room Information
                                </h3>

                                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Room Name *
                                        </label>

                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="e.g. IT Room"
                                            required
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-amber-400"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Room Number
                                        </label>

                                        <input
                                            type="text"
                                            name="roomNumber"
                                            value={formData.roomNumber}
                                            onChange={handleInputChange}
                                            placeholder="e.g. 601"
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-amber-400"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Floor Level
                                        </label>

                                        <input
                                            type="text"
                                            name="floorLevel"
                                            value={formData.floorLevel}
                                            onChange={handleInputChange}
                                            placeholder="e.g. Level 6 or 6th Floor"
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-amber-400"
                                        />
                                    </div>

                                    {/* DEPARTMENT DROPDOWN - Search: DEPARTMENT DROPDOWN */}
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Department *
                                        </label>

                                        <select
                                            name="department"
                                            value={formData.department}
                                            onChange={handleInputChange}
                                            required
                                            disabled={departmentLoading || departments.length === 0}
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition hover:border-white/20 focus:border-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            <option value="">
                                                {departmentLoading
                                                    ? 'Loading departments...'
                                                    : departments.length === 0
                                                        ? 'No department available'
                                                        : 'Select Department'}
                                            </option>

                                            {departments.map(department => (
                                                <option
                                                    key={department._id}
                                                    value={department._id}
                                                >
                                                    {department.name}
                                                </option>
                                            ))}
                                        </select>

                                        {departmentError ? (
                                            <p className="mt-2 text-xs font-medium text-rose-400">
                                                {departmentError}
                                            </p>
                                        ) : departments.length === 0 && !departmentLoading ? (
                                            <p className="mt-2 text-xs text-amber-400">
                                                No active departments found. Please add a department first.
                                            </p>
                                        ) : (
                                            <p className="mt-2 text-xs text-slate-500">
                                                Select a department from your saved department list.
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Room In-Charge
                                        </label>

                                        <input
                                            type="text"
                                            name="inCharge"
                                            value={formData.inCharge}
                                            onChange={handleInputChange}
                                            placeholder="Enter responsible person's name"
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-amber-400"
                                        />
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="mb-2 block text-sm font-semibold text-slate-300">
                                            Description
                                        </label>

                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            placeholder="Enter room description"
                                            rows="3"
                                            className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-amber-400"
                                        />
                                    </div>

                                    {editingId && (
                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Room Status
                                            </label>

                                            <select
                                                name="isActive"
                                                value={String(formData.isActive)}
                                                onChange={(e) => setFormData(prev => ({
                                                    ...prev,
                                                    isActive: e.target.value === 'true'
                                                }))}
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400"
                                            >
                                                <option value="true">Active</option>
                                                <option value="false">Inactive</option>
                                            </select>
                                        </div>
                                    )}

                                </div>
                            </div>

                            <div className="flex flex-wrap gap-3 border-t border-white/5 pt-6">

                                <button
                                    type="submit"
                                    disabled={saving || departmentLoading || departments.length === 0}
                                    className="group inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving ? (
                                        'Saving...'
                                    ) : editingId ? (
                                        <>
                                            <Check className="h-4 w-4" strokeWidth={2.5} />
                                            Update Room
                                        </>
                                    ) : (
                                        <>
                                            <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />
                                            Save Room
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

                {/* ROOM TABLE - Search: ROOM TABLE */}
                <ScrollReveal delay={120} className="overflow-hidden rounded-3xl border border-white/5 bg-[#212b42]">

                    <div className="flex flex-col gap-5 border-b border-white/5 p-5 md:p-6 lg:flex-row lg:items-center lg:justify-between">

                        <div>
                            <div className="group flex items-center gap-3.5">

                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <ClipboardList className="h-5 w-5" />
                                </div>

                                <div>
                                    <h2 className="text-lg font-bold text-white">
                                        All Rooms
                                    </h2>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {filteredRooms.length} rooms found
                                    </p>
                                </div>

                            </div>
                        </div>

                        <div className="group relative w-full lg:max-w-md">

                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 transition-all duration-300 group-focus-within:scale-110 group-focus-within:rotate-6 group-focus-within:text-amber-400" />

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search room, number or department..."
                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] py-3 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                            />

                        </div>
                    </div>

                    {loading ? (
                        <div className="p-16 text-center">

                            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-amber-400" />

                            <p className="animate-pulse text-sm font-medium text-slate-400">
                                Loading rooms...
                            </p>

                        </div>
                    ) : error ? (
                        <div className="room-mgmt-fade-in p-10 text-center">

                            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                                <AlertTriangle className="h-8 w-8" />
                            </div>

                            <p className="mb-4 font-medium text-rose-300">
                                {error}
                            </p>

                            <button
                                onClick={fetchRoomData}
                                className="group inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95"
                            >
                                <RefreshCw className="h-4 w-4 transition-transform duration-500 group-hover:rotate-180" />
                                Try Again
                            </button>

                        </div>
                    ) : filteredRooms.length === 0 ? (
                        <div className="group room-mgmt-fade-in p-16 text-center">

                            <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-3xl bg-[#141a2b] text-slate-500 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                <DoorOpen className="h-12 w-12" />
                            </div>

                            <h3 className="text-lg font-bold text-slate-200">
                                No Rooms Found
                            </h3>

                            <p className="mt-2 text-sm text-slate-500">
                                {search
                                    ? 'Try searching with another room name.'
                                    : 'Add a new room to get started.'}
                            </p>

                            {!search && (
                                <button
                                    onClick={() => {
                                        resetForm();
                                        setShowForm(true);
                                    }}
                                    className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95"
                                >
                                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                                    Add Room
                                </button>
                            )}

                        </div>
                    ) : (
                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[1050px] text-left">

                                <thead className="border-b border-white/5 bg-[#1a2236] text-xs uppercase tracking-wider text-slate-400">

                                    <tr>
                                        <th className="px-6 py-4 font-bold">#</th>
                                        <th className="px-5 py-4 font-bold">Room</th>
                                        <th className="px-5 py-4 font-bold">Room Number</th>
                                        <th className="px-5 py-4 font-bold">Floor Level</th>
                                        <th className="px-5 py-4 font-bold">Department</th>
                                        <th className="px-5 py-4 font-bold">In-Charge</th>
                                        <th className="px-5 py-4 text-center font-bold">Status</th>
                                        <th className="px-5 py-4 text-center font-bold">Action</th>
                                    </tr>

                                </thead>

                                <tbody className="divide-y divide-white/5">

                                    {filteredRooms.map((room, index) => (

                                        <tr
                                            key={room._id}
                                            className="group room-mgmt-fade-in transition duration-200 hover:bg-white/5"
                                            style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}
                                        >

                                            <td className="px-6 py-4 text-sm font-semibold text-slate-500">
                                                {index + 1}
                                            </td>

                                            <td className="px-5 py-4">

                                                <div className="flex items-center gap-3">

                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                                        <DoorOpen className="h-5 w-5" />
                                                    </div>

                                                    <div>
                                                        <p className="font-bold text-white">
                                                            {room.name}
                                                        </p>

                                                        <p className="mt-1 text-xs text-slate-500">
                                                            Room
                                                        </p>
                                                    </div>

                                                </div>
                                            </td>

                                            <td className="px-5 py-4 text-sm font-medium text-slate-300">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Hash className="h-4 w-4 text-amber-400" />
                                                    {room.roomNumber || 'Not assigned'}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-sm font-medium text-slate-300">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Layers3 className="h-4 w-4 text-violet-400" />
                                                    {room.floorLevel || 'Not assigned'}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-300">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Building2 className="h-4 w-4 text-blue-400" />
                                                    {room.department?.name || 'No department'}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-300">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <UserCheck2 className="h-4 w-4 text-emerald-400" />
                                                    {room.inCharge || 'Not assigned'}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 text-center">

                                                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
                                                    room.isActive
                                                        ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                                                        : 'border-rose-400/25 bg-rose-500/15 text-rose-300'
                                                }`}>

                                                    <span className={`h-1.5 w-1.5 rounded-full ${
                                                        room.isActive
                                                            ? 'bg-emerald-400'
                                                            : 'bg-rose-400'
                                                    }`} />

                                                    {room.isActive ? 'Active' : 'Inactive'}

                                                </span>

                                            </td>

                                            {/* ROOM ACTION BUTTONS - Search: ROOM ACTION BUTTONS */}
                                            <td className="px-5 py-4">

                                                <div className="flex items-center justify-center gap-2">

                                                    <button
                                                        onClick={() => handleEditRoom(room)}
                                                        title="Edit Room"
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400/20 bg-blue-500/15 px-3 py-2 text-xs font-bold text-blue-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-500/25 active:scale-95"
                                                    >
                                                        <PencilLine className="h-3.5 w-3.5" />
                                                        Edit
                                                    </button>

                                                    <button
                                                        onClick={() => handleDeleteRoom(room._id)}
                                                        title="Delete Room"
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

                    {/* ROOM TABLE FOOTER - Search: ROOM TABLE FOOTER */}
                    {!loading && !error && filteredRooms.length > 0 && (
                        <div className="flex flex-col gap-2 border-t border-white/5 bg-[#1a2236]/60 px-6 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">

                            <p>
                                Showing{' '}
                                <span className="font-bold text-white">
                                    {filteredRooms.length}
                                </span>{' '}
                                of{' '}
                                <span className="font-bold text-white">
                                    {rooms.length}
                                </span>{' '}
                                rooms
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
                @keyframes roomMgmtFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(12px) scale(0.99);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                .room-mgmt-fade-in {
                    animation: roomMgmtFadeIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
                }
            `}</style>

        </div>
    );
};

export default RoomManagement;