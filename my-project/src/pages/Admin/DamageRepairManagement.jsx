import { useState, useEffect, useMemo, useRef } from 'react';
import {
    RefreshCw,
    AlertTriangle,
    Box,
    Wrench,
    ClipboardList,
    FolderOpen,
    CheckCircle2,
    XCircle,
    Search,
    X,
    Check,
    AlertCircle
} from 'lucide-react';
import AdminSidebar from '../../components/AdminSidebar.jsx';
import API_BASE_URL from '../../api.js';

const API_URL = `${API_BASE_URL}/assets`;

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
const StatCard = ({ title, value, subtitle, icon: Icon, iconBg, iconColor, valueColor, accent, delay = 0 }) => {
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
                    <p className="text-sm font-medium text-slate-400">{title}</p>
                    <h2 className={`mt-2 text-3xl font-extrabold ${valueColor}`}>
                        <AnimatedNumber value={value} trigger={isInView} />
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>
                </div>

                <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${iconBg} ${iconColor} transition-all duration-300 group-hover:scale-110 group-hover:rotate-6`}
                >
                    <Icon className="h-5 w-5" />
                </div>
            </div>
        </div>
    );
};

// DAMAGE & REPAIR MANAGEMENT - Search: DAMAGE REPAIR MANAGEMENT

const DamageRepairManagement = () => {
    const [assets, setAssets] = useState([]);
    const [repairs, setRepairs] = useState([]);
    const [damageHistory, setDamageHistory] = useState([]);

    const [activeTab, setActiveTab] = useState('Damaged Devices');
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const [selectedAsset, setSelectedAsset] = useState(null);
    const [selectedRepair, setSelectedRepair] = useState(null);

    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showActionModal, setShowActionModal] = useState(false);

    const [actionType, setActionType] = useState('');

    const [formData, setFormData] = useState({
        damageDescription: '',
        issueDescription: '',
        repairProvider: '',
        technician: '',
        estimatedCost: '0',
        actualCost: '0',
        status: 'Successful',
        notes: '',
        resultNotes: ''
    });

    // AUTH HEADERS
    const getHeaders = () => {
        const token = localStorage.getItem('pos-token');

        return {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        };
    };

    // API RESPONSE HELPER
    const getResponseData = (data, keys = []) => {
        if (Array.isArray(data)) return data;

        for (const key of keys) {
            if (Array.isArray(data?.[key])) {
                return data[key];
            }
        }

        return [];
    };

    // FETCH ALL MANAGEMENT DATA
    const fetchAllData = async () => {
        setLoading(true);
        setError('');

        try {
            const headers = getHeaders();

            const [
                assetsResponse,
                repairsResponse,
                damageResponse
            ] = await Promise.all([
                fetch(API_URL, { headers }),
                fetch(`${API_URL}/repair/history`, { headers }),
                fetch(`${API_URL}/damage/history`, { headers })
            ]);

            const assetsData = await assetsResponse.json();
            const repairsData = await repairsResponse.json();
            const damageData = await damageResponse.json();

            if (!assetsResponse.ok) {
                throw new Error(
                    assetsData.message || 'Failed to load assets'
                );
            }

            if (!repairsResponse.ok) {
                throw new Error(
                    repairsData.message || 'Failed to load repair history'
                );
            }

            if (!damageResponse.ok) {
                throw new Error(
                    damageData.message || 'Failed to load damage history'
                );
            }

            setAssets(getResponseData(assetsData, ['assets', 'data']));
            setRepairs(getResponseData(repairsData, ['repairs', 'data']));
            setDamageHistory(
                getResponseData(damageData, ['damageHistory', 'data'])
            );

        } catch (err) {
            console.error('Damage & Repair Fetch Error:', err);
            setError(err.message || 'Failed to load management data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
    }, []);

    // FORMAT DATE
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

    // FORMAT CURRENCY
    const formatCurrency = (amount) => {
        return `৳ ${Number(amount || 0).toLocaleString('en-BD')}`;
    };

    // GET STOCK UNIT
    const getStockUnit = (asset) => {
        if (!asset) return null;

        return typeof asset.stockUnit === 'object'
            ? asset.stockUnit
            : null;
    };

    // GET PRODUCT NAME
    const getProductName = (asset) => {
        const stockUnit = getStockUnit(asset);

        return (
            asset?.stockItem?.name ||
            stockUnit?.stockItem?.name ||
            asset?.productName ||
            asset?.name ||
            'Unknown Product'
        );
    };

    // GET SERIAL NUMBER
    const getSerialNumber = (asset) => {
        const stockUnit = getStockUnit(asset);

        return (
            stockUnit?.serialNumber ||
            asset?.serialNumber ||
            stockUnit?.unitCode ||
            asset?.assetId ||
            'N/A'
        );
    };

    // GET UNIT CODE
    const getUnitCode = (asset) => {
        const stockUnit = getStockUnit(asset);

        return (
            stockUnit?.unitCode ||
            asset?.unitCode ||
            'N/A'
        );
    };

    // GET DEPARTMENT
    const getDepartment = (asset) => {
        if (!asset?.department) return 'N/A';

        return typeof asset.department === 'object'
            ? asset.department.name || 'N/A'
            : 'N/A';
    };

    // GET ROOM
    const getRoom = (asset) => {
        if (!asset?.room) return 'N/A';

        return typeof asset.room === 'object'
            ? asset.room.name || asset.room.roomNumber || 'N/A'
            : 'N/A';
    };

    // GET ASSET ID
    const getAssetId = (asset) => {
        return asset?.assetId || 'N/A';
    };

    // GET ASSET REFERENCE ID
    const getAssetReference = (asset) => {
        return asset?._id || asset?.id;
    };

    // GET RELATED REPAIR
    const getActiveRepair = (asset) => {
        return repairs.find((repair) => {
            const repairAssetId =
                typeof repair.asset === 'object'
                    ? repair.asset?._id
                    : repair.asset;

            return (
                repairAssetId === getAssetReference(asset) &&
                repair.status === 'In Progress'
            );
        });
    };

    // STATUS BADGE (DARK THEME)
    const getStatusBadge = (status) => {
        const styles = {
            Assigned: 'bg-blue-500/15 text-blue-300 border-blue-400/25',
            Available: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
            Damaged: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
            'Under Repair': 'bg-amber-500/15 text-amber-300 border-amber-400/25',
            'In Progress': 'bg-amber-500/15 text-amber-300 border-amber-400/25',
            Successful: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
            Unsuccessful: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
            Returned: 'bg-violet-500/15 text-violet-300 border-violet-400/25'
        };

        return (
            <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                    styles[status] || 'border-white/10 bg-white/10 text-slate-300'
                }`}
            >
                <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
                {status || 'Unknown'}
            </span>
        );
    };

    // TAB DATA
    const tabs = [
        {
            name: 'Damaged Devices',
            icon: AlertTriangle,
            color: 'text-rose-400',
            count: assets.filter((asset) => asset.status === 'Damaged').length
        },
        {
            name: 'Assigned Devices',
            icon: Box,
            color: 'text-blue-400',
            count: assets.filter((asset) => asset.status === 'Assigned').length
        },
        {
            name: 'Repair In Progress',
            icon: Wrench,
            color: 'text-amber-400',
            count: assets.filter((asset) => asset.status === 'Under Repair').length
        },
        {
            name: 'Repair History',
            icon: ClipboardList,
            color: 'text-emerald-400',
            count: repairs.length
        },
        {
            name: 'Damage History',
            icon: FolderOpen,
            color: 'text-slate-400',
            count: damageHistory.length
        }
    ];

    // FILTERED DATA
    const filteredData = useMemo(() => {
        const search = searchTerm.toLowerCase().trim();

        let data = [];

        if (activeTab === 'Damaged Devices') {
            data = assets.filter(
                (asset) => asset.status === 'Damaged'
            );
        }

        if (activeTab === 'Assigned Devices') {
            data = assets.filter(
                (asset) => asset.status === 'Assigned'
            );
        }

        if (activeTab === 'Repair In Progress') {
            data = assets.filter(
                (asset) => asset.status === 'Under Repair'
            );
        }

        if (activeTab === 'Repair History') {
            data = repairs;
        }

        if (activeTab === 'Damage History') {
            data = damageHistory;
        }

        if (!search) return data;

        return data.filter((item) => {
            const asset =
                activeTab === 'Repair History' ||
                activeTab === 'Damage History'
                    ? item.asset
                    : item;

            const assetObject =
                typeof asset === 'object' ? asset : null;

            const productName = getProductName(assetObject).toLowerCase();

            const assetId = (
                assetObject?.assetId || ''
            ).toLowerCase();

            const serialNumber = getSerialNumber(assetObject).toLowerCase();

            const unitCode = getUnitCode(assetObject).toLowerCase();

            const repairNumber = (
                item.repairNumber || ''
            ).toLowerCase();

            const description = (
                item.issueDescription ||
                item.damageDescription ||
                ''
            ).toLowerCase();

            return (
                productName.includes(search) ||
                assetId.includes(search) ||
                serialNumber.includes(search) ||
                unitCode.includes(search) ||
                repairNumber.includes(search) ||
                description.includes(search)
            );
        });
    }, [
        assets,
        repairs,
        damageHistory,
        activeTab,
        searchTerm
    ]);

    // DASHBOARD STATISTICS
    const totalDamaged = assets.filter(
        (asset) => asset.status === 'Damaged'
    ).length;

    const totalUnderRepair = assets.filter(
        (asset) => asset.status === 'Under Repair'
    ).length;

    const totalSuccessful = repairs.filter(
        (repair) => repair.status === 'Successful'
    ).length;

    const totalUnsuccessful = repairs.filter(
        (repair) => repair.status === 'Unsuccessful'
    ).length;

    // RESET FORM
    const resetForm = () => {
        setFormData({
            damageDescription: '',
            issueDescription: '',
            repairProvider: '',
            technician: '',
            estimatedCost: '0',
            actualCost: '0',
            status: 'Successful',
            notes: '',
            resultNotes: ''
        });
    };

    // OPEN DETAILS
    const openDetails = (asset) => {
        setSelectedAsset(asset);
        setShowDetailsModal(true);
    };

    // CLOSE DETAILS
    const closeDetails = () => {
        setSelectedAsset(null);
        setShowDetailsModal(false);
    };

    // OPEN DAMAGE MODAL
    const openDamageModal = (asset) => {
        setSelectedAsset(asset);
        setSelectedRepair(null);
        setActionType('damage');
        resetForm();
        setShowActionModal(true);
    };

    // OPEN REPAIR MODAL
    const openRepairModal = (asset) => {
        setSelectedAsset(asset);
        setSelectedRepair(null);
        setActionType('repair');
        resetForm();
        setShowActionModal(true);
    };

    // OPEN COMPLETE REPAIR MODAL
    const openCompleteRepairModal = (asset) => {
        const repair = getActiveRepair(asset);

        if (!repair) {
            setError('Active repair record was not found for this asset.');
            return;
        }

        setSelectedAsset(asset);
        setSelectedRepair(repair);
        setActionType('complete');
        resetForm();
        setShowActionModal(true);
    };

    // CLOSE ACTION MODAL
    const closeActionModal = () => {
        if (submitting) return;

        setShowActionModal(false);
        setSelectedAsset(null);
        setSelectedRepair(null);
        setActionType('');
        resetForm();
    };

    // HANDLE INPUT
    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // SUBMIT ACTION
    const handleSubmitAction = async (e) => {
        e.preventDefault();

        if (!selectedAsset) return;

        setSubmitting(true);
        setError('');
        setSuccessMessage('');

        try {
            const headers = getHeaders();

            let url = '';
            let method = '';
            let payload = {};

            if (actionType === 'damage') {
                url = `${API_URL}/${getAssetReference(selectedAsset)}/damage`;
                method = 'PATCH';

                payload = {
                    damageDescription: formData.damageDescription.trim(),
                    notes: formData.notes.trim()
                };

            } else if (actionType === 'repair') {
                if (!formData.issueDescription.trim()) {
                    throw new Error('Please enter the repair issue description.');
                }

                url = `${API_URL}/${getAssetReference(selectedAsset)}/repair`;
                method = 'POST';

                payload = {
                    issueDescription: formData.issueDescription.trim(),
                    repairProvider: formData.repairProvider.trim(),
                    technician: formData.technician.trim(),
                    estimatedCost: Number(formData.estimatedCost || 0),
                    notes: formData.notes.trim()
                };

            } else if (actionType === 'complete') {
                if (!selectedRepair?._id) {
                    throw new Error('Repair record not found.');
                }

                url = `${API_URL}/repair/${selectedRepair._id}/complete`;
                method = 'PATCH';

                payload = {
                    status: formData.status,
                    actualCost: Number(formData.actualCost || 0),
                    resultNotes: formData.resultNotes.trim()
                };
            }

            const response = await fetch(url, {
                method,
                headers,
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || 'Action could not be completed.'
                );
            }

            setSuccessMessage(
                result.message || 'Operation completed successfully.'
            );

            setShowActionModal(false);
            setSelectedAsset(null);
            setSelectedRepair(null);
            setActionType('');
            resetForm();

            await fetchAllData();

        } catch (err) {
            console.error('Damage & Repair Action Error:', err);
            setError(err.message || 'Something went wrong.');
        } finally {
            setSubmitting(false);
        }
    };

    // GET HISTORY FOR ASSET
    const getAssetRepairHistory = (asset) => {
        const assetId = getAssetReference(asset);

        return repairs.filter((repair) => {
            const repairAssetId =
                typeof repair.asset === 'object'
                    ? repair.asset?._id
                    : repair.asset;

            return repairAssetId === assetId;
        });
    };

    const getAssetDamageHistory = (asset) => {
        const assetId = getAssetReference(asset);

        return damageHistory.filter((damage) => {
            const damageAssetId =
                typeof damage.asset === 'object'
                    ? damage.asset?._id
                    : damage.asset;

            return damageAssetId === assetId;
        });
    };

    // TABLE ACTIONS
    const renderActions = (asset) => (
        <div className="flex flex-wrap items-center gap-2">
            <button
                type="button"
                onClick={() => openDetails(asset)}
                className="rounded-xl border border-white/10 bg-[#141a2b] px-3 py-2 text-xs font-semibold text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400/50 hover:bg-amber-400/10 hover:text-amber-300 active:scale-95"
            >
                View Details
            </button>

            {asset.status === 'Assigned' && (
                <>
                    <button
                        type="button"
                        onClick={() => openDamageModal(asset)}
                        className="rounded-xl border border-rose-400/20 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-500/25 active:scale-95"
                    >
                        Mark Damaged
                    </button>

                    <button
                        type="button"
                        onClick={() => openRepairModal(asset)}
                        className="rounded-xl border border-amber-400/20 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-500/25 active:scale-95"
                    >
                        Send to Repair
                    </button>
                </>
            )}

            {asset.status === 'Damaged' && (
                <button
                    type="button"
                    onClick={() => openRepairModal(asset)}
                    className="rounded-xl border border-amber-400/20 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-500/25 active:scale-95"
                >
                    Send to Repair
                </button>
            )}

            {asset.status === 'Under Repair' && (
                <button
                    type="button"
                    onClick={() => openCompleteRepairModal(asset)}
                    className="rounded-xl border border-emerald-400/20 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500/25 active:scale-95"
                >
                    Complete Repair
                </button>
            )}
        </div>
    );

    // ASSET TABLE
    const renderAssetTable = () => (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
                <thead>
                    <tr className="border-b border-white/5 bg-[#1a2236] text-[11px] uppercase tracking-wider text-slate-400">
                        <th className="px-5 py-4 font-bold">Product</th>
                        <th className="px-5 py-4 font-bold">Asset ID</th>
                        <th className="px-5 py-4 font-bold">Serial / Unit Code</th>
                        <th className="px-5 py-4 font-bold">Department</th>
                        <th className="px-5 py-4 font-bold">Room</th>
                        <th className="px-5 py-4 font-bold">Status</th>
                        <th className="px-5 py-4 font-bold">Actions</th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                    {filteredData.map((asset, index) => (
                        <tr
                            key={asset._id}
                            className="dr-fade-in transition hover:bg-white/5"
                            style={{ animationDelay: `${Math.min(index * 40, 350)}ms` }}
                        >
                            <td className="px-5 py-4">
                                <p className="font-semibold text-white">
                                    {getProductName(asset)}
                                </p>
                                <p className="mt-1 text-[11px] text-slate-500">
                                    Device information
                                </p>
                            </td>

                            <td className="px-5 py-4">
                                <span className="font-mono text-xs font-semibold text-amber-400">
                                    {getAssetId(asset)}
                                </span>
                            </td>

                            <td className="px-5 py-4">
                                <p className="text-xs font-medium text-slate-200">
                                    {getSerialNumber(asset)}
                                </p>
                                <p className="mt-1 font-mono text-[10px] text-slate-500">
                                    {getUnitCode(asset)}
                                </p>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                                {getDepartment(asset)}
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                                {getRoom(asset)}
                            </td>

                            <td className="px-5 py-4">
                                {getStatusBadge(asset.status)}
                            </td>

                            <td className="px-5 py-4">
                                {renderActions(asset)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {filteredData.length === 0 && (
                <div className="group dr-fade-in px-6 py-16 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#141a2b] text-slate-500 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                        <FolderOpen className="h-8 w-8" />
                    </div>
                    <h3 className="font-bold text-slate-200">
                        No Records Found
                    </h3>
                    <p className="mt-2 text-sm text-slate-500">
                        {searchTerm
                            ? 'No matching devices found. Try another search.'
                            : 'There are currently no devices in this section.'}
                    </p>
                </div>
            )}
        </div>
    );

    // HISTORY TABLE
    const renderHistoryTable = () => (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
                <thead>
                    <tr className="border-b border-white/5 bg-[#1a2236] text-[11px] uppercase tracking-wider text-slate-400">
                        <th className="px-5 py-4 font-bold">Product / Asset</th>
                        <th className="px-5 py-4 font-bold">
                            {activeTab === 'Repair History'
                                ? 'Repair Number'
                                : 'Damage Source'}
                        </th>
                        <th className="px-5 py-4 font-bold">Description</th>
                        <th className="px-5 py-4 font-bold">Date</th>
                        <th className="px-5 py-4 font-bold">Status</th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                    {filteredData.map((item, index) => {
                        const asset =
                            typeof item.asset === 'object'
                                ? item.asset
                                : null;

                        const status =
                            activeTab === 'Repair History'
                                ? item.status
                                : item.source;

                        return (
                            <tr
                                key={item._id}
                                className="dr-fade-in transition hover:bg-white/5"
                                style={{ animationDelay: `${Math.min(index * 40, 350)}ms` }}
                            >
                                <td className="px-5 py-4">
                                    <p className="font-semibold text-white">
                                        {getProductName(asset)}
                                    </p>
                                    <p className="mt-1 font-mono text-xs text-amber-400">
                                        {getAssetId(asset)}
                                    </p>
                                </td>

                                <td className="px-5 py-4 text-xs font-semibold text-slate-300">
                                    {activeTab === 'Repair History'
                                        ? item.repairNumber
                                        : item.source}
                                </td>

                                <td className="max-w-xs px-5 py-4 text-xs leading-5 text-slate-300">
                                    {item.issueDescription ||
                                        item.damageDescription ||
                                        item.resultNotes ||
                                        'N/A'}
                                </td>

                                <td className="px-5 py-4 text-xs text-slate-400">
                                    {formatDate(
                                        activeTab === 'Repair History'
                                            ? item.sentForRepairAt
                                            : item.damagedAt
                                    )}
                                </td>

                                <td className="px-5 py-4">
                                    {getStatusBadge(status)}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {filteredData.length === 0 && (
                <div className="group dr-fade-in px-6 py-16 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#141a2b] text-slate-500 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                        <ClipboardList className="h-8 w-8" />
                    </div>
                    <h3 className="font-bold text-slate-200">
                        No History Found
                    </h3>
                    <p className="mt-2 text-sm text-slate-500">
                        {searchTerm
                            ? 'No matching history records found.'
                            : 'No history records are available yet.'}
                    </p>
                </div>
            )}
        </div>
    );

    return (
        <div className="min-h-screen bg-[#141a2b] text-white">
            <AdminSidebar />

            <main className="min-h-screen lg:ml-64">
                <div className="mx-auto max-w-[1600px] p-4 pt-20 sm:p-6 lg:p-8 lg:pt-8">

                    {/* PAGE HEADER */}
                    <ScrollReveal className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div>
                            <div className="mb-2 flex items-center gap-2">
                                <span className="relative flex h-2.5 w-2.5">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400"></span>
                                </span>
                                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                                    UMC IT INVENTORY SYSTEM
                                </p>
                            </div>

                            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                                Damage & Repair Management
                            </h1>

                            <p className="mt-2 text-sm text-slate-400">
                                Monitor damaged devices, manage repairs and review service history.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={fetchAllData}
                            disabled={loading}
                            className="group flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#212b42] px-5 py-3 text-sm font-bold text-slate-200 transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-400 hover:bg-amber-400 hover:text-slate-950 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <RefreshCw
                                className={`h-4 w-4 ${
                                    loading
                                        ? 'animate-spin'
                                        : 'transition-transform duration-500 group-hover:rotate-180'
                                }`}
                            />
                            Refresh Data
                        </button>
                    </ScrollReveal>

                    {/* SUCCESS MESSAGE */}
                    {successMessage && (
                        <div className="group dr-fade-in mb-5 flex items-center justify-between rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                            <div className="flex items-center gap-2">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <Check className="h-3.5 w-3.5" />
                                </span>
                                <span>{successMessage}</span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSuccessMessage('')}
                                className="rounded-lg p-1 transition-transform duration-200 hover:scale-110 hover:rotate-90 hover:bg-emerald-500/20"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}

                    {/* ERROR MESSAGE */}
                    {error && (
                        <div className="group dr-fade-in mb-5 flex items-center justify-between rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            <div className="flex items-center gap-2">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/20 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <AlertCircle className="h-3.5 w-3.5" />
                                </span>
                                <span>{error}</span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setError('')}
                                className="rounded-lg p-1 transition-transform duration-200 hover:scale-110 hover:rotate-90 hover:bg-rose-500/20"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}

                    {/* STATISTICS */}
                    <div className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard
                            title="Total Damaged"
                            value={totalDamaged}
                            subtitle="Devices requiring attention"
                            icon={AlertTriangle}
                            iconBg="bg-rose-500/20"
                            iconColor="text-rose-300"
                            valueColor="text-rose-400"
                            accent="bg-rose-400"
                            delay={0}
                        />
                        <StatCard
                            title="Under Repair"
                            value={totalUnderRepair}
                            subtitle="Currently being repaired"
                            icon={Wrench}
                            iconBg="bg-amber-500/20"
                            iconColor="text-amber-300"
                            valueColor="text-amber-400"
                            accent="bg-amber-400"
                            delay={80}
                        />
                        <StatCard
                            title="Successful Repair"
                            value={totalSuccessful}
                            subtitle="Repairs completed successfully"
                            icon={CheckCircle2}
                            iconBg="bg-emerald-500/20"
                            iconColor="text-emerald-300"
                            valueColor="text-emerald-400"
                            accent="bg-emerald-400"
                            delay={160}
                        />
                        <StatCard
                            title="Unsuccessful Repair"
                            value={totalUnsuccessful}
                            subtitle="Repairs not completed successfully"
                            icon={XCircle}
                            iconBg="bg-slate-500/20"
                            iconColor="text-slate-300"
                            valueColor="text-white"
                            accent="bg-slate-400"
                            delay={240}
                        />
                    </div>

                    {/* MAIN MANAGEMENT PANEL */}
                    <ScrollReveal delay={120} className="overflow-hidden rounded-3xl border border-white/5 bg-[#212b42]">

                        {/* PANEL HEADER */}
                        <div className="border-b border-white/5 p-5 sm:p-6">
                            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                <div>
                                    <div className="flex items-center gap-2.5">
                                        <span className="h-6 w-1.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)]" />
                                        <h2 className="text-lg font-bold text-white">
                                            Device Management
                                        </h2>
                                    </div>
                                    <p className="ml-4 mt-1 text-xs text-slate-400">
                                        Select a section to manage devices and view records.
                                    </p>
                                </div>

                                <div className="group relative w-full lg:max-w-sm">
                                    <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-transform duration-300 group-focus-within:scale-110 group-focus-within:rotate-6 group-focus-within:text-amber-400" />

                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Search product, Asset ID, serial..."
                                        className="w-full rounded-2xl border border-white/10 bg-[#141a2b] py-3 pl-11 pr-10 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                    />

                                    {searchTerm && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchTerm('')}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-transform duration-200 hover:scale-110 hover:rotate-90 hover:bg-white/10 hover:text-white"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* TABS */}
                            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
                                {tabs.map((tab) => {
                                    const IconComponent = tab.icon;
                                    const isActive = activeTab === tab.name;

                                    return (
                                        <button
                                            key={tab.name}
                                            type="button"
                                            onClick={() => {
                                                setActiveTab(tab.name);
                                                setSearchTerm('');
                                            }}
                                            className={`group flex min-w-0 items-center justify-between gap-3 rounded-2xl border px-3 py-3 text-left text-xs font-bold transition-all duration-200 sm:px-4 sm:text-sm ${
                                                isActive
                                                    ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/15'
                                                    : 'border-white/10 bg-[#141a2b] text-slate-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-[#1a2236] hover:text-white'
                                            }`}
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <IconComponent
                                                    className={`h-4 w-4 shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${
                                                        isActive ? 'text-slate-950' : tab.color
                                                    }`}
                                                />
                                                <span className="truncate">
                                                    {tab.name}
                                                </span>
                                            </span>

                                            <span
                                                className={`flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold ${
                                                    isActive
                                                        ? 'bg-slate-950/15 text-slate-950'
                                                        : 'bg-white/10 text-slate-300'
                                                }`}
                                            >
                                                {tab.count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* TABLE HEADER */}
                        <div className="flex flex-col justify-between gap-2 border-b border-white/5 bg-[#1a2236]/60 px-5 py-4 sm:flex-row sm:items-center">
                            <div>
                                <h3 className="font-bold text-white">
                                    {activeTab}
                                </h3>
                                <p className="mt-1 text-xs text-slate-400">
                                    {filteredData.length} record(s) found
                                    {searchTerm ? ' for your search' : ''}
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="rounded-xl border border-amber-400/30 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-300">
                                    {activeTab}
                                </span>
                            </div>
                        </div>

                        {/* TABLE CONTENT */}
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-20">
                                <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-amber-400" />
                                <p className="mt-4 animate-pulse text-sm font-medium text-slate-400">
                                    Loading management data...
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Please wait a moment
                                </p>
                            </div>
                        ) : (
                            <>
                                {activeTab === 'Repair History' ||
                                activeTab === 'Damage History'
                                    ? renderHistoryTable()
                                    : renderAssetTable()}
                            </>
                        )}
                    </ScrollReveal>

                    {/* FOOTER NOTE */}
                    <ScrollReveal delay={180} className="mt-5 flex flex-col gap-2 rounded-2xl border border-white/5 bg-[#1a2236] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-slate-400">
                            <span className="font-semibold text-white">
                                UMC IT Inventory
                            </span>
                            {' '}· Damage & Repair Management
                        </p>

                        <p className="text-xs text-slate-500">
                            Use Refresh Data to load the latest records.
                        </p>
                    </ScrollReveal>
                </div>
            </main>

            {/* DETAILS MODAL */}
            {showDetailsModal && selectedAsset && (
                <div
                    className="dr-fade-in fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
                    onClick={closeDetails}
                >
                    <div
                        className="dr-modal-in my-auto w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-[#212b42] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-white/10 bg-[#1a2236] px-6 py-5 text-white">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                                    Device Information
                                </p>
                                <h2 className="mt-1 text-lg font-bold">
                                    Device Details
                                </h2>
                                <p className="mt-1 font-mono text-xs text-slate-400">
                                    {getAssetId(selectedAsset)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeDetails}
                                className="rounded-xl p-2 text-slate-300 transition-all duration-200 hover:scale-110 hover:rotate-90 hover:bg-white/10 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5 sm:p-6">

                            {/* DEVICE INFORMATION */}
                            <div>
                                <h3 className="mb-3 text-sm font-bold text-white">
                                    General Information
                                </h3>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {[
                                        ['Product Name', getProductName(selectedAsset)],
                                        ['Asset ID', getAssetId(selectedAsset)],
                                        ['Serial Number', getSerialNumber(selectedAsset)],
                                        ['Unit Code', getUnitCode(selectedAsset)],
                                        ['Department', getDepartment(selectedAsset)],
                                        ['Room', getRoom(selectedAsset)],
                                        ['Status', selectedAsset.status || 'N/A'],
                                        ['Assigned Date', formatDate(selectedAsset.assignedDate)]
                                    ].map(([label, value]) => (
                                        <div
                                            key={label}
                                            className="rounded-2xl border border-white/5 bg-[#141a2b] p-4 transition hover:border-white/15"
                                        >
                                            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                                                {label}
                                            </p>
                                            <p className="mt-2 break-words text-sm font-semibold text-white">
                                                {value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* REPAIR HISTORY */}
                            <div>
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="text-sm font-bold text-white">
                                        Repair History
                                    </h3>
                                    <span className="rounded-full border border-amber-400/20 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                                        {getAssetRepairHistory(selectedAsset).length} Record(s)
                                    </span>
                                </div>

                                <div className="space-y-3">
                                    {getAssetRepairHistory(selectedAsset).map((repair) => (
                                        <div
                                            key={repair._id}
                                            className="rounded-2xl border border-white/5 bg-[#141a2b] p-4 transition hover:border-white/15"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="font-mono text-xs font-bold text-amber-400">
                                                    {repair.repairNumber}
                                                </p>
                                                {getStatusBadge(repair.status)}
                                            </div>

                                            <p className="mt-3 text-sm leading-6 text-slate-200">
                                                {repair.issueDescription}
                                            </p>

                                            <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl bg-[#1a2236] p-3 text-xs text-slate-400 sm:grid-cols-2">
                                                <p>
                                                    <span className="font-semibold text-slate-200">Sent:</span>
                                                    {' '}{formatDate(repair.sentForRepairAt)}
                                                </p>
                                                <p>
                                                    <span className="font-semibold text-slate-200">Completed:</span>
                                                    {' '}{formatDate(repair.completedAt)}
                                                </p>
                                                <p>
                                                    <span className="font-semibold text-slate-200">Provider:</span>
                                                    {' '}{repair.repairProvider || 'N/A'}
                                                </p>
                                                <p>
                                                    <span className="font-semibold text-slate-200">Actual Cost:</span>
                                                    {' '}{formatCurrency(repair.actualCost)}
                                                </p>
                                            </div>

                                            {repair.resultNotes && (
                                                <p className="mt-3 rounded-xl border border-white/5 bg-[#1a2236] p-3 text-xs leading-5 text-slate-300">
                                                    {repair.resultNotes}
                                                </p>
                                            )}
                                        </div>
                                    ))}

                                    {getAssetRepairHistory(selectedAsset).length === 0 && (
                                        <p className="rounded-2xl border border-dashed border-white/10 bg-[#141a2b] p-5 text-center text-sm text-slate-500">
                                            No repair history found.
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* DAMAGE HISTORY */}
                            <div>
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="text-sm font-bold text-white">
                                        Damage History
                                    </h3>
                                    <span className="rounded-full border border-rose-400/20 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                                        {getAssetDamageHistory(selectedAsset).length} Record(s)
                                    </span>
                                </div>

                                <div className="space-y-3">
                                    {getAssetDamageHistory(selectedAsset).map((damage) => (
                                        <div
                                            key={damage._id}
                                            className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-xs font-bold text-rose-300">
                                                    {damage.source}
                                                </p>
                                                <span className="text-xs text-slate-400">
                                                    {formatDate(damage.damagedAt)}
                                                </span>
                                            </div>

                                            <p className="mt-2 text-sm leading-6 text-slate-200">
                                                {damage.damageDescription || 'No description provided.'}
                                            </p>
                                        </div>
                                    ))}

                                    {getAssetDamageHistory(selectedAsset).length === 0 && (
                                        <p className="rounded-2xl border border-dashed border-white/10 bg-[#141a2b] p-5 text-center text-sm text-slate-500">
                                            No damage history found.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end border-t border-white/10 bg-[#1a2236] p-5">
                            <button
                                type="button"
                                onClick={closeDetails}
                                className="rounded-2xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-slate-950 transition-all hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95"
                            >
                                Close Details
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ACTION MODAL */}
            {showActionModal && selectedAsset && (
                <div
                    className="dr-fade-in fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
                    onClick={closeActionModal}
                >
                    <div
                        className="dr-modal-in my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-[#212b42] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-white/10 bg-[#1a2236] px-6 py-5 text-white">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                                    Damage & Repair Action
                                </p>

                                <h2 className="mt-1 text-lg font-bold">
                                    {actionType === 'damage'
                                        ? 'Mark Device as Damaged'
                                        : actionType === 'repair'
                                            ? 'Send Device for Repair'
                                            : 'Complete Repair'}
                                </h2>

                                <p className="mt-1 text-xs text-slate-400">
                                    {getAssetId(selectedAsset)} · {getProductName(selectedAsset)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeActionModal}
                                className="rounded-xl p-2 text-slate-300 transition-all duration-200 hover:scale-110 hover:rotate-90 hover:bg-white/10 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitAction}>
                            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-6">

                                {/* DAMAGE FORM */}
                                {actionType === 'damage' && (
                                    <>
                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Damage Description
                                            </label>

                                            <textarea
                                                name="damageDescription"
                                                value={formData.damageDescription}
                                                onChange={handleInputChange}
                                                rows="4"
                                                placeholder="Describe the damage..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Additional Notes
                                            </label>

                                            <textarea
                                                name="notes"
                                                value={formData.notes}
                                                onChange={handleInputChange}
                                                rows="3"
                                                placeholder="Additional notes..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                            />
                                        </div>

                                        <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4 text-xs leading-5 text-rose-300">
                                            This action will change the Asset and linked StockUnit status to Damaged.
                                        </div>
                                    </>
                                )}

                                {/* SEND REPAIR FORM */}
                                {actionType === 'repair' && (
                                    <>
                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Issue Description *
                                            </label>

                                            <textarea
                                                name="issueDescription"
                                                value={formData.issueDescription}
                                                onChange={handleInputChange}
                                                rows="3"
                                                required
                                                placeholder="Describe the problem..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Repair Provider
                                            </label>

                                            <input
                                                type="text"
                                                name="repairProvider"
                                                value={formData.repairProvider}
                                                onChange={handleInputChange}
                                                placeholder="Repair company / provider"
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Technician
                                            </label>

                                            <input
                                                type="text"
                                                name="technician"
                                                value={formData.technician}
                                                onChange={handleInputChange}
                                                placeholder="Technician name"
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Estimated Cost (৳)
                                            </label>

                                            <input
                                                type="number"
                                                name="estimatedCost"
                                                min="0"
                                                value={formData.estimatedCost}
                                                onChange={handleInputChange}
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Notes
                                            </label>

                                            <textarea
                                                name="notes"
                                                value={formData.notes}
                                                onChange={handleInputChange}
                                                rows="2"
                                                placeholder="Additional notes..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                            />
                                        </div>

                                        <div className="rounded-2xl border border-amber-400/20 bg-amber-500/10 p-4 text-xs leading-5 text-amber-300">
                                            The same Asset and StockUnit will be moved to Under Repair. No new record will be created.
                                        </div>
                                    </>
                                )}

                                {/* COMPLETE REPAIR FORM */}
                                {actionType === 'complete' && (
                                    <>
                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Repair Result *
                                            </label>

                                            <select
                                                name="status"
                                                value={formData.status}
                                                onChange={handleInputChange}
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400"
                                            >
                                                <option value="Successful">
                                                    Successful - Return to Available Inventory
                                                </option>

                                                <option value="Unsuccessful">
                                                    Unsuccessful - Keep as Damaged
                                                </option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Actual Repair Cost (৳)
                                            </label>

                                            <input
                                                type="number"
                                                name="actualCost"
                                                min="0"
                                                value={formData.actualCost}
                                                onChange={handleInputChange}
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-semibold text-slate-300">
                                                Result Notes
                                            </label>

                                            <textarea
                                                name="resultNotes"
                                                value={formData.resultNotes}
                                                onChange={handleInputChange}
                                                rows="3"
                                                placeholder="Repair result details..."
                                                className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                            />
                                        </div>

                                        <div className={`rounded-2xl p-4 text-xs leading-5 ${
                                            formData.status === 'Successful'
                                                ? 'border border-emerald-400/20 bg-emerald-500/10 text-emerald-300'
                                                : 'border border-rose-400/20 bg-rose-500/10 text-rose-300'
                                        }`}>
                                            {formData.status === 'Successful'
                                                ? 'Successful repair: the same StockUnit will return to Available Inventory.'
                                                : 'Unsuccessful repair: the same Asset and StockUnit will remain Damaged.'}
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* MODAL FOOTER */}
                            <div className="flex flex-col-reverse gap-3 border-t border-white/10 bg-[#1a2236] p-5 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeActionModal}
                                    disabled={submitting}
                                    className="rounded-2xl border border-white/10 bg-[#141a2b] px-6 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className={`rounded-2xl px-6 py-3 text-sm font-extrabold text-white transition-all hover:-translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                                        actionType === 'damage'
                                            ? 'bg-rose-600 hover:bg-rose-500'
                                            : actionType === 'repair'
                                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                                : 'bg-emerald-600 hover:bg-emerald-500'
                                    }`}
                                >
                                    {submitting
                                        ? 'Processing...'
                                        : actionType === 'damage'
                                            ? 'Confirm Damage'
                                            : actionType === 'repair'
                                                ? 'Send for Repair'
                                                : 'Complete Repair'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ANIMATIONS */}
            <style>{`
                @keyframes drFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(12px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes drModalIn {
                    from {
                        opacity: 0;
                        transform: translateY(18px) scale(0.97);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                .dr-fade-in {
                    animation: drFadeIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
                }

                .dr-modal-in {
                    animation: drModalIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
                }
            `}</style>
        </div>
    );
};

export default DamageRepairManagement;