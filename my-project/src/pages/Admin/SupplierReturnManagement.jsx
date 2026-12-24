import { useState, useEffect, useMemo, useRef } from 'react';
import {
    Undo2,
    RefreshCw,
    Plus,
    X,
    CheckCircle2,
    XCircle,
    Package,
    FileText,
    Search,
    Eye,
    Printer,
    Loader2,
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Calendar,
    Building2,
    RotateCcw
} from 'lucide-react';
import AdminSidebar from '../../components/AdminSidebar.jsx';

import API_BASE_URL from '../../api.js';
// SUPPLIER RETURN MANAGEMENT - Search: SUPPLIER RETURN MANAGEMENT

const API_URL = `${API_BASE_URL}/supplier-returns`;
const SUPPLIER_API_URL = `${API_BASE_URL}/suppliers`;
const getHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('pos-token')}`
});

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

// GET ARRAY FROM API RESPONSE
const getResponseList = (data, key) => {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data)) return data;
    return [];
};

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

// FORMAT DATE FOR INPUT
const getToday = () => {
    const date = new Date();
    const offset = date.getTimezoneOffset() * 60000;

    return new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 10);
};

// GET RELATION NAME
const getRelationName = (value) => {
    if (!value) return 'N/A';

    if (typeof value === 'object') {
        return value.name || value.companyName || 'N/A';
    }

    return 'N/A';
};

// GET STATUS STYLE (DARK THEME)
const getStatusStyle = (status) => {
    switch (status) {
        case 'Completed':
        case 'Available':
            return 'border border-emerald-400/25 bg-emerald-500/15 text-emerald-300';

        case 'Cancelled':
        case 'Damaged':
            return 'border border-rose-400/25 bg-rose-500/15 text-rose-300';

        case 'Assigned':
            return 'border border-blue-400/25 bg-blue-500/15 text-blue-300';

        case 'Under Repair':
            return 'border border-amber-400/25 bg-amber-500/15 text-amber-300';

        case 'Returned':
            return 'border border-white/10 bg-white/10 text-slate-300';

        default:
            return 'border border-white/10 bg-white/10 text-slate-300';
    }
};

// ESCAPE HTML FOR PRINT DOCUMENT
const escapeHtml = (value) => {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
};

const SupplierReturnManagement = () => {

    // HISTORY STATES
    const [returns, setReturns] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [supplierFilter, setSupplierFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [historyTotal, setHistoryTotal] = useState(0);

    // CREATE FORM STATES
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedReturn, setSelectedReturn] = useState(null);
    const [returnDetails, setReturnDetails] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState('');

    // CREATE RETURN STATES
    const [skuSearch, setSkuSearch] = useState('');
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [returnDate, setReturnDate] = useState(getToday());
    const [returnReason, setReturnReason] = useState('');
    const [notes, setNotes] = useState('');

    // DEVICE SELECTION STATES
    const [stockUnits, setStockUnits] = useState([]);
    const [deviceLoading, setDeviceLoading] = useState(false);
    const [deviceError, setDeviceError] = useState('');
    const [selectedUnitIds, setSelectedUnitIds] = useState([]);

    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // AUTO MATCH SUPPLIER FROM PRODUCT SUPPLIER NAME
    const selectedSupplier = suppliers.find(
        (supplier) =>
            supplier.companyName?.trim().toLowerCase() ===
            selectedProduct?.supplierName?.trim().toLowerCase()
    );

    // LOAD SUPPLIERS
    const fetchSuppliers = async () => {
        try {
            const response = await fetch(
                `${SUPPLIER_API_URL}?status=all&limit=100`,
                {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Failed to load suppliers.');
            }

            const supplierList = getResponseList(data, 'suppliers');

            setSuppliers(
                supplierList.filter(
                    (supplier) => supplier.isActive !== false
                )
            );

        } catch (error) {
            console.error('SUPPLIER FETCH ERROR:', error);
        }
    };

    // LOAD SUPPLIER RETURN HISTORY
    const fetchReturns = async (page = currentPage) => {
        try {
            setLoading(true);
            setError('');

            const params = new URLSearchParams();

            params.set('page', page);
            params.set('limit', 10);

            if (searchTerm.trim()) {
                params.set('search', searchTerm.trim());
            }

            if (statusFilter) {
                params.set('status', statusFilter);
            }

            if (supplierFilter) {
                params.set('supplierId', supplierFilter);
            }

            if (dateFrom) {
                params.set('dateFrom', dateFrom);
            }

            if (dateTo) {
                params.set('dateTo', dateTo);
            }

            const response = await fetch(
                `${API_URL}?${params.toString()}&refresh=${Date.now()}`,
                {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Failed to load supplier return history.'
                );
            }

            setReturns(
                Array.isArray(data.returns) ? data.returns : []
            );

            setHistoryTotal(data.total || 0);
            setCurrentPage(data.currentPage || page);
            setTotalPages(data.totalPages || 1);

        } catch (error) {
            console.error('SUPPLIER RETURN HISTORY ERROR:', error);
            setError(error.message || 'Cannot connect to server.');

        } finally {
            setLoading(false);
        }
    };

    // INITIAL DATA LOAD
    useEffect(() => {
        fetchSuppliers();
        fetchReturns(1);
    }, []);

    // APPLY HISTORY FILTERS
    const applyFilters = () => {
        setCurrentPage(1);
        fetchReturns(1);
    };

    // CLEAR HISTORY FILTERS
    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setSupplierFilter('');
        setDateFrom('');
        setDateTo('');
        setCurrentPage(1);

        setTimeout(() => {
            fetchReturns(1);
        }, 0);
    };

    // HISTORY STATISTICS
    const stats = useMemo(() => ({
        total: historyTotal,
        completed: returns.filter(
            (item) => item.status === 'Completed'
        ).length,
        cancelled: returns.filter(
            (item) => item.status === 'Cancelled'
        ).length,
        devices: returns.reduce(
            (total, item) => total + Number(item.totalItems || 0),
            0
        )
    }), [returns, historyTotal]);

    // LOAD ELIGIBLE DEVICES
    const fetchEligibleDevices = async (search = '') => {
        try {
            setDeviceLoading(true);
            setDeviceError('');

            const params = new URLSearchParams();

            params.set('page', 1);
            params.set('limit', 100);

            if (search.trim()) {
                params.set('search', search.trim());
            }

            const response = await fetch(
                `${API_URL}/eligible-devices?${params.toString()}`,
                {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Failed to load eligible devices.'
                );
            }

            const searchValue = search.trim().toLowerCase();

            let eligibleUnits = Array.isArray(data.stockUnits)
                ? data.stockUnits.filter((unit) => {
                    if (
                        !unit?._id ||
                        !unit?.stockItem?._id ||
                        !['Available', 'Assigned'].includes(unit.status)
                    ) {
                        return false;
                    }

                    if (!searchValue) return true;

                    const productCode = String(unit.unitCode || '')
                        .trim()
                        .toLowerCase();

                    const sku = String(unit.stockItem?.sku || '')
                        .trim()
                        .toLowerCase();

                    const serialNumber = String(unit.serialNumber || '')
                        .trim()
                        .toLowerCase();

                    return (
                        productCode.includes(searchValue) ||
                        sku.includes(searchValue) ||
                        serialNumber.includes(searchValue)
                    );
                })
                : [];

            setStockUnits(eligibleUnits);

            return eligibleUnits;

        } catch (error) {
            console.error('ELIGIBLE DEVICE ERROR:', error);

            setDeviceError(
                error.message || 'Cannot load eligible devices.'
            );

            setStockUnits([]);

            return [];

        } finally {
            setDeviceLoading(false);
        }
    };

    // SEARCH PRODUCT BY SKU OR SERIAL NUMBER
    const handleSkuSearch = async () => {
        const searchValue = skuSearch.trim();

        setFormError('');
        setDeviceError('');
        setSelectedProduct(null);
        setSelectedUnitIds([]);
        setStockUnits([]);

        if (!searchValue) {
            setFormError(
                'Please enter SKU / Product Code / Serial Number.'
            );
            return;
        }

        const units = await fetchEligibleDevices(searchValue);

        if (units.length > 0) {
            setSelectedProduct(units[0].stockItem);
        } else {
            setSelectedProduct(null);

            setDeviceError(
                'No Available or Assigned devices found for this SKU or Serial Number.'
            );
        }
    };

    // OPEN CREATE RETURN FORM
    const openCreateModal = () => {
        setSkuSearch('');
        setSelectedProduct(null);

        setReturnDate(getToday());
        setReturnReason('');
        setNotes('');

        setStockUnits([]);
        setSelectedUnitIds([]);

        setFormError('');
        setDeviceError('');
        setSuccessMessage('');

        setShowCreateModal(true);
    };

    // CLOSE CREATE RETURN FORM
    const closeCreateModal = () => {
        if (submitting) return;
        setShowCreateModal(false);
    };

    // SELECT / DESELECT DEVICE
    const toggleDeviceSelection = (unitId) => {
        setSelectedUnitIds((previous) => {
            if (previous.includes(unitId)) {
                return previous.filter((id) => id !== unitId);
            }

            return [...previous, unitId];
        });
    };

    // SUBMIT SUPPLIER RETURN
    const handleCreateReturn = async (e) => {
        e.preventDefault();

        setFormError('');

        if (!selectedProduct?._id) {
            setFormError('Please search and select a valid product first.');
            return;
        }

        if (!returnDate) {
            setFormError('Please select return date.');
            return;
        }

        if (!selectedUnitIds.length) {
            setFormError('Please select at least one device.');
            return;
        }

        if (!returnReason.trim()) {
            setFormError('Please select a return reason.');
            return;
        }

        const selectedUnits = stockUnits.filter(
            (unit) => selectedUnitIds.includes(unit._id)
        );

        if (selectedUnits.length !== selectedUnitIds.length) {
            setFormError(
                'Some selected devices are no longer available. Please search the product again.'
            );
            return;
        }

        if (
            selectedUnits.some(
                (unit) => !['Available', 'Assigned'].includes(unit.status)
            )
        ) {
            setFormError(
                'Only Available and Assigned devices can be returned.'
            );
            return;
        }

        try {
            setSubmitting(true);

            const matchedSupplier = suppliers.find(
                (supplier) =>
                    supplier.companyName?.trim().toLowerCase() ===
                    selectedProduct.supplierName?.trim().toLowerCase()
            );

            const payload = {
                ...(matchedSupplier?._id
                    ? { supplierId: matchedSupplier._id }
                    : {}),
                returnDate,
                returnReason: returnReason.trim(),
                notes: notes.trim(),

                items: selectedUnitIds.map((stockUnitId) => ({
                    stockUnitId,
                    returnReason: returnReason.trim(),
                    notes: notes.trim()
                }))
            };

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Failed to create supplier return.'
                );
            }

            setShowCreateModal(false);
            setSelectedUnitIds([]);
            setSelectedProduct(null);
            setStockUnits([]);

            setSuccessMessage(
                `Supplier Return ${data.return?.returnNumber || ''} created successfully.`
            );

            setCurrentPage(1);
            fetchReturns(1);

        } catch (error) {
            console.error('CREATE SUPPLIER RETURN ERROR:', error);
            setFormError(error.message || 'Unable to create supplier return.');

        } finally {
            setSubmitting(false);
        }
    };

    // VIEW RETURN DETAILS
    const handleViewDetails = async (returnId) => {
        try {
            setSelectedReturn(returnId);
            setReturnDetails(null);
            setDetailsError('');
            setDetailsLoading(true);

            const response = await fetch(
                `${API_URL}/${returnId}`,
                {
                    method: 'GET',
                    headers: getHeaders(),
                    cache: 'no-store'
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Failed to load return details.'
                );
            }

            setReturnDetails({
                ...data.return,
                items: Array.isArray(data.items) ? data.items : []
            });

        } catch (error) {
            console.error('RETURN DETAILS ERROR:', error);

            setDetailsError(
                error.message || 'Unable to load return details.'
            );

        } finally {
            setDetailsLoading(false);
        }
    };

    // PRINT SUPPLIER RETURN DOCUMENT
    const handlePrintReturn = () => {
        if (!returnDetails) return;

        const returnData = returnDetails;
        const supplier = returnData.supplierDetails || returnData.supplier || {};

        const rows = (returnData.items || []).map((item, index) => {
            const product = item.productDetails || {};
            const previous = item.previousAssignment || {};

            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>${escapeHtml(product.name || item.stockItem?.name || 'N/A')}</td>
                    <td>${escapeHtml(product.sku || item.stockItem?.sku || 'N/A')}</td>
                    <td>${escapeHtml(product.unitCode || item.stockUnit?.unitCode || 'N/A')}</td>
                    <td>${escapeHtml(product.serialNumber || item.stockUnit?.serialNumber || 'N/A')}</td>
                    <td>${escapeHtml(product.assetId || item.asset?.assetId || 'N/A')}</td>
                    <td>${escapeHtml(previous.departmentName || getRelationName(previous.department))}</td>
                    <td>${escapeHtml(previous.roomName || getRelationName(previous.room))}</td>
                    <td>${escapeHtml(item.returnReason || returnData.returnReason || 'N/A')}</td>
                </tr>
            `;
        }).join('');

        const printWindow = window.open('', '_blank');

        if (!printWindow) {
            alert('Please allow pop-ups to print the return document.');
            return;
        }

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>${escapeHtml(returnData.returnNumber || 'Supplier Return')}</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        color: #1e293b;
                        padding: 30px;
                    }
                    .header {
                        text-align: center;
                        border-bottom: 2px solid #1e293b;
                        padding-bottom: 15px;
                        margin-bottom: 20px;
                    }
                    .header h1 { margin: 0 0 6px; font-size: 24px; }
                    .header p { margin: 4px 0; color: #475569; }
                    h2 { font-size: 18px; margin-top: 25px; }
                    .info {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 10px 25px;
                        margin-bottom: 20px;
                    }
                    .info p { margin: 5px 0; font-size: 13px; }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 15px;
                        font-size: 10px;
                    }
                    th, td {
                        border: 1px solid #cbd5e1;
                        padding: 8px 5px;
                        text-align: left;
                        word-break: break-word;
                    }
                    th { background: #e2e8f0; }
                    .notes { margin-top: 20px; font-size: 13px; }
                    .signatures {
                        display: grid;
                        grid-template-columns: 1fr 1fr 1fr;
                        gap: 30px;
                        margin-top: 90px;
                        text-align: center;
                    }
                    .signatures div {
                        border-top: 1px solid #334155;
                        padding-top: 8px;
                        font-size: 12px;
                    }
                    @media print {
                        body { padding: 10px; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>UNITED MEDICAL COLLEGE</h1>
                    <p>IT INVENTORY & ASSET MANAGEMENT</p>
                    <h2>SUPPLIER RETURN DOCUMENT</h2>
                </div>

                <div class="info">
                    <div>
                        <p><strong>Return Number:</strong> ${escapeHtml(returnData.returnNumber)}</p>
                        <p><strong>Supplier:</strong> ${escapeHtml(supplier.companyName || 'N/A')}</p>
                        <p><strong>Contact Person:</strong> ${escapeHtml(supplier.contactPerson || 'N/A')}</p>
                        <p><strong>Phone:</strong> ${escapeHtml(supplier.phone || 'N/A')}</p>
                        <p><strong>Address:</strong> ${escapeHtml(supplier.address || 'N/A')}</p>
                    </div>
                    <div>
                        <p><strong>Return Date:</strong> ${escapeHtml(formatDate(returnData.returnDate))}</p>
                        <p><strong>Total Devices:</strong> ${escapeHtml(returnData.totalItems || 0)}</p>
                        <p><strong>Status:</strong> ${escapeHtml(returnData.status || 'N/A')}</p>
                    </div>
                </div>

                <p><strong>Return Reason:</strong> ${escapeHtml(returnData.returnReason || 'N/A')}</p>

                <h2>Returned Device List</h2>

                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Unit Code</th>
                            <th>Serial Number</th>
                            <th>Asset ID</th>
                            <th>Previous Department</th>
                            <th>Previous Room</th>
                            <th>Reason</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>

                <div class="notes">
                    <p><strong>Additional Notes:</strong> ${escapeHtml(returnData.notes || 'N/A')}</p>
                    <p><strong>Prepared By:</strong> ${escapeHtml(returnData.preparedBy?.name || returnData.preparedBy?.email || 'N/A')}</p>
                </div>

                <div class="signatures">
                    <div>Prepared By</div>
                    <div>Checked By</div>
                    <div>Authorized Signature</div>
                </div>

                <script>
                    window.onload = function () {
                        window.print();
                    };
                </script>
            </body>
            </html>
        `);

        printWindow.document.close();
    };

    // CLOSE DETAILS MODAL
    const closeDetailsModal = () => {
        setSelectedReturn(null);
        setReturnDetails(null);
        setDetailsError('');
    };

    // SELECTED DEVICE COUNT
    const selectedCount = selectedUnitIds.length;

    return (
        <div className="min-h-screen bg-[#141a2b] text-white flex">
            <AdminSidebar />

            <main className="flex-1 lg:ml-64 min-w-0">

                {/* TOPBAR */}
                <header className="bg-[#1a2236]/95 border-b border-white/5 px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-20 backdrop-blur">
                    <div className="group flex items-center gap-3.5 min-w-0">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6">
                            <Undo2 className="h-6 w-6" strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] sm:text-xs text-amber-400 font-bold tracking-[0.16em]">
                                UNITED MEDICAL COLLEGE / ADMIN
                            </p>

                            <h2 className="text-lg sm:text-xl font-extrabold text-white mt-0.5 truncate">
                                Supplier Return Management
                            </h2>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => fetchReturns(1)}
                            disabled={loading}
                            className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#141a2b] px-5 py-2.5 text-sm font-semibold text-amber-400 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400 hover:bg-amber-400/10 active:scale-95 disabled:opacity-60 sm:w-auto"
                        >
                            <RefreshCw className={`h-4 w-4 transition-transform duration-500 ${loading ? 'animate-spin' : 'group-hover:rotate-180'}`} />
                            {loading ? 'Refreshing...' : 'Refresh'}
                        </button>

                        <button
                            type="button"
                            onClick={showCreateModal ? closeCreateModal : openCreateModal}
                            className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95 sm:w-auto"
                        >
                            {showCreateModal ? (
                                <>
                                    <X className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
                                    Close Return Form
                                </>
                            ) : (
                                <>
                                    <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.5} />
                                    New Supplier Return
                                </>
                            )}
                        </button>
                    </div>
                </header>

                {/* PAGE CONTENT */}
                <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">

                    {/* SUCCESS MESSAGE */}
                    {successMessage && (
                        <div className="return-fade-in mb-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
                            <div className="flex items-center gap-2.5">
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                                <p className="text-sm font-medium text-emerald-300">
                                    {successMessage}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSuccessMessage('')}
                                className="rounded-lg p-1 text-emerald-300 transition-colors hover:bg-emerald-500/20"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                    )}

                    {/* ERROR MESSAGE */}
                    {error && (
                        <div className="return-fade-in mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-2.5">
                                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
                                <p className="text-sm text-rose-300">{error}</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => fetchReturns(1)}
                                className="inline-flex items-center gap-2 rounded-xl bg-rose-500/20 border border-rose-400/30 px-4 py-2 text-sm font-semibold text-rose-200 transition-colors hover:bg-rose-500/30 active:scale-95"
                            >
                                <RefreshCw className="h-4 w-4" />
                                Try Again
                            </button>
                        </div>
                    )}

                    {/* STATISTICS */}
                    <div className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                        <ScrollReveal
                            delay={0}
                            className="group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d] sm:p-6"
                        >
                            <div className="absolute left-0 top-0 h-1 w-full bg-blue-400 opacity-80" />
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-slate-400">
                                        Total Return Records
                                    </p>
                                    <h2 className="mt-2.5 text-3xl font-extrabold text-white">
                                        <AnimatedNumber value={stats.total} />
                                    </h2>
                                </div>
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <FileText className="h-6 w-6" strokeWidth={2} />
                                </div>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal
                            delay={60}
                            className="group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d] sm:p-6"
                        >
                            <div className="absolute left-0 top-0 h-1 w-full bg-emerald-400 opacity-80" />
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-slate-400">
                                        Completed (Current Page)
                                    </p>
                                    <h2 className="mt-2.5 text-3xl font-extrabold text-emerald-400">
                                        <AnimatedNumber value={stats.completed} />
                                    </h2>
                                </div>
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <CheckCircle2 className="h-6 w-6" strokeWidth={2} />
                                </div>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal
                            delay={120}
                            className="group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d] sm:p-6"
                        >
                            <div className="absolute left-0 top-0 h-1 w-full bg-rose-400 opacity-80" />
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-slate-400">
                                        Cancelled (Current Page)
                                    </p>
                                    <h2 className="mt-2.5 text-3xl font-extrabold text-rose-400">
                                        <AnimatedNumber value={stats.cancelled} />
                                    </h2>
                                </div>
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <XCircle className="h-6 w-6" strokeWidth={2} />
                                </div>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal
                            delay={180}
                            className="group relative overflow-hidden rounded-3xl border border-white/5 bg-[#212b42] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d] sm:p-6"
                        >
                            <div className="absolute left-0 top-0 h-1 w-full bg-violet-400 opacity-80" />
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-slate-400">
                                        Devices (Current Page)
                                    </p>
                                    <h2 className="mt-2.5 text-3xl font-extrabold text-violet-300">
                                        <AnimatedNumber value={stats.devices} />
                                    </h2>
                                </div>
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <Package className="h-6 w-6" strokeWidth={2} />
                                </div>
                            </div>
                        </ScrollReveal>
                    </div>

                    {/* SUPPLIER RETURN HISTORY */}
                    <ScrollReveal delay={120} className="overflow-hidden rounded-3xl border border-white/5 bg-[#212b42]">
                        <div className="border-b border-white/5 p-4 sm:p-5">
                            <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="h-6 w-1.5 rounded-full bg-amber-400" />
                                        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                                            <ClipboardList className="h-5 w-5 text-amber-400" />
                                            Supplier Return History
                                        </h2>
                                    </div>

                                    <p className="mt-1.5 text-xs text-slate-400 ml-4">
                                        View and manage all completed supplier return records.
                                    </p>
                                </div>

                                <span className="text-sm font-semibold text-amber-400">
                                    Total Records: {historyTotal}
                                </span>
                            </div>

                            {/* SEARCH AND FILTERS */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                <div className="group relative">
                                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-all duration-300 group-focus-within:scale-110 group-focus-within:text-amber-400" />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') applyFilters();
                                        }}
                                        placeholder="Search Return No, Supplier, Reference..."
                                        className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                    />
                                </div>

                                <select
                                    value={supplierFilter}
                                    onChange={(e) => setSupplierFilter(e.target.value)}
                                    className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                >
                                    <option value="">All Suppliers</option>

                                    {suppliers.map((supplier) => (
                                        <option key={supplier._id} value={supplier._id}>
                                            {supplier.companyName}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                >
                                    <option value="">All Statuses</option>
                                    <option value="Completed">Completed</option>
                                    <option value="Cancelled">Cancelled</option>
                                </select>

                                <div>
                                    <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                        <Calendar className="h-3.5 w-3.5 text-amber-400" />
                                        Return Date From
                                    </label>
                                    <input
                                        type="date"
                                        value={dateFrom}
                                        onChange={(e) => setDateFrom(e.target.value)}
                                        className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                        <Calendar className="h-3.5 w-3.5 text-amber-400" />
                                        Return Date To
                                    </label>
                                    <input
                                        type="date"
                                        value={dateTo}
                                        min={dateFrom || undefined}
                                        onChange={(e) => setDateTo(e.target.value)}
                                        className="w-full min-w-0 rounded-2xl border border-white/10 bg-[#141a2b] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="flex items-end gap-2">
                                    <button
                                        type="button"
                                        onClick={applyFilters}
                                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95"
                                    >
                                        <Search className="h-4 w-4" />
                                        Search
                                    </button>

                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/5 hover:text-white active:scale-95"
                                    >
                                        <RotateCcw className="h-4 w-4" />
                                        Clear
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* HISTORY TABLE */}
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left">
                                <thead className="border-b border-white/5 bg-[#1a2236]">
                                    <tr>
                                        <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-400">Return Number</th>
                                        <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-400">Supplier</th>
                                        <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-400">Return Date</th>
                                        <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-400">Total Devices</th>
                                        <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-400">Prepared By</th>
                                        <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-400">Status</th>
                                        <th className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-slate-400">Action</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-white/5">
                                    {loading ? (
                                        <tr>
                                            <td colSpan="7" className="px-5 py-12 text-center text-sm text-slate-400">
                                                <Loader2 className="mx-auto mb-3 h-10 w-10 animate-spin text-amber-400" />
                                                <p className="animate-pulse">Loading supplier return history...</p>
                                            </td>
                                        </tr>
                                    ) : returns.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="px-5 py-12 text-center">
                                                <div className="group mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#141a2b] text-slate-500">
                                                    <Undo2 className="h-9 w-9 transition-transform duration-300 group-hover:-rotate-12" />
                                                </div>
                                                <p className="font-semibold text-slate-200">
                                                    No supplier returns found
                                                </p>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    Supplier return records will appear here after a device is returned to a supplier.
                                                </p>
                                            </td>
                                        </tr>
                                    ) : (
                                        returns.map((item) => (
                                            <tr key={item._id} className="transition-colors hover:bg-white/5">
                                                <td className="px-5 py-4">
                                                    <span className="font-mono font-bold text-amber-400">
                                                        {item.returnNumber || 'N/A'}
                                                    </span>

                                                    {item.referenceNumber && (
                                                        <p className="mt-1 text-xs text-slate-500">
                                                            Ref: {item.referenceNumber}
                                                        </p>
                                                    )}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <p className="flex items-center gap-1.5 font-semibold text-white">
                                                        <Building2 className="h-4 w-4 shrink-0 text-blue-400" />
                                                        {item.supplierDetails?.companyName ||
                                                            item.supplier?.companyName ||
                                                            'N/A'}
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-400">
                                                        {item.supplierDetails?.phone ||
                                                            item.supplier?.phone || ''}
                                                    </p>
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-300">
                                                    {formatDate(item.returnDate)}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className="font-bold text-white">
                                                        {item.totalItems || 0}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-300">
                                                    {item.preparedBy?.name ||
                                                        item.preparedBy?.email || 'N/A'}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(item.status)}`}>
                                                        {item.status || 'Unknown'}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleViewDetails(item._id)}
                                                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-500/20 active:scale-95"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                        View Details
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* HISTORY PAGINATION */}
                        <div className="flex flex-col justify-between gap-3 border-t border-white/5 bg-[#1a2236]/60 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                            <p className="text-sm text-slate-400">
                                Page <span className="font-bold text-white">{currentPage}</span> of <span className="font-bold text-white">{totalPages}</span>
                            </p>

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={currentPage <= 1 || loading}
                                    onClick={() => fetchReturns(currentPage - 1)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#141a2b] px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    Previous
                                </button>

                                <button
                                    type="button"
                                    disabled={currentPage >= totalPages || loading}
                                    onClick={() => fetchReturns(currentPage + 1)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#141a2b] px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </ScrollReveal>

                    {/* CREATE SUPPLIER RETURN FORM - INLINE PAGE SECTION */}
                    {showCreateModal && (
                        <div className="return-fade-in mt-7 w-full overflow-hidden rounded-3xl border border-white/10 bg-[#212b42] shadow-xl">

                            {/* FORM HEADER */}
                            <div className="flex flex-col justify-between gap-3 border-b border-white/5 bg-[#1a2236] p-5 sm:flex-row sm:items-center sm:p-6">
                                <div>
                                    <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-400">
                                        UMC IT INVENTORY
                                    </p>

                                    <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
                                        Create Supplier Return
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-400">
                                        Search product, select devices and confirm return.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={closeCreateModal}
                                    disabled={submitting}
                                    className="inline-flex items-center gap-1.5 self-start rounded-xl border border-white/10 bg-[#141a2b] px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white sm:self-center"
                                >
                                    <X className="h-4 w-4" />
                                    Close Form
                                </button>
                            </div>

                            <form onSubmit={handleCreateReturn}>
                                <div className="space-y-5 p-4 sm:p-6">

                                    {/* PRODUCT SEARCH */}
                                    <section className="rounded-2xl border border-white/5 bg-[#1a2236] p-5 sm:p-6">
                                        <div className="mb-5 flex items-center gap-3">
                                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/20 text-sm font-extrabold text-blue-300">
                                                01
                                            </span>

                                            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                                                Search Product
                                            </h3>
                                        </div>

                                        <label className="mb-1.5 block text-sm font-semibold text-slate-300">
                                            SKU / Product Code / Serial Number *
                                        </label>

                                        <div className="flex flex-col gap-2 sm:flex-row">
                                            <div className="group relative w-full">
                                                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-all duration-300 group-focus-within:scale-110 group-focus-within:text-amber-400" />
                                                <input
                                                    type="text"
                                                    value={skuSearch}
                                                    onChange={(e) => setSkuSearch(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            handleSkuSearch();
                                                        }
                                                    }}
                                                    placeholder="Enter or scan SKU / Product Code / Serial Number..."
                                                    className="w-full rounded-2xl border border-white/10 bg-[#141a2b] py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400"
                                                />
                                            </div>

                                            <button
                                                type="button"
                                                onClick={handleSkuSearch}
                                                disabled={deviceLoading}
                                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:opacity-50"
                                            >
                                                {deviceLoading ? (
                                                    <>
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                        Searching...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Search className="h-4 w-4" />
                                                        Search Product
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        {deviceError && (
                                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 p-3 text-sm text-rose-300">
                                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                                {deviceError}
                                            </div>
                                        )}

                                        {selectedProduct && (
                                            <div className="return-fade-in mt-4 rounded-2xl border border-amber-400/20 bg-[#141a2b] p-4">
                                                <div className="mb-3 flex items-center justify-between gap-2">
                                                    <h4 className="font-bold text-white">
                                                        Product Information
                                                    </h4>

                                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                        Product Found
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                                    <div>
                                                        <p className="text-xs text-slate-500">Product Name</p>
                                                        <p className="font-semibold text-white">
                                                            {selectedProduct.name || 'N/A'}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-slate-500">SKU / Product Code</p>
                                                        <p className="font-mono font-semibold text-amber-400">
                                                            {selectedProduct.sku || 'N/A'}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-slate-500">Brand</p>
                                                        <p className="font-semibold text-slate-200">
                                                            {selectedProduct.brand || 'N/A'}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-slate-500">Model</p>
                                                        <p className="font-semibold text-slate-200">
                                                            {selectedProduct.model || 'N/A'}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-slate-500">Category</p>
                                                        <p className="font-semibold text-slate-200">
                                                            {selectedProduct.category || 'N/A'}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-slate-500">Supplier Name</p>
                                                        <p className="font-bold text-violet-300">
                                                            {selectedSupplier?.companyName ||
                                                                selectedProduct.supplierName || 'N/A'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </section>

                                    {/* DEVICE SELECTION */}
                                    {selectedProduct && (
                                        <section className="return-fade-in rounded-2xl border border-white/5 bg-[#1a2236] p-5 sm:p-6">
                                            <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                                <div>
                                                    <div className="flex items-center gap-3">
                                                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-sm font-extrabold text-violet-300">
                                                            02
                                                        </span>

                                                        <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                                                            Select Devices
                                                        </h3>
                                                    </div>

                                                    <p className="mt-1 text-sm text-slate-400">
                                                        Select the individual devices you want to return.
                                                    </p>
                                                </div>

                                                <span className="rounded-xl border border-amber-400/20 bg-amber-500/10 px-4 py-2.5 text-sm font-extrabold text-amber-300">
                                                    Selected: {selectedCount}
                                                </span>
                                            </div>

                                            <div className="mb-3 flex flex-wrap gap-3 text-xs text-slate-400">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                                                    Available
                                                </span>

                                                <span className="flex items-center gap-1.5">
                                                    <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
                                                    Assigned
                                                </span>
                                            </div>

                                            <div className="overflow-x-auto rounded-2xl border border-white/5 bg-[#141a2b]">
                                                <table className="w-full min-w-[750px] text-left">
                                                    <thead className="border-b border-white/5 bg-[#212b42]/70">
                                                        <tr>
                                                            <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">
                                                                Select
                                                            </th>
                                                            <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">
                                                                Unit Code
                                                            </th>
                                                            <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">
                                                                Serial Number
                                                            </th>
                                                            <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">
                                                                Asset ID
                                                            </th>
                                                            <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">
                                                                Status
                                                            </th>
                                                        </tr>
                                                    </thead>

                                                    <tbody className="divide-y divide-white/5">
                                                        {deviceLoading ? (
                                                            <tr>
                                                                <td colSpan="5" className="px-4 py-10 text-center text-sm text-slate-400">
                                                                    <Loader2 className="mx-auto mb-2 h-8 w-8 animate-spin text-amber-400" />
                                                                    Loading eligible devices...
                                                                </td>
                                                            </tr>
                                                        ) : stockUnits.length === 0 ? (
                                                            <tr>
                                                                <td colSpan="5" className="px-4 py-10 text-center text-sm text-slate-500">
                                                                    No Available or Assigned devices found.
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            stockUnits.map((unit) => (
                                                                <tr
                                                                    key={unit._id}
                                                                    className="transition-colors hover:bg-white/5"
                                                                >
                                                                    <td className="px-4 py-3">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={selectedUnitIds.includes(unit._id)}
                                                                            onChange={() => toggleDeviceSelection(unit._id)}
                                                                            className="h-4 w-4 cursor-pointer accent-amber-400"
                                                                        />
                                                                    </td>

                                                                    <td className="px-4 py-3 font-mono text-xs font-semibold text-amber-400">
                                                                        {unit.unitCode || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-sm text-slate-300">
                                                                        {unit.serialNumber || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-sm text-slate-300">
                                                                        {unit.asset?.assetId || 'Not Assigned'}
                                                                    </td>

                                                                    <td className="px-4 py-3">
                                                                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(unit.status)}`}>
                                                                            {unit.status || 'Unknown'}
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </section>
                                    )}

                                    {/* RETURN INFORMATION */}
                                    <section className="rounded-2xl border border-white/5 bg-[#1a2236] p-5 sm:p-6">
                                        <div className="mb-5 flex items-center gap-3">
                                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-sm font-extrabold text-amber-300">
                                                03
                                            </span>

                                            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                                                Return Information
                                            </h3>
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <label className="mb-1.5 block text-sm font-semibold text-slate-300">
                                                    Return Date *
                                                </label>

                                                <input
                                                    type="date"
                                                    value={returnDate}
                                                    onChange={(e) => setReturnDate(e.target.value)}
                                                    required
                                                    className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                                />
                                            </div>

                                            <div>
                                                <label className="mb-1.5 block text-sm font-semibold text-slate-300">
                                                    Return Reason *
                                                </label>

                                                <select
                                                    value={returnReason}
                                                    onChange={(e) => setReturnReason(e.target.value)}
                                                    required
                                                    className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                                >
                                                    <option value="">Select Return Reason</option>
                                                    <option value="Defective Product">Defective Product</option>
                                                    <option value="Warranty Claim">Warranty Claim</option>
                                                    <option value="Wrong Product Supplied">Wrong Product Supplied</option>
                                                    <option value="Damaged During Delivery">Damaged During Delivery</option>
                                                    <option value="Replacement Required">Replacement Required</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className="mb-1.5 block text-sm font-semibold text-slate-300">
                                                    Additional Notes (Optional)
                                                </label>

                                                <textarea
                                                    value={notes}
                                                    onChange={(e) => setNotes(e.target.value)}
                                                    rows="3"
                                                    placeholder="Write any additional information..."
                                                    className="w-full rounded-2xl border border-white/10 bg-[#141a2b] px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400"
                                                />
                                            </div>
                                        </div>
                                    </section>

                                    {/* FORM ERROR */}
                                    {formError && (
                                        <div className="flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 p-3 text-sm text-rose-300">
                                            <AlertTriangle className="h-4 w-4 shrink-0" />
                                            {formError}
                                        </div>
                                    )}
                                </div>

                                {/* FORM FOOTER */}
                                <div className="flex flex-col-reverse justify-between gap-3 border-t border-white/5 bg-[#1a2236] p-5 sm:flex-row sm:items-center">
                                    <p className="text-sm font-semibold text-slate-300">
                                        Selected Devices: <span className="text-amber-400">{selectedCount}</span>
                                    </p>

                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <button
                                            type="button"
                                            onClick={closeCreateModal}
                                            disabled={submitting}
                                            className="rounded-2xl border border-white/10 bg-[#141a2b] px-5 py-3 text-sm font-bold text-slate-300 transition hover:bg-white/5 hover:text-white active:scale-95 disabled:opacity-50"
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            disabled={submitting || !selectedProduct || selectedCount === 0}
                                            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {submitting ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                    Processing Return...
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    Confirm Return ({selectedCount})
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </main>

            {/* SUPPLIER RETURN DETAILS MODAL */}
            {selectedReturn && (
                <div
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-5"
                    onClick={closeDetailsModal}
                >
                    <div
                        className="return-fade-in max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-white/10 bg-[#212b42] text-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* DETAILS HEADER */}
                        <div className="flex flex-col justify-between gap-3 border-b border-white/5 bg-[#1a2236] p-5 sm:flex-row sm:items-center">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                                    UMC IT INVENTORY
                                </p>

                                <h2 className="mt-1 text-xl font-extrabold text-white">
                                    Supplier Return Details
                                </h2>
                            </div>

                            <div className="flex gap-2">
                                {returnDetails && (
                                    <button
                                        type="button"
                                        onClick={handlePrintReturn}
                                        className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95"
                                    >
                                        <Printer className="h-4 w-4" />
                                        Print Document
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={closeDetailsModal}
                                    className="rounded-xl bg-white/5 p-2 text-slate-300 transition-all duration-200 hover:bg-rose-500/20 hover:text-rose-300 hover:rotate-90"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>

                        {detailsLoading ? (
                            <div className="px-5 py-16 text-center text-sm text-slate-400">
                                <Loader2 className="mx-auto mb-3 h-10 w-10 animate-spin text-amber-400" />
                                <p className="animate-pulse">Loading return details...</p>
                            </div>
                        ) : detailsError ? (
                            <div className="m-5 flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 p-4 text-sm text-rose-300">
                                <AlertTriangle className="h-5 w-5 shrink-0" />
                                {detailsError}
                            </div>
                        ) : returnDetails && (
                            <div className="space-y-6 p-5">
                                {/* RETURN SUMMARY */}
                                <section>
                                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-semibold uppercase text-slate-400">
                                                Return Number
                                            </p>

                                            <h3 className="mt-1 font-mono text-xl font-bold text-amber-400">
                                                {returnDetails.returnNumber || 'N/A'}
                                            </h3>
                                        </div>

                                        <span className={`inline-flex rounded-full px-4 py-2 text-xs font-bold ${getStatusStyle(returnDetails.status)}`}>
                                            {returnDetails.status || 'Unknown'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        <div className="rounded-2xl border border-white/5 bg-[#141a2b] p-4">
                                            <p className="text-xs text-slate-500">Supplier</p>
                                            <p className="mt-1 font-semibold text-white">
                                                {returnDetails.supplierDetails?.companyName ||
                                                    returnDetails.supplier?.companyName || 'N/A'}
                                            </p>
                                        </div>

                                        <div className="rounded-2xl border border-white/5 bg-[#141a2b] p-4">
                                            <p className="text-xs text-slate-500">Contact Person</p>
                                            <p className="mt-1 font-semibold text-white">
                                                {returnDetails.supplierDetails?.contactPerson ||
                                                    returnDetails.supplier?.contactPerson || 'N/A'}
                                            </p>
                                        </div>

                                        <div className="rounded-2xl border border-white/5 bg-[#141a2b] p-4">
                                            <p className="text-xs text-slate-500">Supplier Phone</p>
                                            <p className="mt-1 font-semibold text-white">
                                                {returnDetails.supplierDetails?.phone ||
                                                    returnDetails.supplier?.phone || 'N/A'}
                                            </p>
                                        </div>

                                        <div className="rounded-2xl border border-white/5 bg-[#141a2b] p-4">
                                            <p className="text-xs text-slate-500">Return Date</p>
                                            <p className="mt-1 font-semibold text-white">
                                                {formatDate(returnDetails.returnDate)}
                                            </p>
                                        </div>

                                        <div className="rounded-2xl border border-white/5 bg-[#141a2b] p-4">
                                            <p className="text-xs text-slate-500">Total Devices</p>
                                            <p className="mt-1 font-semibold text-white">
                                                {returnDetails.totalItems || 0}
                                            </p>
                                        </div>

                                        <div className="rounded-2xl border border-white/5 bg-[#141a2b] p-4">
                                            <p className="text-xs text-slate-500">Return Reason</p>
                                            <p className="mt-1 font-semibold text-white">
                                                {returnDetails.returnReason || 'N/A'}
                                            </p>
                                        </div>
                                    </div>
                                </section>

                                {/* RETURNED DEVICE TABLE */}
                                <section className="border-t border-white/5 pt-5">
                                    <div className="mb-4 flex items-center gap-2">
                                        <span className="h-5 w-1.5 rounded-full bg-amber-400" />
                                        <h3 className="text-sm font-bold uppercase tracking-wide text-white">
                                            Returned Device Details
                                        </h3>
                                    </div>

                                    <div className="overflow-x-auto rounded-2xl border border-white/5">
                                        <table className="w-full min-w-[900px] text-left">
                                            <thead className="bg-[#1a2236]">
                                                <tr>
                                                    <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">Product</th>
                                                    <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">SKU</th>
                                                    <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">Unit Code</th>
                                                    <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">Serial Number</th>
                                                    <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">Asset ID</th>
                                                    <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">Previous Department</th>
                                                    <th className="px-4 py-3 text-xs font-bold uppercase text-slate-400">Previous Room</th>
                                                </tr>
                                            </thead>

                                            <tbody className="divide-y divide-white/5 bg-[#141a2b]/60">
                                                {returnDetails.items?.length ? (
                                                    returnDetails.items.map((item) => {
                                                        const product = item.productDetails || {};
                                                        const previous = item.previousAssignment || {};

                                                        return (
                                                            <tr key={item._id} className="transition-colors hover:bg-white/5">
                                                                <td className="px-4 py-3 text-sm font-semibold text-white">
                                                                    {product.name || item.stockItem?.name || 'N/A'}
                                                                </td>

                                                                <td className="px-4 py-3 text-sm text-slate-300">
                                                                    {product.sku || item.stockItem?.sku || 'N/A'}
                                                                </td>

                                                                <td className="px-4 py-3 font-mono text-xs font-semibold text-amber-400">
                                                                    {product.unitCode || item.stockUnit?.unitCode || 'N/A'}
                                                                </td>

                                                                <td className="px-4 py-3 text-sm text-slate-300">
                                                                    {product.serialNumber || item.stockUnit?.serialNumber || 'N/A'}
                                                                </td>

                                                                <td className="px-4 py-3 text-sm text-slate-300">
                                                                    {product.assetId || item.asset?.assetId || 'N/A'}
                                                                </td>

                                                                <td className="px-4 py-3 text-sm text-slate-300">
                                                                    {previous.departmentName || getRelationName(previous.department)}
                                                                </td>

                                                                <td className="px-4 py-3 text-sm text-slate-300">
                                                                    {previous.roomName || getRelationName(previous.room)}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })
                                                ) : (
                                                    <tr>
                                                        <td colSpan="7" className="px-4 py-8 text-center text-sm text-slate-500">
                                                            No device details found.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>

                                {/* RETURN NOTES */}
                                <section className="grid grid-cols-1 gap-4 border-t border-white/5 pt-5 sm:grid-cols-2">
                                    <div className="rounded-2xl border border-white/5 bg-[#141a2b] p-4">
                                        <p className="text-xs font-medium text-slate-500">
                                            Prepared By
                                        </p>

                                        <p className="mt-1 font-semibold text-white">
                                            {returnDetails.preparedBy?.name ||
                                                returnDetails.preparedBy?.email || 'N/A'}
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border border-white/5 bg-[#141a2b] p-4">
                                        <p className="text-xs font-medium text-slate-500">
                                            Return Notes
                                        </p>

                                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">
                                            {returnDetails.notes || 'No additional notes.'}
                                        </p>
                                    </div>
                                </section>
                            </div>
                        )}

                        <div className="flex justify-end border-t border-white/5 p-5">
                            <button
                                type="button"
                                onClick={closeDetailsModal}
                                className="rounded-2xl border border-white/10 bg-[#141a2b] px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white active:scale-95"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ANIMATIONS */}
            <style>{`
                @keyframes returnFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(12px) scale(0.99);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                .return-fade-in {
                    animation: returnFadeIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
                }
            `}</style>
        </div>
    );
};

export default SupplierReturnManagement;