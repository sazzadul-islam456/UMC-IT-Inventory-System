import { useState, useEffect, useMemo, useRef } from 'react';
import {
    RefreshCw,
    Laptop,
    PackageOpen,
    Wrench,
    FileText,
    X,
    ArrowRight,
    AlertTriangle,
    CheckCircle2,
    History
} from 'lucide-react';
import AdminSidebar from '../../components/AdminSidebar.jsx';
import API_BASE_URL from '../../api.js';
// ASSET MANAGEMENT PAGE - Search: ASSET MANAGEMENT PAGE

const API_URL = `${API_BASE_URL}/assets`;
const DEPARTMENT_API_URL = `${API_BASE_URL}/departments`;
const ROOM_API_URL = `${API_BASE_URL}/rooms`;

const STATUSES = ['Assigned', 'Damaged', 'Under Repair', 'Returned'];

const DEPARTMENT_ASSET_STATUSES = ['Assigned', 'Damaged', 'Under Repair'];

const getHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('pos-token')}`
});

// SCROLL REVEAL HOOK (Matching Dashboard)
const useInView = (options = { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }) => {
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

// SMOOTH ANIMATED NUMBER COUNTER (Matching Dashboard)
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
            if (progress < 1) requestAnimationFrame(animate);
        };

        const frameId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frameId);
    }, [target, trigger]);

    return <>{display.toLocaleString()}</>;
};

// Get ID from populated or unpopulated MongoDB reference
const getRelationId = (value) => {
    if (!value) return '';

    if (typeof value === 'object') {
        return String(value._id || value.id || '');
    }

    return String(value);
};

// Get array from different API response formats
const getResponseList = (data, key) => {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data)) return data;

    return [];
};

const formatDate = (date) => {
    if (!date) return 'N/A';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return 'N/A';

    return parsedDate.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
};

const formatDateTime = (date) => {
    if (!date) return 'N/A';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return 'N/A';

    return parsedDate.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

// DARK THEME STATUS BADGE STYLES
const getStatusStyle = (status) => {
    switch (status) {
        case 'Assigned':
            return 'bg-blue-500/20 text-blue-300 border border-blue-400/20';

        case 'Damaged':
            return 'bg-rose-500/20 text-rose-300 border border-rose-400/20';

        case 'Under Repair':
            return 'bg-amber-500/20 text-amber-300 border border-amber-400/20';

        case 'Returned':
            return 'bg-violet-500/20 text-violet-300 border border-violet-400/20';

        default:
            return 'bg-white/10 text-slate-300 border border-white/10';
    }
};

// GET PRODUCT INFORMATION
const getProductInfo = (asset) => ({
    name: asset.name || asset.stockItem?.name || 'Unknown Product',
    brand: asset.brand || asset.stockItem?.brand || '',
    model: asset.model || asset.stockItem?.model || '',
    sku: asset.sku || asset.stockItem?.sku || '',
    category: asset.stockItem?.category || ''
});

// CREATE SAME PRODUCT GROUP KEY
const getProductGroupKey = (asset) => {
    const product = getProductInfo(asset);

    const normalize = (value) =>
        String(value || '').trim().toLowerCase();

    const name = normalize(product.name);
    const brand = normalize(product.brand);
    const model = normalize(product.model);
    const sku = normalize(product.sku);

    if (name || brand || model || sku) {
        return [name, brand, model, sku].join('|');
    }

    return getRelationId(asset.stockItem) || asset._id;
};

const AssetManagement = () => {
    const [assets, setAssets] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [rooms, setRooms] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [roomFilter, setRoomFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    const [selectedProduct, setSelectedProduct] = useState(null);
    const [selectedAsset, setSelectedAsset] = useState(null);

    // REPAIR AND DAMAGE STATES
    const [actionType, setActionType] = useState('');
    const [actionAsset, setActionAsset] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState('');
    const [actionSuccess, setActionSuccess] = useState('');

    const [damageDescription, setDamageDescription] = useState('');
    const [damageNotes, setDamageNotes] = useState('');

    const [issueDescription, setIssueDescription] = useState('');
    const [repairProvider, setRepairProvider] = useState('');
    const [technician, setTechnician] = useState('');
    const [estimatedCost, setEstimatedCost] = useState('0');
    const [repairNotes, setRepairNotes] = useState('');

    const [repairResult, setRepairResult] = useState('Successful');
    const [actualCost, setActualCost] = useState('0');
    const [resultNotes, setResultNotes] = useState('');

    // HISTORY STATES
    const [historyType, setHistoryType] = useState('');
    const [historyAsset, setHistoryAsset] = useState(null);
    const [repairHistory, setRepairHistory] = useState([]);
    const [damageHistory, setDamageHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState('');

    // LOAD ASSET DATA - Search: LOAD ASSET DATA
    const fetchAssets = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await fetch(API_URL, {
                method: 'GET',
                headers: getHeaders(),
                cache: 'no-store'
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load assets.');
            }

            if (!data.success) {
                throw new Error(
                    data.message || 'Unable to retrieve asset information.'
                );
            }

            setAssets(Array.isArray(data.assets) ? data.assets : []);

        } catch (error) {
            console.error('ASSET FETCH ERROR:', error);
            setError(error.message || 'Cannot connect to server.');

        } finally {
            setLoading(false);
        }
    };

    // LOAD ALL ACTIVE DEPARTMENTS
    const fetchDepartments = async () => {
        try {
            const response = await fetch(
                `${DEPARTMENT_API_URL}?refresh=${Date.now()}`,
                {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load departments.');
            }

            const departmentList = getResponseList(data, 'departments');

            setDepartments(
                departmentList.filter(
                    (department) => department.isActive !== false
                )
            );

        } catch (error) {
            console.error('DEPARTMENT FETCH ERROR:', error);
        }
    };

    // LOAD ALL ACTIVE ROOMS
    const fetchRooms = async () => {
        try {
            const response = await fetch(
                `${ROOM_API_URL}?refresh=${Date.now()}`,
                {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load rooms.');
            }

            const roomList = getResponseList(data, 'rooms');

            setRooms(
                roomList.filter(
                    (room) => room.isActive !== false
                )
            );

        } catch (error) {
            console.error('ROOM FETCH ERROR:', error);
        }
    };

    // LOAD ASSETS, DEPARTMENTS AND ROOMS
    useEffect(() => {
        fetchAssets();
        fetchDepartments();
        fetchRooms();
    }, []);

    // FILTER ROOMS BY SELECTED DEPARTMENT
    const filteredRooms = useMemo(() => {
        if (!departmentFilter) return rooms;

        return rooms.filter((room) => (
            getRelationId(room.department) === departmentFilter
        ));
    }, [rooms, departmentFilter]);

    // FILTER ASSETS
    const filteredAssets = useMemo(() => {
        return assets.filter((asset) => {
            const search = searchTerm.toLowerCase().trim();
            const product = getProductInfo(asset);

            const matchesSearch =
                !search ||
                [
                    asset.assetId,
                    product.name,
                    asset.serialNumber,
                    product.sku,
                    product.brand,
                    product.model
                ].some((value) =>
                    String(value || '').toLowerCase().includes(search)
                );

            const matchesDepartment =
                !departmentFilter ||
                (
                    getRelationId(asset.department) === departmentFilter &&
                    DEPARTMENT_ASSET_STATUSES.includes(asset.status)
                );

            const matchesRoom =
                !roomFilter ||
                getRelationId(asset.room) === roomFilter;

            const matchesStatus =
                !statusFilter ||
                asset.status === statusFilter;

            const matchesAssetStatus =
                STATUSES.includes(asset.status);

            return (
                matchesSearch &&
                matchesDepartment &&
                matchesRoom &&
                matchesStatus &&
                matchesAssetStatus
            );
        });
    }, [
        assets,
        searchTerm,
        departmentFilter,
        roomFilter,
        statusFilter
    ]);

    // GROUP SAME PRODUCTS TOGETHER
    const groupedAssets = useMemo(() => {
        const groups = new Map();

        filteredAssets.forEach((asset) => {
            const groupKey = getProductGroupKey(asset);

            if (!groups.has(groupKey)) {
                groups.set(groupKey, {
                    key: groupKey,
                    product: getProductInfo(asset),
                    assets: []
                });
            }

            groups.get(groupKey).assets.push(asset);
        });

        return Array.from(groups.values()).sort((a, b) =>
            a.product.name.localeCompare(b.product.name)
        );
    }, [filteredAssets]);

    // FILTERED ASSET STATISTICS
    const stats = useMemo(() => ({
        total: filteredAssets.length,
        assigned: filteredAssets.filter(
            (asset) => asset.status === 'Assigned'
        ).length,
        damaged: filteredAssets.filter(
            (asset) => asset.status === 'Damaged'
        ).length,
        underRepair: filteredAssets.filter(
            (asset) => asset.status === 'Under Repair'
        ).length,
        returned: filteredAssets.filter(
            (asset) => asset.status === 'Returned'
        ).length
    }), [filteredAssets]);

    // PRODUCT GROUP STATISTICS
    const productStats = useMemo(() => ({
        products: groupedAssets.length,
        assets: filteredAssets.length
    }), [groupedAssets, filteredAssets]);

    // GET PRODUCT STATUS COUNTS
    const getProductCounts = (productAssets) => ({
        assigned: productAssets.filter(
            asset => asset.status === 'Assigned'
        ).length,

        damaged: productAssets.filter(
            asset => asset.status === 'Damaged'
        ).length,

        underRepair: productAssets.filter(
            asset => asset.status === 'Under Repair'
        ).length,

        returned: productAssets.filter(
            asset => asset.status === 'Returned'
        ).length
    });

    // CLEAR ALL FILTERS
    const clearFilters = () => {
        setSearchTerm('');
        setDepartmentFilter('');
        setRoomFilter('');
        setStatusFilter('');
    };

    // HANDLE DEPARTMENT CHANGE
    const handleDepartmentChange = (e) => {
        setDepartmentFilter(e.target.value);
        setRoomFilter('');
        setStatusFilter('');
    };

    // OPEN PRODUCT DETAILS
    const openProductDetails = (productGroup) => {
        setSelectedProduct(productGroup);
        setSelectedAsset(null);
    };

    // CLOSE PRODUCT DETAILS
    const closeProductDetails = () => {
        setSelectedProduct(null);
        setSelectedAsset(null);
    };

    // RESET ACTION FORM
    const resetActionForm = () => {
        setActionType('');
        setActionAsset(null);
        setActionError('');
        setDamageDescription('');
        setDamageNotes('');
        setIssueDescription('');
        setRepairProvider('');
        setTechnician('');
        setEstimatedCost('0');
        setRepairNotes('');
        setRepairResult('Successful');
        setActualCost('0');
        setResultNotes('');
    };

    // OPEN DAMAGE FORM
    const openDamageForm = (asset) => {
        setActionAsset(asset);
        setActionType('damage');
        setActionError('');
        setDamageDescription('');
        setDamageNotes('');
    };

    // OPEN SEND TO REPAIR FORM
    const openRepairForm = (asset) => {
        setActionAsset(asset);
        setActionType('repair');
        setActionError('');
        setIssueDescription('');
        setRepairProvider('');
        setTechnician('');
        setEstimatedCost('0');
        setRepairNotes('');
    };

    // OPEN COMPLETE REPAIR FORM
    const openCompleteRepairForm = (asset) => {
        setActionAsset(asset);
        setActionType('complete');
        setActionError('');
        setRepairResult('Successful');
        setActualCost('0');
        setResultNotes('');
    };

    // SUBMIT DAMAGE / REPAIR ACTION
    const submitAssetAction = async (e) => {
        e.preventDefault();

        if (!actionAsset) return;

        let endpoint = '';
        let method = '';
        let body = {};

        if (actionType === 'damage') {
            endpoint = `${API_URL}/${actionAsset._id}/damage`;
            method = 'PATCH';

            body = {
                damageDescription,
                notes: damageNotes
            };
        }

        if (actionType === 'repair') {
            endpoint = `${API_URL}/${actionAsset._id}/repair`;
            method = 'POST';

            body = {
                issueDescription,
                repairProvider,
                technician,
                estimatedCost: Number(estimatedCost) || 0,
                notes: repairNotes
            };
        }

        if (actionType === 'complete') {
            if (!actionAsset.activeRepairId) {
                setActionError(
                    'Repair ID পাওয়া যায়নি। Repair History থেকে Repair ID যাচাই করুন।'
                );
                return;
            }

            endpoint = `${API_URL}/repair/${actionAsset.activeRepairId}/complete`;
            method = 'PATCH';

            body = {
                status: repairResult,
                actualCost: Number(actualCost) || 0,
                resultNotes
            };
        }

        try {
            setActionLoading(true);
            setActionError('');
            setActionSuccess('');

            const response = await fetch(endpoint, {
                method,
                headers: getHeaders(),
                body: JSON.stringify(body)
            });

            const data = await response.json();

            if (!response.ok || data.success === false) {
                throw new Error(data.message || 'Action failed.');
            }

            setActionSuccess(
                data.message || 'Operation completed successfully.'
            );

            await fetchAssets();

            setSelectedAsset(null);
            setActionType('');
            setActionAsset(null);

            window.alert(
                data.message || 'Operation completed successfully.'
            );

        } catch (error) {
            console.error('ASSET ACTION ERROR:', error);
            setActionError(error.message || 'Something went wrong.');

        } finally {
            setActionLoading(false);
        }
    };

    // LOAD REPAIR AND DAMAGE HISTORY
    const openHistory = async (asset, type) => {
        setHistoryAsset(asset);
        setHistoryType(type);
        setHistoryError('');
        setHistoryLoading(true);
        setRepairHistory([]);
        setDamageHistory([]);

        try {
            const endpoint = type === 'repair'
                ? `${API_URL}/repair/history?assetId=${asset._id}`
                : `${API_URL}/damage/history?assetId=${asset._id}`;

            const response = await fetch(endpoint, {
                method: 'GET',
                headers: getHeaders(),
                cache: 'no-store'
            });

            const data = await response.json();

            if (!response.ok || data.success === false) {
                throw new Error(data.message || 'Failed to load history.');
            }

            if (type === 'repair') {
                setRepairHistory(
                    getResponseList(data, 'repairs').length
                        ? getResponseList(data, 'repairs')
                        : getResponseList(data, 'history')
                );
            } else {
                setDamageHistory(
                    getResponseList(data, 'history').length
                        ? getResponseList(data, 'history')
                        : getResponseList(data, 'damageHistory')
                );
            }

        } catch (error) {
            console.error('HISTORY FETCH ERROR:', error);
            setHistoryError(error.message || 'Unable to load history.');

        } finally {
            setHistoryLoading(false);
        }
    };

    // CLOSE HISTORY MODAL
    const closeHistory = () => {
        setHistoryType('');
        setHistoryAsset(null);
        setRepairHistory([]);
        setDamageHistory([]);
        setHistoryError('');
    };

    // GET ACTIVE REPAIR ID FROM ASSET HISTORY
    const getActiveRepairId = async (asset) => {
        try {
            const response = await fetch(
                `${API_URL}/repair/history?assetId=${asset._id}&status=In%20Progress`,
                {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to find active repair.');
            }

            const repairs =
                getResponseList(data, 'repairs').length
                    ? getResponseList(data, 'repairs')
                    : getResponseList(data, 'history');

            const activeRepair = repairs.find(
                repair => repair.status === 'In Progress'
            );

            if (!activeRepair?._id) {
                window.alert('এই Asset-এর Active Repair Record পাওয়া যায়নি।');
                return;
            }

            openCompleteRepairForm({
                ...asset,
                activeRepairId: activeRepair._id
            });

        } catch (error) {
            window.alert(error.message || 'Unable to find active repair.');
        }
    };

    const statCards = [
        { label: 'Total Assets', value: stats.total, accent: 'bg-blue-400', textColor: 'text-white', labelColor: 'text-slate-400', delay: 0 },
        { label: 'Assigned', value: stats.assigned, accent: 'bg-sky-400', textColor: 'text-blue-300', labelColor: 'text-blue-300/80', delay: 60 },
        { label: 'Damaged', value: stats.damaged, accent: 'bg-rose-400', textColor: 'text-rose-300', labelColor: 'text-rose-300/80', delay: 120 },
        { label: 'Under Repair', value: stats.underRepair, accent: 'bg-amber-400', textColor: 'text-amber-300', labelColor: 'text-amber-300/80', delay: 180 },
        { label: 'Returned', value: stats.returned, accent: 'bg-violet-400', textColor: 'text-violet-300', labelColor: 'text-violet-300/80', delay: 240 }
    ];

    return (
        <div className="flex min-h-screen bg-[#141a2b] text-white">
            <AdminSidebar />

            <main className="min-w-0 w-full flex-1 lg:ml-64">

                {/* STICKY GLASS TOPBAR */}
                <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/5 bg-[#1a2236]/90 px-4 py-4 backdrop-blur-md sm:px-6 lg:px-8">
                    <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400 sm:text-xs">
                            United Medical College / Admin
                        </p>
                        <h2 className="mt-0.5 truncate text-lg font-bold text-white sm:text-xl">
                            Asset Management
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={fetchAssets}
                        disabled={loading}
                        className="group inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#212b42] px-4 py-2.5 text-sm font-bold text-slate-200 transition-all duration-300 hover:border-amber-400 hover:bg-amber-400 hover:text-slate-950 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : 'transition-transform duration-500 group-hover:rotate-180'}`} />
                        <span className="hidden sm:inline">{loading ? 'Refreshing...' : 'Refresh Assets'}</span>
                    </button>
                </header>

                <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">

                    {/* PAGE INTRO */}
                    <ScrollReveal className="mb-7">
                        <div className="mb-2 flex items-center gap-2">
                            <span className="relative flex h-2.5 w-2.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400"></span>
                            </span>
                            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                                Live Asset Telemetry
                            </p>
                        </div>

                        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                            Asset Management
                        </h1>

                        <p className="mt-1.5 text-sm text-slate-400">
                            Manage assigned assets, departments, damage and repair records.
                        </p>
                    </ScrollReveal>

                    {/* ERROR MESSAGE */}
                    {error && (
                        <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 sm:flex-row sm:items-center">
                            <p className="text-sm font-semibold text-rose-300">{error}</p>

                            <button
                                type="button"
                                onClick={fetchAssets}
                                className="rounded-xl bg-rose-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-rose-400"
                            >
                                Try Again
                            </button>
                        </div>
                    )}

                    {/* STATISTICS */}
                    <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                        {statCards.map((card) => (
                            <ScrollReveal
                                key={card.label}
                                delay={card.delay}
                                className="group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-500 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d]"
                            >
                                <div className={`absolute left-0 top-0 h-1 w-full ${card.accent} opacity-80`} />
                                <div className="flex items-center justify-between">
                                    <p className={`text-xs font-semibold uppercase tracking-wider ${card.labelColor}`}>
                                        {card.label}
                                    </p>
                                    <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 opacity-75" />
                                </div>
                                <h2 className={`mt-3 text-3xl font-extrabold tracking-tight ${card.textColor}`}>
                                    <AnimatedNumber value={card.value} />
                                </h2>
                            </ScrollReveal>
                        ))}
                    </div>

                    {/* PRODUCT INVENTORY */}
                    <ScrollReveal
                        delay={120}
                        className="overflow-hidden rounded-3xl border border-white/5 bg-[#212b42]"
                    >

                        {/* SECTION HEADER */}
                        <div className="border-b border-white/5 p-5 sm:p-6">

                            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                <div>
                                    <div className="flex items-center gap-2.5">
                                        <span className="h-6 w-1.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)]" />
                                        <h2 className="text-lg font-bold text-white">
                                            Product Inventory
                                        </h2>
                                    </div>

                                    <p className="ml-4 mt-1.5 text-xs text-slate-400">
                                        {departmentFilter
                                            ? 'Showing assets assigned to the selected department.'
                                            : 'Same products are grouped together with their individual assets.'}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <span className="rounded-xl border border-amber-400/20 bg-amber-400/15 px-3.5 py-2 text-xs font-bold text-amber-300">
                                        {productStats.products} Products
                                    </span>

                                    <span className="rounded-xl border border-blue-400/20 bg-blue-500/20 px-3.5 py-2 text-xs font-bold text-blue-300">
                                        {productStats.assets} Assets
                                    </span>
                                </div>
                            </div>

                            {/* SEARCH AND FILTERS */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Search Product, Asset ID, Serial..."
                                    className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all duration-200 focus:border-amber-400"
                                />

                                <select
                                    value={departmentFilter}
                                    onChange={handleDepartmentChange}
                                    className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition-all duration-200 focus:border-amber-400"
                                >
                                    <option value="">All Departments</option>

                                    {departments.map((department) => (
                                        <option key={department._id} value={department._id}>
                                            {department.name}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={roomFilter}
                                    onChange={(e) => setRoomFilter(e.target.value)}
                                    disabled={
                                        Boolean(departmentFilter) &&
                                        filteredRooms.length === 0
                                    }
                                    className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition-all duration-200 focus:border-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <option value="">All Rooms</option>

                                    {filteredRooms.map((room) => (
                                        <option key={room._id} value={room._id}>
                                            {room.name}
                                            {room.roomNumber ? ` (${room.roomNumber})` : ''}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition-all duration-200 focus:border-amber-400"
                                >
                                    <option value="">All Statuses</option>

                                    {(departmentFilter
                                        ? DEPARTMENT_ASSET_STATUSES
                                        : STATUSES
                                    ).map((status) => (
                                        <option key={status} value={status}>
                                            {status}
                                        </option>
                                    ))}
                                </select>

                            </div>

                            {(searchTerm || departmentFilter || roomFilter || statusFilter) && (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="mt-3 text-sm font-bold text-amber-400 transition-colors hover:text-amber-300"
                                >
                                    Clear All Filters
                                </button>
                            )}

                            {departmentFilter && (
                                <p className="mt-3 rounded-2xl border border-blue-400/20 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-300">
                                    Department view shows currently assigned, damaged and under-repair assets only.
                                </p>
                            )}

                        </div>

                        {/* PRODUCT CARD CONTENT */}
                        <div className="p-5 sm:p-6">

                            {loading && assets.length === 0 ? (
                                <div className="py-16 text-center">
                                    <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-amber-400"></div>
                                    <p className="animate-pulse text-sm font-medium text-slate-400">Loading assets...</p>
                                </div>
                            ) : groupedAssets.length === 0 ? (
                                <div className="py-16 text-center">
                                    <div className="mb-4 flex justify-center">
                                        <PackageOpen className="h-14 w-14 text-slate-600" />
                                    </div>
                                    <h3 className="text-lg font-bold text-white">No Assets Found</h3>
                                    <p className="mt-2 text-sm text-slate-400">
                                        {departmentFilter
                                            ? 'No currently assigned assets were found in this department.'
                                            : 'No assigned, damaged, under-repair or returned assets found.'}
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-sm font-bold text-slate-200">
                                            Product Groups
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            Showing {groupedAssets.length} product(s) with {filteredAssets.length} asset(s)
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">

                                        {groupedAssets.map((group, index) => {
                                            const product = group.product;
                                            const productAssets = group.assets;
                                            const counts = getProductCounts(productAssets);

                                            return (
                                                <ScrollReveal
                                                    key={group.key}
                                                    delay={Math.min(index * 60, 360)}
                                                    direction="zoom"
                                                    className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/5 bg-[#1a2236] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/30 hover:shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
                                                >
                                                    <div className="absolute left-0 top-0 h-1 w-full bg-amber-400 opacity-80" />

                                                    <div className="border-b border-white/5 bg-gradient-to-br from-[#26324d]/80 to-transparent p-5">
                                                        <div className="mb-3 flex items-start justify-between gap-3">
                                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110">
                                                                <Laptop className="h-6 w-6" />
                                                            </div>

                                                            <span className="rounded-full border border-blue-400/20 bg-blue-500/20 px-3 py-1.5 text-xs font-bold text-blue-300">
                                                                {productAssets.length} Asset{productAssets.length !== 1 ? 's' : ''}
                                                            </span>
                                                        </div>

                                                        <h3 className="break-words text-lg font-bold text-white">
                                                            {product.name}
                                                        </h3>

                                                        <p className="mt-1 text-sm text-slate-400">
                                                            {[product.brand, product.model].filter(Boolean).join(' / ') || 'No brand/model information'}
                                                        </p>

                                                        {product.sku && (
                                                            <p className="mt-2.5 inline-flex rounded-lg border border-white/10 bg-[#141a2b] px-2.5 py-1 text-xs font-semibold text-slate-300">
                                                                SKU: {product.sku}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {/* PRODUCT STATUS COUNTS */}
                                                    <div className="grid grid-cols-2 gap-2.5 p-4">

                                                        <div className="rounded-2xl border border-blue-400/15 bg-blue-500/10 p-3 transition-colors hover:bg-blue-500/15">
                                                            <p className="text-[11px] font-semibold text-blue-300">Assigned</p>
                                                            <p className="mt-1 text-2xl font-extrabold text-white">
                                                                {counts.assigned}
                                                            </p>
                                                        </div>

                                                        <div className="rounded-2xl border border-rose-400/15 bg-rose-500/10 p-3 transition-colors hover:bg-rose-500/15">
                                                            <p className="text-[11px] font-semibold text-rose-300">Damaged</p>
                                                            <p className="mt-1 text-2xl font-extrabold text-white">
                                                                {counts.damaged}
                                                            </p>
                                                        </div>

                                                        <div className="rounded-2xl border border-amber-400/15 bg-amber-500/10 p-3 transition-colors hover:bg-amber-500/15">
                                                            <p className="text-[11px] font-semibold text-amber-300">Under Repair</p>
                                                            <p className="mt-1 text-2xl font-extrabold text-white">
                                                                {counts.underRepair}
                                                            </p>
                                                        </div>

                                                        <div className="rounded-2xl border border-violet-400/15 bg-violet-500/10 p-3 transition-colors hover:bg-violet-500/15">
                                                            <p className="text-[11px] font-semibold text-violet-300">Returned</p>
                                                            <p className="mt-1 text-2xl font-extrabold text-white">
                                                                {counts.returned}
                                                            </p>
                                                        </div>

                                                    </div>

                                                    {/* ASSET PREVIEW */}
                                                    <div className="flex-1 px-4 pb-4">
                                                        <div className="mb-3 flex items-center justify-between">
                                                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Asset Preview</h4>
                                                            <span className="text-[11px] text-slate-500">Latest IDs</span>
                                                        </div>

                                                        <div className="space-y-2">
                                                            {productAssets.slice(0, 2).map((asset) => (
                                                                <div
                                                                    key={asset._id}
                                                                    className="rounded-2xl border border-white/5 bg-[#141a2b] p-3 transition-colors hover:border-amber-400/20"
                                                                >
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <p className="min-w-0 break-all text-xs font-bold text-amber-300">
                                                                            {asset.assetId || 'No Asset ID'}
                                                                        </p>

                                                                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${getStatusStyle(asset.status)}`}>
                                                                            {asset.status || 'Unknown'}
                                                                        </span>
                                                                    </div>

                                                                    <p className="mt-1 truncate text-xs text-slate-400">
                                                                        Serial: {asset.serialNumber || 'N/A'}
                                                                    </p>
                                                                </div>
                                                            ))}

                                                            {productAssets.length > 2 && (
                                                                <p className="pt-1 text-center text-xs font-medium text-slate-500">
                                                                    + {productAssets.length - 2} more asset(s)
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="border-t border-white/5 bg-[#141a2b]/60 p-4">
                                                        <button
                                                            type="button"
                                                            onClick={() => openProductDetails(group)}
                                                            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/10 transition-all duration-200 hover:bg-amber-300 active:scale-[0.98]"
                                                        >
                                                            View All Assets
                                                            <ArrowRight className="h-4 w-4" />
                                                        </button>
                                                    </div>

                                                </ScrollReveal>
                                            );
                                        })}

                                    </div>
                                </>
                            )}

                        </div>
                    </ScrollReveal>
                </div>

                {/* FOOTER */}
                <footer className="mt-8 border-t border-white/5 bg-[#1a2236] px-5 py-5 text-center sm:px-8">
                    <p className="text-xs text-slate-500">
                        © 2026 United Medical College | IT Asset Management System
                    </p>
                </footer>

                {/* PRODUCT ASSET DETAILS MODAL */}
                {selectedProduct && (
                    <div
                        className="animate-fade-in fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
                        onClick={closeProductDetails}
                    >
                        <div
                            className="animate-fade-up max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-3xl border border-white/10 bg-[#1a2236] shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >

                            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#1a2236]/95 p-5 backdrop-blur-md">
                                <div className="min-w-0">
                                    <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                                        Product Asset Details
                                    </p>

                                    <h2 className="mt-1 text-xl font-bold text-white">
                                        {selectedProduct.product.name}
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-400">
                                        {[selectedProduct.product.brand, selectedProduct.product.model].filter(Boolean).join(' / ') || 'Product information'}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={closeProductDetails}
                                    className="shrink-0 rounded-xl border border-white/10 bg-[#212b42] p-2.5 text-slate-300 transition-colors hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-rose-300"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3 border-b border-white/5 bg-[#141a2b] p-5 sm:grid-cols-4">

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs text-slate-400">Total Assets</p>
                                    <p className="mt-1 text-2xl font-extrabold text-white">
                                        {selectedProduct.assets.length}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-blue-400/20 bg-blue-500/10 p-4">
                                    <p className="text-xs text-blue-300">Assigned</p>
                                    <p className="mt-1 text-2xl font-extrabold text-white">
                                        {getProductCounts(selectedProduct.assets).assigned}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4">
                                    <p className="text-xs text-rose-300">Damaged</p>
                                    <p className="mt-1 text-2xl font-extrabold text-white">
                                        {getProductCounts(selectedProduct.assets).damaged}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-amber-400/20 bg-amber-500/10 p-4">
                                    <p className="text-xs text-amber-300">Under Repair</p>
                                    <p className="mt-1 text-2xl font-extrabold text-white">
                                        {getProductCounts(selectedProduct.assets).underRepair}
                                    </p>
                                </div>

                            </div>

                            <div className="p-5">
                                <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                    <div>
                                        <h3 className="text-base font-bold text-white">Individual Assets</h3>
                                        <p className="mt-1 text-xs text-slate-400">All assets belonging to this product.</p>
                                    </div>

                                    <span className="text-sm font-semibold text-amber-400">
                                        {selectedProduct.assets.length} asset(s)
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

                                    {selectedProduct.assets.map((asset, index) => (
                                        <div
                                            key={asset._id}
                                            className="rounded-2xl border border-white/5 border-l-4 border-l-amber-400 bg-[#212b42] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/15 hover:bg-[#26324d]"
                                        >

                                            <div className="mb-3 flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="text-xs font-medium text-slate-400">Asset #{index + 1}</p>
                                                    <p className="mt-1 break-all text-sm font-bold text-amber-300">
                                                        {asset.assetId || 'N/A'}
                                                    </p>
                                                </div>

                                                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(asset.status)}`}>
                                                    {asset.status || 'Unknown'}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <p className="text-xs text-slate-400">Serial Number</p>
                                                    <p className="mt-1 break-all text-sm font-semibold text-white">
                                                        {asset.serialNumber || 'N/A'}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-400">Assigned Date</p>
                                                    <p className="mt-1 text-sm font-semibold text-white">
                                                        {formatDate(asset.assignedDate)}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-400">Department</p>
                                                    <p className="mt-1 text-sm font-semibold text-white">
                                                        {asset.department?.name || 'N/A'}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-400">Room</p>
                                                    <p className="mt-1 text-sm font-semibold text-white">
                                                        {asset.room?.name || 'N/A'}
                                                        {asset.room?.roomNumber ? ` (${asset.room.roomNumber})` : ''}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-4 border-t border-white/5 pt-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedAsset(asset)}
                                                    className="w-full rounded-xl border border-amber-400/30 bg-amber-400/15 px-3 py-2.5 text-xs font-bold text-amber-300 transition-all duration-200 hover:bg-amber-400 hover:text-slate-950 active:scale-[0.98]"
                                                >
                                                    View Full Details & Manage
                                                </button>
                                            </div>

                                        </div>
                                    ))}

                                </div>
                            </div>

                            <div className="flex justify-end border-t border-white/10 bg-[#141a2b] p-5">
                                <button
                                    type="button"
                                    onClick={closeProductDetails}
                                    className="rounded-2xl border border-white/10 bg-[#212b42] px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-white/10 active:scale-95"
                                >
                                    Close
                                </button>
                            </div>

                        </div>
                    </div>
                )}

                {/* INDIVIDUAL ASSET DETAILS MODAL */}
                {selectedAsset && (
                    <div
                        className="animate-fade-in fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                        onClick={() => setSelectedAsset(null)}
                    >
                        <div
                            className="animate-fade-up max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-[#1a2236] shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >

                            <div className="flex items-center justify-between border-b border-white/10 p-5">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-widest text-amber-400">UMC IT ASSET</p>
                                    <h2 className="mt-1 text-xl font-bold text-white">Asset Details</h2>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedAsset(null)}
                                    className="rounded-xl border border-white/10 bg-[#212b42] p-2.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2">

                                <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
                                    <p className="text-xs font-medium text-amber-300/80">Asset ID</p>
                                    <p className="mt-1 break-all font-bold text-amber-300">
                                        {selectedAsset.assetId || 'N/A'}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">Status</p>
                                    <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(selectedAsset.status)}`}>
                                        {selectedAsset.status || 'Unknown'}
                                    </span>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">Asset Name</p>
                                    <p className="mt-1 font-semibold text-white">
                                        {selectedAsset.name || selectedAsset.stockItem?.name || 'N/A'}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">Serial Number</p>
                                    <p className="mt-1 break-all font-semibold text-white">
                                        {selectedAsset.serialNumber || 'N/A'}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">Brand</p>
                                    <p className="mt-1 font-semibold text-white">
                                        {selectedAsset.brand || selectedAsset.stockItem?.brand || 'N/A'}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">Model</p>
                                    <p className="mt-1 font-semibold text-white">
                                        {selectedAsset.model || selectedAsset.stockItem?.model || 'N/A'}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">SKU</p>
                                    <p className="mt-1 break-all font-semibold text-white">
                                        {selectedAsset.sku || selectedAsset.stockItem?.sku || 'N/A'}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">Department</p>
                                    <p className="mt-1 font-semibold text-white">
                                        {selectedAsset.department?.name || 'N/A'}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">Room</p>
                                    <p className="mt-1 font-semibold text-white">
                                        {selectedAsset.room?.name || 'N/A'}
                                        {selectedAsset.room?.roomNumber ? ` (${selectedAsset.room.roomNumber})` : ''}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4">
                                    <p className="text-xs font-medium text-slate-400">Assigned Date</p>
                                    <p className="mt-1 font-semibold text-white">
                                        {formatDate(selectedAsset.assignedDate)}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-white/5 bg-[#212b42] p-4 sm:col-span-2">
                                    <p className="text-xs font-medium text-slate-400">Description / Notes</p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-200">
                                        {selectedAsset.description || 'No additional notes.'}
                                    </p>
                                </div>

                            </div>

                            {/* DAMAGE AND REPAIR ACTIONS */}
                            <div className="border-t border-white/10 bg-[#141a2b] p-5">
                                <h3 className="mb-3 text-sm font-bold text-white">
                                    Damage & Repair Management
                                </h3>

                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">

                                    {selectedAsset.status === 'Assigned' && (
                                        <button
                                            type="button"
                                            onClick={() => openDamageForm(selectedAsset)}
                                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500 px-4 py-3 text-sm font-bold text-white transition-all hover:bg-rose-400 active:scale-[0.98]"
                                        >
                                            <AlertTriangle className="h-4 w-4" />
                                            Mark as Damaged
                                        </button>
                                    )}

                                    {['Assigned', 'Damaged'].includes(selectedAsset.status) && (
                                        <button
                                            type="button"
                                            onClick={() => openRepairForm(selectedAsset)}
                                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 transition-all hover:bg-amber-300 active:scale-[0.98]"
                                        >
                                            <Wrench className="h-4 w-4" />
                                            Send to Repair
                                        </button>
                                    )}

                                    {selectedAsset.status === 'Under Repair' && (
                                        <button
                                            type="button"
                                            onClick={() => getActiveRepairId(selectedAsset)}
                                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-bold text-white transition-all hover:bg-emerald-400 active:scale-[0.98]"
                                        >
                                            <CheckCircle2 className="h-4 w-4" />
                                            Complete Repair
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => openHistory(selectedAsset, 'repair')}
                                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-blue-400/20 bg-blue-500/15 px-4 py-3 text-sm font-bold text-blue-300 transition-all hover:bg-blue-500/25 active:scale-[0.98]"
                                    >
                                        <History className="h-4 w-4" />
                                        Repair History
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => openHistory(selectedAsset, 'damage')}
                                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-400/20 bg-rose-500/15 px-4 py-3 text-sm font-bold text-rose-300 transition-all hover:bg-rose-500/25 active:scale-[0.98]"
                                    >
                                        <FileText className="h-4 w-4" />
                                        Damage History
                                    </button>

                                </div>
                            </div>

                            <div className="flex justify-end border-t border-white/10 p-5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedAsset(null)}
                                    className="rounded-2xl border border-white/10 bg-[#212b42] px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-white/10 active:scale-95"
                                >
                                    Close
                                </button>
                            </div>

                        </div>
                    </div>
                )}

                {/* DAMAGE / REPAIR ACTION MODAL */}
                {actionType && actionAsset && (
                    <div className="animate-fade-in fixed inset-0 z-[130] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
                        <div className="animate-fade-up max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/10 bg-[#1a2236] shadow-2xl">

                            <div className="flex items-center justify-between border-b border-white/10 p-5">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                                        Asset Management
                                    </p>

                                    <h2 className="mt-1 text-xl font-bold text-white">
                                        {actionType === 'damage' && 'Mark Asset as Damaged'}
                                        {actionType === 'repair' && 'Send Asset to Repair'}
                                        {actionType === 'complete' && 'Complete Repair'}
                                    </h2>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {actionAsset.assetId} · {actionAsset.serialNumber || 'No Serial Number'}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={resetActionForm}
                                    className="rounded-xl border border-white/10 bg-[#212b42] p-2.5 text-slate-300 transition-colors hover:bg-white/10"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <form onSubmit={submitAssetAction} className="space-y-4 p-5">

                                {actionError && (
                                    <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-sm font-semibold text-rose-300">
                                        {actionError}
                                    </div>
                                )}

                                {actionType === 'damage' && (
                                    <>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Damage Description *
                                            </label>
                                            <textarea
                                                required
                                                rows={4}
                                                value={damageDescription}
                                                onChange={(e) => setDamageDescription(e.target.value)}
                                                placeholder="Describe what happened to this asset..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-rose-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Additional Notes
                                            </label>
                                            <textarea
                                                rows={3}
                                                value={damageNotes}
                                                onChange={(e) => setDamageNotes(e.target.value)}
                                                placeholder="Optional notes..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-rose-400"
                                            />
                                        </div>
                                    </>
                                )}

                                {actionType === 'repair' && (
                                    <>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Problem / Issue Description *
                                            </label>
                                            <textarea
                                                required
                                                rows={3}
                                                value={issueDescription}
                                                onChange={(e) => setIssueDescription(e.target.value)}
                                                placeholder="Describe the problem..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Repair Provider
                                            </label>
                                            <input
                                                value={repairProvider}
                                                onChange={(e) => setRepairProvider(e.target.value)}
                                                placeholder="Repair shop / company"
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Technician
                                            </label>
                                            <input
                                                value={technician}
                                                onChange={(e) => setTechnician(e.target.value)}
                                                placeholder="Technician name"
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Estimated Cost
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={estimatedCost}
                                                onChange={(e) => setEstimatedCost(e.target.value)}
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition-all focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Notes
                                            </label>
                                            <textarea
                                                rows={2}
                                                value={repairNotes}
                                                onChange={(e) => setRepairNotes(e.target.value)}
                                                placeholder="Additional notes..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-amber-400"
                                            />
                                        </div>
                                    </>
                                )}

                                {actionType === 'complete' && (
                                    <>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Repair Result *
                                            </label>
                                            <select
                                                value={repairResult}
                                                onChange={(e) => setRepairResult(e.target.value)}
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition-all focus:border-emerald-400"
                                            >
                                                <option value="Successful">Successful - Return to Stock</option>
                                                <option value="Unsuccessful">Unsuccessful - Mark Damaged</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Actual Repair Cost
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={actualCost}
                                                onChange={(e) => setActualCost(e.target.value)}
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition-all focus:border-emerald-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Repair Result Notes
                                            </label>
                                            <textarea
                                                rows={3}
                                                value={resultNotes}
                                                onChange={(e) => setResultNotes(e.target.value)}
                                                placeholder="Describe the repair result..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-emerald-400"
                                            />
                                        </div>

                                        <div className={`rounded-2xl border p-3.5 text-sm transition-colors duration-200 ${
                                            repairResult === 'Successful'
                                                ? 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300'
                                                : 'border-rose-400/20 bg-rose-500/10 text-rose-300'
                                        }`}>
                                            {repairResult === 'Successful'
                                                ? 'Successful হলে Asset Available Stock-এ ফিরে যাবে।'
                                                : 'Unsuccessful হলে Asset Damaged অবস্থায় থাকবে।'}
                                        </div>
                                    </>
                                )}

                                <div className="flex flex-col-reverse gap-2.5 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={resetActionForm}
                                        disabled={actionLoading}
                                        className="rounded-2xl border border-white/10 bg-[#212b42] px-5 py-2.5 text-sm font-bold text-slate-200 transition-colors hover:bg-white/10"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={actionLoading}
                                        className={`rounded-2xl px-6 py-2.5 text-sm font-extrabold transition-all active:scale-95 disabled:opacity-50 ${
                                            actionType === 'damage'
                                                ? 'bg-rose-500 text-white hover:bg-rose-400'
                                                : actionType === 'repair'
                                                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                                    : 'bg-emerald-500 text-white hover:bg-emerald-400'
                                        }`}
                                    >
                                        {actionLoading ? 'Processing...' : 'Confirm'}
                                    </button>
                                </div>

                            </form>
                        </div>
                    </div>
                )}

                {/* REPAIR / DAMAGE HISTORY MODAL */}
                {historyType && historyAsset && (
                    <div className="animate-fade-in fixed inset-0 z-[140] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
                        <div className="animate-fade-up max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/10 bg-[#1a2236] shadow-2xl">

                            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#1a2236]/95 p-5 backdrop-blur-md">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                                        {historyAsset.assetId}
                                    </p>

                                    <h2 className="mt-1 text-xl font-bold text-white">
                                        {historyType === 'repair' ? 'Repair History' : 'Damage History'}
                                    </h2>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {historyAsset.name || historyAsset.stockItem?.name || 'Asset'}
                                        {' · '}
                                        Serial: {historyAsset.serialNumber || 'N/A'}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={closeHistory}
                                    className="rounded-xl border border-white/10 bg-[#212b42] p-2.5 text-slate-300 transition-colors hover:bg-white/10"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="p-5">

                                {historyLoading ? (
                                    <div className="py-12 text-center">
                                        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-white/10 border-t-amber-400"></div>
                                        <p className="animate-pulse text-sm text-slate-400">Loading history...</p>
                                    </div>
                                ) : historyError ? (
                                    <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm font-semibold text-rose-300">
                                        {historyError}
                                    </div>
                                ) : historyType === 'repair' ? (
                                    repairHistory.length === 0 ? (
                                        <div className="py-12 text-center">
                                            <div className="mb-3 flex justify-center">
                                                <Wrench className="h-12 w-12 text-slate-600" />
                                            </div>
                                            <p className="font-bold text-white">No Repair History</p>
                                            <p className="mt-1 text-sm text-slate-400">
                                                No repair records found for this asset.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {repairHistory.map((repair) => (
                                                <div
                                                    key={repair._id}
                                                    className="rounded-2xl border border-white/5 bg-[#212b42] p-4 transition-all hover:border-white/15"
                                                >
                                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                        <div>
                                                            <p className="text-sm font-bold text-amber-300">
                                                                {repair.repairNumber || 'Repair Record'}
                                                            </p>
                                                            <p className="mt-1 text-xs text-slate-400">
                                                                Sent: {formatDateTime(repair.sentForRepairAt)}
                                                            </p>
                                                        </div>

                                                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                                                            repair.status === 'Successful'
                                                                ? 'border border-emerald-400/20 bg-emerald-500/20 text-emerald-300'
                                                                : repair.status === 'Unsuccessful'
                                                                    ? 'border border-rose-400/20 bg-rose-500/20 text-rose-300'
                                                                    : 'border border-amber-400/20 bg-amber-500/20 text-amber-300'
                                                        }`}>
                                                            {repair.status || 'Unknown'}
                                                        </span>
                                                    </div>

                                                    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                                                        <div>
                                                            <p className="text-xs text-slate-400">Problem Description</p>
                                                            <p className="mt-1 text-slate-200">{repair.issueDescription || 'N/A'}</p>
                                                        </div>

                                                        <div>
                                                            <p className="text-xs text-slate-400">Repair Provider</p>
                                                            <p className="mt-1 text-slate-200">{repair.repairProvider || 'N/A'}</p>
                                                        </div>

                                                        <div>
                                                            <p className="text-xs text-slate-400">Technician</p>
                                                            <p className="mt-1 text-slate-200">{repair.technician || 'N/A'}</p>
                                                        </div>

                                                        <div>
                                                            <p className="text-xs text-slate-400">Estimated Cost / Actual Cost</p>
                                                            <p className="mt-1 font-semibold text-white">
                                                                {repair.estimatedCost ?? 0} / {repair.actualCost ?? 0}
                                                            </p>
                                                        </div>

                                                        <div>
                                                            <p className="text-xs text-slate-400">Completed At</p>
                                                            <p className="mt-1 text-slate-200">{formatDateTime(repair.completedAt)}</p>
                                                        </div>

                                                        <div>
                                                            <p className="text-xs text-slate-400">Result Notes</p>
                                                            <p className="mt-1 text-slate-200">{repair.resultNotes || 'N/A'}</p>
                                                        </div>
                                                    </div>

                                                    {repair.notes && (
                                                        <div className="mt-3 border-t border-white/5 pt-3">
                                                            <p className="text-xs text-slate-400">Additional Notes</p>
                                                            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-200">{repair.notes}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )
                                ) : (
                                    damageHistory.length === 0 ? (
                                        <div className="py-12 text-center">
                                            <div className="mb-3 flex justify-center">
                                                <FileText className="h-12 w-12 text-slate-600" />
                                            </div>
                                            <p className="font-bold text-white">No Damage History</p>
                                            <p className="mt-1 text-sm text-slate-400">
                                                No damage records found for this asset.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {damageHistory.map((damage) => (
                                                <div
                                                    key={damage._id}
                                                    className="rounded-2xl border border-rose-400/20 bg-[#212b42] p-4 transition-all hover:border-rose-400/40"
                                                >
                                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                        <p className="text-sm font-bold text-rose-300">
                                                            {damage.source || 'Damage Record'}
                                                        </p>

                                                        <span className="rounded-full border border-rose-400/20 bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-300">
                                                            {damage.source === 'Repair Unsuccessful'
                                                                ? 'Repair Failed'
                                                                : 'Manual Damage'}
                                                        </span>
                                                    </div>

                                                    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                                                        <div>
                                                            <p className="text-xs text-slate-400">Damage Date</p>
                                                            <p className="mt-1 text-slate-200">{formatDateTime(damage.damagedAt)}</p>
                                                        </div>

                                                        <div>
                                                            <p className="text-xs text-slate-400">Previous Status</p>
                                                            <p className="mt-1 text-slate-200">{damage.previousStatus || 'N/A'}</p>
                                                        </div>

                                                        <div className="sm:col-span-2">
                                                            <p className="text-xs text-slate-400">Damage Description</p>
                                                            <p className="mt-1 whitespace-pre-wrap text-slate-200">
                                                                {damage.damageDescription || 'No description provided.'}
                                                            </p>
                                                        </div>

                                                        {damage.notes && (
                                                            <div className="sm:col-span-2">
                                                                <p className="text-xs text-slate-400">Notes</p>
                                                                <p className="mt-1 whitespace-pre-wrap text-slate-200">{damage.notes}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )
                                )}

                            </div>

                            <div className="flex justify-end border-t border-white/10 bg-[#141a2b] p-5">
                                <button
                                    type="button"
                                    onClick={closeHistory}
                                    className="rounded-2xl border border-white/10 bg-[#212b42] px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-white/10 active:scale-95"
                                >
                                    Close
                                </button>
                            </div>

                        </div>
                    </div>
                )}

            </main>

            <style>{`
                @keyframes fadeUp {
                    from {
                        opacity: 0;
                        transform: translateY(18px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes fadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }

                .animate-fade-up {
                    animation: fadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
                }

                .animate-fade-in {
                    animation: fadeIn 0.25s ease-out forwards;
                }
            `}</style>
        </div>
    );
};

export default AssetManagement;