// Poori app ke routes (URL -> page). Teen hisse:
//   1. /login, /register : GuestRoute (login ho chuka ho to andar bhej deta hai)
//   2. /...              : ProtectedRoute + AppLayout (sidebar/topbar), login ke baghair nahi khulta
//   3. *                 : 404
// Har page par `permission` hai: user ke paas na ho to "No access" dikhta hai (URL seedha likhne par bhi).
// Phase 1 ke saare pages ab bane hue hain (ComingSoon component ab kisi route mein istemal nahi hota).

import { createBrowserRouter } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import RouteError from '../components/common/RouteError.jsx';
import NotFound from '../components/common/NotFound.jsx';
import ProtectedRoute, { GuestRoute } from '../features/auth/ProtectedRoute.jsx';
import LoginPage from '../features/auth/pages/LoginPage.jsx';
import RegisterPage from '../features/auth/pages/RegisterPage.jsx';
import AssistantPage from '../features/ai/pages/AssistantPage.jsx';
import AuditLogPage from '../features/audit/pages/AuditLogPage.jsx';
import CategoriesPage from '../features/categories/pages/CategoriesPage.jsx';
import CustomersPage from '../features/customers/pages/CustomersPage.jsx';
import DashboardPage from '../features/dashboard/pages/DashboardPage.jsx';
import DocumentsPage from '../features/documents/pages/DocumentsPage.jsx';
import InventoryPage from '../features/inventory/pages/InventoryPage.jsx';
import OrganizationSettingsPage from '../features/organization/pages/OrganizationSettingsPage.jsx';
import InvoiceReviewPage from '../features/invoices/pages/InvoiceReviewPage.jsx';
import InvoicesPage from '../features/invoices/pages/InvoicesPage.jsx';
import ForecastPage from '../features/forecast/pages/ForecastPage.jsx';
import AnomaliesPage from '../features/anomalies/pages/AnomaliesPage.jsx';
import ReportsPage from '../features/reports/pages/ReportsPage.jsx';
import ProductsPage from '../features/products/pages/ProductsPage.jsx';
import NewSalePage from '../features/sales/pages/NewSalePage.jsx';
import SaleDetailPage from '../features/sales/pages/SaleDetailPage.jsx';
import NewPurchasePage from '../features/purchases/pages/NewPurchasePage.jsx';
import PurchaseDetailPage from '../features/purchases/pages/PurchaseDetailPage.jsx';
import PurchasesPage from '../features/purchases/pages/PurchasesPage.jsx';
import SalesPage from '../features/sales/pages/SalesPage.jsx';
import SuppliersPage from '../features/suppliers/pages/SuppliersPage.jsx';
import UsersPage from '../features/users/pages/UsersPage.jsx';

// Ek page ko permission check ke andar rakhne ka shortcut
const page = (permission, element) => <ProtectedRoute permission={permission}>{element}</ProtectedRoute>;

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <GuestRoute>
        <LoginPage />
      </GuestRoute>
    ),
    errorElement: <RouteError />,
  },
  {
    path: '/register',
    element: (
      <GuestRoute>
        <RegisterPage />
      </GuestRoute>
    ),
    errorElement: <RouteError />,
  },
  {
    path: '/',
    errorElement: <RouteError />, // kisi page ke crash par safed screen ki jagah ye
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: page('dashboard:read', <DashboardPage />) },
      { path: 'reports', element: page('report:read', <ReportsPage />) },
      { path: 'invoices', element: page('invoice:read', <InvoicesPage />) },
      { path: 'invoices/:id', element: page('invoice:read', <InvoiceReviewPage />) },
      { path: 'forecast', element: page('forecast:read', <ForecastPage />) },
      { path: 'alerts', element: page('anomaly:read', <AnomaliesPage />) },

      { path: 'assistant', element: page('ai:use', <AssistantPage />) },
      { path: 'documents', element: page('document:read', <DocumentsPage />) },

      { path: 'sales', element: page('sale:read', <SalesPage />) },
      { path: 'sales/new', element: page('sale:write', <NewSalePage />) },
      { path: 'sales/:id', element: page('sale:read', <SaleDetailPage />) },

      { path: 'purchases', element: page('purchase:read', <PurchasesPage />) },
      { path: 'purchases/new', element: page('purchase:write', <NewPurchasePage />) },
      { path: 'purchases/:id', element: page('purchase:read', <PurchaseDetailPage />) },

      { path: 'products', element: page('product:read', <ProductsPage />) },
      { path: 'categories', element: page('category:read', <CategoriesPage />) },
      { path: 'inventory', element: page('inventory:read', <InventoryPage />) },

      { path: 'customers', element: page('customer:read', <CustomersPage />) },
      { path: 'suppliers', element: page('supplier:read', <SuppliersPage />) },

      { path: 'users', element: page('user:read', <UsersPage />) },
      { path: 'audit', element: page('audit:read', <AuditLogPage />) },
      { path: 'organization', element: page('organization:read', <OrganizationSettingsPage />) },
    ],
  },
  { path: '*', element: <NotFound /> },
]);
