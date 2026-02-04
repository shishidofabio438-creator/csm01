import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Login from "./pages/Login";
import Index from "./pages/Index";
import ProjectList from "./pages/ProjectList";
import ProjectDetail from "./pages/ProjectDetail";
import DataEntry from "./pages/DataEntry";
import DataMaintenance from "./pages/DataMaintenance";
import FAQList from "./pages/FAQList";
import FAQEditor from "./pages/FAQEditor";
import OperationDashboard from "./pages/OperationDashboard";
import TimeStatistics from "./pages/TimeStatistics";
import RoleManagement from "./pages/RoleManagement";
import UserManagement from "./pages/UserManagement";
import ProductModules from "./pages/ProductModules";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
          {/* 公开路由 */}
          <Route path="/login" element={<Login />} />

          {/* 受保护的路由 */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Index />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operation-dashboard"
            element={
              <ProtectedRoute requiredRoles={['admin', 'manager']}>
                <OperationDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects"
            element={
              <ProtectedRoute>
                <ProjectList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id"
            element={
              <ProtectedRoute>
                <ProjectDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/time-statistics"
            element={
              <ProtectedRoute>
                <TimeStatistics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/data-entry"
            element={
              <ProtectedRoute>
                <DataEntry />
              </ProtectedRoute>
            }
          />
          <Route
            path="/data-maintenance"
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <DataMaintenance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/product-modules"
            element={
              <ProtectedRoute>
                <ProductModules />
              </ProtectedRoute>
            }
          />
          <Route
            path="/faq"
            element={
              <ProtectedRoute>
                <FAQList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/faq/:id"
            element={
              <ProtectedRoute>
                <FAQEditor />
              </ProtectedRoute>
            }
          />

          {/* 管理路由 */}
          <Route
            path="/admin/roles"
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <RoleManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <UserManagement />
              </ProtectedRoute>
            }
          />

          {/* 404 路由 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
