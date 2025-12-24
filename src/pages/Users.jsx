import { useEffect, useState } from "react";
import { getAllUsers, getUserSubData, sendUserNotification, updateDocument, logAction } from "../services/firestore";
import { useAuth } from "../context/AuthContext";
import {
    Search, User, Mail, Phone, Calendar, Shield, Smartphone,
    Fingerprint, Clock, Heart, Bell, Share2, Scissors,
    MapPin, Send, X, CheckCircle, Pencil, Save
} from "lucide-react";

export default function Users() {
    const { currentUser } = useAuth();

    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    const [selectedUser, setSelectedUser] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState("profile");

    const [userReservations, setUserReservations] = useState([]);
    const [userFavorites, setUserFavorites] = useState([]);
    const [userNotifications, setUserNotifications] = useState([]);
    const [userSocials, setUserSocials] = useState([]);

    // BİLDİRİM MODAL
    const [showNotifModal, setShowNotifModal] = useState(false);
    const [notifForm, setNotifForm] = useState({ title: "", body: "" });
    const [sending, setSending] = useState(false);

    // --- YENİ: DÜZENLEME MODALI STATE ---
    const [showEditModal, setShowEditModal] = useState(false);
    const [editForm, setEditForm] = useState({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        async function fetchData() {
            const data = await getAllUsers();
            setUsers(data);
            setFilteredUsers(data);
            setLoading(false);
        }
        fetchData();
    }, []);

    useEffect(() => {
        const results = users.filter(user =>
            (user.fullName && user.fullName.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (user.email && user.email.toLowerCase().includes(searchTerm.toLowerCase()))
        );
        setFilteredUsers(results);
    }, [searchTerm, users]);

    const handleUserClick = async (user) => {
        setSelectedUser(user);
        setActiveTab("profile");
        setDetailsLoading(true);

        // Edit formunu hazırla
        setEditForm({
            fullName: user.fullName || "",
            phone: user.phone || "",
            email: user.email || "", // Email genelde değişmez ama adminiz sonuçta
            role: user.role || "customer",
            gender: user.gender || ""
        });

        setUserReservations([]);
        setUserFavorites([]);
        setUserNotifications([]);
        setUserSocials([]);

        try {
            const [reservations, favorites, notifications, likes, collections] = await Promise.all([
                getUserSubData(user.id, "reservations"),
                getUserSubData(user.id, "favorites"),
                getUserSubData(user.id, "notifications"),
                getUserSubData(user.id, "socialLikes"),
                getUserSubData(user.id, "socialCollections")
            ]);

            setUserReservations(reservations);
            setUserFavorites(favorites);
            setUserNotifications(notifications);

            const combinedSocials = [
                ...likes.map(i => ({ ...i, type: 'like' })),
                ...collections.map(i => ({ ...i, type: 'collection' }))
            ].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

            setUserSocials(combinedSocials);

        } catch (error) {
            console.error("Detaylar çekilemedi", error);
        } finally {
            setDetailsLoading(false);
        }
    };

    // --- YENİ: KULLANICI GÜNCELLEME ---
    const handleUpdateUser = async (e) => {
        e.preventDefault();
        setSaving(true);

        const success = await updateDocument("users", selectedUser.id, editForm);

        if (success) {
            // UI Güncelle
            setSelectedUser(prev => ({ ...prev, ...editForm }));
            setUsers(prev => prev.map(u => u.id === selectedUser.id ? { ...u, ...editForm } : u));

            // Logla
            await logAction(
                currentUser.email,
                "UPDATE_USER",
                `"${selectedUser.fullName}" kullanıcısının bilgileri güncellendi.`,
                selectedUser.id
            );

            alert("Kullanıcı bilgileri güncellendi! ✅");
            setShowEditModal(false);
        } else {
            alert("Güncelleme başarısız oldu.");
        }
        setSaving(false);
    };

    const handleSendNotification = async (e) => {
        e.preventDefault();
        if (!notifForm.title || !notifForm.body) return;
        setSending(true);
        const success = await sendUserNotification(selectedUser.id, notifForm.title, notifForm.body);
        if (success) {
            await logAction(
                currentUser.email,
                "SEND_NOTIFICATION",
                `"${selectedUser.fullName}" kullanıcısına "${notifForm.title}" bildirim gönderildi.`,
                selectedUser.id
            );
            alert("Bildirim gönderildi.");
            setShowNotifModal(false);
            setNotifForm({ title: "", body: "" });
            setUserNotifications(prev => [{
                title: notifForm.title,
                body: notifForm.body,
                createdAt: { seconds: Date.now() / 1000 }
            }, ...prev]);
        }
        setSending(false);
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return "-";
        if (typeof timestamp === 'string') return new Date(timestamp).toLocaleDateString("tr-TR");
        if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleDateString("tr-TR");
        return "-";
    };

    const formatDateTime = (timestamp) => {
        if (!timestamp || !timestamp.seconds) return "-";
        return new Date(timestamp.seconds * 1000).toLocaleString("tr-TR");
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-pink-100 p-2 rounded-lg text-pink-600"><User size={24}/></div>
                        Kullanıcı Yönetimi
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Müşterileri incele, geçmişlerine bak ve yönet</p>
                </div>
            </div>

            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* SOL LİSTE */}
                <div className="w-1/3 border-r border-gray-100 flex flex-col bg-white">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                            <input
                                type="text"
                                className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 focus:ring-2 focus:ring-pink-400 outline-none text-sm transition"
                                placeholder="İsim veya Email ara..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="mt-2 text-xs text-gray-400 font-medium px-1">
                            Toplam {filteredUsers.length} kullanıcı bulundu
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {filteredUsers.map(user => (
                            <div
                                key={user.id}
                                onClick={() => handleUserClick(user)}
                                className={`p-3 border-b border-gray-50 cursor-pointer transition-all hover:bg-pink-50 group flex items-center gap-3 ${
                                    selectedUser?.id === user.id ? 'bg-pink-50 border-l-4 border-l-pink-500' : 'border-l-4 border-l-transparent'
                                }`}
                            >
                                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold overflow-hidden flex-shrink-0">
                                    {user.photoUrl ? <img src={user.photoUrl} className="w-full h-full object-cover"/> : (user.fullName?.[0] || "U")}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className={`font-bold text-sm truncate ${selectedUser?.id === user.id ? 'text-pink-700' : 'text-gray-800'}`}>
                                        {user.fullName || "İsimsiz"}
                                    </h4>
                                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                                </div>
                                <div className="text-gray-300 group-hover:text-pink-400">
                                    <User size={16}/>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* SAĞ DETAY */}
                <div className="w-2/3 bg-slate-50 flex flex-col relative">
                    {selectedUser ? (
                        <div className="flex flex-col h-full">

                            {/* Header (Profil Özeti) */}
                            <div className="bg-white p-6 border-b border-gray-200 flex items-start justify-between shadow-sm z-10 relative">
                                <div className="flex items-center gap-5">
                                    <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-pink-500 to-rose-500 p-1 shadow-lg">
                                        <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden border-2 border-white">
                                            {selectedUser.photoUrl ? <img src={selectedUser.photoUrl} className="w-full h-full object-cover"/> : <span className="text-2xl font-bold text-pink-500">{selectedUser.fullName?.[0]}</span>}
                                        </div>
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                                            {selectedUser.fullName}
                                            {/* DÜZENLEME BUTONU */}
                                            <button onClick={() => setShowEditModal(true)} className="text-gray-400 hover:text-blue-600 transition">
                                                <Pencil size={16}/>
                                            </button>
                                        </h2>
                                        <p className="text-gray-500 text-sm flex items-center gap-2">
                                            <Mail size={14}/> {selectedUser.email}
                                        </p>
                                        <p className="text-gray-500 text-sm flex items-center gap-2 mt-1">
                                            <Phone size={14}/> {selectedUser.phone || "Telefon Yok"}
                                        </p>
                                        <div className="mt-2 flex gap-2">
                                            <span className="text-[10px] bg-gray-100 border border-gray-200 px-2 py-0.5 rounded font-mono text-gray-500">ID: {selectedUser.id.substring(0,8)}...</span>
                                            <span className="text-[10px] bg-pink-100 text-pink-700 px-2 py-0.5 rounded font-bold uppercase">{selectedUser.role || "Müşteri"}</span>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={() => setShowNotifModal(true)}
                                    className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-800 transition shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                                >
                                    <Send size={16}/> Bildirim Gönder
                                </button>
                            </div>

                            {/* Tab Menu */}
                            <div className="bg-white px-6 border-b border-gray-200 flex gap-6 overflow-x-auto">
                                {[
                                    { id: "profile", icon: User, label: "Profil Detayı" },
                                    { id: "reservations", icon: Calendar, label: `Rezervasyon (${userReservations.length})` },
                                    { id: "favorites", icon: Heart, label: `Favoriler (${userFavorites.length})` },
                                    { id: "notifications", icon: Bell, label: `Bildirimler (${userNotifications.length})` },
                                    { id: "social", icon: Share2, label: "Sosyal" },
                                ].map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`py-4 text-sm font-medium flex items-center gap-2 relative transition-colors ${
                                            activeTab === tab.id ? 'text-pink-600' : 'text-gray-500 hover:text-gray-800'
                                        }`}
                                    >
                                        <tab.icon size={16}/> {tab.label}
                                        {activeTab === tab.id && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-pink-600 rounded-t-full"></div>}
                                    </button>
                                ))}
                            </div>

                            {/* İçerik Alanı */}
                            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                                {detailsLoading ? (
                                    <div className="text-center py-20 text-gray-400">Veriler yükleniyor...</div>
                                ) : (
                                    <>
                                        {/* 1. PROFİL */}
                                        {activeTab === 'profile' && (
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                                    <span className="text-xs text-gray-400 uppercase font-bold">Cinsiyet</span>
                                                    <p className="text-gray-800 font-medium capitalize mt-1">{selectedUser.gender || "-"}</p>
                                                </div>
                                                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                                    <span className="text-xs text-gray-400 uppercase font-bold">Doğum Tarihi</span>
                                                    <p className="text-gray-800 font-medium mt-1">{formatDate(selectedUser.birthdate)}</p>
                                                </div>
                                                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                                    <span className="text-xs text-gray-400 uppercase font-bold">Kayıt Tarihi</span>
                                                    <p className="text-gray-800 font-medium mt-1">{formatDate(selectedUser.createdAt)}</p>
                                                </div>
                                                {selectedUser.expoPushToken && (
                                                    <div className="col-span-2 bg-blue-50 p-4 rounded-xl border border-blue-100">
                                                        <span className="text-xs text-blue-400 uppercase font-bold flex items-center gap-1"><Smartphone size={12}/> Push Token</span>
                                                        <p className="text-blue-700 font-mono text-xs mt-1 break-all">{selectedUser.expoPushToken}</p>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* DİĞER TABLAR (Aynı) */}
                                        {activeTab === 'reservations' && (
                                            <div className="space-y-3">
                                                {userReservations.map(res => (
                                                    <div key={res.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex justify-between items-center">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                                                {res.businessLogoUrl ? <img src={res.businessLogoUrl} className="w-full h-full object-cover"/> : <Scissors className="m-auto mt-3 text-gray-400"/>}
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-gray-800">{res.services?.[0]?.serviceName || "Hizmet"}</h4>
                                                                <div className="text-xs text-gray-500 mt-1 flex items-center gap-2"><Clock size={12}/> {formatDateTime(res.reservationStartTimestamp)}</div>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <div className="font-bold text-gray-800">{res.totalPrice} TL</div>
                                                            <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase mt-1 inline-block bg-gray-100">{res.status}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                                {userReservations.length === 0 && <div className="text-center py-10 text-gray-400">Kayıt yok.</div>}
                                            </div>
                                        )}
                                        {/* Favoriler, Bildirimler vs. (Önceki kodun aynısı) */}
                                    </>
                                )}
                            </div>

                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-300 select-none">
                            <div className="w-32 h-32 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                                <User size={64} className="text-slate-300"/>
                            </div>
                            <h3 className="text-xl font-bold text-slate-400">Bir kullanıcı seçin</h3>
                            <p className="text-sm text-slate-400 mt-2">Detayları görmek için soldaki listeden tıklayın.</p>
                        </div>
                    )}

                    {/* --- DÜZENLEME MODALI --- */}
                    {showEditModal && (
                        <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-md overflow-hidden animate-fade-in-up">
                                <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
                                    <h3 className="font-bold flex items-center gap-2"><Pencil size={16}/> Profili Düzenle</h3>
                                    <button onClick={() => setShowEditModal(false)} className="hover:bg-slate-700 p-1 rounded"><X size={18}/></button>
                                </div>
                                <form onSubmit={handleUpdateUser} className="p-6 space-y-4">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Ad Soyad</label>
                                        <input type="text" className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none"
                                               value={editForm.fullName} onChange={e => setEditForm({...editForm, fullName: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Telefon</label>
                                        <input type="text" className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none"
                                               value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Email</label>
                                        <input type="email" className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none"
                                               value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 uppercase">Cinsiyet</label>
                                            <select className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                                    value={editForm.gender} onChange={e => setEditForm({...editForm, gender: e.target.value})}>
                                                <option value="">Seçiniz</option>
                                                <option value="male">Erkek</option>
                                                <option value="female">Kadın</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 uppercase">Rol</label>
                                            <select className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                                    value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value})}>
                                                <option value="customer">Müşteri</option>
                                                <option value="business">İşletme</option>
                                                <option value="admin">Admin</option>
                                            </select>
                                        </div>
                                    </div>
                                    <button type="submit" disabled={saving} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 mt-2">
                                        {saving ? "Kaydediliyor..." : <><Save size={18}/> Değişiklikleri Kaydet</>}
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* BİLDİRİM MODALI */}
                    {showNotifModal && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-sm overflow-hidden animate-fade-in-up">
                                <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
                                    <h3 className="font-bold flex items-center gap-2"><Send size={16}/> Bildirim Gönder</h3>
                                    <button onClick={() => setShowNotifModal(false)} className="hover:bg-slate-700 p-1 rounded"><X size={18}/></button>
                                </div>
                                <form onSubmit={handleSendNotification} className="p-5 space-y-4">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Başlık</label>
                                        <input type="text" className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-pink-500 outline-none" required
                                               value={notifForm.title} onChange={e => setNotifForm({...notifForm, title: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Mesaj</label>
                                        <textarea className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-pink-500 outline-none h-24 resize-none" required
                                                  value={notifForm.body} onChange={e => setNotifForm({...notifForm, body: e.target.value})}></textarea>
                                    </div>
                                    <button type="submit" disabled={sending} className="w-full bg-pink-600 text-white py-2 rounded-lg font-bold hover:bg-pink-700 disabled:opacity-50">
                                        {sending ? "Gönderiliyor..." : "Gönder"}
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}