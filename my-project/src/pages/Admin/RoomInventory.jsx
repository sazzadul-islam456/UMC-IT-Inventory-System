import { useState, useEffect, useMemo, useRef } from 'react';
import {
    Warehouse,
    ScanSearch,
    UserRoundSearch,
    Boxes,
    Printer,
    TriangleAlert,
    RefreshCw,
    X,
    FileSearch2,
    Layers3,
    Hash,
    UserCheck2,
    Building,
    PackageCheck
} from 'lucide-react';
import AdminSidebar from '../../components/AdminSidebar.jsx';
import API_BASE_URL from '../../api.js';

// API URLS
const ROOM_API_URL = `${API_BASE_URL}/rooms`;
const DEPARTMENT_API_URL = `${API_BASE_URL}/departments`;
const ROOM_INVENTORY_API_URL = `${API_BASE_URL}/assignments/room`;
const ASSIGNMENT_API_URL = `${API_BASE_URL}/assignments`;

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

// ROOM & DEPARTMENT INVENTORY PAGE
const RoomInventory = () => {
    const [rooms, setRooms] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [roomCards, setRoomCards] = useState([]);
    const [assignments, setAssignments] = useState([]);

    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedFloor, setSelectedFloor] = useState('');
    const [selectedRoom, setSelectedRoom] = useState('');

    const [roomSearch, setRoomSearch] = useState('');
    const [personSearch, setPersonSearch] = useState('');

    const [selectedDetails, setSelectedDetails] = useState(null);

    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState('');

    // AUTH HEADER
    const getHeaders = () => ({
        Authorization: `Bearer ${localStorage.getItem('pos-token')}`,
        'Content-Type': 'application/json'
    });

    // LOAD DEPARTMENTS, ROOMS AND ASSIGNMENTS
    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                setInitialLoading(true);
                setError('');

                const [departmentResponse, roomResponse, assignmentResponse] =
                    await Promise.all([
                        fetch(DEPARTMENT_API_URL, { headers: getHeaders() }),
                        fetch(ROOM_API_URL, { headers: getHeaders() }),
                        fetch(ASSIGNMENT_API_URL, { headers: getHeaders() })
                    ]);

                const departmentData = await departmentResponse.json();
                const roomData = await roomResponse.json();
                const assignmentData = await assignmentResponse.json();

                if (!departmentResponse.ok) {
                    throw new Error(
                        departmentData.message || 'Failed to load departments'
                    );
                }

                if (!roomResponse.ok) {
                    throw new Error(
                        roomData.message || 'Failed to load rooms'
                    );
                }

                if (!assignmentResponse.ok) {
                    throw new Error(
                        assignmentData.message || 'Failed to load assignments'
                    );
                }

                const activeRooms = (roomData.rooms || []).filter(
                    room => room.isActive !== false
                );

                setDepartments(departmentData.departments || []);
                setRooms(activeRooms);
                setAssignments(assignmentData.assignments || []);

                // LOAD INVENTORY FOR ALL ROOMS
                setLoading(true);

                const inventoryResults = await Promise.all(
                    activeRooms.map(async room => {
                        try {
                            const response = await fetch(
                                `${ROOM_INVENTORY_API_URL}/${room._id}`,
                                { headers: getHeaders() }
                            );

                            const data = await response.json();

                            if (!response.ok) {
                                return {
                                    ...room,
                                    assets: [],
                                    inventoryError: data.message || 'Failed to load inventory'
                                };
                            }

                            return {
                                ...room,
                                assets: data.assets || [],
                                roomDetails: data.room || room
                            };
                        } catch (err) {
                            console.error(
                                `ROOM INVENTORY ERROR (${room.roomNumber || room.name}):`,
                                err
                            );

                            return {
                                ...room,
                                assets: [],
                                inventoryError: 'Unable to load room inventory'
                            };
                        }
                    })
                );

                setRoomCards(inventoryResults);

            } catch (err) {
                console.error('ROOM INVENTORY INITIAL LOAD ERROR:', err);
                setError(err.message || 'Failed to load room information');
            } finally {
                setLoading(false);
                setInitialLoading(false);
            }
        };

        fetchInitialData();
    }, []);

    // GET UNIQUE FLOOR LEVELS
    const floorLevels = useMemo(() => {
        const filteredRooms = rooms.filter(room => {
            if (!selectedDepartment) return true;

            const departmentId =
                room.department?._id || room.department;

            return String(departmentId) === String(selectedDepartment);
        });

        return [
            ...new Set(
                filteredRooms
                    .map(room => room.floorLevel)
                    .filter(level => level !== undefined && level !== null && level !== '')
            )
        ].sort((a, b) =>
            String(a).localeCompare(String(b), undefined, { numeric: true })
        );
    }, [rooms, selectedDepartment]);

    // FIND ROOM IDS BY PERSON / RECEIVER NAME
    const personRoomIds = useMemo(() => {
        const search = personSearch.trim().toLowerCase();

        if (!search) return [];

        return assignments
            .filter(assignment => {
                const receiver = assignment.receiver || {};

                const receiverName = receiver.name || '';
                const employeeId = receiver.employeeId || '';
                const designation = receiver.designation || '';

                return (
                    receiverName.toLowerCase().includes(search) ||
                    String(employeeId).toLowerCase().includes(search) ||
                    designation.toLowerCase().includes(search)
                );
            })
            .map(assignment =>
                assignment.room?._id || assignment.room
            )
            .filter(Boolean)
            .map(id => String(id));
    }, [assignments, personSearch]);

    // FILTER ROOM CARDS
    const filteredRoomCards = useMemo(() => {
        const roomSearchValue = roomSearch.trim().toLowerCase();
        const personSearchValue = personSearch.trim();

        return roomCards.filter(room => {
            const departmentId =
                room.department?._id || room.department;

            const matchesDepartment =
                !selectedDepartment ||
                String(departmentId) === String(selectedDepartment);

            const matchesFloor =
                !selectedFloor ||
                String(room.floorLevel) === String(selectedFloor);

            const matchesRoom =
                !selectedRoom ||
                String(room._id) === String(selectedRoom);

            const matchesRoomSearch =
                !roomSearchValue ||
                String(room.roomNumber || '').toLowerCase().includes(roomSearchValue) ||
                String(room.name || '').toLowerCase().includes(roomSearchValue);

            const matchesPerson =
                !personSearchValue ||
                personRoomIds.includes(String(room._id));

            return (
                matchesDepartment &&
                matchesFloor &&
                matchesRoom &&
                matchesRoomSearch &&
                matchesPerson
            );
        });
    }, [
        roomCards,
        selectedDepartment,
        selectedFloor,
        selectedRoom,
        roomSearch,
        personSearch,
        personRoomIds
    ]);

    // DEPARTMENT CHANGE
    const handleDepartmentChange = value => {
        setSelectedDepartment(value);
        setSelectedFloor('');
        setSelectedRoom('');
    };

    // FLOOR CHANGE
    const handleFloorChange = value => {
        setSelectedFloor(value);
        setSelectedRoom('');
    };

    // ROOM SEARCH
    const handleRoomSearch = value => {
        setRoomSearch(value);
        setSelectedRoom('');
        setPersonSearch('');
    };

    // PERSON SEARCH
    const handlePersonSearch = value => {
        setPersonSearch(value);
        setRoomSearch('');
        setSelectedRoom('');
    };

    // RESET FILTERS
    const handleResetFilters = () => {
        setSelectedDepartment('');
        setSelectedFloor('');
        setSelectedRoom('');
        setRoomSearch('');
        setPersonSearch('');
        setSelectedDetails(null);
        setError('');
    };

    // STATUS COLORS (DARK THEME)
    const getStatusStyle = status => {
        switch (status) {
            case 'Assigned':
                return 'border border-emerald-400/25 bg-emerald-500/15 text-emerald-300';

            case 'Damaged':
                return 'border border-rose-400/25 bg-rose-500/15 text-rose-300';

            case 'Under Repair':
                return 'border border-amber-400/25 bg-amber-500/15 text-amber-300';

            default:
                return 'border border-white/10 bg-white/10 text-slate-300';
        }
    };

    // GET ROOM STATUS COUNTS
    const getRoomCounts = assets => ({
        assigned: assets.filter(item => item.status === 'Assigned').length,
        damaged: assets.filter(item => item.status === 'Damaged').length,
        repair: assets.filter(item => item.status === 'Under Repair').length
    });

    // GET PRODUCT-WISE ROOM INVENTORY SUMMARY
    const getProductSummary = assets => {
        const productMap = new Map();

        assets.forEach(asset => {
            const stockItem = asset.stockItem || {};

            const name =
                asset.name ||
                stockItem.name ||
                'Unknown Product';

            const brand =
                asset.brand ||
                stockItem.brand ||
                '';

            const model =
                asset.model ||
                stockItem.model ||
                '';

            const category = stockItem.category || '';

            const productKey = [
                name.trim().toLowerCase(),
                brand.trim().toLowerCase(),
                model.trim().toLowerCase()
            ].join('|');

            if (!productMap.has(productKey)) {
                productMap.set(productKey, {
                    name,
                    brand,
                    model,
                    category,
                    total: 0,
                    assigned: 0,
                    damaged: 0,
                    repair: 0
                });
            }

            const product = productMap.get(productKey);

            product.total += 1;

            if (asset.status === 'Assigned') {
                product.assigned += 1;
            } else if (asset.status === 'Damaged') {
                product.damaged += 1;
            } else if (asset.status === 'Under Repair') {
                product.repair += 1;
            }
        });

        return Array.from(productMap.values()).sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    };

    // GET MATCHING RECEIVERS FOR A ROOM
    const getRoomReceivers = roomId => {
        const search = personSearch.trim().toLowerCase();

        const roomAssignments = assignments.filter(assignment => {
            const assignmentRoomId =
                assignment.room?._id || assignment.room;

            return String(assignmentRoomId) === String(roomId);
        });

        const receivers = roomAssignments
            .filter(assignment => {
                if (!search) return true;

                const receiver = assignment.receiver || {};

                const receiverName = receiver.name || '';
                const employeeId = receiver.employeeId || '';
                const designation = receiver.designation || '';

                return (
                    receiverName.toLowerCase().includes(search) ||
                    String(employeeId).toLowerCase().includes(search) ||
                    designation.toLowerCase().includes(search)
                );
            })
            .map(assignment => assignment.receiver)
            .filter(Boolean);

        return [
            ...new Map(
                receivers.map(receiver => [
                    `${receiver.name || ''}-${receiver.employeeId || ''}`,
                    receiver
                ])
            ).values()
        ];
    };

    // PRINT ROOM DETAILS
    const handlePrintDetails = room => {
        const details = room.roomDetails || room;
        const assets = room.assets || [];
        const counts = getRoomCounts(assets);
        const productSummary = getProductSummary(assets);
        const receivers = getRoomReceivers(room._id);

        const escapeHtml = value =>
            String(value ?? 'N/A')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');

        const productRows = productSummary.map((product, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHtml(product.name)}</td>
                <td>${escapeHtml(product.brand || 'N/A')}</td>
                <td>${escapeHtml(product.model || 'N/A')}</td>
                <td>${escapeHtml(product.total)}</td>
                <td>${escapeHtml(product.assigned)}</td>
                <td>${escapeHtml(product.damaged)}</td>
                <td>${escapeHtml(product.repair)}</td>
            </tr>
        `).join('');

        const assetRows = assets.map((asset, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHtml(asset.name || asset.stockItem?.name)}</td>
                <td>${escapeHtml(asset.brand || asset.stockItem?.brand)}</td>
                <td>${escapeHtml(asset.model || asset.stockItem?.model)}</td>
                <td>${escapeHtml(asset.assetId)}</td>
                <td>${escapeHtml(asset.serialNumber)}</td>
                <td>${escapeHtml(asset.status)}</td>
            </tr>
        `).join('');

        const receiverRows = receivers.length
            ? receivers.map(receiver => `
                <tr>
                    <td>${escapeHtml(receiver.name)}</td>
                    <td>${escapeHtml(receiver.employeeId)}</td>
                    <td>${escapeHtml(receiver.designation)}</td>
                    <td>${escapeHtml(receiver.phone)}</td>
                </tr>
            `).join('')
            : '<tr><td colspan="4">No receiver information available</td></tr>';

        const printWindow = window.open('', '_blank', 'width=1100,height=800');

        if (!printWindow) {
            alert('Please allow pop-ups to print room details.');
            return;
        }

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Room Inventory Details</title>
                <style>
                    * { box-sizing: border-box; }
                    body {
                        font-family: Arial, sans-serif;
                        color: #1e293b;
                        padding: 30px;
                        margin: 0;
                    }
                    .header {
                        text-align: center;
                        border-bottom: 3px solid #2563eb;
                        padding-bottom: 18px;
                        margin-bottom: 25px;
                    }
                    .header h1 {
                        color: #1e3a8a;
                        margin: 0 0 7px;
                        font-size: 23px;
                    }
                    .header p {
                        margin: 4px 0;
                        color: #64748b;
                        font-size: 12px;
                    }
                    .section {
                        margin-top: 25px;
                    }
                    .section h2 {
                        font-size: 16px;
                        color: #1d4ed8;
                        border-left: 4px solid #f97316;
                        padding-left: 10px;
                        margin-bottom: 12px;
                    }
                    .info-grid {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 12px;
                    }
                    .info-item {
                        border: 1px solid #e2e8f0;
                        padding: 11px;
                        border-radius: 5px;
                    }
                    .info-item span {
                        display: block;
                        color: #64748b;
                        font-size: 11px;
                        margin-bottom: 5px;
                    }
                    .info-item strong {
                        font-size: 13px;
                        color: #1e3a8a;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        font-size: 11px;
                    }
                    th {
                        background: #eff6ff;
                        color: #1e3a8a;
                        text-align: left;
                    }
                    th, td {
                        border: 1px solid #cbd5e1;
                        padding: 9px 7px;
                    }
                    .status-summary {
                        display: grid;
                        grid-template-columns: repeat(3, 1fr);
                        gap: 10px;
                    }
                    .status-box {
                        border: 1px solid #cbd5e1;
                        padding: 12px;
                        text-align: center;
                        border-radius: 5px;
                    }
                    .status-box strong {
                        display: block;
                        font-size: 18px;
                        margin-top: 5px;
                    }
                    .footer {
                        margin-top: 35px;
                        padding-top: 12px;
                        border-top: 1px solid #cbd5e1;
                        text-align: center;
                        color: #64748b;
                        font-size: 10px;
                    }
                    @media print {
                        body { padding: 10px; }
                        tr { page-break-inside: avoid; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>UNITED MEDICAL COLLEGE</h1>
                    <p>IT INVENTORY & ASSET MANAGEMENT SYSTEM</p>
                    <p>ROOM & DEPARTMENT INVENTORY REPORT</p>
                </div>

                <div class="section">
                    <h2>Room Information</h2>
                    <div class="info-grid">
                        <div class="info-item">
                            <span>Room Number</span>
                            <strong>${escapeHtml(details.roomNumber || details.name)}</strong>
                        </div>
                        <div class="info-item">
                            <span>Room Name</span>
                            <strong>${escapeHtml(details.name)}</strong>
                        </div>
                        <div class="info-item">
                            <span>Department</span>
                            <strong>${escapeHtml(details.department?.name || 'N/A')}</strong>
                        </div>
                        <div class="info-item">
                            <span>Floor Level</span>
                            <strong>${escapeHtml(details.floorLevel)}</strong>
                        </div>
                        <div class="info-item">
                            <span>Room In-Charge</span>
                            <strong>${escapeHtml(details.inCharge)}</strong>
                        </div>
                        <div class="info-item">
                            <span>Total Devices</span>
                            <strong>${assets.length}</strong>
                        </div>
                    </div>
                </div>

                <div class="section">
                    <h2>Device Status Summary</h2>
                    <div class="status-summary">
                        <div class="status-box">
                            Assigned
                            <strong>${counts.assigned}</strong>
                        </div>
                        <div class="status-box">
                            Damaged
                            <strong>${counts.damaged}</strong>
                        </div>
                        <div class="status-box">
                            Under Repair
                            <strong>${counts.repair}</strong>
                        </div>
                    </div>
                </div>

                <div class="section">
                    <h2>Product-wise Summary (${productSummary.length} Products)</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Product Name</th>
                                <th>Brand</th>
                                <th>Model</th>
                                <th>Total</th>
                                <th>Assigned</th>
                                <th>Damaged</th>
                                <th>Under Repair</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${productRows || '<tr><td colspan="8">No products found</td></tr>'}
                        </tbody>
                    </table>
                </div>

                <div class="section">
                    <h2>Complete Device Information (${assets.length})</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Product Name</th>
                                <th>Brand</th>
                                <th>Model</th>
                                <th>Asset ID</th>
                                <th>Serial Number</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${assetRows || '<tr><td colspan="7">No devices found</td></tr>'}
                        </tbody>
                    </table>
                </div>

                <div class="section">
                    <h2>Receiver Information</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>Receiver Name</th>
                                <th>Employee ID</th>
                                <th>Designation</th>
                                <th>Phone</th>
                            </tr>
                        </thead>
                        <tbody>${receiverRows}</tbody>
                    </table>
                </div>

                <div class="footer">
                    United Medical College - IT Inventory & Asset Management
                    <br />
                    Printed on: ${new Date().toLocaleString()}
                </div>

                <script>
                    window.onload = function() {
                        window.print();
                    };
                </script>
            </body>
            </html>
        `);

        printWindow.document.close();
    };

    return (
        <div className="min-h-screen bg-[#141a2b] text-white">
            <AdminSidebar />

            <main className="lg:ml-64 min-h-screen p-4 sm:p-6 lg:p-8">
                <div className="mx-auto max-w-[1600px]">

                    {/* PAGE HEADER */}
                    <ScrollReveal className="mb-7">
                        <div className="group flex items-center gap-4 mb-2">
                            <div className="w-14 h-14 rounded-2xl bg-amber-400 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-400/20 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                <Warehouse className="h-7 w-7" strokeWidth={2.2} />
                            </div>

                            <div>
                                <div className="mb-1 flex items-center gap-2">
                                    <span className="relative flex h-2 w-2">
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400"></span>
                                    </span>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                                        United Medical College
                                    </p>
                                </div>

                                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                                    Room & Department Inventory
                                </h1>

                                <p className="text-sm text-slate-400 mt-1">
                                    View IT devices by room, department and receiver
                                </p>
                            </div>
                        </div>
                    </ScrollReveal>

                    {/* FILTER SECTION */}
                    <ScrollReveal delay={80} className="bg-[#212b42] rounded-3xl border border-white/5 p-5 mb-6">

                        <div className="flex items-center justify-between mb-5 gap-3">
                            <div>
                                <h2 className="text-base font-bold text-white">
                                    Search Inventory
                                </h2>
                                <p className="text-xs text-slate-400 mt-1">
                                    Search by department, room number or receiver name
                                </p>
                            </div>

                            <button
                                onClick={handleResetFilters}
                                className="group inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-[#141a2b] px-4 py-2 text-sm font-semibold text-amber-400 hover:border-amber-400 hover:bg-amber-400 hover:text-slate-950 whitespace-nowrap transition-all duration-200 active:scale-95"
                            >
                                <RefreshCw className="h-4 w-4 transition-transform duration-500 group-hover:rotate-180" strokeWidth={2.2} />
                                Reset Filters
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

                            {/* DEPARTMENT */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-2">
                                    Department
                                </label>

                                <select
                                    value={selectedDepartment}
                                    onChange={e => handleDepartmentChange(e.target.value)}
                                    className="w-full h-11 px-3 border border-white/10 rounded-2xl bg-[#141a2b] text-sm text-white outline-none transition focus:border-amber-400"
                                >
                                    <option value="">All Departments</option>

                                    {departments.map(department => (
                                        <option key={department._id} value={department._id}>
                                            {department.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* FLOOR */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-2">
                                    Floor Level
                                </label>

                                <select
                                    value={selectedFloor}
                                    onChange={e => handleFloorChange(e.target.value)}
                                    className="w-full h-11 px-3 border border-white/10 rounded-2xl bg-[#141a2b] text-sm text-white outline-none transition focus:border-amber-400"
                                >
                                    <option value="">All Floors</option>

                                    {floorLevels.map((floor, index) => (
                                        <option key={index} value={floor}>
                                            {floor}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* ROOM SELECT */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-2">
                                    Select Room
                                </label>

                                <select
                                    value={selectedRoom}
                                    onChange={e => setSelectedRoom(e.target.value)}
                                    className="w-full h-11 px-3 border border-white/10 rounded-2xl bg-[#141a2b] text-sm text-white outline-none transition focus:border-amber-400"
                                >
                                    <option value="">All Rooms</option>

                                    {rooms
                                        .filter(room => {
                                            const departmentId =
                                                room.department?._id || room.department;

                                            return (
                                                (!selectedDepartment ||
                                                    String(departmentId) === String(selectedDepartment)) &&
                                                (!selectedFloor ||
                                                    String(room.floorLevel) === String(selectedFloor))
                                            );
                                        })
                                        .map(room => (
                                            <option key={room._id} value={room._id}>
                                                {room.roomNumber || room.name}
                                                {room.name && room.roomNumber
                                                    ? ` - ${room.name}`
                                                    : ''}
                                            </option>
                                        ))}
                                </select>
                            </div>

                            {/* ROOM NUMBER SEARCH */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-2">
                                    Search Room Number
                                </label>

                                <div className="group relative">
                                    <ScanSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 transition-all duration-300 group-focus-within:scale-110 group-focus-within:rotate-6 group-focus-within:text-amber-400" />

                                    <input
                                        type="text"
                                        value={roomSearch}
                                        onChange={e => handleRoomSearch(e.target.value)}
                                        placeholder="Enter room number..."
                                        className="w-full h-11 pl-11 pr-3 border border-white/10 rounded-2xl bg-[#141a2b] text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                    />
                                </div>
                            </div>

                            {/* PERSON SEARCH */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-2">
                                    Person / Receiver Name
                                </label>

                                <div className="group relative">
                                    <UserRoundSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 transition-all duration-300 group-focus-within:scale-110 group-focus-within:rotate-6 group-focus-within:text-amber-400" />

                                    <input
                                        type="text"
                                        value={personSearch}
                                        onChange={e => handlePersonSearch(e.target.value)}
                                        placeholder="Enter receiver name or ID..."
                                        className="w-full h-11 pl-11 pr-3 border border-white/10 rounded-2xl bg-[#141a2b] text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400"
                                    />
                                </div>
                            </div>

                        </div>

                        <p className="text-xs text-slate-400 mt-4">
                            {filteredRoomCards.length} room(s) found
                        </p>
                    </ScrollReveal>

                    {/* INITIAL LOADING */}
                    {initialLoading && (
                        <div className="bg-[#212b42] rounded-3xl p-12 text-center border border-white/5">
                            <div className="animate-spin w-12 h-12 border-4 border-white/10 border-t-amber-400 rounded-full mx-auto mb-4"></div>
                            <p className="animate-pulse text-sm text-slate-400">
                                Loading room and department inventory...
                            </p>
                        </div>
                    )}

                    {/* ERROR */}
                    {!initialLoading && error && (
                        <div className="room-fade-in bg-rose-500/10 border border-rose-400/30 rounded-2xl p-4 mb-6 flex items-center gap-3 text-rose-300">
                            <TriangleAlert className="h-6 w-6 shrink-0" />
                            <p className="text-sm font-medium">
                                {error}
                            </p>
                        </div>
                    )}

                    {/* INVENTORY ROOM CARDS */}
                    {!initialLoading && !error && (
                        <>
                            {loading ? (
                                <div className="bg-[#212b42] rounded-3xl p-12 text-center border border-white/5">
                                    <div className="animate-spin w-12 h-12 border-4 border-white/10 border-t-amber-400 rounded-full mx-auto mb-4"></div>
                                    <p className="animate-pulse text-sm text-slate-400">
                                        Loading room devices...
                                    </p>
                                </div>
                            ) : filteredRoomCards.length === 0 ? (
                                <div className="group room-fade-in bg-[#212b42] border border-white/5 rounded-3xl p-14 text-center">
                                    <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-3xl bg-[#141a2b] text-slate-500 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                        <Boxes className="h-12 w-12" />
                                    </div>

                                    <h2 className="text-lg font-bold text-slate-200">
                                        No Room Found
                                    </h2>

                                    <p className="text-sm text-slate-500 mt-2">
                                        No room or inventory information matches your search.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

                                    {filteredRoomCards.map((room, cardIndex) => {
                                        const details = room.roomDetails || room;
                                        const assets = room.assets || [];
                                        const counts = getRoomCounts(assets);
                                        const productSummary = getProductSummary(assets);
                                        const receivers = getRoomReceivers(room._id);

                                        return (
                                            <ScrollReveal
                                                key={room._id}
                                                delay={Math.min(cardIndex * 60, 300)}
                                                className="group relative bg-[#212b42] rounded-3xl border border-white/5 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-[#26324d]"
                                            >
                                                <div className="absolute left-0 top-0 h-1 w-full bg-amber-400 opacity-80" />

                                                {/* CARD HEADER */}
                                                <div className="p-5 pt-6 border-b border-white/5">
                                                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                                                        <div>
                                                            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2">
                                                                Room Inventory
                                                            </p>

                                                            <h2 className="text-xl font-extrabold text-white">
                                                                {details.roomNumber || details.name || 'Room'}
                                                            </h2>

                                                            <p className="text-sm text-slate-400 mt-1">
                                                                {details.name && details.roomNumber
                                                                    ? details.name
                                                                    : 'Room details'}
                                                            </p>
                                                        </div>

                                                        <div className="bg-[#141a2b] border border-white/10 rounded-2xl px-4 py-3 text-center min-w-28 transition-transform duration-300 group-hover:scale-105">
                                                            <p className="text-xs font-semibold text-amber-400 flex items-center justify-center gap-1">
                                                                <PackageCheck className="h-4 w-4" />
                                                                Devices
                                                            </p>
                                                            <p className="text-2xl font-extrabold text-white mt-1">
                                                                <AnimatedNumber value={assets.length} />
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* ROOM INFORMATION */}
                                                <div className="p-5 grid grid-cols-2 gap-4">
                                                    <div className="flex items-start gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300 transition-transform duration-300 group-hover:scale-105">
                                                            <Building className="h-5 w-5" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-slate-500 font-medium">
                                                                Department
                                                            </p>
                                                            <p className="text-sm font-bold text-slate-200 mt-0.5">
                                                                {details.department?.name ||
                                                                    departments.find(department =>
                                                                        department._id === (room.department?._id || room.department)
                                                                    )?.name ||
                                                                    'N/A'}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-start gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300 transition-transform duration-300 group-hover:scale-105">
                                                            <Layers3 className="h-5 w-5" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-slate-500 font-medium">
                                                                Floor Level
                                                            </p>
                                                            <p className="text-sm font-bold text-slate-200 mt-0.5">
                                                                {details.floorLevel ?? 'N/A'}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-start gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 transition-transform duration-300 group-hover:scale-105">
                                                            <UserCheck2 className="h-5 w-5" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-slate-500 font-medium">
                                                                Room In-Charge
                                                            </p>
                                                            <p className="text-sm font-bold text-slate-200 mt-0.5">
                                                                {details.inCharge || 'N/A'}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-start gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 transition-transform duration-300 group-hover:scale-105">
                                                            <Hash className="h-5 w-5" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-slate-500 font-medium">
                                                                Room Number
                                                            </p>
                                                            <p className="text-sm font-bold text-slate-200 mt-0.5">
                                                                {details.roomNumber || 'N/A'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* STATUS SUMMARY */}
                                                <div className="px-5 pb-5">
                                                    <div className="grid grid-cols-3 gap-2">
                                                        <div className="border border-emerald-400/20 bg-emerald-500/10 rounded-2xl p-3 text-center transition-transform duration-200 hover:scale-[1.03]">
                                                            <p className="text-xs text-emerald-300 font-medium">
                                                                Assigned
                                                            </p>
                                                            <p className="text-lg font-extrabold text-emerald-400 mt-1">
                                                                <AnimatedNumber value={counts.assigned} />
                                                            </p>
                                                        </div>

                                                        <div className="border border-rose-400/20 bg-rose-500/10 rounded-2xl p-3 text-center transition-transform duration-200 hover:scale-[1.03]">
                                                            <p className="text-xs text-rose-300 font-medium">
                                                                Damaged
                                                            </p>
                                                            <p className="text-lg font-extrabold text-rose-400 mt-1">
                                                                <AnimatedNumber value={counts.damaged} />
                                                            </p>
                                                        </div>

                                                        <div className="border border-amber-400/20 bg-amber-500/10 rounded-2xl p-3 text-center transition-transform duration-200 hover:scale-[1.03]">
                                                            <p className="text-xs text-amber-300 font-medium">
                                                                Under Repair
                                                            </p>
                                                            <p className="text-lg font-extrabold text-amber-400 mt-1">
                                                                <AnimatedNumber value={counts.repair} />
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* PRODUCT-WISE SUMMARY */}
                                                <div className="px-5 pb-5">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <h3 className="text-sm font-bold text-white">
                                                            Product-wise Inventory
                                                        </h3>

                                                        <span className="text-xs text-slate-400">
                                                            {productSummary.length} product type(s)
                                                        </span>
                                                    </div>

                                                    {productSummary.length === 0 ? (
                                                        <div className="bg-[#141a2b] border border-white/5 rounded-2xl p-5 text-center">
                                                            <p className="text-sm text-slate-500">
                                                                No product information available.
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <div className="overflow-x-auto border border-white/5 rounded-2xl">
                                                            <table className="w-full text-sm text-left">
                                                                <thead className="bg-[#1a2236] text-slate-300">
                                                                    <tr>
                                                                        <th className="px-3 py-2.5">Product</th>
                                                                        <th className="px-3 py-2.5 text-center">Total</th>
                                                                        <th className="px-3 py-2.5 text-center">Assigned</th>
                                                                        <th className="px-3 py-2.5 text-center">Damaged</th>
                                                                        <th className="px-3 py-2.5 text-center">Repair</th>
                                                                    </tr>
                                                                </thead>

                                                                <tbody className="divide-y divide-white/5 bg-[#141a2b]/60">
                                                                    {productSummary.map((product, index) => (
                                                                        <tr key={`${product.name}-${product.brand}-${product.model}-${index}`} className="transition-colors hover:bg-white/5">
                                                                            <td className="px-3 py-3">
                                                                                <p className="font-semibold text-white">
                                                                                    {product.name}
                                                                                </p>

                                                                                {(product.brand || product.model) && (
                                                                                    <p className="text-xs text-slate-500 mt-1">
                                                                                        {[product.brand, product.model].filter(Boolean).join(' / ')}
                                                                                    </p>
                                                                                )}
                                                                            </td>

                                                                            <td className="px-3 py-3 text-center font-bold text-white">
                                                                                {product.total}
                                                                            </td>

                                                                            <td className="px-3 py-3 text-center text-emerald-400 font-semibold">
                                                                                {product.assigned}
                                                                            </td>

                                                                            <td className="px-3 py-3 text-center text-rose-400 font-semibold">
                                                                                {product.damaged}
                                                                            </td>

                                                                            <td className="px-3 py-3 text-center text-amber-400 font-semibold">
                                                                                {product.repair}
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* DEVICE PREVIEW */}
                                                <div className="px-5 pb-5">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <h3 className="text-sm font-bold text-white">
                                                            Room Devices
                                                        </h3>

                                                        <span className="text-xs text-slate-400">
                                                            {assets.length} device(s)
                                                        </span>
                                                    </div>

                                                    {assets.length === 0 ? (
                                                        <div className="bg-[#141a2b] border border-white/5 rounded-2xl p-5 text-center">
                                                            <p className="text-sm text-slate-500">
                                                                No assigned devices in this room.
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {assets.slice(0, 3).map(asset => (
                                                                <div
                                                                    key={asset._id}
                                                                    className="flex items-center justify-between gap-3 bg-[#141a2b] border border-white/5 rounded-2xl p-3 transition-colors hover:border-white/15"
                                                                >
                                                                    <div className="min-w-0">
                                                                        <p className="text-sm font-semibold text-white truncate">
                                                                            {asset.name ||
                                                                                asset.stockItem?.name ||
                                                                                'N/A'}
                                                                        </p>

                                                                        <p className="font-mono text-xs text-amber-400 mt-1">
                                                                            {asset.assetId || 'No Asset ID'}
                                                                        </p>
                                                                    </div>

                                                                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${getStatusStyle(asset.status)}`}>
                                                                        {asset.status}
                                                                    </span>
                                                                </div>
                                                            ))}

                                                            {assets.length > 3 && (
                                                                <p className="text-xs text-center text-slate-500 pt-1">
                                                                    + {assets.length - 3} more device(s)
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* RECEIVER INFORMATION */}
                                                <div className="px-5 pb-5">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <h3 className="text-sm font-bold text-white">
                                                            Room Receivers
                                                        </h3>

                                                        <span className="text-xs text-slate-400">
                                                            {receivers.length} receiver(s)
                                                        </span>
                                                    </div>

                                                    {receivers.length === 0 ? (
                                                        <div className="bg-[#141a2b] border border-white/5 rounded-2xl p-3">
                                                            <p className="text-xs text-slate-500">
                                                                No receiver information available.
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {receivers.slice(0, 2).map((receiver, index) => (
                                                                <div
                                                                    key={`${receiver.employeeId || receiver.name}-${index}`}
                                                                    className="bg-[#141a2b] border border-blue-400/20 rounded-2xl p-3"
                                                                >
                                                                    <p className="text-sm font-bold text-blue-300">
                                                                        {receiver.name || 'N/A'}
                                                                    </p>

                                                                    <p className="text-xs text-slate-400 mt-1">
                                                                        Employee ID: {receiver.employeeId || 'N/A'}
                                                                    </p>

                                                                    <p className="text-xs text-slate-400 mt-1">
                                                                        Designation: {receiver.designation || 'N/A'}
                                                                    </p>
                                                                </div>
                                                            ))}

                                                            {receivers.length > 2 && (
                                                                <p className="text-xs text-center text-slate-500">
                                                                    + {receivers.length - 2} more receiver(s)
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* CARD ACTIONS */}
                                                <div className="px-5 py-4 bg-[#1a2236]/80 border-t border-white/5 flex flex-wrap gap-3">
                                                    <button
                                                        onClick={() => setSelectedDetails(room)}
                                                        className="inline-flex items-center justify-center gap-2 flex-1 min-w-28 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold py-2.5 px-4 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                                                    >
                                                        <FileSearch2 className="h-4 w-4" />
                                                        View Details
                                                    </button>

                                                    <button
                                                        onClick={() => handlePrintDetails(room)}
                                                        className="inline-flex items-center justify-center gap-2 flex-1 min-w-28 bg-[#141a2b] border border-white/10 hover:border-amber-400 hover:text-amber-300 text-slate-200 text-sm font-semibold py-2.5 px-4 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                                                    >
                                                        <Printer className="h-4 w-4" />
                                                        Print Details
                                                    </button>
                                                </div>
                                            </ScrollReveal>
                                        );
                                    })}

                                </div>
                            )}
                        </>
                    )}
                </div>
            </main>

            {/* ROOM DETAILS MODAL */}
            {selectedDetails && (
                <div
                    className="fixed inset-0 z-[100] bg-slate-950/75 flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm"
                    onClick={() => setSelectedDetails(null)}
                >
                    <div
                        className="room-fade-in bg-[#212b42] border border-white/10 w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl shadow-2xl text-white"
                        onClick={e => e.stopPropagation()}
                    >
                        {(() => {
                            const room = selectedDetails;
                            const details = room.roomDetails || room;
                            const assets = room.assets || [];
                            const counts = getRoomCounts(assets);
                            const productSummary = getProductSummary(assets);
                            const receivers = getRoomReceivers(room._id);

                            return (
                                <>
                                    <div className="sticky top-0 z-10 bg-[#1a2236] border-b border-white/5 p-5 flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                                                Room Inventory Details
                                            </p>
                                            <h2 className="text-xl font-extrabold text-white mt-1">
                                                {details.roomNumber || details.name}
                                            </h2>
                                        </div>

                                        <button
                                            onClick={() => setSelectedDetails(null)}
                                            className="w-10 h-10 rounded-xl bg-white/5 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 flex items-center justify-center transition-all duration-200 hover:rotate-90"
                                            aria-label="Close details"
                                        >
                                            <X className="h-5 w-5" />
                                        </button>
                                    </div>

                                    <div className="p-5 sm:p-6">
                                        {/* ROOM INFORMATION AND COUNTS */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                                            {[
                                                ['Department', details.department?.name || departments.find(department =>
                                                    department._id === (room.department?._id || room.department)
                                                )?.name || 'N/A'],
                                                ['Room Number', details.roomNumber || 'N/A'],
                                                ['Room Name', details.name || 'N/A'],
                                                ['Floor Level', details.floorLevel ?? 'N/A'],
                                                ['Room In-Charge', details.inCharge || 'N/A'],
                                                ['Total Devices', assets.length],
                                                ['Assigned', counts.assigned],
                                                ['Damaged', counts.damaged],
                                                ['Under Repair', counts.repair],
                                                ['Product Types', productSummary.length]
                                            ].map(([label, value]) => (
                                                <div
                                                    key={label}
                                                    className="bg-[#141a2b] border border-white/5 border-l-4 border-l-amber-400 rounded-2xl p-4"
                                                >
                                                    <p className="text-xs font-medium text-slate-400">
                                                        {label}
                                                    </p>
                                                    <p className="text-sm font-bold text-white mt-2 break-words">
                                                        {value}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>

                                        {/* PRODUCT-WISE SUMMARY */}
                                        <div className="mb-6">
                                            <div className="flex items-center justify-between mb-3">
                                                <h3 className="text-base font-bold text-white">
                                                    Product-wise Inventory Summary
                                                </h3>

                                                <span className="text-xs text-slate-400">
                                                    {productSummary.length} product type(s)
                                                </span>
                                            </div>

                                            {productSummary.length === 0 ? (
                                                <div className="bg-[#141a2b] rounded-2xl p-8 text-center text-sm text-slate-500">
                                                    No product information available in this room.
                                                </div>
                                            ) : (
                                                <div className="overflow-x-auto border border-white/5 rounded-2xl">
                                                    <table className="w-full text-sm text-left">
                                                        <thead className="bg-[#1a2236] text-slate-300">
                                                            <tr>
                                                                <th className="px-4 py-3">#</th>
                                                                <th className="px-4 py-3">Product Name</th>
                                                                <th className="px-4 py-3">Brand</th>
                                                                <th className="px-4 py-3">Model</th>
                                                                <th className="px-4 py-3 text-center">Total</th>
                                                                <th className="px-4 py-3 text-center">Assigned</th>
                                                                <th className="px-4 py-3 text-center">Damaged</th>
                                                                <th className="px-4 py-3 text-center">Under Repair</th>
                                                            </tr>
                                                        </thead>

                                                        <tbody className="divide-y divide-white/5 bg-[#141a2b]/60">
                                                            {productSummary.map((product, index) => (
                                                                <tr key={`${product.name}-${product.brand}-${product.model}-${index}`}>
                                                                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>

                                                                    <td className="px-4 py-3 font-semibold text-white">
                                                                        {product.name}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-slate-300">
                                                                        {product.brand || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-slate-300">
                                                                        {product.model || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-center font-bold text-white">
                                                                        {product.total}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-center font-semibold text-emerald-400">
                                                                        {product.assigned}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-center font-semibold text-rose-400">
                                                                        {product.damaged}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-center font-semibold text-amber-400">
                                                                        {product.repair}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>

                                        {/* COMPLETE DEVICE INFORMATION */}
                                        <div className="mb-6">
                                            <h3 className="text-base font-bold text-white mb-3">
                                                Complete Device Information
                                            </h3>

                                            {assets.length === 0 ? (
                                                <div className="bg-[#141a2b] rounded-2xl p-8 text-center text-sm text-slate-500">
                                                    No devices found in this room.
                                                </div>
                                            ) : (
                                                <div className="overflow-x-auto border border-white/5 rounded-2xl">
                                                    <table className="w-full text-sm text-left">
                                                        <thead className="bg-[#1a2236] text-slate-300">
                                                            <tr>
                                                                <th className="px-4 py-3">#</th>
                                                                <th className="px-4 py-3">Product Name</th>
                                                                <th className="px-4 py-3">Brand</th>
                                                                <th className="px-4 py-3">Model</th>
                                                                <th className="px-4 py-3">Asset ID</th>
                                                                <th className="px-4 py-3">Serial Number</th>
                                                                <th className="px-4 py-3">Status</th>
                                                            </tr>
                                                        </thead>

                                                        <tbody className="divide-y divide-white/5 bg-[#141a2b]/60">
                                                            {assets.map((asset, index) => (
                                                                <tr key={asset._id}>
                                                                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>

                                                                    <td className="px-4 py-3 font-semibold text-white">
                                                                        {asset.name || asset.stockItem?.name || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-slate-300">
                                                                        {asset.brand || asset.stockItem?.brand || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-slate-300">
                                                                        {asset.model || asset.stockItem?.model || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 font-mono font-semibold text-amber-400 whitespace-nowrap">
                                                                        {asset.assetId || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-slate-300">
                                                                        {asset.serialNumber || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3">
                                                                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${getStatusStyle(asset.status)}`}>
                                                                            {asset.status}
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>

                                        {/* RECEIVER INFORMATION */}
                                        <div className="mb-6">
                                            <div className="flex items-center justify-between mb-3">
                                                <h3 className="text-base font-bold text-white">
                                                    Room Receiver Information
                                                </h3>

                                                <span className="text-xs text-slate-400">
                                                    {receivers.length} receiver(s)
                                                </span>
                                            </div>

                                            {receivers.length === 0 ? (
                                                <div className="bg-[#141a2b] rounded-2xl p-6 text-center text-sm text-slate-500">
                                                    No receiver information available for this room.
                                                </div>
                                            ) : (
                                                <div className="overflow-x-auto border border-white/5 rounded-2xl">
                                                    <table className="w-full text-sm text-left">
                                                        <thead className="bg-[#1a2236] text-slate-300">
                                                            <tr>
                                                                <th className="px-4 py-3">#</th>
                                                                <th className="px-4 py-3">Receiver Name</th>
                                                                <th className="px-4 py-3">Employee ID</th>
                                                                <th className="px-4 py-3">Designation</th>
                                                                <th className="px-4 py-3">Phone</th>
                                                            </tr>
                                                        </thead>

                                                        <tbody className="divide-y divide-white/5 bg-[#141a2b]/60">
                                                            {receivers.map((receiver, index) => (
                                                                <tr key={`${receiver.employeeId || receiver.name}-${index}`}>
                                                                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>

                                                                    <td className="px-4 py-3 font-semibold text-white">
                                                                        {receiver.name || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-slate-300">
                                                                        {receiver.employeeId || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-slate-300">
                                                                        {receiver.designation || 'N/A'}
                                                                    </td>

                                                                    <td className="px-4 py-3 text-slate-300">
                                                                        {receiver.phone || 'N/A'}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap justify-end gap-3">
                                            <button
                                                onClick={() => handlePrintDetails(room)}
                                                className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold px-5 py-2.5 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                                            >
                                                <Printer className="h-4 w-4" />
                                                Print Details
                                            </button>

                                            <button
                                                onClick={() => setSelectedDetails(null)}
                                                className="bg-[#141a2b] border border-white/10 hover:bg-white/5 text-slate-300 hover:text-white text-sm font-semibold px-5 py-2.5 rounded-2xl transition-colors active:scale-95"
                                            >
                                                Close
                                            </button>
                                        </div>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* ANIMATIONS */}
            <style>{`
                @keyframes roomFadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(14px) scale(0.985);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                .room-fade-in {
                    animation: roomFadeIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
                }
            `}</style>
        </div>
    );
};

export default RoomInventory;