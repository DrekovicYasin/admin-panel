import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

import Layout from "./components/Layout";

// Sayfalar
import Dashboard from "./pages/Dashboard";
import BusinessList from "./pages/BusinessList";
import Login from "./pages/Login";
// import Register from "./pages/Register";
import Appointments from "./pages/Appointments";
import UsersPage from "./pages/Users";
import Settings from "./pages/Settings";
import Reviews from "./pages/Reviews";
import Announcements from "./pages/Announcements";
import Banners from "./pages/Banners";
import Support from "./pages/Support";
import LiveMap from "./pages/LiveMap";
import AuditLogs from "./pages/AuditLogs";
import Categories from "./pages/Categories";
import SubscriptionPlans from "./pages/SubscriptionPlans";
import Finance from "./pages/Finance";
import Coupons from "./pages/Coupons";
import Blacklist from "./pages/Blacklist";


const NotFound = () => <div className="h-screen flex items-center justify-center text-2xl text-slate-400 font-bold">404 - Sayfa Bulunamadı</div>;

function ProtectedRoute({ children }) {
    const { currentUser } = useAuth();

    if (!currentUser) {
        return <Navigate to="/login" />;
    }

    return children;
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    {/* Herkese açık rotalar */}
                    <Route path="/login" element={<Login />} />
                    {/* <Route path="/register" element={<Register />} /> */}

                    {/* Korumalı Rotalar (Layout içinde) */}
                    <Route path="/" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />

                    <Route path="/businesses" element={<ProtectedRoute><Layout><BusinessList /></Layout></ProtectedRoute>} />
                    <Route path="/business/:userId" element={<ProtectedRoute><Layout><BusinessList /></Layout></ProtectedRoute>} />

                    <Route path="/appointments" element={<ProtectedRoute><Layout><Appointments /></Layout></ProtectedRoute>} />

                    <Route path="/users" element={<ProtectedRoute><Layout><UsersPage /></Layout></ProtectedRoute>} />

                    <Route path="/settings" element={<ProtectedRoute><Layout><Settings /></Layout></ProtectedRoute>} />

                    <Route path="/reviews" element={<ProtectedRoute><Layout><Reviews /></Layout></ProtectedRoute>} />

                    <Route path="/announcements" element={<ProtectedRoute><Layout><Announcements /></Layout></ProtectedRoute>} />

                    <Route path="/banners" element={<ProtectedRoute><Layout><Banners /></Layout></ProtectedRoute>} />

                    <Route path="/support" element={<ProtectedRoute><Layout><Support /></Layout></ProtectedRoute>} />

                    <Route path="/map" element={<ProtectedRoute><Layout><LiveMap /></Layout></ProtectedRoute>} />

                    <Route path="/logs" element={<ProtectedRoute><Layout><AuditLogs /></Layout></ProtectedRoute>} />

                    <Route path="/categories" element={<ProtectedRoute><Layout><Categories /></Layout></ProtectedRoute>} />

                    <Route path="/subscriptions" element={<ProtectedRoute><Layout><SubscriptionPlans /></Layout></ProtectedRoute>} />

                    <Route path="/finance" element={<ProtectedRoute><Layout><Finance /></Layout></ProtectedRoute>} />

                    <Route path="/coupons" element={<ProtectedRoute><Layout><Coupons /></Layout></ProtectedRoute>} />

                    <Route path="/blacklist" element={<ProtectedRoute><Layout><Blacklist /></Layout></ProtectedRoute>} />

                    {/* Bilinmeyen Rota */}
                    <Route path="*" element={<NotFound />} />

                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;