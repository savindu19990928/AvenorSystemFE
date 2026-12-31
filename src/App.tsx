import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Loader2Icon } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { BrandProvider, useBrands } from './contexts/BrandContext';
import { AppShell } from './components/layout/AppShell';
import { RequireRole } from './components/layout/RequireRole';
import { UpdateNotifier } from './components/layout/UpdateNotifier';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Notifications } from './pages/Notifications';
import { Customers } from './pages/sales/Customers';
import { CustomerDetailPage } from './pages/sales/CustomerDetail';
import { Quotations } from './pages/sales/Quotations';
import { Orders } from './pages/sales/Orders';
import { OrderDetailPage } from './pages/sales/OrderDetail';
import { ArtworkPage } from './pages/operations/Artwork';
import { ProductionPage } from './pages/operations/Production';
import { InventoryPage } from './pages/operations/Inventory';
import { CatalogPage } from './pages/operations/Catalog';
import { MaterialsPage } from './pages/operations/Materials';
import { DeliveriesPage } from './pages/operations/Deliveries';
import { InvoicesPage } from './pages/finance/Invoices';
import { BillsPage } from './pages/finance/Bills';
import { PaymentsPage } from './pages/finance/Payments';
import { ProfitPage } from './pages/finance/Profit';
import { ReportsPage } from './pages/finance/Reports';
import { UsersPage } from './pages/admin/Users';
import { AuditLogPage } from './pages/admin/AuditLog';
import { DocumentPreviewPage } from './pages/DocumentPreviewPage';
import { GemoraDashboard } from './pages/gemora/GemoraDashboard';
import { GemoraNotificationsPage } from './pages/gemora/GemoraNotifications';
import { GemoraShopsPage } from './pages/gemora/GemoraShops';
import { GemoraShopDetailPage } from './pages/gemora/GemoraShopDetail';
import { GemoraProductsPage } from './pages/gemora/GemoraProducts';
import { GemoraStockPage } from './pages/gemora/GemoraStock';
import { GemoraSamplesPage } from './pages/gemora/GemoraSamples';
import { GemoraSuppliersPage } from './pages/gemora/GemoraSuppliers';
import { GemoraOrderRequestsPage } from './pages/gemora/GemoraOrderRequests';
import { GemoraOrderRequestDetailPage } from './pages/gemora/GemoraOrderRequestDetail';
import { GemoraProductionPage } from './pages/gemora/GemoraProduction';
import { GemoraDeliveriesPage } from './pages/gemora/GemoraDeliveries';
import { GemoraPaymentsPage } from './pages/gemora/GemoraPayments';
import { GemoraChequesPage } from './pages/gemora/GemoraCheques';
import { GemoraCostsPage } from './pages/gemora/GemoraCosts';
import { GemoraReportsPage } from './pages/gemora/GemoraReports';

function ProtectedApp() {
  const { status } = useAuth();
  if (status === 'loading') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-canvas text-sm text-muted">
        <Loader2Icon className="mr-2 h-4 w-4 animate-spin" /> Restoring your session…
      </div>
    );
  }
  if (status === 'anonymous') return <Navigate to="/login" replace />;
  return (
    <BrandProvider>
      <AppShell />
    </BrandProvider>
  );
}

function BrandHome() {
  const { activeBrandCode } = useBrands();
  const { canAccessBrand } = useAuth();
  if (activeBrandCode === 'GEMORA' || !canAccessBrand('ZEVORA_CUSTOM')) {
    return <Navigate to="/gemora" replace />;
  }
  return <Dashboard />;
}

function LoginRoute() {
  const { status } = useAuth();
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Login />;
}

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route path="/doc-preview" element={<DocumentPreviewPage />} />
          <Route element={<ProtectedApp />}>
            <Route index element={<BrandHome />} />

            {/* Zevora Custom routes — strictly isolated to ZEVORA_CUSTOM */}
            <Route path="notifications" element={<RequireRole brand="ZEVORA_CUSTOM"><Notifications /></RequireRole>} />
            <Route path="customers" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'SALES', 'ACCOUNTS', 'DELIVERY', 'PRODUCTION']}><Customers /></RequireRole>} />
            <Route path="customers/:id" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'SALES', 'ACCOUNTS', 'DELIVERY', 'PRODUCTION']}><CustomerDetailPage /></RequireRole>} />
            <Route path="quotations" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'SALES', 'ACCOUNTS']}><Quotations /></RequireRole>} />
            <Route path="orders" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'SALES', 'PRODUCTION', 'STORE_KEEPER', 'ACCOUNTS', 'DELIVERY']}><Orders /></RequireRole>} />
            <Route path="orders/:id" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'SALES', 'PRODUCTION', 'STORE_KEEPER', 'ACCOUNTS', 'DELIVERY']}><OrderDetailPage /></RequireRole>} />
            <Route path="artwork" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'SALES', 'PRODUCTION']}><ArtworkPage /></RequireRole>} />
            <Route path="production" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'SALES', 'PRODUCTION']}><ProductionPage /></RequireRole>} />
            <Route path="inventory" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'STORE_KEEPER', 'SALES', 'PRODUCTION']}><InventoryPage /></RequireRole>} />
            <Route path="materials" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'STORE_KEEPER', 'ACCOUNTS', 'SALES', 'PRODUCTION']}><MaterialsPage /></RequireRole>} />
            <Route path="catalog" element={<RequireRole brand="ZEVORA_CUSTOM"><CatalogPage /></RequireRole>} />
            <Route path="delivery" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'DELIVERY', 'SALES']}><DeliveriesPage /></RequireRole>} />
            <Route path="invoices" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'ACCOUNTS']}><InvoicesPage /></RequireRole>} />
            <Route path="bills" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'ACCOUNTS']}><BillsPage /></RequireRole>} />
            <Route path="payments" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'ACCOUNTS']}><PaymentsPage /></RequireRole>} />
            <Route path="profit" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'ACCOUNTS']}><ProfitPage /></RequireRole>} />
            <Route path="reports" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN', 'SALES', 'ACCOUNTS']}><ReportsPage /></RequireRole>} />
            <Route path="users" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN']}><UsersPage /></RequireRole>} />
            <Route path="audit-log" element={<RequireRole brand="ZEVORA_CUSTOM" roles={['ADMIN']}><AuditLogPage /></RequireRole>} />

            {/* Gemora Wholesale routes — strictly isolated to GEMORA */}
            <Route path="gemora" element={<RequireRole brand="GEMORA"><GemoraDashboard /></RequireRole>} />
            <Route path="gemora/notifications" element={<RequireRole brand="GEMORA"><GemoraNotificationsPage /></RequireRole>} />
            <Route path="gemora/shops" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'SALES', 'SALESMAN', 'ACCOUNTS', 'DELIVERY', 'PRODUCTION', 'STORE_KEEPER']}><GemoraShopsPage /></RequireRole>} />
            <Route path="gemora/shops/:id" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'SALES', 'SALESMAN', 'ACCOUNTS', 'DELIVERY', 'PRODUCTION', 'STORE_KEEPER']}><GemoraShopDetailPage /></RequireRole>} />
            <Route path="gemora/products" element={<RequireRole brand="GEMORA"><GemoraProductsPage /></RequireRole>} />
            <Route path="gemora/stock" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'STORE_KEEPER', 'SALESMAN', 'SALES', 'PRODUCTION', 'PRODUCT_MANAGER', 'ACCOUNTS']}><GemoraStockPage /></RequireRole>} />
            <Route path="gemora/samples" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'PRODUCT_MANAGER', 'STORE_KEEPER', 'SALES', 'PRODUCTION', 'DELIVERY']}><GemoraSamplesPage /></RequireRole>} />
            <Route path="gemora/suppliers" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'STORE_KEEPER', 'PRODUCTION', 'ACCOUNTS']}><GemoraSuppliersPage /></RequireRole>} />
            <Route path="gemora/order-requests" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'SALES', 'SALESMAN', 'PRODUCTION', 'STORE_KEEPER', 'ACCOUNTS', 'DELIVERY']}><GemoraOrderRequestsPage /></RequireRole>} />
            <Route path="gemora/order-requests/:id" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'SALES', 'SALESMAN', 'PRODUCTION', 'STORE_KEEPER', 'ACCOUNTS', 'DELIVERY']}><GemoraOrderRequestDetailPage /></RequireRole>} />
            <Route path="gemora/production" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'PRODUCTION', 'SALES', 'DELIVERY', 'STORE_KEEPER']}><GemoraProductionPage /></RequireRole>} />
            <Route path="gemora/deliveries" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'DELIVERY', 'SALES', 'ACCOUNTS']}><GemoraDeliveriesPage /></RequireRole>} />
            <Route path="gemora/payments" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'ACCOUNTS', 'SALES']}><GemoraPaymentsPage /></RequireRole>} />
            <Route path="gemora/cheques" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'ACCOUNTS']}><GemoraChequesPage /></RequireRole>} />
            <Route path="gemora/costs" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'ACCOUNTS']}><GemoraCostsPage /></RequireRole>} />
            <Route path="gemora/reports" element={<RequireRole brand="GEMORA" roles={['ADMIN', 'ACCOUNTS']}><GemoraReportsPage /></RequireRole>} />
            <Route path="gemora/users" element={<RequireRole brand="GEMORA" roles={['ADMIN']}><UsersPage /></RequireRole>} />
            <Route path="gemora/audit-log" element={<RequireRole brand="GEMORA" roles={['ADMIN']}><AuditLogPage /></RequireRole>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
      <Toaster position="top-right" richColors closeButton />
      <UpdateNotifier />
    </AuthProvider>
  );
}
