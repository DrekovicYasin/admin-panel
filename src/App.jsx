import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import BusinessList from "./pages/BusinessList";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Appointments from "./pages/Appointments";
import UsersPage from "./pages/Users";
import Settings from "./pages/Settings";
import Reviews from "./pages/Reviews";
import Announcements from "./pages/Announcements";
import Banners from "./pages/Banners";
import Support from "./pages/Support";





const NotFound = () => <h1 className="text-2xl text-red-500 p-10">Sayfa Bulunamadı</h1>;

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
                    {/* Herkese açık rota */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Korumalı Rotalar (Layout içinde) */}
                    <Route path="/" element={
                        <ProtectedRoute>
                            <Layout>
                                <Dashboard />
                            </Layout>
                        </ProtectedRoute>
                    } />

                    <Route path="/businesses" element={
                        <ProtectedRoute>
                            <Layout>
                                <BusinessList />
                            </Layout>
                        </ProtectedRoute>
                    } />

                    <Route path="/appointments" element={
                        <ProtectedRoute>
                            <Layout>
                                <Appointments />
                            </Layout>
                        </ProtectedRoute>
                    } />

                    <Route path="/users" element={
                        <ProtectedRoute>
                            <Layout>
                                <UsersPage />
                            </Layout>
                        </ProtectedRoute>
                    } />

                    <Route path="*" element={<NotFound />} />

                    <Route path="/settings" element={<ProtectedRoute><Layout><Settings /></Layout></ProtectedRoute>} />

                    <Route path="/reviews" element={<ProtectedRoute><Layout><Reviews /></Layout></ProtectedRoute>} />

                    <Route path="/announcements" element={<ProtectedRoute><Layout><Announcements /></Layout></ProtectedRoute>} />

                    <Route path="/banners" element={<ProtectedRoute><Layout><Banners /></Layout></ProtectedRoute>} />

                    <Route path="/support" element={<ProtectedRoute><Layout><Support /></Layout></ProtectedRoute>} />


                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
