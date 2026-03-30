import "./App.css";
import { Route, Routes } from "react-router-dom";

import Register from "./pages/register";
import Login from "./pages/login";
import ForgotPassword from "./pages/forgot-password";
import ResetPassword from "./pages/restPassword";

import MainLayout from "./components/layouts/MainLayout";
import NotFoundComponent from "./components/ui/NotFound";
import AccessDenied from "./components/ui/AccessDenied";

import PrivateRoute from "./utils/PrivateRoute";
import RoleProtectedRoute from "./utils/RoleProtectedRoute";
import RedirectByRole from "./utils/RedirectByRole";

import { DashboardPage } from "./pages/dashboard";
import Users from "./pages/users";
import Profile from "./pages/profile";
import BanquesPage from "./pages/finance/Banques";
import CaissesPage from "./pages/finance/Caisses";
import ChequesPage from "./pages/finance/Cheques";
import InvestisseursPage from "./pages/finance/Investisseurs";
import ComptesBancairesPage from "./pages/finance/ComptesBancaires";
import DemandeursPage from "./pages/demandeurs/Demandeurs";
import BesoinsPage from "./pages/demandes/Besoins";
import SalairesPage from "./pages/finance/Salaires";
import ProductionPage from "./pages/mining";

function App() {
  return (
    <Routes>
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/password/reset/:token" element={<ResetPassword />} />

      <Route path="/" element={<RedirectByRole />} />

      <Route element={<PrivateRoute />}>
        <Route element={<MainLayout />}>
          <Route element={<RoleProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/users" element={<Users />} />
            <Route path="/finance/banques" element={<BanquesPage />} />
            <Route path="/finance/caisses" element={<CaissesPage />} />
            <Route path="/finance/cheques" element={<ChequesPage />} />
            <Route path="/finance/demandeurs" element={<DemandeursPage />} />
            <Route path="/finance/besoins" element={<BesoinsPage />} />
            <Route path="/finance/salaires" element={<SalairesPage />} />
            <Route path="/finance/investisseurs" element={<InvestisseursPage />} />
            <Route path="/finance/comptes" element={<ComptesBancairesPage />} />
            <Route path="/operations/production" element={<ProductionPage />} />
            <Route path="/operations/flux-minier" element={<ProductionPage />} />
            <Route path="/profile/:id" element={<Profile />} />
          </Route>
        </Route>
      </Route>

      <Route path="/access-denied" element={<AccessDenied />} />
      <Route path="*" element={<NotFoundComponent pageTitle={"Page"} />} />
    </Routes>
  );
}

export default App;
