import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Store, Scissors, Users, Settings, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { MessageSquare } from "lucide-react";
import { Megaphone } from "lucide-react";
import { Layers } from "lucide-react";
import { LifeBuoy } from "lucide-react";



export default function Sidebar() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const menuItems = [
        { name: "Dashboard", path: "/", icon: <LayoutDashboard size={20} /> },
        { name: "İşletme Yönetimi", path: "/businesses", icon: <Store size={20} /> },
        { name: "Randevu Yönetimi", path: "/appointments", icon: <Scissors size={20} /> },
        { name: "Kullanıcı Yönetimi", path: "/users", icon: <Users size={20} /> },
        { name: "Yorum Moderasyonu", path: "/reviews", icon: <MessageSquare size={20} /> },
        { name: "Sistem Ayarları", path: "/settings", icon: <Settings size={20} /> },
        { name: "Kampanya Yönetimi", path: "/announcements", icon: <Megaphone size={20} /> },
        { name: "Vitrin Yönetimi", path: "/banners", icon: <Layers size={20} /> },
        { name: "Destek Merkezi", path: "/support", icon: <LifeBuoy size={20} /> },


    ];

    // Çıkış İşlemi
    const handleLogout = async () => {
        try {
            await logout();
            navigate("/login");
        } catch (error) {
            console.error("Çıkış hatası:", error);
        }
    };

    return (
        <div className="w-64 h-screen bg-slate-900 text-white flex flex-col fixed left-0 top-0 overflow-y-auto border-r border-slate-800">
            {/* Logo Alanı */}
            <div className="p-6 border-b border-slate-800 flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-lg">
                    S
                </div>
                <span className="text-xl font-bold tracking-wide">Saloon Admin</span>
            </div>

            {/* Menü Linkleri */}
            <nav className="flex-1 p-4 space-y-2">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                                isActive
                                    ? "bg-blue-600 text-white shadow-lg shadow-blue-900/50"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            }`
                        }
                    >
                        {item.icon}
                        <span className="font-medium">{item.name}</span>
                    </NavLink>
                ))}
            </nav>

            {/* Alt Kısım - Çıkış */}
            <div className="p-4 border-t border-slate-800">
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 w-full text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                >
                    <LogOut size={20} />
                    <span className="font-medium">Çıkış Yap</span>
                </button>
                <div className="mt-4 text-xs text-center text-slate-600">
                    v1.0.0 - Saloon App
                </div>
            </div>
        </div>
    );
}