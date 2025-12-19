import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
    LayoutDashboard, Store, Scissors, Users, Settings,
    LogOut, Megaphone, Layers, LifeBuoy, MessageSquare, Star,
    ChevronLeft, ChevronRight
} from "lucide-react";

// Props olarak isCollapsed ve toggleSidebar alıyoruz
export default function Sidebar({ isCollapsed, toggleSidebar }) {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const menuItems = [
        { name: "Genel Bakış", path: "/", icon: <LayoutDashboard size={22} /> },
        { name: "İşletmeler", path: "/businesses", icon: <Store size={22} /> },
        { name: "Randevular", path: "/appointments", icon: <Scissors size={22} /> },
        { name: "Kullanıcılar", path: "/users", icon: <Users size={22} /> },
        { name: "Yorumlar", path: "/reviews", icon: <Star size={22} /> },
        { name: "Kampanyalar", path: "/announcements", icon: <Megaphone size={22} /> },
        { name: "Vitrin / Slider", path: "/banners", icon: <Layers size={22} /> },
        { name: "Destek", path: "/support", icon: <LifeBuoy size={22} /> },
        { name: "Ayarlar", path: "/settings", icon: <Settings size={22} /> },
    ];

    const handleLogout = async () => {
        try {
            await logout();
            navigate("/login");
        } catch (error) {
            console.error("Çıkış hatası:", error);
        }
    };

    return (
        <div
            className={`h-screen bg-slate-900 text-white flex flex-col fixed left-0 top-0 border-r border-slate-800 transition-all duration-300 ease-in-out z-50 ${
                isCollapsed ? "w-20" : "w-64"
            }`}
        >
            {/* --- LOGO ALANI --- */}
            <div className={`h-20 flex items-center border-b border-slate-800 transition-all duration-300 ${
                isCollapsed ? "justify-center px-0" : "px-6 gap-3"
            }`}>
                <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-blue-900/50 flex-shrink-0">
                    S
                </div>
                {/* İsim sadece açıksa görünsün */}
                <div className={`overflow-hidden transition-all duration-300 ${isCollapsed ? "w-0 opacity-0" : "w-auto opacity-100"}`}>
                    <span className="text-lg font-bold tracking-wide block whitespace-nowrap">Saloon</span>
                    <span className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">Admin</span>
                </div>
            </div>

            {/* --- MENÜ LİNKLERİ --- */}
            <nav className="flex-1 py-6 space-y-1 overflow-y-auto custom-scrollbar overflow-x-hidden">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        title={isCollapsed ? item.name : ""} // Kapalıyken üzerine gelince ipucu çıksın
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 mx-2 rounded-xl transition-all duration-200 group relative ${
                                isActive
                                    ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            } ${isCollapsed ? "justify-center px-0" : ""}`
                        }
                    >
                        <div className="relative z-10 flex items-center justify-center">
                            {item.icon}
                        </div>

                        {/* Yazı Alanı (Animasyonlu) */}
                        <span className={`font-medium whitespace-nowrap transition-all duration-300 ${
                            isCollapsed ? "w-0 opacity-0 overflow-hidden" : "w-auto opacity-100 ml-1"
                        }`}>
                            {item.name}
                        </span>

                        {/* Kapalıyken Yanda Çıkan Tooltip (Opsiyonel Güzellik) */}
                        {isCollapsed && (
                            <div className="absolute left-full ml-4 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl z-50">
                                {item.name}
                            </div>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* --- ALT KISIM (ÇIKIŞ & TOGGLE) --- */}
            <div className="p-4 border-t border-slate-800 bg-slate-900/50">

                {/* Çıkış Butonu */}
                <button
                    onClick={handleLogout}
                    className={`flex items-center gap-3 w-full text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors py-3 ${
                        isCollapsed ? "justify-center px-0" : "px-4"
                    }`}
                    title="Çıkış Yap"
                >
                    <LogOut size={22} />
                    <span className={`font-medium whitespace-nowrap transition-all duration-300 ${
                        isCollapsed ? "w-0 opacity-0 overflow-hidden" : "w-auto opacity-100"
                    }`}>
                        Çıkış Yap
                    </span>
                </button>

                {/* Aç/Kapa Butonu (En Altta) */}
                <button
                    onClick={toggleSidebar}
                    className="mt-4 flex items-center justify-center w-full h-8 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors"
                >
                    {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>

            </div>
        </div>
    );
}