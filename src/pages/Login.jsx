import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { TENANTS } from "../config/tenants";
import {
    Lock,
    Mail,
    AlertCircle,
    ShieldCheck,
    Eye,
    EyeOff
} from "lucide-react";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const { login, tenantId, setTenantId } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await login(email, password, tenantId);
            navigate("/");
        } catch (err) {
            console.error(err);
            if (err.message?.includes("access")) {
                setError("Bu panel için yetkiniz bulunmamaktadır.");
            } else if (err.code === "auth/invalid-credential") {
                setError("Email veya şifre hatalı.");
            } else {
                setError("Giriş başarısız oldu. Lütfen tekrar deneyin.");
            }
        }

        setLoading(false);
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-black flex items-center justify-center p-4">

            {/* Background glow */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.15),transparent_60%)]" />

            <div className="relative w-full max-w-md">

                {/* Card */}
                <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 overflow-hidden">

                    {/* Header */}
                    <div className="px-8 py-10 text-center bg-gradient-to-r from-blue-600 to-indigo-600">
                        <div className="w-16 h-16 bg-white rounded-xl mx-auto flex items-center justify-center mb-4 shadow-lg">
                            <ShieldCheck size={34} className="text-blue-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-white tracking-tight">
                            Saloon Admin
                        </h2>
                        <p className="text-blue-100 text-sm mt-1">
                            Yönetim Paneli Güvenli Giriş
                        </p>
                    </div>

                    {/* Body */}
                    <div className="p-8">

                        {error && (
                            <div className="mb-4 flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">


                            {/* Email */}
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">
                                    Email
                                </label>
                                <div className="relative">
                                    <Mail
                                        size={18}
                                        className="absolute left-3 top-3 text-gray-400"
                                    />
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="admin@saloon.com"
                                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition"
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">
                                    Şifre
                                </label>
                                <div className="relative">
                                    <Lock
                                        size={18}
                                        className="absolute left-3 top-3 text-gray-400"
                                    />
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 text-white font-bold tracking-wide shadow-lg hover:shadow-xl hover:from-slate-800 hover:to-slate-700 transition disabled:opacity-50"
                            >
                                {loading ? "Giriş Yapılıyor..." : "Giriş Yap"}
                            </button>
                        </form>

                        {/* Footer */}
                        <div className="mt-6 text-center text-[11px] text-gray-400">
                            Bu panele yalnızca yetkili personel erişebilir.
                        </div>
                        <div className="mt-2 text-center text-[11px]">
                            <Link to="/register" className="text-blue-600 hover:text-blue-700 font-semibold">
                                Kayıt ol
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Bottom hint */}
                <div className="mt-6 text-center text-xs text-gray-500">
                    © {new Date().getFullYear()} Saloon • Secure Admin Console
                </div>
            </div>
        </div>
    );
}
