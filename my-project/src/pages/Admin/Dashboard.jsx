import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate, useLocation } from 'react-router';
import AdminSidebar from '../../components/AdminSidebar.jsx';
import API_BASE_URL from '../../api.js';

const API_URL = `${API_BASE_URL}/dashboard-audit`;
const USERS_API_URL = `${API_BASE_URL}/users`;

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

// MODERN INLINE SVG ICONS
const Icons = {
    box: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />
        </svg>
    ),
    layers: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
            <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
            <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
        </svg>
    ),
    checkCircle: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m9 11 3 3L22 4" />
        </svg>
    ),
    userCheck: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><polyline points="16 11 18 13 22 9" />
        </svg>
    ),
    alert: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4" /><path d="M12 17h.01" />
        </svg>
    ),
    wrench: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
    ),
    returnIcon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
        </svg>
    ),
    laptop: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16" />
        </svg>
    ),
    inbox: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </svg>
    ),
    xCircle: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" />
        </svg>
    ),
    building: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect width="16" height="20" x="4" y="2" rx="2" ry="2" /><path d="M9 22v-4h6v4" />
            <path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" /><path d="M12 10h.01" /><path d="M12 14h.01" /><path d="M16 10h.01" /><path d="M16 14h.01" /><path d="M8 10h.01" /><path d="M8 14h.01" />
        </svg>
    ),
    door: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 4h3a2 2 0 0 1 2 2v14" /><path d="M2 20h3" /><path d="M13 20h9" /><path d="M10 12v.01" />
            <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" />
        </svg>
    ),
    users: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    ),
    shield: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" />
        </svg>
    ),
    userPlus: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" x2="19" y1="8" y2="14" /><line x1="22" x2="16" y1="11" y2="11" />
        </svg>
    ),
    refresh: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" />
        </svg>
    ),
    printer: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" /><rect x="6" y="14" width="12" height="8" rx="1" />
        </svg>
    ),
    hospital: (
        <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 6v4" /><path d="M14 14h-4" /><path d="M14 18h-4" /><path d="M14 8h-4" />
            <path d="M18 12h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2" /><path d="M18 22V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v18" />
        </svg>
    ),
    construction: (
        <svg className="w-12 h-12 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="6" width="20" height="8" rx="1" /><path d="M17 14v7" /><path d="M7 14v7" /><path d="M17 3v3" /><path d="M7 3v3" />
            <path d="M10 14 2.3 6.3" /><path d="m14 6 7.7 7.7" /><path d="m8 6 8 8" />
        </svg>
    ),
    activityDot: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="12" r="5" />
        </svg>
    ),
    trendUp: (
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
        </svg>
    )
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
        const duration = 900;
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

// WEATHER-TRENDS STYLE DUAL AREA + BASELINE + TOOLTIP GRAPH
const InventoryTrendsChart = ({
    stock = {},
    assets = {},
    receiving = {},
    assignments = {},
    damages = {},
    repairs = {},
    supplierReturns = {},
    departments = {},
    rooms = {},
    userStats = {},
    activities = []
}) => {
    const [ref, isInView] = useInView({ threshold: 0.15 });
    const [activeTab, setActiveTab] = useState('stock_assets');
    const [hoverIndex, setHoverIndex] = useState(null);
    const [showPrimary, setShowPrimary] = useState(true);
    const [showSecondary, setShowSecondary] = useState(true);
    const [showBaseline, setShowBaseline] = useState(true);

    const tabs = [
        { id: 'stock_assets', label: 'Stock & Assets' },
        { id: 'audit_flow', label: 'Audit Flow' },
        { id: 'repairs_returns', label: 'Repairs & Returns' },
        { id: 'users_rooms', label: 'Users & Rooms' }
    ];

    const labels = ['Available', 'Assigned', 'Damaged', 'Repair', 'Returned', 'Total'];

    const datasets = {
        stock_assets: {
            primaryLabel: 'Stock units',
            primaryColor: '#ef4444',
            primary: [
                stock.available || 0,
                stock.assigned || 0,
                stock.damaged || 0,
                stock.underRepair || 0,
                stock.returned || 0,
                stock.totalUnits || 0
            ],
            secondaryLabel: 'Asset records',
            secondaryColor: '#3b82f6',
            secondary: [
                assets.available || 0,
                assets.assigned || 0,
                assets.damaged || 0,
                assets.underRepair || 0,
                assets.returned || 0,
                assets.total || 0
            ],
            baselineLabel: 'Historical average'
        },
        audit_flow: {
            primaryLabel: 'Received qty',
            primaryColor: '#22d3ee',
            primary: [
                receiving.receivedQuantity || 0,
                receiving.openingStockQuantity || 0,
                assignments.quantity || 0,
                supplierReturns.quantity || 0,
                activities.length || 0,
                (receiving.receivedQuantity || 0) + (assignments.quantity || 0)
            ],
            secondaryLabel: 'Event records',
            secondaryColor: '#fbbf24',
            secondary: [
                receiving.normalReceipts || 0,
                receiving.openingStockReceipts || 0,
                assignments.total || 0,
                damages.total || 0,
                supplierReturns.total || 0,
                repairs.total || 0
            ],
            baselineLabel: 'Period baseline'
        },
        repairs_returns: {
            primaryLabel: 'Successful repairs',
            primaryColor: '#34d399',
            primary: [
                repairs.successful || 0,
                repairs.completedInPeriod || 0,
                repairs.total || 0,
                stock.underRepair || 0,
                assets.underRepair || 0,
                (repairs.successful || 0) + (repairs.completedInPeriod || 0)
            ],
            secondaryLabel: 'Damage & returns',
            secondaryColor: '#fb7185',
            secondary: [
                repairs.unsuccessful || 0,
                damages.total || 0,
                supplierReturns.total || 0,
                stock.damaged || 0,
                stock.returned || 0,
                (damages.total || 0) + (supplierReturns.total || 0)
            ],
            baselineLabel: 'Target threshold'
        },
        users_rooms: {
            primaryLabel: 'Active accounts',
            primaryColor: '#a78bfa',
            primary: [
                userStats.active || 0,
                userStats.admins || 0,
                userStats.employees || 0,
                departments.active || 0,
                rooms.active || 0,
                userStats.total || 0
            ],
            secondaryLabel: 'Inactive / total',
            secondaryColor: '#fbbf24',
            secondary: [
                userStats.inactive || 0,
                userStats.normalUsers || 0,
                departments.inactive || 0,
                rooms.inactive || 0,
                departments.total || 0,
                rooms.total || 0
            ],
            baselineLabel: 'Capacity benchmark'
        }
    };

    const currentSet = datasets[activeTab] || datasets.stock_assets;
    const allVals = [
        ...(showPrimary ? currentSet.primary : []),
        ...(showSecondary ? currentSet.secondary : []),
        1
    ];
    const maxVal = Math.max(...allVals, 10);

    const width = 920;
    const height = 270;
    const padLeft = 48;
    const padRight = 56;
    const padTop = 26;
    const padBottom = 38;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const getPoint = (val, idx) => {
        const x = padLeft + (idx / Math.max(labels.length - 1, 1)) * plotW;
        const y = padTop + plotH - (Math.max(Number(val) || 0, 0) / maxVal) * plotH;
        return { x, y };
    };

    const buildPath = (arr, closed = false) => {
        const pts = arr.map((v, i) => getPoint(v, i));
        if (!pts.length) return '';
        let d = `M ${pts[0].x} ${pts[0].y}`;
        for (let i = 1; i < pts.length; i++) {
            const prev = pts[i - 1];
            const curr = pts[i];
            const cx = (prev.x + curr.x) / 2;
            d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
        }
        if (closed) {
            const last = pts[pts.length - 1];
            const first = pts[0];
            d += ` L ${last.x} ${padTop + plotH} L ${first.x} ${padTop + plotH} Z`;
        }
        return d;
    };

    const baselineValues = currentSet.primary.map((v, i) =>
        Math.round((v + (currentSet.secondary[i] || 0)) * 0.45)
    );

    const activeIdx = hoverIndex !== null ? hoverIndex : labels.length - 2;
    const todayX = padLeft + ((labels.length - 2) / Math.max(labels.length - 1, 1)) * plotW;
    const hoverPt = getPoint(
        showPrimary ? currentSet.primary[activeIdx] : currentSet.secondary[activeIdx],
        activeIdx
    );

    return (
        <div
            ref={ref}
            className={`bg-[#212b42] border border-white/5 rounded-3xl p-5 sm:p-6 mb-9 transition-all duration-700 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
        >
            {/* TOP BAR: TABS & QUICK SUMMARY */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex flex-wrap items-center gap-2 bg-[#141a2b] p-1.5 rounded-2xl border border-white/5">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                                setActiveTab(tab.id);
                                setHoverIndex(null);
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                                activeTab === tab.id
                                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="text-xs text-slate-400 font-mono">
                    Peak: <span className="text-white font-bold">{maxVal.toLocaleString()}</span>
                </div>
            </div>

            {/* SVG TREND CANVAS */}
            <div className="relative bg-[#141a2b] border border-white/5 rounded-2xl p-3 sm:p-4 overflow-hidden">
                <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 sm:h-64 overflow-visible select-none">
                    <defs>
                        <linearGradient id="trendPrimaryGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={currentSet.primaryColor} stopOpacity="0.34" />
                            <stop offset="100%" stopColor={currentSet.primaryColor} stopOpacity="0.02" />
                        </linearGradient>
                        <linearGradient id="trendSecondaryGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={currentSet.secondaryColor} stopOpacity="0.32" />
                            <stop offset="100%" stopColor={currentSet.secondaryColor} stopOpacity="0.02" />
                        </linearGradient>
                    </defs>

                    {/* HORIZONTAL GRID LINES */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                        const y = padTop + plotH - ratio * plotH;
                        const labelVal = Math.round(maxVal * ratio);
                        return (
                            <g key={i}>
                                <line
                                    x1={padLeft}
                                    y1={y}
                                    x2={width - padRight}
                                    y2={y}
                                    stroke="rgba(255,255,255,0.08)"
                                    strokeDasharray={i === 0 ? undefined : '2 3'}
                                />
                                <text
                                    x={padLeft - 10}
                                    y={y + 4}
                                    textAnchor="end"
                                    fill="#94a3b8"
                                    fontSize="10"
                                    fontFamily="monospace"
                                >
                                    {labelVal}
                                </text>
                            </g>
                        );
                    })}

                    {/* TODAY VERTICAL MARKER */}
                    <line
                        x1={todayX}
                        y1={padTop - 8}
                        x2={todayX}
                        y2={padTop + plotH}
                        stroke="rgba(255,255,255,0.35)"
                        strokeWidth="1.5"
                    />
                    <g transform={`translate(${todayX - 24}, ${padTop - 22})`}>
                        <rect width="48" height="17" rx="4" fill="#334155" />
                        <text x="24" y="12" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700">
                            Today
                        </text>
                    </g>

                    {/* SECONDARY AREA + LINE */}
                    {showSecondary && (
                        <>
                            <path
                                d={buildPath(currentSet.secondary, true)}
                                fill="url(#trendSecondaryGrad)"
                                className={`transition-opacity duration-700 ${isInView ? 'opacity-100' : 'opacity-0'}`}
                            />
                            <path
                                d={buildPath(currentSet.secondary, false)}
                                fill="none"
                                stroke={currentSet.secondaryColor}
                                strokeWidth="2.5"
                                className="trend-line-draw"
                            />
                        </>
                    )}

                    {/* PRIMARY AREA + LINE */}
                    {showPrimary && (
                        <>
                            <path
                                d={buildPath(currentSet.primary, true)}
                                fill="url(#trendPrimaryGrad)"
                                className={`transition-opacity duration-700 ${isInView ? 'opacity-100' : 'opacity-0'}`}
                            />
                            <path
                                d={buildPath(currentSet.primary, false)}
                                fill="none"
                                stroke={currentSet.primaryColor}
                                strokeWidth="2.6"
                                className="trend-line-draw"
                            />
                        </>
                    )}

                    {/* DOTTED REFERENCE BASELINE */}
                    {showBaseline && (
                        <path
                            d={buildPath(baselineValues, false)}
                            fill="none"
                            stroke="rgba(255,255,255,0.65)"
                            strokeWidth="1.8"
                            strokeDasharray="2 4"
                        />
                    )}

                    {/* INTERACTIVE NODES & HOVER ZONES */}
                    {labels.map((lbl, idx) => {
                        const ptP = getPoint(currentSet.primary[idx], idx);
                        const ptS = getPoint(currentSet.secondary[idx], idx);
                        const isHovered = hoverIndex === idx;
                        return (
                            <g
                                key={lbl}
                                className="cursor-pointer"
                                onMouseEnter={() => setHoverIndex(idx)}
                                onMouseLeave={() => setHoverIndex(null)}
                            >
                                <rect
                                    x={ptP.x - plotW / (labels.length * 2)}
                                    y={padTop}
                                    width={plotW / labels.length}
                                    height={plotH}
                                    fill="transparent"
                                />
                                {showPrimary && (
                                    <circle
                                        cx={ptP.x}
                                        cy={ptP.y}
                                        r={isHovered ? 6 : 3.5}
                                        fill="#0f172a"
                                        stroke={currentSet.primaryColor}
                                        strokeWidth="2.5"
                                    />
                                )}
                                {showSecondary && (
                                    <circle
                                        cx={ptS.x}
                                        cy={ptS.y}
                                        r={isHovered ? 6 : 3.5}
                                        fill="#0f172a"
                                        stroke={currentSet.secondaryColor}
                                        strokeWidth="2.5"
                                    />
                                )}
                                <text
                                    x={ptP.x}
                                    y={padTop + plotH + 22}
                                    textAnchor="middle"
                                    fill={isHovered ? '#fbbf24' : '#94a3b8'}
                                    fontSize="11"
                                    fontWeight={isHovered ? '700' : '500'}
                                >
                                    {lbl}
                                </text>
                            </g>
                        );
                    })}

                    {/* ACTIVE INDICATOR RING */}
                    <circle
                        cx={hoverPt.x}
                        cy={hoverPt.y}
                        r="8"
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="1.5"
                        className="report-pulse-dot"
                    />
                </svg>

                {/* FLOATING TOOLTIP CARD */}
                <div className="mt-2 sm:mt-0 sm:absolute sm:top-4 sm:right-16 bg-[#0f172a]/95 border border-white/15 rounded-xl px-3.5 py-2.5 shadow-xl text-xs pointer-events-none">
                    <p className="font-bold text-white mb-1">{labels[activeIdx]}</p>
                    {showPrimary && (
                        <div className="flex items-center gap-2 text-slate-200">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: currentSet.primaryColor }} />
                            <span>{currentSet.primaryLabel}:</span>
                            <strong className="font-mono">{(currentSet.primary[activeIdx] || 0).toLocaleString()}</strong>
                        </div>
                    )}
                    {showSecondary && (
                        <div className="flex items-center gap-2 text-slate-200 mt-0.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: currentSet.secondaryColor }} />
                            <span>{currentSet.secondaryLabel}:</span>
                            <strong className="font-mono">{(currentSet.secondary[activeIdx] || 0).toLocaleString()}</strong>
                        </div>
                    )}
                    {showBaseline && (
                        <div className="flex items-center gap-2 text-slate-400 mt-0.5">
                            <span className="w-2 h-2 rounded-full bg-white/70" />
                            <span>{currentSet.baselineLabel}:</span>
                            <strong className="font-mono">{(baselineValues[activeIdx] || 0).toLocaleString()}</strong>
                        </div>
                    )}
                </div>
            </div>

            {/* LEGEND TOGGLES */}
            <div className="flex flex-wrap items-center gap-4 mt-4 text-xs">
                <button
                    type="button"
                    onClick={() => setShowPrimary((v) => !v)}
                    className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border transition-all ${
                        showPrimary ? 'bg-white/10 border-white/20 text-white' : 'bg-transparent border-white/5 text-slate-500'
                    }`}
                >
                    <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: currentSet.primaryColor }} />
                    {currentSet.primaryLabel}
                </button>

                <button
                    type="button"
                    onClick={() => setShowSecondary((v) => !v)}
                    className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border transition-all ${
                        showSecondary ? 'bg-white/10 border-white/20 text-white' : 'bg-transparent border-white/5 text-slate-500'
                    }`}
                >
                    <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: currentSet.secondaryColor }} />
                    {currentSet.secondaryLabel}
                </button>

                <button
                    type="button"
                    onClick={() => setShowBaseline((v) => !v)}
                    className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border transition-all ${
                        showBaseline ? 'bg-white/10 border-white/20 text-white' : 'bg-transparent border-white/5 text-slate-500'
                    }`}
                >
                    <span className="w-3 h-3 rounded-sm bg-white/70" />
                    {currentSet.baselineLabel}
                </button>
            </div>
        </div>
    );
};

// CAR SPEEDOMETER STYLE GAUGE CARD (PERIODIC UPWARD JUMP SWEEP)
const CircularGaugeCard = ({
    title,
    value,
    maxValue = 100,
    statusLabel,
    badgeColor = 'bg-emerald-500/20 text-emerald-300',
    description,
    color = '#34d399',
    delay = 0,
    sweepPhase = 0
}) => {
    const [ref, isInView] = useInView({ threshold: 0.15 });
    const [jumpOffset, setJumpOffset] = useState(0);
    const [isJumping, setIsJumping] = useState(false);
    const safeMax = maxValue > 0 ? maxValue : 100;
    const percentage = Math.min(Math.max((Number(value) || 0) / safeMax, 0), 1);

    const startAngle = -120;
    const sweepAngle = 240;
    const baseAngle = isInView ? startAngle + percentage * sweepAngle : startAngle;

    useEffect(() => {
        if (!isInView) return;
        const jumpPattern = [26, 16, 34, 0];
        let step = 0;
        let resetTimer;

        const triggerJump = () => {
            const delta = jumpPattern[step % jumpPattern.length];
            setIsJumping(delta > 0);
            setJumpOffset(delta);
            step += 1;

            clearTimeout(resetTimer);
            if (delta > 0) {
                resetTimer = setTimeout(() => {
                    setJumpOffset(0);
                    setIsJumping(false);
                }, 620);
            }
        };

        const initialTimer = setTimeout(triggerJump, 1200 + sweepPhase * 550);
        const interval = setInterval(triggerJump, 2900);

        return () => {
            clearTimeout(initialTimer);
            clearTimeout(resetTimer);
            clearInterval(interval);
        };
    }, [isInView, sweepPhase]);

    const needleAngle = Math.min(Math.max(baseAngle + jumpOffset, startAngle), startAngle + sweepAngle);

    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const arcLength = circumference * (sweepAngle / 360);
    const strokeDashoffset = isInView ? arcLength - percentage * arcLength : arcLength;

    const totalTicks = 24;
    const ticks = Array.from({ length: totalTicks + 1 }, (_, i) => {
        const angleDeg = startAngle + (i / totalTicks) * sweepAngle;
        const angleRad = ((angleDeg - 90) * Math.PI) / 180;
        const isMajor = i % 4 === 0;
        const innerR = isMajor ? 41 : 45;
        const outerR = 49;
        return {
            x1: 75 + innerR * Math.cos(angleRad),
            y1: 75 + innerR * Math.sin(angleRad),
            x2: 75 + outerR * Math.cos(angleRad),
            y2: 75 + outerR * Math.sin(angleRad),
            isMajor,
            active: isInView && i / totalTicks <= percentage
        };
    });

    return (
        <div
            ref={ref}
            className={`bg-[#212b42] border border-white/5 rounded-3xl p-6 flex flex-col justify-between hover:border-white/15 hover:-translate-y-1 transition-all duration-500 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                </span>
            </div>

            <div className="relative flex items-center justify-center my-2">
                <svg className="w-44 h-40 overflow-visible" viewBox="0 0 150 135">
                    <circle
                        cx="75"
                        cy="75"
                        r={radius}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${arcLength} ${circumference}`}
                        transform="rotate(-210 75 75)"
                    />
                    <circle
                        cx="75"
                        cy="75"
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${arcLength} ${circumference}`}
                        strokeDashoffset={strokeDashoffset}
                        transform="rotate(-210 75 75)"
                        className="transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{ filter: `drop-shadow(0 0 6px ${color}66)` }}
                    />
                    {ticks.map((tick, idx) => (
                        <line
                            key={idx}
                            x1={tick.x1}
                            y1={tick.y1}
                            x2={tick.x2}
                            y2={tick.y2}
                            stroke={tick.active ? color : tick.isMajor ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
                            strokeWidth={tick.isMajor ? '2' : '1.2'}
                            strokeLinecap="round"
                            className="transition-colors duration-700"
                        />
                    ))}
                    <g
                        transform={`rotate(${needleAngle} 75 75)`}
                        style={{
                            transition: isJumping
                                ? 'transform 320ms cubic-bezier(0.18, 1.35, 0.35, 1)'
                                : 'transform 680ms cubic-bezier(0.34, 1.45, 0.64, 1)'
                        }}
                    >
                        <polygon points="75,27 71.8,75 78.2,75" fill={color} style={{ filter: `drop-shadow(0 0 7px ${color}bb)` }} />
                        <polygon points="75,75 72.8,84 77.2,84" fill="#94a3b8" />
                    </g>
                    <circle cx="75" cy="75" r="9" fill="#0f172a" stroke={color} strokeWidth="2.5" />
                    <circle cx="75" cy="75" r="3" fill="#ffffff" />
                </svg>

                <div className="absolute bottom-0 flex flex-col items-center">
                    <span className="text-2xl font-extrabold text-white tracking-tight font-mono leading-none">
                        <AnimatedNumber value={value} trigger={isInView} />
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 mt-1">
                        {Math.round(percentage * 100)}% / {safeMax}
                    </span>
                </div>
            </div>

            <div>
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-bold text-white">{statusLabel}</span>
                    <span className={`p-1 rounded-full ${badgeColor}`}>{Icons.trendUp}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{description}</p>
            </div>
        </div>
    );
};

// WEATHER-STYLE SEGMENTED PYRAMID BAR (Visibility Style)
const SegmentedPyramidCard = ({ title, value, unit = '%', statusLabel, description, percentage = 0, delay = 0 }) => {
    const [ref, isInView] = useInView({ threshold: 0.15 });
    const activeLevels = Math.round((Math.min(Math.max(percentage, 0), 100) / 100) * 5);
    const levels = ['w-1/3', 'w-1/2', 'w-2/3', 'w-5/6', 'w-full'];

    return (
        <div
            ref={ref}
            className={`bg-[#212b42] border border-white/5 rounded-3xl p-6 flex flex-col justify-between hover:border-white/15 hover:-translate-y-1 transition-all duration-500 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            <h3 className="text-sm font-semibold text-slate-200">{title}</h3>

            <div className="flex flex-col items-center my-5">
                <div className="w-full max-w-[180px] flex flex-col items-center gap-2">
                    {levels.map((widthClass, idx) => {
                        const isActive = isInView && idx >= levels.length - activeLevels;
                        return (
                            <div
                                key={idx}
                                className={`h-2.5 rounded-full transition-all duration-700 ${widthClass} ${
                                    isActive
                                        ? 'bg-gradient-to-r from-emerald-500 to-teal-300 shadow-[0_0_12px_rgba(52,211,153,0.35)]'
                                        : 'bg-white/10'
                                }`}
                                style={{ transitionDelay: `${idx * 80}ms` }}
                            />
                        );
                    })}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-white">
                        {typeof value === 'number' ? value.toFixed(1) : value}
                    </span>
                    <span className="text-sm font-medium text-slate-400">{unit}</span>
                </div>
            </div>

            <div>
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-bold text-white">{statusLabel}</span>
                    <span className="p-1 rounded-full bg-amber-500/20 text-amber-300">{Icons.trendUp}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{description}</p>
            </div>
        </div>
    );
};

// WEATHER-STYLE REPORT TELEMETRY CARDS
const SparklineReportCard = ({ title, primaryValue, primaryLabel, secondaryValue, secondaryLabel, statusLabel, description, accentHex = '#22d3ee', delay = 0 }) => {
    const [ref, isInView] = useInView({ threshold: 0.15 });
    const p1 = Number(primaryValue) || 0;
    const p2 = Number(secondaryValue) || 0;
    const ratio = (p1 + p2) > 0 ? Math.min(Math.max(p1 / (p1 + p2), 0.12), 0.9) : 0.45;
    const dotX = 18 + ratio * 164;
    const dotY = 42 - ratio * 22;

    return (
        <div
            ref={ref}
            className={`group bg-[#212b42] border border-white/5 rounded-3xl p-6 flex flex-col justify-between hover:border-white/15 hover:-translate-y-1 transition-all duration-500 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Trend</span>
            </div>

            <div className="my-3">
                <svg viewBox="0 0 200 64" className="w-full h-16 overflow-visible">
                    <defs>
                        <linearGradient id={`grad-${title.replace(/\s+/g, '-')}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={accentHex} stopOpacity="0.28" />
                            <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <path
                        d={`M 14 48 Q 70 36 ${dotX} ${dotY} T 186 24 L 186 60 L 14 60 Z`}
                        fill={`url(#grad-${title.replace(/\s+/g, '-')})`}
                        className={`transition-opacity duration-1000 ${isInView ? 'opacity-100' : 'opacity-0'}`}
                    />
                    <path
                        d={`M 14 48 Q 70 36 ${dotX} ${dotY} T 186 24`}
                        fill="none"
                        stroke={accentHex}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        className="report-dash-flow"
                    />
                    <circle
                        cx={dotX}
                        cy={dotY}
                        r="6.5"
                        fill="#141a2b"
                        stroke={accentHex}
                        strokeWidth="3"
                        className="report-pulse-dot"
                    />
                </svg>

                <div className="flex items-end justify-between gap-3 mt-1">
                    <div>
                        <p className="text-[11px] text-slate-400">{primaryLabel}</p>
                        <p className="text-2xl font-extrabold text-white font-mono">
                            <AnimatedNumber value={p1} trigger={isInView} />
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-[11px] text-slate-400">{secondaryLabel}</p>
                        <p className="text-lg font-bold text-slate-200 font-mono">
                            <AnimatedNumber value={p2} trigger={isInView} />
                        </p>
                    </div>
                </div>
            </div>

            <div>
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-bold text-white">{statusLabel}</span>
                    <span className="p-1 rounded-full bg-amber-500/20 text-amber-300">{Icons.trendUp}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{description}</p>
            </div>
        </div>
    );
};

const VerticalBarsReportCard = ({ title, value, subtitle, bars = 7, ratio = 0.65, statusLabel, description, barHex = '#60a5fa', delay = 0 }) => {
    const [ref, isInView] = useInView({ threshold: 0.15 });
    const clampedRatio = Math.min(Math.max(ratio, 0), 1);

    return (
        <div
            ref={ref}
            className={`group bg-[#212b42] border border-white/5 rounded-3xl p-6 flex flex-col justify-between hover:border-white/15 hover:-translate-y-1 transition-all duration-500 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            <h3 className="text-sm font-semibold text-slate-200">{title}</h3>

            <div className="flex items-center justify-between gap-4 my-4">
                <div className="flex items-end gap-1.5 h-16">
                    {Array.from({ length: bars }, (_, idx) => {
                        const barFactor = Math.min(Math.max(clampedRatio * (0.65 + (idx % 3) * 0.18), 0.2), 1);
                        return (
                            <div key={idx} className="w-2.5 h-full rounded-full bg-white/10 overflow-hidden flex items-end">
                                <div
                                    className="w-full rounded-full transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                                    style={{
                                        height: isInView ? `${Math.round(barFactor * 100)}%` : '0%',
                                        backgroundColor: barHex,
                                        transitionDelay: `${idx * 70}ms`
                                    }}
                                />
                            </div>
                        );
                    })}
                </div>

                <div className="text-right">
                    <p className="text-3xl font-extrabold text-white font-mono">
                        <AnimatedNumber value={value} trigger={isInView} />
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
                </div>
            </div>

            <div>
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-bold text-white">{statusLabel}</span>
                    <span className="p-1 rounded-full bg-blue-500/20 text-blue-300">{Icons.trendUp}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{description}</p>
            </div>
        </div>
    );
};

// RADIAL RING METER CARD (REPLACES COMPASS IN REPORT TELEMETRY)
const RingMeterReportCard = ({ title, records, quantity, statusLabel, description, accentHex = '#fbbf24', delay = 0 }) => {
    const [ref, isInView] = useInView({ threshold: 0.15 });
    const rec = Number(records) || 0;
    const qty = Number(quantity) || 0;
    const radius = 29;
    const circumference = 2 * Math.PI * radius;
    const ratio = (rec + qty) > 0 ? Math.min(Math.max(qty / Math.max(rec + qty, 1), 0.22), 0.92) : 0.35;
    const strokeDashoffset = isInView ? circumference * (1 - ratio) : circumference;

    return (
        <div
            ref={ref}
            className={`group bg-[#212b42] border border-white/5 rounded-3xl p-6 flex flex-col justify-between hover:border-white/15 hover:-translate-y-1 transition-all duration-500 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Ring</span>
            </div>

            <div className="flex items-center justify-between gap-4 my-3">
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 76 76" className="w-full h-full -rotate-90">
                        <circle
                            cx="38"
                            cy="38"
                            r={radius}
                            fill="none"
                            stroke="rgba(255,255,255,0.09)"
                            strokeWidth="6.5"
                        />
                        <circle
                            cx="38"
                            cy="38"
                            r={radius}
                            fill="none"
                            stroke={accentHex}
                            strokeWidth="6.5"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            className="transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                            style={{ filter: `drop-shadow(0 0 6px ${accentHex}77)` }}
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xs font-extrabold text-white font-mono">
                            {Math.round(ratio * 100)}%
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full mt-0.5 animate-ping" style={{ backgroundColor: accentHex }} />
                    </div>
                </div>

                <div className="flex-1 text-right space-y-1.5">
                    <div>
                        <p className="text-[11px] text-slate-400">Records</p>
                        <p className="text-xl font-extrabold text-white font-mono leading-tight">
                            <AnimatedNumber value={rec} trigger={isInView} />
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-slate-400">Units</p>
                        <p className="text-lg font-bold font-mono leading-tight" style={{ color: accentHex }}>
                            <AnimatedNumber value={qty} trigger={isInView} />
                        </p>
                    </div>
                </div>
            </div>

            <div>
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-bold text-white">{statusLabel}</span>
                    <span className="p-1 rounded-full bg-amber-500/20 text-amber-300">{Icons.trendUp}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{description}</p>
            </div>
        </div>
    );
};

// DARK BENTO STAT CARD (COMBINED CLOCK NEEDLE JUMP + RING ARC + PULSE)
const StatCard = ({ title, value, icon, color, description, accent, glowHex = '#fbbf24', delay = 0, animVariant = 'default' }) => {
    const [cardRef, isInView] = useInView({ threshold: 0.1 });
    const [needleJump, setNeedleJump] = useState(0);
    const [isJumping, setIsJumping] = useState(false);

    useEffect(() => {
        if (!isInView) return;
        const jumpPattern = [28, 18, 36, 0];
        let step = 0;
        let resetTimer;

        const triggerJump = () => {
            const delta = jumpPattern[step % jumpPattern.length];
            setIsJumping(delta > 0);
            setNeedleJump(delta);
            step += 1;

            clearTimeout(resetTimer);
            if (delta > 0) {
                resetTimer = setTimeout(() => {
                    setNeedleJump(0);
                    setIsJumping(false);
                }, 620);
            }
        };

        const offset = ((delay % 400) + 1) * 3.5;
        const initialTimer = setTimeout(triggerJump, 900 + offset);
        const interval = setInterval(triggerJump, 3100);

        return () => {
            clearTimeout(initialTimer);
            clearTimeout(resetTimer);
            clearInterval(interval);
        };
    }, [isInView, delay]);

    const variantStyles = {
        stock: { barAnim: 'stat-bar-flow', ringAnim: 'stat-ring-pulse' },
        audit: { barAnim: 'stat-bar-scan', ringAnim: 'animate-ping' },
        institution: { barAnim: 'stat-bar-flow', ringAnim: 'stat-ring-pulse' },
        default: { barAnim: 'stat-bar-flow', ringAnim: 'animate-ping' }
    };
    const currentVariant = variantStyles[animVariant] || variantStyles.default;

    const miniRadius = 15;
    const miniCircumference = 2 * Math.PI * miniRadius;
    const miniArc = miniCircumference * 0.72;
    const miniOffset = isInView ? miniArc * 0.28 : miniArc;
    const baseNeedle = -110;
    const needleAngle = baseNeedle + needleJump;

    return (
        <div
            ref={cardRef}
            className={`group relative overflow-hidden bg-[#212b42] p-5 rounded-3xl border border-white/5 hover:border-white/20 hover:bg-[#26324d] hover:-translate-y-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isInView ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-[0.97]'
            }`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            <div className={`absolute top-0 left-0 w-full h-1 ${accent || 'bg-amber-400'} opacity-85 overflow-hidden`}>
                <span className={`block w-1/2 h-full bg-white/45 blur-[1px] ${currentVariant.barAnim}`} />
            </div>

            <div
                className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full blur-2xl stat-ambient-float"
                style={{ backgroundColor: `${glowHex}1e` }}
            />

            <div className="flex justify-between items-start relative z-10">
                <div className="flex items-center gap-2.5">
                    <div className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${color}`}>
                        <span className="absolute inset-0 rounded-2xl border border-current opacity-20 stat-icon-halo" />
                        {icon}
                    </div>

                    {/* MINI CLOCK / GAUGE NEEDLE CLUSTER */}
                    <div className="relative w-10 h-10 flex items-center justify-center">
                        <svg viewBox="0 0 40 40" className="w-full h-full overflow-visible">
                            <circle
                                cx="20"
                                cy="20"
                                r={miniRadius}
                                fill="none"
                                stroke="rgba(255,255,255,0.12)"
                                strokeWidth="3"
                                strokeDasharray={`${miniArc} ${miniCircumference}`}
                                transform="rotate(-218 20 20)"
                            />
                            <circle
                                cx="20"
                                cy="20"
                                r={miniRadius}
                                fill="none"
                                stroke={glowHex}
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeDasharray={`${miniArc} ${miniCircumference}`}
                                strokeDashoffset={miniOffset}
                                transform="rotate(-218 20 20)"
                                className="transition-all duration-1000"
                            />
                            <g
                                transform={`rotate(${needleAngle} 20 20)`}
                                style={{
                                    transition: isJumping
                                        ? 'transform 300ms cubic-bezier(0.18, 1.35, 0.35, 1)'
                                        : 'transform 650ms cubic-bezier(0.34, 1.45, 0.64, 1)'
                                }}
                            >
                                <line x1="20" y1="20" x2="20" y2="8" stroke={glowHex} strokeWidth="2.2" strokeLinecap="round" />
                            </g>
                            <circle cx="20" cy="20" r="2.6" fill="#ffffff" />
                        </svg>
                    </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-400/20 px-2.5 py-1 rounded-full">
                    <span className={`w-1.5 h-1.5 rounded-full bg-emerald-400 ${currentVariant.ringAnim}`} />
                    Live
                </span>
            </div>

            <h2 className="text-3xl font-extrabold text-white mt-4 relative z-10 tracking-tight">
                <AnimatedNumber value={value} trigger={isInView} />
            </h2>
            <p className="text-sm font-semibold text-slate-200 mt-1 relative z-10">{title}</p>
            <p className="text-xs text-slate-400 mt-1.5 relative z-10">{description}</p>
        </div>
    );
};

// CAR METER CLUSTER STYLE DONUT CHART (WITH PERIODIC UPWARD JUMP SWEEP)
const DonutChart = ({ segments, total, centerLabel }) => {
    const [chartRef, isInView] = useInView({ threshold: 0.2 });
    const [needleJump, setNeedleJump] = useState(0);
    const [isJumping, setIsJumping] = useState(false);
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const dominantIndex = segments.reduce(
        (maxIdx, seg, idx, arr) => (seg.value > (arr[maxIdx]?.value || 0) ? idx : maxIdx),
        0
    );
    const valueBeforeDominant = segments
        .slice(0, dominantIndex)
        .reduce((sum, seg) => sum + (Number(seg.value) || 0), 0);
    const dominantValue = Number(segments[dominantIndex]?.value) || 0;
    const dominantFraction = total > 0 ? (valueBeforeDominant + dominantValue / 2) / total : 0;
    const baseNeedleAngle = isInView ? -90 + dominantFraction * 360 : -90;

    useEffect(() => {
        if (!isInView) return;
        const angles = [24, 15, 30, 0];
        let step = 0;
        let resetTimer;

        const jump = () => {
            const delta = angles[step % angles.length];
            setIsJumping(delta > 0);
            setNeedleJump(delta);
            step += 1;

            clearTimeout(resetTimer);
            if (delta > 0) {
                resetTimer = setTimeout(() => {
                    setNeedleJump(0);
                    setIsJumping(false);
                }, 650);
            }
        };

        const timer = setTimeout(jump, 1500);
        const interval = setInterval(jump, 3400);
        return () => {
            clearTimeout(timer);
            clearTimeout(resetTimer);
            clearInterval(interval);
        };
    }, [isInView]);

    const needleAngle = baseNeedleAngle + needleJump;
    const needleColor = segments[dominantIndex]?.color || '#fbbf24';

    const dialTicks = Array.from({ length: 36 }, (_, i) => {
        const angleRad = ((i * 10 - 90) * Math.PI) / 180;
        const isMajor = i % 3 === 0;
        const innerR = isMajor ? 51 : 54;
        const outerR = 57;
        return {
            x1: 80 + innerR * Math.cos(angleRad),
            y1: 80 + innerR * Math.sin(angleRad),
            x2: 80 + outerR * Math.cos(angleRad),
            y2: 80 + outerR * Math.sin(angleRad),
            isMajor
        };
    });

    return (
        <div
            ref={chartRef}
            className={`relative w-44 h-44 shrink-0 group transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 ${
                isInView ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
            }`}
        >
            <svg viewBox="0 0 160 160" className="w-full h-full">
                <circle cx="80" cy="80" r="76" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />
                <circle cx="80" cy="80" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" />

                <g transform="rotate(-90 80 80)">
                    {segments.map((segment, index) => {
                        const percentage = total > 0 ? (segment.value / total) * 100 : 0;
                        const dash = (percentage / 100) * circumference;
                        const currentOffset = offset;
                        offset += dash;
                        return (
                            <circle
                                key={index}
                                cx="80"
                                cy="80"
                                r={radius}
                                fill="none"
                                stroke={segment.color}
                                strokeWidth="14"
                                strokeDasharray={`${isInView ? dash : 0} ${circumference}`}
                                strokeDashoffset={-currentOffset}
                                className="transition-all duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                                style={{ transitionDelay: `${index * 120}ms` }}
                            />
                        );
                    })}
                </g>

                {dialTicks.map((tick, idx) => (
                    <line
                        key={idx}
                        x1={tick.x1}
                        y1={tick.y1}
                        x2={tick.x2}
                        y2={tick.y2}
                        stroke={tick.isMajor ? 'rgba(255,255,255,0.38)' : 'rgba(255,255,255,0.14)'}
                        strokeWidth={tick.isMajor ? '1.8' : '1'}
                        strokeLinecap="round"
                    />
                ))}

                {total > 0 && (
                    <g
                        transform={`rotate(${needleAngle} 80 80)`}
                        style={{
                            transition: isJumping
                                ? 'transform 320ms cubic-bezier(0.18, 1.35, 0.35, 1)'
                                : 'transform 680ms cubic-bezier(0.34, 1.45, 0.64, 1)'
                        }}
                    >
                        <line x1="80" y1="80" x2="128" y2="80" stroke={needleColor} strokeWidth="2.5" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${needleColor})` }} />
                        <circle cx="128" cy="80" r="2.5" fill={needleColor} />
                    </g>
                )}

                <circle cx="80" cy="80" r="34" fill="#141a2b" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-extrabold text-white font-mono leading-none">
                    <AnimatedNumber value={total} trigger={isInView} />
                </span>
                <span className="text-[10px] text-slate-400 mt-1">{centerLabel}</span>
            </div>
        </div>
    );
};

// ANIMATED DARK PROGRESS BAR
const AnimatedProgressBar = ({ color, percentage, delay = 0 }) => {
    const [barRef, isInView] = useInView({ threshold: 0.2 });

    return (
        <div ref={barRef} className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden relative">
            <div
                className={`${color} h-full rounded-full transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] relative overflow-hidden`}
                style={{ width: isInView ? `${percentage}%` : '0%', transitionDelay: `${delay}ms` }}
            >
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent report-shimmer" />
            </div>
        </div>
    );
};

// SECTION TITLE
const SectionTitle = ({ title, description }) => (
    <ScrollReveal direction="right" className="mb-5">
        <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-6 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)]" />
            <h2 className="text-lg font-bold text-white tracking-tight">{title}</h2>
        </div>
        {description && <p className="text-xs text-slate-400 mt-1.5 ml-4">{description}</p>}
    </ScrollReveal>
);

const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-GB', {
        timeZone: 'Asia/Dhaka',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const numberFormat = (value) => (Number(value) || 0).toLocaleString('en-BD');

const formatReportDate = (date) => {
    if (!date) return 'N/A';
    const parsedDate = new Date(`${date}T00:00:00+06:00`);
    if (Number.isNaN(parsedDate.getTime())) return date;
    return parsedDate.toLocaleDateString('en-GB', {
        timeZone: 'Asia/Dhaka',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });
};

const getActivityStyle = (type) => {
    const styles = {
        'Opening Stock': 'bg-violet-500/20 text-violet-300',
        'Stock Received': 'bg-blue-500/20 text-blue-300',
        Assignment: 'bg-emerald-500/20 text-emerald-300',
        Damage: 'bg-rose-500/20 text-rose-300',
        Repair: 'bg-amber-500/20 text-amber-300',
        'Supplier Return': 'bg-purple-500/20 text-purple-300',
        'New User': 'bg-indigo-500/20 text-indigo-300'
    };

    const icons = {
        'Opening Stock': Icons.box,
        'Stock Received': Icons.inbox,
        Assignment: Icons.userCheck,
        Damage: Icons.alert,
        Repair: Icons.wrench,
        'Supplier Return': Icons.returnIcon,
        'New User': Icons.userPlus
    };

    return {
        color: styles[type] || 'bg-white/10 text-slate-300',
        icon: icons[type] || Icons.activityDot
    };
};

const PrintRow = ({ label, value }) => (
    <tr>
        <td>{label}</td>
        <td className="text-right font-semibold">{numberFormat(value)}</td>
    </tr>
);

const PrintSection = ({ title, children }) => (
    <section className="print-section">
        <h3 className="print-section-title">{title}</h3>
        {children}
    </section>
);

const Dashboard = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [activeMenu, setActiveMenu] = useState('Dashboard');
    const [auditData, setAuditData] = useState(null);
    const [auditLoading, setAuditLoading] = useState(false);
    const [auditError, setAuditError] = useState('');

    const [period, setPeriod] = useState('month');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const [printAuditData, setPrintAuditData] = useState(null);
    const [printLoading, setPrintLoading] = useState(false);
    const [printError, setPrintError] = useState('');
    const [pendingPrint, setPendingPrint] = useState(false);

    const [printReportType, setPrintReportType] = useState('month');
    const [printDate, setPrintDate] = useState('');
    const [printMonth, setPrintMonth] = useState(
        `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
    );
    const [printDateFrom, setPrintDateFrom] = useState('');
    const [printDateTo, setPrintDateTo] = useState('');

    const [users, setUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [usersError, setUsersError] = useState('');

    const menuItems = [
        { name: 'Dashboard', icon: '▦' },
        { name: 'User Management', icon: '♙' },
        { name: 'Stock Inventory', icon: '📦' },
        { name: 'Asset Management', icon: '▣' },
        { name: 'Departments', icon: '▤' },
        { name: 'Reports', icon: '▥' },
        { name: 'Settings', icon: '⚙' }
    ];

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const requestedMenu = params.get('menu');
        const isValidMenu = menuItems.some((item) => item.name === requestedMenu);
        setActiveMenu(isValidMenu ? requestedMenu : 'Dashboard');
    }, [location.search]);

    const getToken = () => {
        const token = localStorage.getItem('pos-token');
        if (!token) throw new Error('Please login again.');
        return token;
    };

    const fetchDashboardAudit = async () => {
        setAuditLoading(true);
        setAuditError('');

        try {
            const token = getToken();
            const params = new URLSearchParams({ period });

            if (period === 'custom') {
                if (!dateFrom || !dateTo) throw new Error('Please select both start and end dates.');
                if (dateFrom > dateTo) throw new Error('Start date cannot be after end date.');
                params.set('dateFrom', dateFrom);
                params.set('dateTo', dateTo);
            }

            const response = await fetch(`${API_URL}?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const data = await response.json();
            if (!response.ok || !data.success) throw new Error(data.message || 'Failed to load audit dashboard.');
            setAuditData(data);
        } catch (err) {
            setAuditError(err.message);
        } finally {
            setAuditLoading(false);
        }
    };

    const fetchAllUsers = async () => {
        setUsersLoading(true);
        setUsersError('');

        try {
            const token = getToken();
            const response = await fetch(USERS_API_URL, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Failed to load users.');
            setUsers(data.users || []);
        } catch (err) {
            setUsersError(err.message);
        } finally {
            setUsersLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardAudit();
        fetchAllUsers();
    }, []);

    useEffect(() => {
        if (pendingPrint && printAuditData) {
            const printTimer = setTimeout(() => {
                window.print();
                setPendingPrint(false);
            }, 300);
            return () => clearTimeout(printTimer);
        }
    }, [pendingPrint, printAuditData]);

    const handleRefreshDashboard = () => {
        fetchDashboardAudit();
        fetchAllUsers();
    };

    const handlePrintReport = async (selectedType = printReportType) => {
        setPrintLoading(true);
        setPrintError('');
        setPrintAuditData(null);

        try {
            const token = getToken();
            const params = new URLSearchParams();

            if (selectedType === 'week') {
                params.set('period', 'week');
            } else if (selectedType === 'month') {
                params.set('period', 'month');
            } else if (selectedType === 'selectedMonth') {
                if (!printMonth) throw new Error('Please select a month.');
                const [year, month] = printMonth.split('-').map(Number);
                const firstDate = `${year}-${String(month).padStart(2, '0')}-01`;
                const lastDay = new Date(year, month, 0).getDate();
                const lastDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
                params.set('period', 'custom');
                params.set('dateFrom', firstDate);
                params.set('dateTo', lastDate);
            } else if (selectedType === 'daily') {
                if (!printDate) throw new Error('Please select a date for the report.');
                params.set('period', 'custom');
                params.set('dateFrom', printDate);
                params.set('dateTo', printDate);
            } else if (selectedType === 'custom') {
                if (!printDateFrom || !printDateTo) throw new Error('Please select both start and end dates.');
                if (printDateFrom > printDateTo) throw new Error('Start date cannot be after end date.');
                params.set('period', 'custom');
                params.set('dateFrom', printDateFrom);
                params.set('dateTo', printDateTo);
            } else {
                throw new Error('Please select a valid report type.');
            }

            const response = await fetch(`${API_URL}?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (!response.ok || !data.success) throw new Error(data.message || 'Unable to generate print report.');

            data.printReportSelection = selectedType;
            setPrintAuditData(data);
            setPendingPrint(true);
        } catch (err) {
            setPrintError(err.message);
        } finally {
            setPrintLoading(false);
        }
    };

    const current = auditData?.current || {};
    const stock = current.stock || {};
    const assets = current.assets || {};
    const departments = current.departments || {};
    const rooms = current.rooms || {};
    const userStats = current.users || {};

    const report = auditData?.report || {};
    const receiving = report.receiving || {};
    const assignments = report.assignments || {};
    const damages = report.damages || {};
    const repairs = report.repairs || {};
    const supplierReturns = report.supplierReturns || {};
    const activities = auditData?.activities || [];

    const stockItems = [
        { name: 'Available', value: stock.available || 0, color: 'bg-emerald-400', hex: '#34d399' },
        { name: 'Assigned', value: stock.assigned || 0, color: 'bg-blue-400', hex: '#60a5fa' },
        { name: 'Damaged', value: stock.damaged || 0, color: 'bg-rose-400', hex: '#fb7185' },
        { name: 'Under Repair', value: stock.underRepair || 0, color: 'bg-amber-400', hex: '#fbbf24' },
        { name: 'Returned', value: stock.returned || 0, color: 'bg-violet-400', hex: '#a78bfa' }
    ];

    const stockSegments = stockItems.map(item => ({ label: item.name, value: item.value, color: item.hex }));

    const assetItems = [
        { name: 'Available', value: assets.available || 0, color: 'bg-emerald-400', hex: '#34d399' },
        { name: 'Assigned', value: assets.assigned || 0, color: 'bg-blue-400', hex: '#60a5fa' },
        { name: 'Damaged', value: assets.damaged || 0, color: 'bg-rose-400', hex: '#fb7185' },
        { name: 'Under Repair', value: assets.underRepair || 0, color: 'bg-amber-400', hex: '#fbbf24' },
        { name: 'Returned', value: assets.returned || 0, color: 'bg-violet-400', hex: '#a78bfa' }
    ];

    const assetSegments = assetItems.map(item => ({ label: item.name, value: item.value, color: item.hex }));

    const userSegments = [
        { label: 'Administrators', value: userStats.admins || 0, color: '#a78bfa' },
        { label: 'Employees', value: userStats.employees || 0, color: '#fbbf24' },
        { label: 'Normal Users', value: userStats.normalUsers || 0, color: '#60a5fa' }
    ];

    const accountSegments = [
        { label: 'Active Users', value: userStats.active || 0, color: '#34d399' },
        { label: 'Inactive Users', value: userStats.inactive || 0, color: '#fbbf24' }
    ];

    const availableStockPercent = stock.totalUnits > 0 ? ((stock.available || 0) / stock.totalUnits) * 100 : 0;
    const repairSuccessRate = (repairs.total || 0) > 0 ? ((repairs.successful || 0) / repairs.total) : 0.65;

    // PRINT DATA
    const printCurrent = printAuditData?.current || {};
    const printStock = printCurrent.stock || {};
    const printAssets = printCurrent.assets || {};
    const printDepartments = printCurrent.departments || {};
    const printRooms = printCurrent.rooms || {};
    const printUsers = printCurrent.users || {};

    const printReport = printAuditData?.report || {};
    const printReceiving = printReport.receiving || {};
    const printAssignments = printReport.assignments || {};
    const printDamages = printReport.damages || {};
    const printRepairs = printReport.repairs || {};
    const printSupplierReturns = printReport.supplierReturns || {};
    const printActivities = printAuditData?.activities || [];

    const reportDateFrom = printAuditData?.period?.dateFrom || '';
    const reportDateTo = printAuditData?.period?.dateTo || '';
    const isSingleDayReport = reportDateFrom && reportDateTo && reportDateFrom === reportDateTo;

    const isFullMonthReport = (() => {
        if (!reportDateFrom || !reportDateTo) return false;
        const [year, month] = reportDateFrom.split('-').map(Number);
        if (!year || !month) return false;
        const lastDay = new Date(year, month, 0).getDate();
        const expectedLastDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
        return reportDateFrom.endsWith('-01') && reportDateTo === expectedLastDate;
    })();

    const printReportTitle = (() => {
        if (printAuditData?.period?.type === 'week') return 'WEEKLY AUDIT REPORT';
        if (printAuditData?.printReportSelection === 'daily' || isSingleDayReport) return 'DAILY AUDIT REPORT';
        if (printAuditData?.printReportSelection === 'selectedMonth' || isFullMonthReport) return 'MONTHLY AUDIT REPORT';
        if (printAuditData?.period?.type === 'month') return 'MONTHLY AUDIT REPORT';
        return 'CUSTOM DATE RANGE AUDIT REPORT';
    })();

    const printReportTypeLabel = printReportTitle.replace(' AUDIT REPORT', '');

    const handleNavigation = (menuName) => {
        if (menuName === 'User Management') { navigate('/admin/users'); return; }
        if (menuName === 'Stock Inventory') { navigate('/admin/stock'); return; }
        if (menuName === 'Asset Management') { navigate('/admin/assets'); return; }
        if (menuName === 'Departments') { navigate('/admin/departments'); return; }
        setActiveMenu(menuName);
        navigate(`${location.pathname}?menu=${encodeURIComponent(menuName)}`, { replace: true });
    };

    return (
        <div className="dashboard-root min-h-screen bg-[#141a2b] text-white flex">

            {/* REUSABLE ADMIN SIDEBAR */}
            <div className="no-print">
                <AdminSidebar />
            </div>

            {/* MAIN CONTENT */}
            <main className="flex-1 lg:ml-64 min-w-0">

                {/* TOPBAR */}
                <header className="no-print bg-[#1a2236]/90 backdrop-blur-md border-b border-white/5 px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between sticky top-0 z-20">
                    <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs text-amber-400 font-bold tracking-widest uppercase">
                            United Medical College / Admin
                        </p>
                        <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5 truncate">
                            {activeMenu}
                        </h2>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block text-right">
                            <p className="text-sm font-semibold text-white">{user?.name || 'Administrator'}</p>
                            <p className="text-xs text-slate-400">System Admin</p>
                        </div>

                        <div className="w-10 h-10 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-extrabold uppercase shadow-lg shadow-amber-400/20">
                            {user?.name?.charAt(0) || 'A'}
                        </div>
                    </div>
                </header>

                {/* PAGE CONTENT */}
                <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">

                    {activeMenu === 'Dashboard' && (
                        <>
                            {/* WELCOME SECTION */}
                            <ScrollReveal className="no-print mb-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="relative flex h-2.5 w-2.5">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400"></span>
                                        </span>
                                        <p className="text-xs text-amber-400 font-bold tracking-widest uppercase">
                                            Central Master Audit
                                        </p>
                                    </div>
                                    <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                                        Welcome back, {user?.name || 'Administrator'}!
                                    </h1>
                                    <p className="text-slate-400 text-sm mt-1.5">
                                        Live IT inventory and asset telemetry overview.
                                    </p>
                                </div>

                                <button
                                    onClick={handleRefreshDashboard}
                                    disabled={auditLoading || usersLoading}
                                    className="group inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#212b42] border border-white/10 text-slate-200 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 text-sm font-bold transition-all duration-300 disabled:opacity-50"
                                >
                                    <span className={`${auditLoading || usersLoading ? 'animate-spin' : 'transition-transform duration-500 group-hover:rotate-180'}`}>
                                        {Icons.refresh}
                                    </span>
                                    Refresh Data
                                </button>
                            </ScrollReveal>

                            {/* PRINT REPORT OPTIONS */}
                            <ScrollReveal delay={60} className="no-print bg-[#212b42] border border-white/5 rounded-3xl p-5 sm:p-6 mb-8 relative overflow-hidden">
                                <div className="flex flex-col gap-5 relative z-10">
                                    <div>
                                        <div className="flex items-center gap-2.5">
                                            <span className="w-1.5 h-6 rounded-full bg-amber-400" />
                                            <h2 className="text-lg font-bold text-white">Print Audit Report</h2>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-1.5 ml-4">
                                            Generate an official A4 audit report using recorded database information.
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2">
                                            Select Report Type
                                        </label>
                                        <select
                                            value={printReportType}
                                            onChange={(e) => { setPrintReportType(e.target.value); setPrintError(''); }}
                                            className="w-full md:max-w-md px-4 py-3 bg-[#141a2b] border border-white/10 rounded-2xl text-sm text-white outline-none focus:border-amber-400 transition-all"
                                        >
                                            <option value="week">Weekly Report - Current Week</option>
                                            <option value="month">Monthly Report - Current Month</option>
                                            <option value="selectedMonth">Select Previous / Specific Month</option>
                                            <option value="daily">Specific Date Report</option>
                                            <option value="custom">Custom Date Range Report</option>
                                        </select>
                                    </div>

                                    {printReportType === 'selectedMonth' && (
                                        <div className="max-w-md">
                                            <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2">Select Month</label>
                                            <input type="month" value={printMonth} onChange={(e) => setPrintMonth(e.target.value)} className="w-full px-4 py-3 bg-[#141a2b] border border-white/10 rounded-2xl text-sm text-white outline-none focus:border-amber-400" />
                                        </div>
                                    )}

                                    {printReportType === 'daily' && (
                                        <div className="max-w-md">
                                            <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2">Select Report Date</label>
                                            <input type="date" value={printDate} onChange={(e) => setPrintDate(e.target.value)} className="w-full px-4 py-3 bg-[#141a2b] border border-white/10 rounded-2xl text-sm text-white outline-none focus:border-amber-400" />
                                        </div>
                                    )}

                                    {printReportType === 'custom' && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                                            <div>
                                                <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2">Start Date</label>
                                                <input type="date" value={printDateFrom} onChange={(e) => setPrintDateFrom(e.target.value)} className="w-full px-4 py-3 bg-[#141a2b] border border-white/10 rounded-2xl text-sm text-white outline-none focus:border-amber-400" />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2">End Date</label>
                                                <input type="date" value={printDateTo} min={printDateFrom || undefined} onChange={(e) => setPrintDateTo(e.target.value)} className="w-full px-4 py-3 bg-[#141a2b] border border-white/10 rounded-2xl text-sm text-white outline-none focus:border-amber-400" />
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        <button
                                            onClick={() => handlePrintReport()}
                                            disabled={printLoading}
                                            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold shadow-lg shadow-amber-400/15 transition-all active:scale-95 disabled:opacity-50"
                                        >
                                            {Icons.printer}
                                            {printLoading ? 'Preparing Report...' : 'Generate & Print Report'}
                                        </button>
                                    </div>
                                </div>

                                {printError && (
                                    <div className="mt-4 bg-rose-500/10 border border-rose-400/30 rounded-2xl p-3">
                                        <p className="text-sm text-rose-300 font-semibold">{printError}</p>
                                    </div>
                                )}
                            </ScrollReveal>

                            {/* LOADING / ERROR */}
                            {auditLoading && !auditData && (
                                <div className="no-print bg-[#212b42] rounded-3xl p-12 text-center border border-white/5">
                                    <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-white/10 border-t-amber-400 animate-spin" />
                                    <p className="text-sm font-medium text-slate-400 animate-pulse">Loading master audit data...</p>
                                </div>
                            )}

                            {auditError && (
                                <div className="no-print bg-rose-500/10 border border-rose-400/30 rounded-2xl p-4 mb-6">
                                    <p className="text-sm font-semibold text-rose-300">{auditError}</p>
                                    <button onClick={fetchDashboardAudit} className="text-xs text-amber-400 font-bold mt-2 hover:underline">Try Again</button>
                                </div>
                            )}

                            {auditData && (
                                <>
                                    {/* WEATHER-TRENDS STYLE INVENTORY & AUDIT GRAPH */}
                                    <SectionTitle
                                        title="Inventory & Audit Trends"
                                        description="Interactive dual-area trend graph with historical baseline and live hover tooltip"
                                    />
                                    <InventoryTrendsChart
                                        stock={stock}
                                        assets={assets}
                                        receiving={receiving}
                                        assignments={assignments}
                                        damages={damages}
                                        repairs={repairs}
                                        supplierReturns={supplierReturns}
                                        departments={departments}
                                        rooms={rooms}
                                        userStats={userStats}
                                        activities={activities}
                                    />

                                    {/* FEATURED WEATHER-STYLE BENTO GAUGES */}
                                    <SectionTitle
                                        title="Live Health Gauges"
                                        description="Key inventory metrics visualized with periodic upward needle jump"
                                    />

                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mb-9">
                                        <CircularGaugeCard
                                            title="Assigned Stock Units"
                                            value={stock.assigned || 0}
                                            maxValue={stock.totalUnits || 100}
                                            statusLabel="Active Allocation"
                                            badgeColor="bg-blue-500/20 text-blue-300"
                                            color="#60a5fa"
                                            description={`${stock.totalUnits || 0} total units registered in stock inventory.`}
                                            delay={0}
                                            sweepPhase={0}
                                        />
                                        <CircularGaugeCard
                                            title="Under Repair & Damaged"
                                            value={(stock.underRepair || 0) + (stock.damaged || 0)}
                                            maxValue={Math.max((stock.totalUnits || 10) * 0.4, 10)}
                                            statusLabel="Maintenance Load"
                                            badgeColor="bg-amber-500/20 text-amber-300"
                                            color="#fbbf24"
                                            description={`${stock.underRepair || 0} under repair and ${stock.damaged || 0} damaged stock units.`}
                                            delay={80}
                                            sweepPhase={1}
                                        />
                                        <SegmentedPyramidCard
                                            title="Stock Availability"
                                            value={availableStockPercent}
                                            unit="%"
                                            percentage={availableStockPercent}
                                            statusLabel={availableStockPercent >= 50 ? 'Healthy Stock' : 'Low Stock Alert'}
                                            description={`${stock.available || 0} units currently ready for assignment.`}
                                            delay={160}
                                        />
                                    </div>

                                    {/* WEATHER-STYLE ANIMATED REPORT TELEMETRY */}
                                    <SectionTitle
                                        title="Report Telemetry & Period Pulse"
                                        description="Animated weather-inspired widgets for receiving, assignments, repairs, and returns"
                                    />

                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mb-9">
                                        <SparklineReportCard
                                            title="Receiving Flow"
                                            primaryValue={receiving.receivedQuantity || 0}
                                            primaryLabel="Normal Qty"
                                            secondaryValue={receiving.openingStockQuantity || 0}
                                            secondaryLabel="Opening Qty"
                                            statusLabel="Inbound Velocity"
                                            accentHex="#22d3ee"
                                            description={`${receiving.normalReceipts || 0} normal & ${receiving.openingStockReceipts || 0} opening receipts.`}
                                            delay={0}
                                        />

                                        <RingMeterReportCard
                                            title="Assignment Ring"
                                            records={assignments.total || 0}
                                            quantity={assignments.quantity || 0}
                                            statusLabel="Dispatch Load"
                                            accentHex="#34d399"
                                            description="Animated radial ring tracking active assignment volume."
                                            delay={75}
                                        />

                                        <VerticalBarsReportCard
                                            title="Repair Success Ratio"
                                            value={repairs.successful || 0}
                                            subtitle={`${repairs.total || 0} total repairs`}
                                            ratio={repairSuccessRate}
                                            barHex="#fbbf24"
                                            statusLabel={`${Math.round(repairSuccessRate * 100)}% Resolved`}
                                            description={`${repairs.unsuccessful || 0} unsuccessful & ${repairs.completedInPeriod || 0} completed in period.`}
                                            delay={150}
                                        />

                                        <RingMeterReportCard
                                            title="Return & Damage Ring"
                                            records={(supplierReturns.total || 0) + (damages.total || 0)}
                                            quantity={supplierReturns.quantity || 0}
                                            statusLabel="Reverse Logistics"
                                            accentHex="#fb7185"
                                            description={`${damages.total || 0} damage events & ${supplierReturns.total || 0} supplier returns.`}
                                            delay={225}
                                        />
                                    </div>

                                    {/* CURRENT STOCK STATISTICS */}
                                    <SectionTitle title="Stock Inventory Overview" description="Current stock quantities from database" />
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                                        <StatCard title="Total Stock Items" value={stock.totalStockItems} icon={Icons.box} color="bg-blue-500/20 text-blue-300" accent="bg-blue-400" glowHex="#60a5fa" animVariant="stock" description="Registered stock products" delay={0} />
                                        <StatCard title="Total Stock Units" value={stock.totalUnits} icon={Icons.layers} color="bg-violet-500/20 text-violet-300" accent="bg-violet-400" glowHex="#a78bfa" animVariant="stock" description="All registered individual units" delay={55} />
                                        <StatCard title="Available Stock" value={stock.available} icon={Icons.checkCircle} color="bg-emerald-500/20 text-emerald-300" accent="bg-emerald-400" glowHex="#34d399" animVariant="stock" description="Ready for assignment" delay={110} />
                                        <StatCard title="Assigned Stock" value={stock.assigned} icon={Icons.userCheck} color="bg-sky-500/20 text-sky-300" accent="bg-sky-400" glowHex="#38bdf8" animVariant="stock" description="Currently assigned units" delay={165} />
                                        <StatCard title="Damaged Stock" value={stock.damaged} icon={Icons.alert} color="bg-rose-500/20 text-rose-300" accent="bg-rose-400" glowHex="#fb7185" animVariant="stock" description="Currently damaged units" delay={220} />
                                        <StatCard title="Under Repair" value={stock.underRepair} icon={Icons.wrench} color="bg-amber-500/20 text-amber-300" accent="bg-amber-400" glowHex="#fbbf24" animVariant="stock" description="Currently under repair" delay={275} />
                                        <StatCard title="Supplier Returned" value={stock.returned} icon={Icons.returnIcon} color="bg-purple-500/20 text-purple-300" accent="bg-purple-400" glowHex="#c084fc" animVariant="stock" description="Returned to suppliers" delay={330} />
                                    </div>

                                    {/* ASSET STATISTICS */}
                                    <div className="mt-9">
                                        <SectionTitle title="Asset Management Overview" description="Current registered asset status" />
                                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                                            <StatCard title="Total Assets" value={assets.total} icon={Icons.laptop} color="bg-blue-500/20 text-blue-300" accent="bg-blue-400" glowHex="#60a5fa" description="Registered asset records" delay={0} />
                                            <StatCard title="Available Assets" value={assets.available} icon={Icons.checkCircle} color="bg-emerald-500/20 text-emerald-300" accent="bg-emerald-400" glowHex="#34d399" description="Ready to use" delay={50} />
                                            <StatCard title="Assigned Assets" value={assets.assigned} icon={Icons.userCheck} color="bg-violet-500/20 text-violet-300" accent="bg-violet-400" glowHex="#a78bfa" description="Currently assigned" delay={100} />
                                            <StatCard title="Damaged Assets" value={assets.damaged} icon={Icons.alert} color="bg-rose-500/20 text-rose-300" accent="bg-rose-400" glowHex="#fb7185" description="Currently damaged" delay={150} />
                                            <StatCard title="Under Repair Assets" value={assets.underRepair} icon={Icons.wrench} color="bg-amber-500/20 text-amber-300" accent="bg-amber-400" glowHex="#fbbf24" description="Currently under repair" delay={200} />
                                            <StatCard title="Returned Assets" value={assets.returned} icon={Icons.returnIcon} color="bg-slate-500/20 text-slate-300" accent="bg-slate-400" glowHex="#94a3b8" description="Returned to supplier" delay={250} />
                                        </div>
                                    </div>

                                    {/* AUDIT ACTIVITY SUMMARY */}
                                    <div className="mt-9">
                                        <SectionTitle title="Historical Audit Summary" description="Activities recorded within the selected reporting period" />
                                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                                            <StatCard title="Stock Received" value={receiving.receivedQuantity} icon={Icons.inbox} color="bg-blue-500/20 text-blue-300" accent="bg-blue-400" glowHex="#60a5fa" animVariant="audit" description={`${receiving.normalReceipts || 0} receipt records`} delay={0} />
                                            <StatCard title="Opening Stock" value={receiving.openingStockQuantity} icon={Icons.box} color="bg-violet-500/20 text-violet-300" accent="bg-violet-400" glowHex="#a78bfa" animVariant="audit" description={`${receiving.openingStockReceipts || 0} opening receipts`} delay={55} />
                                            <StatCard title="Assignment Records" value={assignments.total} icon={Icons.userCheck} color="bg-emerald-500/20 text-emerald-300" accent="bg-emerald-400" glowHex="#34d399" animVariant="audit" description={`${assignments.quantity || 0} units assigned`} delay={110} />
                                            <StatCard title="Damage Events" value={damages.total} icon={Icons.alert} color="bg-rose-500/20 text-rose-300" accent="bg-rose-400" glowHex="#fb7185" animVariant="audit" description="Recorded damage history" delay={165} />
                                            <StatCard title="Repair Records" value={repairs.total} icon={Icons.wrench} color="bg-amber-500/20 text-amber-300" accent="bg-amber-400" glowHex="#fbbf24" animVariant="audit" description="Repair processes started" delay={220} />
                                            <StatCard title="Successful Repairs" value={repairs.successful} icon={Icons.checkCircle} color="bg-emerald-500/20 text-emerald-300" accent="bg-emerald-400" glowHex="#34d399" animVariant="audit" description="Successfully completed" delay={275} />
                                            <StatCard title="Unsuccessful Repairs" value={repairs.unsuccessful} icon={Icons.xCircle} color="bg-rose-500/20 text-rose-300" accent="bg-rose-400" glowHex="#fb7185" animVariant="audit" description="Unsuccessful repair records" delay={330} />
                                            <StatCard title="Supplier Returns" value={supplierReturns.quantity} icon={Icons.returnIcon} color="bg-orange-500/20 text-orange-300" accent="bg-orange-400" glowHex="#fb923c" animVariant="audit" description={`${supplierReturns.total || 0} return records`} delay={385} />
                                        </div>
                                    </div>

                                    {/* DEPARTMENT / ROOM / USER SUMMARY */}
                                    <div className="mt-9">
                                        <SectionTitle title="Institution Management Overview" description="Department, room and user records" />
                                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                                            <StatCard title="Total Departments" value={departments.total} icon={Icons.building} color="bg-blue-500/20 text-blue-300" accent="bg-blue-400" glowHex="#60a5fa" animVariant="institution" description={`${departments.active || 0} active / ${departments.inactive || 0} inactive`} delay={0} />
                                            <StatCard title="Total Rooms" value={rooms.total} icon={Icons.door} color="bg-violet-500/20 text-violet-300" accent="bg-violet-400" glowHex="#a78bfa" animVariant="institution" description={`${rooms.active || 0} active / ${rooms.inactive || 0} inactive`} delay={60} />
                                            <StatCard title="Total Users" value={userStats.total} icon={Icons.users} color="bg-emerald-500/20 text-emerald-300" accent="bg-emerald-400" glowHex="#34d399" animVariant="institution" description={`${userStats.active || 0} active accounts`} delay={120} />
                                            <StatCard title="Administrators" value={userStats.admins} icon={Icons.shield} color="bg-amber-500/20 text-amber-300" accent="bg-amber-400" glowHex="#fbbf24" animVariant="institution" description="Registered admin accounts" delay={180} />
                                        </div>
                                    </div>

                                    {/* ANALYTICS DONUT CHARTS */}
                                    <div className="mt-9">
                                        <SectionTitle title="Analytics & Distribution" description="Visual overview of current inventory and accounts" />
                                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                                            <ScrollReveal delay={0} direction="zoom" className="bg-[#212b42] rounded-3xl border border-white/5 p-5 hover:border-white/15 transition-all">
                                                <h3 className="font-bold text-white">Stock Distribution</h3>
                                                <p className="text-xs text-slate-400 mt-1">By stock unit status</p>
                                                <div className="flex justify-center py-5">
                                                    <DonutChart segments={stockSegments} total={stock.totalUnits || 0} centerLabel="Stock Units" />
                                                </div>
                                                <div className="space-y-2.5">
                                                    {stockItems.map(item => (
                                                        <div key={item.name} className="flex justify-between items-center text-xs">
                                                            <span className="flex items-center gap-2 text-slate-300"><span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />{item.name}</span>
                                                            <span className="font-bold text-white">{item.value}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </ScrollReveal>

                                            <ScrollReveal delay={80} direction="zoom" className="bg-[#212b42] rounded-3xl border border-white/5 p-5 hover:border-white/15 transition-all">
                                                <h3 className="font-bold text-white">Asset Distribution</h3>
                                                <p className="text-xs text-slate-400 mt-1">By asset status</p>
                                                <div className="flex justify-center py-5">
                                                    <DonutChart segments={assetSegments} total={assets.total || 0} centerLabel="Assets" />
                                                </div>
                                                <div className="space-y-2.5">
                                                    {assetItems.map(item => (
                                                        <div key={item.name} className="flex justify-between items-center text-xs">
                                                            <span className="flex items-center gap-2 text-slate-300"><span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />{item.name}</span>
                                                            <span className="font-bold text-white">{item.value}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </ScrollReveal>

                                            <ScrollReveal delay={160} direction="zoom" className="bg-[#212b42] rounded-3xl border border-white/5 p-5 hover:border-white/15 transition-all">
                                                <h3 className="font-bold text-white">User Distribution</h3>
                                                <p className="text-xs text-slate-400 mt-1">Accounts by role</p>
                                                <div className="flex justify-center py-5">
                                                    <DonutChart segments={userSegments} total={userStats.total || 0} centerLabel="Users" />
                                                </div>
                                                <div className="space-y-2.5">
                                                    {userSegments.map(item => (
                                                        <div key={item.label} className="flex justify-between items-center text-xs">
                                                            <span className="flex items-center gap-2 text-slate-300"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.label}</span>
                                                            <span className="font-bold text-white">{item.value}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </ScrollReveal>

                                            <ScrollReveal delay={240} direction="zoom" className="bg-[#212b42] rounded-3xl border border-white/5 p-5 hover:border-white/15 transition-all">
                                                <h3 className="font-bold text-white">Account Status</h3>
                                                <p className="text-xs text-slate-400 mt-1">Active vs inactive</p>
                                                <div className="flex justify-center py-5">
                                                    <DonutChart segments={accountSegments} total={userStats.total || 0} centerLabel="Accounts" />
                                                </div>
                                                <div className="space-y-2.5 text-xs">
                                                    <div className="flex justify-between"><span className="flex items-center gap-2 text-slate-300"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />Active</span><span className="font-bold text-white">{userStats.active || 0}</span></div>
                                                    <div className="flex justify-between"><span className="flex items-center gap-2 text-slate-300"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" />Inactive</span><span className="font-bold text-white">{userStats.inactive || 0}</span></div>
                                                </div>
                                            </ScrollReveal>
                                        </div>
                                    </div>

                                    {/* STOCK STATUS BARS & QUICK SUMMARY */}
                                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mt-9">
                                        <ScrollReveal direction="right" className="xl:col-span-2 bg-[#212b42] p-6 rounded-3xl border border-white/5">
                                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-7">
                                                <div>
                                                    <h2 className="font-bold text-white text-lg">Stock Status Overview</h2>
                                                    <p className="text-xs text-slate-400 mt-1">Current stock unit distribution</p>
                                                </div>
                                                <span className="text-xs bg-amber-400/15 text-amber-300 border border-amber-400/30 px-3 py-1.5 rounded-xl font-bold w-fit">
                                                    Total: {stock.totalUnits || 0}
                                                </span>
                                            </div>

                                            {stockItems.map((item, idx) => {
                                                const percentage = stock.totalUnits ? (item.value / stock.totalUnits) * 100 : 0;
                                                return (
                                                    <div key={item.name} className="mb-6 last:mb-0">
                                                        <div className="flex justify-between mb-2">
                                                            <span className="text-sm text-slate-300 font-medium">{item.name}</span>
                                                            <span className="text-sm font-bold text-white">{item.value} ({percentage.toFixed(1)}%)</span>
                                                        </div>
                                                        <AnimatedProgressBar color={item.color} percentage={percentage} delay={idx * 100} />
                                                    </div>
                                                );
                                            })}
                                        </ScrollReveal>

                                        <ScrollReveal direction="left" delay={100} className="relative overflow-hidden bg-gradient-to-br from-[#2a3859] to-[#171f33] p-6 rounded-3xl border border-white/10 flex flex-col">
                                            <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center mb-5 shadow-lg shadow-amber-400/20">
                                                {Icons.hospital}
                                            </div>
                                            <h2 className="text-xl font-bold text-white">UMC IT Management</h2>
                                            <p className="text-sm text-slate-300 mt-3 leading-6">
                                                Central management of institutional IT assets, stock inventory, assignments and audit activities.
                                            </p>
                                            <div className="mt-8 pt-5 border-t border-white/10">
                                                <p className="text-xs text-slate-400">Total Registered Assets</p>
                                                <h3 className="text-4xl font-extrabold text-white mt-1">{assets.total || 0}</h3>
                                            </div>
                                            <div className="mt-4">
                                                <p className="text-xs text-slate-400">Total Registered Users</p>
                                                <h3 className="text-2xl font-bold text-amber-400 mt-1">{userStats.total || 0}</h3>
                                            </div>
                                            <button
                                                onClick={() => handleNavigation('User Management')}
                                                className="group mt-auto pt-7 text-left text-sm font-bold text-amber-400 hover:text-white transition-all no-print inline-flex items-center gap-1"
                                            >
                                                Manage Users <span className="transition-transform group-hover:translate-x-1.5">→</span>
                                            </button>
                                        </ScrollReveal>
                                    </div>

                                    {/* RECENT USERS & ACTIVITIES */}
                                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-9">
                                        <ScrollReveal direction="up" className="bg-[#212b42] rounded-3xl border border-white/5 p-6">
                                            <div className="flex justify-between items-center mb-6">
                                                <div>
                                                    <h2 className="text-lg font-bold text-white">Recent Users</h2>
                                                    <p className="text-xs text-slate-400 mt-1">Latest registered accounts</p>
                                                </div>
                                                <button onClick={() => handleNavigation('User Management')} className="no-print text-xs font-bold text-amber-400 hover:text-amber-300">
                                                    View All →
                                                </button>
                                            </div>

                                            {usersLoading ? (
                                                <p className="text-sm text-slate-400 py-5 animate-pulse">Loading users...</p>
                                            ) : usersError ? (
                                                <div className="py-5">
                                                    <p className="text-sm text-rose-400">{usersError}</p>
                                                    <button onClick={fetchAllUsers} className="no-print mt-2 text-xs font-semibold text-amber-400 hover:underline">Try Again</button>
                                                </div>
                                            ) : users.length === 0 ? (
                                                <p className="text-sm text-slate-400 py-5">No users available.</p>
                                            ) : (
                                                <div className="space-y-3">
                                                    {users.slice(0, 5).map((recentUser, idx) => (
                                                        <div
                                                            key={recentUser._id}
                                                            className="flex items-center gap-3 p-2.5 -mx-2 rounded-2xl hover:bg-white/5 hover:translate-x-1 transition-all duration-300 report-row-enter"
                                                            style={{ animationDelay: `${idx * 70}ms` }}
                                                        >
                                                            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center font-bold uppercase">
                                                                {recentUser.name?.charAt(0) || 'U'}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-semibold text-white truncate">{recentUser.name}</p>
                                                                <p className="text-xs text-slate-400 truncate">{recentUser.email}</p>
                                                            </div>
                                                            <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${
                                                                recentUser.isActive === false ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                                                            }`}>
                                                                {recentUser.isActive === false ? 'Inactive' : 'Active'}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </ScrollReveal>

                                        <ScrollReveal direction="up" delay={100} className="bg-[#212b42] rounded-3xl border border-white/5 p-6">
                                            <div className="flex justify-between items-center mb-6">
                                                <div>
                                                    <h2 className="text-lg font-bold text-white">Recent Activities</h2>
                                                    <p className="text-xs text-slate-400 mt-1">Real database activity history</p>
                                                </div>
                                                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-3 py-1.5 rounded-xl font-bold">
                                                    {activities.length} Records
                                                </span>
                                            </div>

                                            {activities.length === 0 ? (
                                                <p className="text-sm text-slate-400 py-5">No activities found for this period.</p>
                                            ) : (
                                                <div className="space-y-4 max-h-[550px] overflow-y-auto pr-2">
                                                    {activities.map((activity, index) => {
                                                        const style = getActivityStyle(activity.type);
                                                        return (
                                                            <div
                                                                key={`${activity.reference}-${index}`}
                                                                className="flex gap-3.5 items-start p-2.5 -mx-2 rounded-2xl hover:bg-white/5 hover:translate-x-1 transition-all duration-300 report-row-enter"
                                                                style={{ animationDelay: `${Math.min(index * 60, 420)}ms` }}
                                                            >
                                                                <div className={`w-10 h-10 rounded-xl ${style.color} flex items-center justify-center shrink-0`}>
                                                                    {style.icon}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex flex-wrap justify-between gap-2">
                                                                        <h3 className="text-sm font-semibold text-white">{activity.type}</h3>
                                                                        {activity.status && (
                                                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                                                                                {activity.status}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-sm text-slate-200 mt-1 font-medium break-words">{activity.title}</p>
                                                                    <p className="text-xs text-slate-400 mt-1">{activity.description}</p>
                                                                    {activity.department && (
                                                                        <p className="text-xs text-slate-500 mt-1">
                                                                            Dept: {activity.department}{activity.room ? ` / Room: ${activity.room}` : ''}
                                                                        </p>
                                                                    )}
                                                                    <p className="text-[11px] text-slate-500 mt-1.5">{formatDate(activity.date)}</p>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </ScrollReveal>
                                    </div>
                                </>
                            )}
                        </>
                    )}

                    {/* OTHER MENU PAGES */}
                    {activeMenu !== 'Dashboard' && (
                        <ScrollReveal className="no-print bg-[#212b42] rounded-3xl p-10 border border-white/5 text-center">
                            <div className="flex justify-center mb-5">{Icons.construction}</div>
                            <h2 className="text-2xl font-bold text-white">{activeMenu}</h2>
                            <p className="text-sm text-slate-400 mt-3 max-w-md mx-auto">
                                This module is not connected yet. It will be developed in the next phase of the IT Asset Management System.
                            </p>
                            <button
                                onClick={() => handleNavigation('Dashboard')}
                                className="no-print mt-6 px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-2xl text-sm font-bold transition-all"
                            >
                                ← Back to Dashboard
                            </button>
                        </ScrollReveal>
                    )}
                </div>

                {/* FOOTER */}
                <footer className="no-print px-5 sm:px-8 py-5 border-t border-white/5 bg-[#1a2236] text-center">
                    <p className="text-xs text-slate-500">
                        © 2026 United Medical College | IT Asset Management System
                    </p>
                </footer>
            </main>

            {/* OFFICIAL A4 PRINT REPORT SHEET (UNCHANGED WHITE PRINT) */}
            {printAuditData && (
                <div className="print-report-sheet">
                    <div className="print-paper">
                        <div className="print-header">
                            <div className="print-logo">UMC</div>
                            <div className="print-header-content">
                                <h1>UNITED MEDICAL COLLEGE</h1>
                                <h2>IT INVENTORY & ASSET MANAGEMENT</h2>
                                <p>OFFICIAL MASTER AUDIT REPORT</p>
                            </div>
                        </div>

                        <div className="print-report-title">
                            <h2>{printReportTitle}</h2>
                            <p>Reporting Period: {formatReportDate(printAuditData.period?.dateFrom)} TO {formatReportDate(printAuditData.period?.dateTo)}</p>
                        </div>

                        <div className="print-meta-grid">
                            <div><span>Report Type</span><strong>{printReportTypeLabel}</strong></div>
                            <div><span>Generated By</span><strong>{user?.name || 'Administrator'}</strong></div>
                            <div><span>Generated Date</span><strong>{formatDate(new Date())}</strong></div>
                            <div><span>Report Reference</span><strong>UMC-IT-AUDIT-{printReportTypeLabel.replaceAll(' ', '-')}</strong></div>
                        </div>

                        <div className="print-introduction">
                            <p>This document presents the inventory position and recorded IT asset management activities of United Medical College for the reporting period stated above. The information below is compiled from the institution's IT Inventory & Asset Management System.</p>
                        </div>

                        <PrintSection title="01. CURRENT STOCK INVENTORY POSITION">
                            <p className="print-section-description">The following figures represent the current stock inventory quantities recorded in the system at the time this report was generated.</p>
                            <table className="print-table">
                                <thead><tr><th>Stock Information</th><th className="text-right">Quantity</th></tr></thead>
                                <tbody>
                                    <PrintRow label="Total Stock Products" value={printStock.totalStockItems} />
                                    <PrintRow label="Total Stock Units" value={printStock.totalUnits} />
                                    <PrintRow label="Available Units" value={printStock.available} />
                                    <PrintRow label="Assigned Units" value={printStock.assigned} />
                                    <PrintRow label="Damaged Units" value={printStock.damaged} />
                                    <PrintRow label="Under Repair Units" value={printStock.underRepair} />
                                    <PrintRow label="Supplier Returned Units" value={printStock.returned} />
                                </tbody>
                            </table>
                        </PrintSection>

                        <PrintSection title="02. CURRENT ASSET MANAGEMENT POSITION">
                            <p className="print-section-description">The table below summarises the current registered asset records and their respective operational statuses.</p>
                            <table className="print-table">
                                <thead><tr><th>Asset Information</th><th className="text-right">Quantity</th></tr></thead>
                                <tbody>
                                    <PrintRow label="Total Assets" value={printAssets.total} />
                                    <PrintRow label="Available Assets" value={printAssets.available} />
                                    <PrintRow label="Assigned Assets" value={printAssets.assigned} />
                                    <PrintRow label="Damaged Assets" value={printAssets.damaged} />
                                    <PrintRow label="Under Repair Assets" value={printAssets.underRepair} />
                                    <PrintRow label="Returned Assets" value={printAssets.returned} />
                                </tbody>
                            </table>
                        </PrintSection>

                        <PrintSection title="03. PERIOD AUDIT ACTIVITY SUMMARY">
                            <p className="print-section-description">The following table records the stock and asset management activities registered during the selected reporting period.</p>
                            <table className="print-table">
                                <thead><tr><th>Activity</th><th className="text-right">Records</th><th className="text-right">Quantity</th></tr></thead>
                                <tbody>
                                    <tr><td>Normal Stock Receipts</td><td className="text-right">{numberFormat(printReceiving.normalReceipts)}</td><td className="text-right">{numberFormat(printReceiving.receivedQuantity)}</td></tr>
                                    <tr><td>Opening Stock Receipts</td><td className="text-right">{numberFormat(printReceiving.openingStockReceipts)}</td><td className="text-right">{numberFormat(printReceiving.openingStockQuantity)}</td></tr>
                                    <tr><td>Assignments</td><td className="text-right">{numberFormat(printAssignments.total)}</td><td className="text-right">{numberFormat(printAssignments.quantity)}</td></tr>
                                    <tr><td>Damage Events</td><td className="text-right">{numberFormat(printDamages.total)}</td><td className="text-right">-</td></tr>
                                    <tr><td>Repair Records</td><td className="text-right">{numberFormat(printRepairs.total)}</td><td className="text-right">-</td></tr>
                                    <tr><td>Successful Repairs</td><td className="text-right">{numberFormat(printRepairs.successful)}</td><td className="text-right">-</td></tr>
                                    <tr><td>Unsuccessful Repairs</td><td className="text-right">{numberFormat(printRepairs.unsuccessful)}</td><td className="text-right">-</td></tr>
                                    <tr><td>Repairs Completed in Period</td><td className="text-right">{numberFormat(printRepairs.completedInPeriod)}</td><td className="text-right">-</td></tr>
                                    <tr><td>Supplier Returns</td><td className="text-right">{numberFormat(printSupplierReturns.total)}</td><td className="text-right">{numberFormat(printSupplierReturns.quantity)}</td></tr>
                                </tbody>
                            </table>
                        </PrintSection>

                        <PrintSection title="04. DEPARTMENT, ROOM & USER SUMMARY">
                            <p className="print-section-description">This section provides an overview of registered institutional departments, rooms and user accounts.</p>
                            <table className="print-table">
                                <thead><tr><th>Category</th><th className="text-right">Total</th><th className="text-right">Active</th><th className="text-right">Inactive</th></tr></thead>
                                <tbody>
                                    <tr><td>Departments</td><td className="text-right">{numberFormat(printDepartments.total)}</td><td className="text-right">{numberFormat(printDepartments.active)}</td><td className="text-right">{numberFormat(printDepartments.inactive)}</td></tr>
                                    <tr><td>Rooms</td><td className="text-right">{numberFormat(printRooms.total)}</td><td className="text-right">{numberFormat(printRooms.active)}</td><td className="text-right">{numberFormat(printRooms.inactive)}</td></tr>
                                    <tr><td>Users</td><td className="text-right">{numberFormat(printUsers.total)}</td><td className="text-right">{numberFormat(printUsers.active)}</td><td className="text-right">{numberFormat(printUsers.inactive)}</td></tr>
                                </tbody>
                            </table>
                            <table className="print-table print-role-table">
                                <thead><tr><th>User Role</th><th className="text-right">Total</th></tr></thead>
                                <tbody>
                                    <PrintRow label="Administrators" value={printUsers.admins} />
                                    <PrintRow label="Employees" value={printUsers.employees} />
                                    <PrintRow label="Normal Users" value={printUsers.normalUsers} />
                                </tbody>
                            </table>
                        </PrintSection>

                        <PrintSection title="05. DETAILED AUDIT ACTIVITY REGISTER">
                            <p className="print-section-description">The following register contains the activity records returned by the system for the selected reporting period.</p>
                            {printActivities.length === 0 ? (
                                <p className="print-empty">No activity records were found for this reporting period.</p>
                            ) : (
                                <table className="print-table print-activity-table">
                                    <thead><tr><th>Date & Time</th><th>Activity</th><th>Description</th><th>Reference</th></tr></thead>
                                    <tbody>
                                        {printActivities.map((activity, index) => (
                                            <tr key={`${activity.reference}-${index}`}>
                                                <td>{formatDate(activity.date)}</td>
                                                <td><strong>{activity.type}</strong><br />{activity.title}</td>
                                                <td>{activity.description || '-'}{activity.status && <div>Status: {activity.status}</div>}{activity.department && <div>{activity.department}{activity.room ? ` / ${activity.room}` : ''}</div>}</td>
                                                <td className="print-reference">{activity.reference || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </PrintSection>

                        <div className="print-declaration">
                            <strong>OFFICIAL AUDIT DECLARATION</strong>
                            <p>This report has been generated from the United Medical College IT Inventory & Asset Management System database. The figures represent the recorded information available for the stated reporting period and the current inventory status at the time of report generation. This document is intended for official institutional review, verification and record-keeping.</p>
                        </div>

                        <div className="print-signature-heading">OFFICIAL REVIEW & AUTHORIZATION</div>
                        <div className="print-signature-grid">
                            <div><div className="print-signature-line"></div><strong>PREPARED BY</strong><span>{user?.name || 'Administrator'}</span><span>IT Department</span><span>Date: __________________</span></div>
                            <div><div className="print-signature-line"></div><strong>CHECKED & VERIFIED BY</strong><span>Name: __________________</span><span>Designation: ______________</span><span>Date: __________________</span></div>
                            <div><div className="print-signature-line"></div><strong>AUTHORIZED BY</strong><span>Authority Name: ____________</span><span>Designation: ______________</span><span>Date: __________________</span></div>
                        </div>

                        <div className="print-footer">
                            <span>UNITED MEDICAL COLLEGE</span>
                            <span>IT INVENTORY & ASSET MANAGEMENT SYSTEM</span>
                            <span>CONFIDENTIAL - OFFICIAL USE ONLY</span>
                        </div>
                    </div>
                </div>
            )}

            {/* ANIMATION & PRINT STYLES */}
            <style>{`
                @keyframes reportShimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(250%); }
                }

                @keyframes reportPulseDot {
                    0%, 100% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.25); opacity: 0.75; }
                }

                @keyframes reportRowEnter {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                @keyframes statBarFlow {
                    0% { transform: translateX(-120%); }
                    100% { transform: translateX(320%); }
                }

                @keyframes statBarScan {
                    0%, 100% { transform: translateX(-30%) scaleX(0.7); opacity: 0.65; }
                    50% { transform: translateX(180%) scaleX(1.2); opacity: 1; }
                }

                @keyframes statRingPulse {
                    0%, 100% { transform: scale(1); opacity: 0.95; }
                    50% { transform: scale(1.45); opacity: 0.4; }
                }

                @keyframes statAmbientFloat {
                    0%, 100% { transform: translate(0, 0) scale(1); }
                    50% { transform: translate(-6px, 6px) scale(1.12); }
                }

                @keyframes statIconHalo {
                    0%, 100% { transform: scale(1); opacity: 0.25; }
                    50% { transform: scale(1.16); opacity: 0.04; }
                }

                @keyframes trendLineDraw {
                    from { stroke-dashoffset: 1400; }
                    to { stroke-dashoffset: 0; }
                }

                .report-shimmer {
                    animation: reportShimmer 2.6s ease-in-out infinite;
                }

                .report-pulse-dot {
                    transform-box: fill-box;
                    transform-origin: center;
                    animation: reportPulseDot 2.2s ease-in-out infinite;
                }

                .report-row-enter {
                    animation: reportRowEnter 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
                }

                .stat-bar-flow {
                    animation: statBarFlow 2.8s ease-in-out infinite;
                }

                .stat-bar-scan {
                    animation: statBarScan 2.4s ease-in-out infinite;
                }

                .stat-ring-pulse {
                    animation: statRingPulse 2.1s ease-in-out infinite;
                }

                .stat-ambient-float {
                    animation: statAmbientFloat 5.5s ease-in-out infinite;
                }

                .stat-icon-halo {
                    animation: statIconHalo 2.6s ease-in-out infinite;
                }

                .trend-line-draw {
                    stroke-dasharray: 1400;
                    animation: trendLineDraw 1.3s cubic-bezier(0.22, 1, 0.36, 1) forwards;
                }

                .print-report-sheet { display: none; }
                @media print {
                    @page { size: A4 portrait; margin: 10mm; }
                    html, body { width: 100% !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    .dashboard-root { display: block !important; width: 100% !important; height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; background: #ffffff !important; }
                    .dashboard-root > :not(.print-report-sheet) { display: none !important; }
                    .print-report-sheet { display: block !important; position: static !important; width: 100% !important; background: #ffffff !important; color: #111827 !important; font-family: Arial, Helvetica, sans-serif !important; font-size: 10px !important; line-height: 1.45 !important; }
                    .print-paper { width: 100% !important; max-width: 100% !important; background: #ffffff !important; color: #111827 !important; }
                    .print-header { display: flex !important; align-items: center !important; justify-content: center !important; gap: 18px !important; padding-bottom: 12px !important; margin-bottom: 12px !important; border-bottom: 3px double #1e3a8a !important; }
                    .print-logo { display: flex !important; flex-shrink: 0 !important; align-items: center !important; justify-content: center !important; width: 55px !important; height: 55px !important; border: 3px solid #1e3a8a !important; border-radius: 50% !important; color: #1e3a8a !important; font-size: 18px !important; font-weight: 900 !important; }
                    .print-header-content { text-align: center !important; }
                    .print-header-content h1 { margin: 0 !important; color: #172554 !important; font-size: 20px !important; font-weight: 900 !important; }
                    .print-header-content h2 { margin: 4px 0 !important; color: #1f2937 !important; font-size: 11px !important; font-weight: 700 !important; }
                    .print-header-content p { margin: 5px 0 0 !important; color: #c2410c !important; font-size: 9px !important; font-weight: 700 !important; }
                    .print-report-title { margin: 14px 0 12px !important; padding: 10px !important; background: #f1f5f9 !important; border: 1px solid #cbd5e1 !important; text-align: center !important; }
                    .print-report-title h2 { margin: 0 0 5px !important; color: #1e3a8a !important; font-size: 15px !important; font-weight: 900 !important; }
                    .print-report-title p { margin: 0 !important; color: #374151 !important; font-size: 9px !important; }
                    .print-meta-grid { display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)) !important; margin-bottom: 12px !important; border: 1px solid #cbd5e1 !important; }
                    .print-meta-grid div { padding: 7px !important; border-right: 1px solid #cbd5e1 !important; }
                    .print-meta-grid div:last-child { border-right: 0 !important; }
                    .print-meta-grid span { display: block !important; color: #64748b !important; font-size: 8px !important; }
                    .print-meta-grid strong { display: block !important; color: #111827 !important; font-size: 9px !important; }
                    .print-section { margin: 12px 0 !important; }
                    .print-section-title { margin: 0 0 5px !important; padding: 7px 9px !important; background: #1e3a8a !important; color: #ffffff !important; font-size: 10px !important; font-weight: 800 !important; }
                    .print-section-description { margin: 4px 0 7px !important; color: #64748b !important; font-size: 8px !important; }
                    .print-table { width: 100% !important; border-collapse: collapse !important; font-size: 9px !important; }
                    .print-table th { padding: 6px 7px !important; background: #e8eef8 !important; color: #172554 !important; font-weight: 800 !important; text-align: left !important; border: 1px solid #cbd5e1 !important; }
                    .print-table td { padding: 5px 7px !important; color: #1f2937 !important; border: 1px solid #cbd5e1 !important; }
                    .print-table tbody tr:nth-child(even) { background: #f8fafc !important; }
                    .print-table .text-right { text-align: right !important; }
                    .print-role-table { width: 55% !important; margin-top: 7px !important; }
                    .print-activity-table { font-size: 8px !important; }
                    .print-declaration { margin-top: 15px !important; padding: 9px 11px !important; border: 1px solid #cbd5e1 !important; border-left: 4px solid #ea580c !important; }
                    .print-signature-heading { margin-top: 28px !important; padding-bottom: 7px !important; border-bottom: 1px solid #cbd5e1 !important; color: #1e3a8a !important; font-size: 10px !important; font-weight: 800 !important; text-align: center !important; }
                    .print-signature-grid { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 18px !important; margin: 42px 0 18px !important; text-align: center !important; }
                    .print-signature-grid > div { display: flex !important; flex-direction: column !important; align-items: center !important; gap: 5px !important; font-size: 8px !important; }
                    .print-signature-line { width: 90% !important; margin: 15px 0 5px !important; border-top: 1px solid #475569 !important; }
                    .print-footer { display: flex !important; justify-content: space-between !important; margin-top: 20px !important; padding-top: 7px !important; border-top: 1px solid #94a3b8 !important; color: #64748b !important; font-size: 7px !important; font-weight: 700 !important; }
                    .no-print, button { display: none !important; }
                }
            `}</style>
        </div>
    );
};

export default Dashboard;