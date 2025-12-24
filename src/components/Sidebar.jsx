import { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
    LayoutDashboard, Store, Scissors, Users, Settings,
    LogOut, Megaphone, Layers, LifeBuoy, MessageSquare, Star,
    ChevronLeft, ChevronRight, Map, FileText, Tag, CreditCard,
    DollarSign, ChevronDown, Ticket, ShieldAlert
} from "lucide-react";

export default function Sidebar({ isCollapsed, toggleSidebar }) {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // Hangi grupların açık olduğunu tutan obje
    const [openGroups, setOpenGroups] = useState({
        "YÖNETİM": true
    });

    const menuGroups = [
        {
            title: "YÖNETİM",
            items: [
                { name: "Genel Bakış", path: "/", icon: <LayoutDashboard size={20} /> },
                { name: "Canlı Harita", path: "/map", icon: <Map size={20} /> },
            ]
        },
        {
            title: "OPERASYON",
            items: [
                { name: "İşletmeler", path: "/businesses", icon: <Store size={20} /> },
                { name: "Kullanıcılar", path: "/users", icon: <Users size={20} /> },
                { name: "Randevular", path: "/appointments", icon: <Scissors size={20} /> },
                { name: "Yorumlar", path: "/reviews", icon: <Star size={20} /> },
            ]
        },
        {
            title: "İÇERİK",
            items: [
                { name: "Kategoriler", path: "/categories", icon: <Tag size={20} /> },
                { name: "Kampanyalar", path: "/announcements", icon: <Megaphone size={20} /> },
                { name: "Vitrin / Slider", path: "/banners", icon: <Layers size={20} /> },
                { name: "Kupon Yönetimi", path: "/coupons", icon: <Ticket size={18} /> },
            ]
        },
        {
            title: "FİNANS",
            items: [
                { name: "Paketler", path: "/subscriptions", icon: <CreditCard size={20} /> },
                { name: "Abonelikler", path: "/finance", icon: <DollarSign size={20} /> },
            ]
        },
        {
            title: "SİSTEM",
            items: [
                { name: "Destek", path: "/support", icon: <LifeBuoy size={20} /> },
                { name: "Log Kayıtları", path: "/logs", icon: <FileText size={20} /> },
                { name: "Ayarlar", path: "/settings", icon: <Settings size={20} /> },
                { name: "Kara Liste", path: "/blacklist", icon: <ShieldAlert size={18} /> },
            ]
        }
    ];

    // Otomatik Grup Açma
    useEffect(() => {
        if (!isCollapsed) {
            const activeGroup = menuGroups.find(group =>
                group.items.some(item => item.path === location.pathname)
            );
            if (activeGroup) {
                setOpenGroups(prev => ({
                    ...prev,
                    [activeGroup.title]: true
                }));
            }
        }
    }, [location.pathname, isCollapsed]);

    const handleGroupClick = (title) => {
        if (isCollapsed) return;
        setOpenGroups(prev => ({
            ...prev,
            [title]: !prev[title]
        }));
    };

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
            className={`h-screen bg-[#0f172a] text-slate-300 flex flex-col fixed left-0 top-0 border-r border-slate-800 transition-all duration-300 ease-in-out z-50 ${
                isCollapsed ? "w-20" : "w-64"
            }`}
        >
            {/* --- LOGO ALANI --- */}
            <div className="h-20 flex items-center justify-center border-b border-slate-800/50">
                <div className={`flex items-center gap-3 transition-all duration-300 ${isCollapsed ? "scale-90" : "scale-100"}`}>
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold shadow-lg shadow-blue-900/50">
                        S
                    </div>
                    {!isCollapsed && (
                        <span className="font-bold text-white tracking-wide text-lg">Saloon</span>
                    )}
                </div>
            </div>

            {/* --- MENÜ ALANI --- */}
            {/* Scroll gizleyen classlar eklendi */}
            <nav className="flex-1 py-4 overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">

                {menuGroups.map((group, index) => {
                    const isOpen = !!openGroups[group.title];

                    return (
                        <div key={index} className="mb-1">

                            {/* GRUP BAŞLIĞI */}
                            {!isCollapsed && (
                                <button
                                    onClick={() => handleGroupClick(group.title)}
                                    className="w-full flex items-center justify-between px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider hover:text-slate-300 transition-colors outline-none focus:outline-none"
                                >
                                    <span>{group.title}</span>
                                    <ChevronDown
                                        size={14}
                                        className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>
                            )}

                            {/* GRUP İÇERİĞİ */}
                            <div
                                className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
                                    !isCollapsed
                                        ? (isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")
                                        : "grid-rows-[1fr]"
                                }`}
                            >
                                <div className="overflow-hidden">
                                    <div className={`space-y-1 ${isCollapsed ? 'px-2' : 'px-3'}`}>
                                        {group.items.map((item) => (
                                            <NavLink
                                                key={item.path}
                                                to={item.path}
                                                title={isCollapsed ? item.name : ""}
                                                className={({ isActive }) =>
                                                    `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-200 group relative outline-none focus:outline-none ${
                                                        isActive
                                                            ? "bg-blue-600/10 text-blue-400"
                                                            : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                                                    } ${isCollapsed ? "justify-center" : ""}`
                                                }
                                            >
                                                <div className={`${!isCollapsed && "ml-1"}`}>
                                                    {item.icon}
                                                </div>

                                                {!isCollapsed && (
                                                    <span className="text-sm font-medium whitespace-nowrap">
                                                        {item.name}
                                                    </span>
                                                )}

                                                {/* Kapalıyken Hover Tooltip */}
                                                {isCollapsed && (
                                                    <div className="absolute left-full ml-4 bg-slate-800 text-white text-xs px-2 py-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl z-50 border border-slate-700">
                                                        {item.name}
                                                    </div>
                                                )}
                                            </NavLink>
                                        ))}
                                    </div>

                                    {isCollapsed && index !== menuGroups.length - 1 && (
                                        <div className="my-2 border-t border-slate-800/50 mx-4"></div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </nav>

            {/* --- ALT KISIM --- */}
            <div className="p-4 border-t border-slate-800 bg-[#0f172a]">
                <button
                    onClick={toggleSidebar}
                    className="flex items-center justify-center w-full h-8 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors outline-none focus:outline-none"
                >
                    {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
            </div>
        </div>
    );
}