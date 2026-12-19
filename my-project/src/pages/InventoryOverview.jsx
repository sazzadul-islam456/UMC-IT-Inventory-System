
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

const API_URL = 'https://umcinventoryit.onrender.com/api/public-overview';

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
        { label: 'Available', key: 'available', color: 'text-green-600' },
        { label: 'Assigned', key: 'assigned', color: 'text-blue-600' },
        { label: 'Damaged', key: 'damaged', color: 'text-red-600' },
        { label: 'Under Repair', key: 'underRepair', color: 'text-orange-600' },
        { label: 'Returned', key: 'returned', color: 'text-slate-600' }
    ];

    const assetStatuses = [...stockStatuses];

    const SummaryCard = ({ title, value, description }) => (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">{title}</p>
            <h3 className="text-3xl font-extrabold text-blue-950 mt-3">
                {value ?? 0}
            </h3>
            <p className="text-xs text-slate-400 mt-2">{description}</p>
        </div>
    );

    const StatusCard = ({ title, value, color }) => (
        <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-100 rounded-xl p-4">
            <span className="text-sm font-medium text-slate-600">{title}</span>
            <span className={`text-xl font-extrabold ${color}`}>
                {value ?? 0}
            </span>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F5F8FF] px-4 py-8 sm:px-8">

            <style>{`
                @media print {
                    body {
                        background: white !important;
                    }

                    .no-print {
                        display: none !important;
                    }

                    .print-area {
                        padding: 0 !important;
                        max-width: 100% !important;
                    }

                    .print-card {
                        break-inside: avoid;
                        box-shadow: none !important;
                    }

                    @page {
                        size: A4;
                        margin: 15mm;
                    }
                }
            `}</style>

            <div className="print-area max-w-6xl mx-auto">

                {/* HEADER */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-8">
                    <div>
                        <p className="text-sm font-bold tracking-widest text-orange-500">
                            UNITED MEDICAL COLLEGE
                        </p>

                        <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-950 mt-2">
                            Public Inventory Overview
                        </h1>

                        <p className="text-sm text-slate-500 mt-2">
                            IT Department | Inventory Summary Report
                        </p>
                    </div>

                    <div className="no-print flex flex-wrap gap-3">
                        <button
                            onClick={() => navigate('/login')}
                            className="px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 transition"
                        >
                            ← Back to Login
                        </button>

                        <button
                            onClick={() => window.print()}
                            disabled={!data}
                            className="px-5 py-3 rounded-xl bg-blue-700 text-white font-bold hover:bg-blue-800 transition disabled:opacity-50"
                        >
                            Print / Save as PDF
                        </button>
                    </div>
                </div>

                <div className="border-t-4 border-orange-500 mb-8"></div>

                {loading && (
                    <div className="bg-white rounded-2xl p-10 text-center text-blue-700 font-semibold">
                        Loading inventory overview...
                    </div>
                )}

                {error && !loading && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-600">
                        {error}
                    </div>
                )}

                {data && !loading && (
                    <>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-lg font-bold text-blue-950">
                                Inventory Summary
                            </h2>

                            <p className="text-xs text-slate-500">
                                Report Date: {data.reportDate}
                            </p>
                        </div>

                        {/* STOCK SUMMARY */}
                        <section className="mb-10">
                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-1.5 h-8 rounded-full bg-blue-600"></div>
                                <h2 className="text-xl font-extrabold text-blue-950">
                                    Stock Inventory
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
                                <SummaryCard
                                    title="Total Stock Items"
                                    value={data.stock.totalStockItems}
                                    description="Active stock products"
                                />

                                <SummaryCard
                                    title="Total Stock Units"
                                    value={data.stock.totalUnits}
                                    description="All stock units"
                                />

                                <SummaryCard
                                    title="Available Units"
                                    value={data.stock.available}
                                    description="Currently available"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {stockStatuses.map(status => (
                                    <StatusCard
                                        key={status.key}
                                        title={status.label}
                                        value={data.stock[status.key]}
                                        color={status.color}
                                    />
                                ))}
                            </div>
                        </section>

                        {/* ASSET SUMMARY */}
                        <section className="mb-10">
                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-1.5 h-8 rounded-full bg-orange-500"></div>
                                <h2 className="text-xl font-extrabold text-blue-950">
                                    Asset Inventory
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                                <SummaryCard
                                    title="Total Assets"
                                    value={data.assets.total}
                                    description="Registered assets"
                                />

                                <SummaryCard
                                    title="Available Assets"
                                    value={data.assets.available}
                                    description="Currently available"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {assetStatuses.map(status => (
                                    <StatusCard
                                        key={status.key}
                                        title={status.label}
                                        value={data.assets[status.key]}
                                        color={status.color}
                                    />
                                ))}
                            </div>
                        </section>

                        {/* FOOTER */}
                        <div className="border-t border-slate-200 pt-6 mt-10 text-center">
                            <p className="text-sm font-bold text-blue-950">
                                UNITED MEDICAL COLLEGE
                            </p>

                            <p className="text-xs text-slate-500 mt-2">
                                Information Technology Department
                            </p>

                            <p className="text-xs text-slate-400 mt-3">
                                Public Read-Only Inventory Summary
                            </p>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default InventoryOverview;

