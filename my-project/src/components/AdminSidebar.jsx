import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
    LayoutGrid,
    Users,
    Boxes,
    Undo2,
    Monitor,
    ClipboardList,
    Wrench,
    Building2,
    DoorOpen,
    BarChart3,
    FileText,
    PieChart,
    Settings,
    Menu,
    LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const AdminSidebar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const menuItems = [
        { name: 'Dashboard', Icon: LayoutGrid },
        { name: 'User Management', Icon: Users },
        { name: 'Stock Inventory', Icon: Boxes },
        { name: 'Supplier Return', Icon: Undo2 },
        { name: 'Asset Management', Icon: Monitor },
        { name: 'Assignment Management', Icon: ClipboardList },
        { name: 'Damage & Repair Management', Icon: Wrench },
        { name: 'Departments', Icon: Building2 },
        { name: 'Room Management', Icon: DoorOpen },
        { name: 'Room Inventory', Icon: BarChart3 },
        { name: 'Product Requisition', Icon: FileText },
        { name: 'Reports', Icon: PieChart },
        { name: 'Settings', Icon: Settings }
    ];

    const params = new URLSearchParams(location.search);

    // ACTIVE MENU - Search: ACTIVE MENU
    const activeMenu = location.pathname === '/admin/stock'
        ? 'Stock Inventory'
        : location.pathname === '/admin/supplier-returns'
            ? 'Supplier Return'
            : location.pathname === '/admin/assets'
                ? 'Asset Management'
                : location.pathname === '/admin/assignments'
                    ? 'Assignment Management'
                    : location.pathname === '/admin/damage-repair'
                        ? 'Damage & Repair Management'
                        : location.pathname === '/admin/departments'
                            ? 'Departments'
                            : location.pathname === '/admin/rooms'
                                ? 'Room Management'
                                : location.pathname === '/admin/room-inventory'
                                    ? 'Room Inventory'
                                    : location.pathname === '/admin/requisitions'
                                        ? 'Product Requisition'
                                        : location.pathname === '/admin/users'
                                            ? 'User Management'
                                            : location.pathname === '/admin/dashboard'
                                                ? (params.get('menu') || 'Dashboard')
                                                : '';

    // MENU NAVIGATION - Search: MENU NAVIGATION
    const handleNavigation = (menuName) => {
        setSidebarOpen(false);

        if (menuName === 'Stock Inventory') {
            navigate('/admin/stock');
            return;
        }

        if (menuName === 'Supplier Return') {
            navigate('/admin/supplier-returns');
            return;
        }

        if (menuName === 'Asset Management') {
            navigate('/admin/assets');
            return;
        }

        if (menuName === 'Assignment Management') {
            navigate('/admin/assignments');
            return;
        }

        if (menuName === 'Damage & Repair Management') {
            navigate('/admin/damage-repair');
            return;
        }

        if (menuName === 'Departments') {
            navigate('/admin/departments');
            return;
        }

        if (menuName === 'Room Management') {
            navigate('/admin/rooms');
            return;
        }

        if (menuName === 'Room Inventory') {
            navigate('/admin/room-inventory');
            return;
        }

        if (menuName === 'Product Requisition') {
            navigate('/admin/requisitions');
            return;
        }

        if (menuName === 'User Management') {
            navigate('/admin/users');
            return;
        }

        if (menuName === 'Dashboard') {
            navigate('/admin/dashboard');
            return;
        }

        navigate(
            `/admin/dashboard?menu=${encodeURIComponent(menuName)}`
        );
    };

    const handleLogout = () => {
        const confirmed = window.confirm('Are you sure you want to logout?');

        if (!confirmed) return;

        logout();
        navigate('/login', { replace: true });
    };

    return (
        <>
            {/* MOBILE SIDEBAR BUTTON */}
            <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="fixed left-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#1a2236] text-amber-400 shadow-lg transition-colors hover:bg-amber-400 hover:text-slate-950 lg:hidden"
                aria-label="Open sidebar"
            >
                <Menu className="h-5 w-5" strokeWidth={2.2} />
            </button>

            {/* MOBILE OVERLAY */}
            {sidebarOpen && (
                <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Close sidebar"
                    className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm lg:hidden"
                />
            )}

            {/* ADMIN SIDEBAR */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col overflow-y-auto overscroll-contain border-r border-white/5 bg-[#1a2236] text-white shadow-2xl transition-transform duration-300 ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                } lg:translate-x-0`}
            >
                {/* SIDEBAR LOGO */}
                <div className="shrink-0 border-b border-white/5 px-6 py-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-xl font-extrabold text-slate-950 shadow-lg shadow-amber-400/20">
                            U
                        </div>

                        <div className="min-w-0">
                            <h2 className="whitespace-nowrap text-sm font-extrabold tracking-wide text-white">
                                UMC IT PORTAL
                            </h2>

                            <p className="mt-1 whitespace-nowrap text-xs text-slate-400">
                                Inventory Management
                            </p>
                        </div>
                    </div>
                </div>

                {/* SIDEBAR NAVIGATION */}
                <nav className="shrink-0 space-y-1.5 px-4 py-6">
                    <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400/80">
                        Main Menu
                    </p>

                    {menuItems.map((item) => {
                        const isActive = activeMenu === item.name;
                        const { Icon } = item;

                        return (
                            <button
                                key={item.name}
                                type="button"
                                onClick={() => handleNavigation(item.name)}
                                aria-current={isActive ? 'page' : undefined}
                                className={`relative flex w-full items-center gap-3 overflow-hidden whitespace-nowrap rounded-xl px-4 py-3 text-left text-sm font-medium transition-all duration-200 ${
                                    isActive
                                        ? 'bg-amber-400 font-bold text-slate-950 shadow-lg shadow-amber-400/15'
                                        : 'bg-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                                }`}
                            >
                                {isActive && (
                                    <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-slate-950" />
                                )}

                                <Icon
                                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-slate-950' : 'text-amber-400/80'}`}
                                    strokeWidth={2.2}
                                />

                                <span className="truncate">
                                    {item.name}
                                </span>
                            </button>
                        );
                    })}
                </nav>

                {/* USER PROFILE & LOGOUT */}
                <div className="mt-auto shrink-0 border-t border-white/5 p-5">
                    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-white/5 bg-[#141a2b] p-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 text-lg font-extrabold text-slate-950">
                            {user?.name?.charAt(0) || 'A'}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-white">
                                {user?.name || 'Administrator'}
                            </p>

                            <p className="truncate text-xs text-slate-400">
                                {user?.email || 'Full Access'}
                            </p>
                        </div>

                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" />
                    </div>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-300 transition-colors duration-200 hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-rose-200"
                    >
                        <LogOut className="h-4 w-4" strokeWidth={2.2} />
                        Logout
                    </button>
                </div>
            </aside>
        </>
    );
};

export default AdminSidebar;