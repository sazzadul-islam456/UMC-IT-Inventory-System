import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
    Boxes,
    Package,
    CheckCircle2,
    UserCheck,
    AlertTriangle,
    Wrench,
    RotateCcw,
    Monitor,
    ArrowLeft,
    Printer,
    Loader2,
    Calendar,
    BarChart3
} from 'lucide-react';

const API_URL = 'https://umcinventoryit.onrender.com/api/public-overview';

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
            className={`print-reset transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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

const InventoryOverview = () => {
    const navigate = useNavigate();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchOverview = async () => {
            try {
                const response = await fetch(API_URL);
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error('Failed to load inventory overview.');
                }

                setData(result);
            } catch (err) {
                setError(err.message || 'Unable to load inventory data.');
            } finally {
                setLoading(false);
            }
        };

        fetchOverview();
    }, []);

    const stockStatuses = [
        { label: 'Available', key: 'available', color: 'text-emerald-400', iconBg: 'bg-emerald-500/20 text-emerald-300', Icon: CheckCircle2 },
        { label: 'Assigned', key: 'assigned', color: 'text-blue-400', iconBg: 'bg-blue-500/20 text-blue-300', Icon: UserCheck },
        { label: 'Damaged', key: 'damaged', color: 'text-rose-400', iconBg: 'bg-rose-500/20 text-rose-300', Icon: AlertTriangle },
        { label: 'Under Repair', key: 'underRepair', color: 'text-amber-400', iconBg: 'bg-amber-500/20 text-amber-300', Icon: Wrench },
        { label: 'Returned', key: 'returned', color: 'text-slate-300', iconBg: 'bg-white/10 text-slate-300', Icon: RotateCcw }
    ];

    const assetStatuses = [...stockStatuses];

    const SummaryCard = ({ title, value, description, Icon, iconColor = 'bg-amber-500/20 text-amber-300', accentBar = 'bg-amber-400', delay = 0 }) => (
        <ScrollReveal
            delay={delay}
            className="group bg-[#212b42] border border-white/5 rounded-3xl p-6 hover:border-white/15 hover:bg-[#26324d] hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
        >
            <div className={`no-print absolute left-0 top-0 h-1 w-full opacity-80 ${accentBar}`} />
            <div className="relative flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-semibold text-slate-400">{title}</p>
                    <h3 className="text-3xl font-extrabold text-white mt-3">
                        <AnimatedNumber value={value ?? 0} />
                    </h3>
                    <p className="text-xs text-slate-500 mt-2">{description}</p>
                </div>
                {Icon && (
                    <div className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${iconColor}`}>
                        <Icon className="h-6 w-6" strokeWidth={2} />
                    </div>
                )}
            </div>
        </ScrollReveal>
    );

    const StatusCard = ({ title, value, color, iconBg, Icon, delay = 0 }) => (
        <ScrollReveal
            delay={delay}
            className="group flex items-center justify-between gap-3 bg-[#1a2236] border border-white/5 rounded-2xl p-4 hover:border-white/15 hover:bg-[#212b42] hover:-translate-y-0.5 transition-all duration-300"
        >
            <div className="flex items-center gap-3">
                {Icon && (
                    <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${iconBg}`}>
                        <Icon className="h-5 w-5" strokeWidth={2.2} />
                    </div>
                )}
                <span className="text-sm font-semibold text-slate-200">{title}</span>
            </div>
            <span className={`text-xl font-extrabold ${color}`}>
                <AnimatedNumber value={value ?? 0} />
            </span>
        </ScrollReveal>
    );

    return (
        <div className="min-h-screen bg-[#141a2b] text-white px-4 py-8 sm:px-8">

            <style>{`
                .print-header {
                    display: none;
                }

                @keyframes overviewFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(12px) scale(0.99);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                .overview-fade-in {
                    animation: overviewFadeIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
                }

                @media print {
                    @page {
                        size: A4;
                        margin: 13mm;
                    }

                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }

                    body {
                        background: #ffffff !important;
                        color: #0f172a !important;
                        font-family: Arial, sans-serif !important;
                    }

                    .no-print {
                        display: none !important;
                    }

                    .print-reset {
                        opacity: 1 !important;
                        transform: none !important;
                        transition: none !important;
                    }

                    .print-area {
                        max-width: 100% !important;
                        padding: 0 !important;
                        color: #0f172a !important;
                    }

                    .print-header {
                        display: flex !important;
                        align-items: center;
                        justify-content: space-between;
                        border-bottom: 3px solid #0B2A5B;
                        padding-bottom: 18px;
                        margin-bottom: 25px;
                    }

                    .print-logo {
                        width: 65px;
                        height: 65px;
                        border: 3px solid #0B2A5B;
                        border-radius: 12px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 23px;
                        font-weight: 900;
                        color: #0B2A5B;
                        letter-spacing: -2px;
                        flex-shrink: 0;
                    }

                    .print-brand {
                        flex: 1;
                        margin-left: 15px;
                    }

                    .print-brand h2 {
                        font-size: 19px;
                        font-weight: 900;
                        color: #0B2A5B;
                        margin: 0;
                        letter-spacing: 0.5px;
                    }

                    .print-brand p {
                        font-size: 9px;
                        color: #64748b;
                        margin-top: 5px;
                        letter-spacing: 1.2px;
                    }

                    .print-report-label {
                        text-align: right;
                        font-size: 10px;
                        color: #475569;
                        line-height: 1.8;
                    }

                    .print-area h1,
                    .print-area h2,
                    .print-area h3,
                    .print-area p,
                    .print-area span {
                        color: #0f172a !important;
                    }

                    .print-area h1,
                    .print-area h2 {
                        color: #0B2A5B !important;
                    }

                    .print-area section {
                        margin-bottom: 28px !important;
                        break-inside: avoid;
                    }

                    .print-area .bg-\\[\\#212b42\\] {
                        background: #ffffff !important;
                        border: 1px solid #dbe4f0 !important;
                        border-radius: 10px !important;
                        box-shadow: none !important;
                    }

                    .print-area .bg-\\[\\#1a2236\\] {
                        background: #f5f8ff !important;
                        border: 1px solid #dbe4f0 !important;
                    }

                    .print-area .rounded-3xl,
                    .print-area .rounded-2xl,
                    .print-area .rounded-xl {
                        border-radius: 10px !important;
                    }

                    .print-area .text-emerald-400 {
                        color: #15803d !important;
                    }

                    .print-area .text-blue-400 {
                        color: #2563eb !important;
                    }

                    .print-area .text-rose-400 {
                        color: #dc2626 !important;
                    }

                    .print-area .text-amber-400 {
                        color: #d97706 !important;
                    }

                    .print-area .print-footer {
                        border-top: 2px solid #0B2A5B !important;
                        padding-top: 15px !important;
                        margin-top: 25px !important;
                    }

                    .print-area button {
                        display: none !important;
                    }
                }
            `}</style>

            <div className="print-area max-w-6xl mx-auto">

                {/* PDF ONLY UMC BRAND HEADER */}
                <div className="print-header">
                    <div className="print-logo">
                        UMC
                    </div>

                    <div className="print-brand">
                        <h2>UNITED MEDICAL COLLEGE</h2>
                        <p>INFORMATION TECHNOLOGY DEPARTMENT</p>
                    </div>

                    <div className="print-report-label">
                        <strong>OFFICIAL REPORT</strong>
                        <br />
                        PUBLIC INVENTORY
                        <br />
                        Report Date: {data?.reportDate || 'N/A'}
                    </div>
                </div>

                {/* HEADER */}
                <div className="overview-fade-in flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-8">
                    <div className="group flex items-start gap-4">
                        <div className="no-print hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                            <BarChart3 className="h-7 w-7" strokeWidth={2.2} />
                        </div>
                        <div>
                            <p className="text-xs font-bold tracking-[0.18em] text-amber-400">
                                UNITED MEDICAL COLLEGE
                            </p>

                            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                                Public Inventory Overview
                            </h1>

                            <p className="text-sm text-slate-400 mt-1.5">
                                IT Department | Inventory Summary Report
                            </p>
                        </div>
                    </div>

                    <div className="no-print flex flex-wrap gap-3">
                        <button
                            onClick={() => navigate('/login')}
                            className="group inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-white/10 bg-[#1a2236] text-slate-200 font-semibold hover:bg-white/5 hover:text-white transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                        >
                            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
                            Back to Login
                        </button>

                        <button
                            onClick={() => window.print()}
                            disabled={!data}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 text-slate-950 font-extrabold hover:bg-amber-300 shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
                        >
                            <Printer className="h-4 w-4" />
                            Print / Save as PDF
                        </button>
                    </div>
                </div>

                <div className="no-print border-t border-white/10 mb-8 relative">
                    <span className="block h-1 w-28 rounded-full bg-amber-400 -mt-[2px]" />
                </div>

                {loading && (
                    <div className="overview-fade-in bg-[#212b42] border border-white/5 rounded-3xl p-12 text-center">
                        <Loader2 className="h-10 w-10 text-amber-400 animate-spin mx-auto mb-4" />
                        <p className="text-slate-300 font-semibold animate-pulse">
                            Loading inventory overview...
                        </p>
                    </div>
                )}

                {error && !loading && (
                    <div className="overview-fade-in flex items-center gap-3 bg-rose-500/10 border border-rose-400/25 rounded-2xl p-6 text-rose-300 font-medium">
                        <AlertTriangle className="h-6 w-6 shrink-0 text-rose-400" />
                        <span>{error}</span>
                    </div>
                )}

                {data && !loading && (
                    <>
                        <ScrollReveal className="flex flex-wrap justify-between items-center gap-3 mb-6">
                            <h2 className="text-lg font-bold text-white">
                                Inventory Summary
                            </h2>

                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 bg-[#1a2236] border border-white/10 px-3.5 py-1.5 rounded-full">
                                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                                Report Date: {data.reportDate}
                            </p>
                        </ScrollReveal>

                        {/* STOCK SUMMARY */}
                        <section className="mb-10">
                            <ScrollReveal className="flex items-center gap-3 mb-5">
                                <div className="w-1.5 h-8 rounded-full bg-blue-400" />
                                <h2 className="text-xl font-extrabold text-white">
                                    Stock Inventory
                                </h2>
                            </ScrollReveal>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
                                <SummaryCard
                                    delay={0}
                                    title="Total Stock Items"
                                    value={data.stock.totalStockItems}
                                    description="Active stock products"
                                    Icon={Boxes}
                                    accentBar="bg-blue-400"
                                    iconColor="bg-blue-500/20 text-blue-300"
                                />

                                <SummaryCard
                                    delay={60}
                                    title="Total Stock Units"
                                    value={data.stock.totalUnits}
                                    description="All stock units"
                                    Icon={Package}
                                    accentBar="bg-indigo-400"
                                    iconColor="bg-indigo-500/20 text-indigo-300"
                                />

                                <SummaryCard
                                    delay={120}
                                    title="Available Units"
                                    value={data.stock.available}
                                    description="Currently available"
                                    Icon={CheckCircle2}
                                    accentBar="bg-emerald-400"
                                    iconColor="bg-emerald-500/20 text-emerald-300"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {stockStatuses.map((status, idx) => (
                                    <StatusCard
                                        key={status.key}
                                        delay={idx * 45}
                                        title={status.label}
                                        value={data.stock[status.key]}
                                        color={status.color}
                                        iconBg={status.iconBg}
                                        Icon={status.Icon}
                                    />
                                ))}
                            </div>
                        </section>

                        {/* ASSET SUMMARY */}
                        <section className="mb-10">
                            <ScrollReveal className="flex items-center gap-3 mb-5">
                                <div className="w-1.5 h-8 rounded-full bg-amber-400" />
                                <h2 className="text-xl font-extrabold text-white">
                                    Asset Inventory
                                </h2>
                            </ScrollReveal>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                                <SummaryCard
                                    delay={0}
                                    title="Total Assets"
                                    value={data.assets.total}
                                    description="Registered assets"
                                    Icon={Monitor}
                                    accentBar="bg-amber-400"
                                    iconColor="bg-amber-500/20 text-amber-300"
                                />

                                <SummaryCard
                                    delay={60}
                                    title="Available Assets"
                                    value={data.assets.available}
                                    description="Currently available"
                                    Icon={CheckCircle2}
                                    accentBar="bg-emerald-400"
                                    iconColor="bg-emerald-500/20 text-emerald-300"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {assetStatuses.map((status, idx) => (
                                    <StatusCard
                                        key={status.key}
                                        delay={idx * 45}
                                        title={status.label}
                                        value={data.assets[status.key]}
                                        color={status.color}
                                        iconBg={status.iconBg}
                                        Icon={status.Icon}
                                    />
                                ))}
                            </div>
                        </section>

                        {/* FOOTER */}
                        <ScrollReveal className="print-footer border-t border-white/5 pt-6 mt-10 text-center">
                            <p className="text-sm font-bold text-white">
                                UNITED MEDICAL COLLEGE
                            </p>

                            <p className="text-xs text-slate-400 mt-2">
                                Information Technology Department
                            </p>

                            <p className="text-xs text-slate-500 mt-3">
                                Public Read-Only Inventory Summary
                            </p>
                        </ScrollReveal>
                    </>
                )}
            </div>
        </div>
    );
};

export default InventoryOverview;