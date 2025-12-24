import { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { getAdminNotifications, markNotificationRead, deleteNotification } from "../services/firestore";
import {
    Bell, Search, LogOut, User, Settings, ChevronDown,
    Trash2, X // Check ikonunu kaldırdık, gerek kalmadı
} from "lucide-react";

export default function Header({ toggleSidebar }) {
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();

    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isNotifOpen, setIsNotifOpen] = useState(false);

    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const profileRef = useRef(null);
    const notifRef = useRef(null);

    useEffect(() => {
        fetchNotifications();
    }, []);

    const fetchNotifications = async () => {
        const data = await getAdminNotifications();
        setNotifications(data);
        setUnreadCount(data.filter(n => !n.isRead).length);
    };

    // --- OKUNDU YAPMA (ARTIK ROW CLICK İLE ÇALIŞACAK) ---
    const handleMarkRead = async (e, id) => {
        // Eğer dropdown'ın kapanmasını istemiyorsan stopPropagation kullanabilirsin
        // Ama genelde bildirime tıklayınca detayına gidilir veya okundu olur.
        // Şimdilik sadece okundu yapıp listeyi güncelliyoruz.
        if(e) e.stopPropagation();

        await markNotificationRead(id);

        const updated = notifications.map(n => n.id === id ? { ...n, isRead: true } : n);
        setNotifications(updated);
        setUnreadCount(updated.filter(n => !n.isRead).length);
    };

    const handleDeleteNotif = async (e, id) => {
        e.stopPropagation(); // Sil'e basınca okundu yapmayı tetikleme
        await deleteNotification(id);
        const updated = notifications.filter(n => n.id !== id);
        setNotifications(updated);
        setUnreadCount(updated.filter(n => !n.isRead).length);
    };

    const handleLogout = async () => {
        try {
            await logout();
            navigate("/login");
        } catch (error) {
            console.error("Çıkış hatası:", error);
        }
    };

    useEffect(() => {
        function handleClickOutside(event) {
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
            if (notifRef.current && !notifRef.current.contains(event.target)) {
                setIsNotifOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const formatDate = (timestamp) => {
        if (!timestamp) return "Az önce";
        return new Date(timestamp.seconds * 1000).toLocaleTimeString("tr-TR", {hour: '2-digit', minute:'2-digit'});
    };

    return (
        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8 sticky top-0 z-40 shadow-sm">

            {/* SOL: Global Arama */}
            <div className="flex-1 max-w-lg relative">
                <Search className="absolute left-3 top-3 text-gray-400" size={18}/>
                <input
                    type="text"
                    placeholder="Global arama..."
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                />
            </div>

            {/* SAĞ: Bildirim ve Profil */}
            <div className="flex items-center gap-4">

                {/* --- BİLDİRİM DROPDOWN --- */}
                <div className="relative" ref={notifRef}>
                    <button
                        onClick={() => { setIsNotifOpen(!isNotifOpen); if(!isNotifOpen) fetchNotifications(); }}
                        className={`relative p-2.5 rounded-full transition ${isNotifOpen ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`}
                    >
                        <Bell size={22}/>
                        {unreadCount > 0 && (
                            <span className="absolute top-2 right-2.5 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full animate-pulse"></span>
                        )}
                    </button>

                    {isNotifOpen && (
                        <div className="absolute right-0 top-full mt-3 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden animate-fade-in-up origin-top-right z-50">
                            <div className="p-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                                <h3 className="font-bold text-slate-800 text-sm">Bildirimler</h3>
                                <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded border">{unreadCount} yeni</span>
                            </div>

                            <div className="max-h-96 overflow-y-auto custom-scrollbar">
                                {notifications.length > 0 ? (
                                    notifications.map(notif => (
                                        <div
                                            key={notif.id}
                                            // TIKLAYINCA OKUNDU YAP
                                            onClick={(e) => !notif.isRead && handleMarkRead(e, notif.id)}
                                            className={`p-4 border-b border-gray-50 hover:bg-slate-50 transition group relative cursor-pointer ${
                                                !notif.isRead ? 'bg-blue-50/40' : ''
                                            }`}
                                        >
                                            <div className="flex justify-between items-start mb-1">
                                                <div className="flex items-center gap-2">
                                                    {!notif.isRead && <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>}
                                                    <h4 className={`text-sm ${!notif.isRead ? 'font-bold text-slate-800' : 'font-medium text-gray-600'}`}>
                                                        {notif.title}
                                                    </h4>
                                                </div>
                                                <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                            {formatDate(notif.createdAt)}
                                        </span>
                                            </div>
                                            <p className="text-xs text-gray-500 line-clamp-2 pr-6">
                                                {notif.body}
                                            </p>

                                            {/* Hover Aksiyonları (Sadece SİL kalacak) */}
                                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 p-1 rounded shadow-sm">
                                                <button
                                                    onClick={(e) => handleDeleteNotif(e, notif.id)}
                                                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full"
                                                    title="Sil"
                                                >
                                                    <Trash2 size={14}/>
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-8 text-center text-gray-400 flex flex-col items-center">
                                        <Bell size={32} className="mb-2 opacity-20"/>
                                        <span className="text-xs">Hiç bildirim yok.</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* --- PROFIL DROPDOWN --- */}
                <div className="relative" ref={profileRef}>
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center gap-3 pl-4 border-l border-gray-200 focus:outline-none group"
                    >
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition">Admin</p>
                            <p className="text-[10px] text-gray-400 font-mono">{currentUser?.email}</p>
                        </div>
                        <div className="w-10 h-10 bg-gradient-to-tr from-slate-700 to-slate-900 rounded-full flex items-center justify-center text-white font-bold shadow-md ring-4 ring-slate-50 group-hover:ring-blue-50 transition cursor-pointer">
                            {currentUser?.email?.[0].toUpperCase()}
                        </div>
                        <ChevronDown size={16} className={`text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`}/>
                    </button>

                    {isProfileOpen && (
                        <div className="absolute right-0 top-full mt-3 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 animate-fade-in-up origin-top-right z-50">
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition mx-auto rounded-lg"
                            >
                                <LogOut size={18}/> Çıkış Yap
                            </button>
                        </div>
                    )}
                </div>

            </div>
        </header>
    );
}