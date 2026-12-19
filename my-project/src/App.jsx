


import {
    BrowserRouter as Router,
    Routes,
    Route
} from 'react-router';



import Login from './pages/Login.jsx';
import InventoryOverview from './pages/InventoryOverview.jsx';
import './App.css';
import Root from './utils/Root.jsx';
import ProtectedRoutes from './utils/ProtectedRoutes.jsx';
import Dashboard from './pages/Admin/Dashboard.jsx';

// USER MANAGEMENT IMPORT
import UserManagement from './pages/Admin/UserManagement.jsx';

// STOCK INVENTORY IMPORT - Search: STOCK INVENTORY IMPORT
import StockInventory from './pages/Admin/StockInventory.jsx';

// DEPARTMENT MANAGEMENT IMPORT
import DepartmentManagement from './pages/Admin/DepartmentManagement.jsx';
import RoomManagement from './pages/Admin/RoomManagement.jsx';

// ROOM INVENTORY IMPORT
import RoomInventory from './pages/Admin/RoomInventory.jsx';

// ASSET MANAGEMENT IMPORT - Search: ASSET MANAGEMENT IMPORT
import AssetManagement from './pages/Admin/AssetManagement.jsx';

// ASSIGNMENT MANAGEMENT IMPORT
import AssignmentManagement from './pages/Admin/AssignmentManagement.jsx';

// SUPPLIER RETURN MANAGEMENT IMPORT
import SupplierReturnManagement from './pages/Admin/SupplierReturnManagement.jsx';

// DAMAGE & REPAIR MANAGEMENT IMPORT
import DamageRepairManagement from './pages/Admin/DamageRepairManagement.jsx';

// PRODUCT REQUISITION MANAGEMENT IMPORT
import RequisitionManagement from './pages/Admin/RequisitionManagement.jsx';

const App = () => {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Root />} />
                <Route path="/login" element={<Login />} />
                <Route
    path="/inventory-overview"
    element={<InventoryOverview />}
/>

                <Route
                    path="/admin/dashboard"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <Dashboard />
                        </ProtectedRoutes>
                    }
                />

                {/* USER MANAGEMENT ROUTE */}
                <Route
                    path="/admin/users"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <UserManagement />
                        </ProtectedRoutes>
                    }
                />

                {/* STOCK INVENTORY ROUTE - Search: STOCK INVENTORY ROUTE */}
                <Route
                    path="/admin/stock"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <StockInventory />
                        </ProtectedRoutes>
                    }
                />

                {/* DEPARTMENT MANAGEMENT ROUTE */}
                <Route
                    path="/admin/departments"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <DepartmentManagement />
                        </ProtectedRoutes>
                    }
                />

                {/* ROOM MANAGEMENT ROUTE */}
                <Route
                    path="/admin/rooms"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <RoomManagement />
                        </ProtectedRoutes>
                    }
                />

                {/* ROOM INVENTORY ROUTE */}
                <Route
                    path="/admin/room-inventory"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <RoomInventory />
                        </ProtectedRoutes>
                    }
                />

                {/* ASSET MANAGEMENT ROUTE - Search: ASSET MANAGEMENT ROUTE */}
                <Route
                    path="/admin/assets"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <AssetManagement />
                        </ProtectedRoutes>
                    }
                />

                {/* ASSIGNMENT MANAGEMENT ROUTE */}
                <Route
                    path="/admin/assignments"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <AssignmentManagement />
                        </ProtectedRoutes>
                    }
                />

                {/* SUPPLIER RETURN MANAGEMENT ROUTE */}
                <Route
                    path="/admin/supplier-returns"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <SupplierReturnManagement />
                        </ProtectedRoutes>
                    }
                />

                {/* DAMAGE & REPAIR MANAGEMENT ROUTE */}
                <Route
                    path="/admin/damage-repair"
                    element={
                        <ProtectedRoutes requireRole={['admin']}>
                            <DamageRepairManagement />
                        </ProtectedRoutes>
                    }
                />

                {/* PRODUCT REQUISITION MANAGEMENT ROUTE */}
                <Route
                    path="/admin/requisitions"
                    element={
                        <ProtectedRoutes requireRole={['admin', 'user', 'department_head']}>
                            <RequisitionManagement />
                        </ProtectedRoutes>
                    }
                />

                <Route
                    path="/employee/dashboard"
                    element={
                        <ProtectedRoutes requireRole={['employee']}>
                            <h1>Employee Dashboard</h1>
                        </ProtectedRoutes>
                    }
                />

                <Route
                    path="/customer/dashboard"
                    element={<h1>Customer Dashboard</h1>}
                />

                <Route
                    path="/unauthorized"
                    element={
                        <p className="font-bold text-3xl mt-20 ml-20">
                            Unauthorized
                        </p>
                    }
                />
            </Routes>
        </Router>
    );
};

export default App;
