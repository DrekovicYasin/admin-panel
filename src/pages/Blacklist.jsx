import { useEffect, useState } from "react";
import { getBlacklist, addToBlacklist, removeFromBlacklist, logAction, getAllUsers, getBusinessOwners } from "../services/firestore";
import { useAuth } from "../context/AuthContext";
import {
    ShieldAlert, Trash2, UserX, Search, Phone, Mail,
    AlertTriangle, Plus, Lock, History, User, Store, PenTool
} from "lucide-react";

export default function Blacklist() {
    const { currentUser } = useAuth();

    // Ana Liste State'leri
    const [list, setList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [sending, setSending] = useState(false);

    // Seçim Modu State'leri
    const [sourceMode, setSourceMode] = useState("manual"); // 'manual', 'user', 'business'
    const [dbData, setDbData] = useState([]); // Çekilen kullanıcı/işletme listesi
    const [dbSearch, setDbSearch] = useState(""); // Seçim için arama

    // Form
    const [form, setForm] = useState({
        type: "email", // email, phone
        value: "",
        reason: ""
    });

    useEffect(() => {
        fetchData();
    }, []);

    // Ana Listeyi Getir
    const fetchData = async () => {
        const data = await getBlacklist();
        setList(data);
        setFilteredList(data);
        setLoading(false);
    };

    // Kaynak Değişince Veri Çek (User/Business)
    useEffect(() => {
        async function loadSourceData() {
            if (sourceMode === "user") {
                const users = await getAllUsers();
                setDbData(users);
            } else if (sourceMode === "business") {
                const biz = await getBusinessOwners();
                setDbData(biz);
            } else {
                setDbData([]);
            }
            setDbSearch(""); // Aramayı sıfırla
        }
        loadSourceData();
    }, [sourceMode]);

    // Ana Liste Arama Filtresi
    useEffect(() => {
        const results = list.filter(item =>
            item.value.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.reason.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredList(results);
    }, [searchTerm, list]);

    // Veritabanından Kişi Seçince
    const handleSelectEntity = (entity) => {
        // Öncelik Email, yoksa Telefon
        const val = entity.email || entity.phone;
        const type = entity.email ? "email" : "phone";

        if (!val) return alert("Bu kişinin kayıtlı email veya telefonu yok.");

        setForm(prev => ({ ...prev, value: val, type: type }));
        setDbSearch(entity.fullName); // Inputa ismi yazalım ki seçildiği belli olsun
    };

    const handleBan = async (e) => {
        e.preventDefault();
        if (!form.value || !form.reason) return;

        setSending(true);
        const success = await addToBlacklist({
            type: form.type,
            value: form.value,
            reason: form.reason,
            bannedBy: currentUser.email,
            source: sourceMode // Bilgi amaçlı
        });

        if (success) {
            await logAction(currentUser.email, "BAN_USER", `"${form.value}" kara listeye alındı. Sebep: ${form.reason}`, null);
            alert("Engellendi! 🚫");
            setForm({ type: "email", value: "", reason: "" });
            setDbSearch("");
            setSourceMode("manual"); // Başa dön
            fetchData();
        } else {
            alert("Hata oluştu.");
        }
        setSending(false);
    };

    const handleUnban = async (id, value) => {
        if(!window.confirm("Bu engeli kaldırmak istediğine emin misin?")) return;

        const success = await removeFromBlacklist(id);
        if(success) {
            await logAction(currentUser.email, "UNBAN_USER", `"${value}" üzerindeki engel kaldırıldı.`, id);
            setList(prev => prev.filter(item => item.id !== id));
        }
    };

    const formatDate = (timestamp) => {
        if(!timestamp) return "-";
        return new Date(timestamp.seconds * 1000).toLocaleDateString("tr-TR");
    };

    // Seçim Listesi Filtreleme
    const filteredDbData = dbData.filter(item =>
        (item.fullName && item.fullName.toLowerCase().includes(dbSearch.toLowerCase())) ||
        (item.email && item.email.toLowerCase().includes(dbSearch.toLowerCase()))
    ).slice(0, 5); // Sadece ilk 5 sonucu göster

    if (loading) return <div className="p-10 text-center">Güvenlik kayıtları taranıyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-red-100 p-2 rounded-lg text-red-600"><ShieldAlert size={24}/></div>
                        Kara Liste & Güvenlik
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Yasaklı kullanıcı ve işletme yönetimi</p>
                </div>
            </div>

            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* SOL: YASAKLI LİSTESİ */}
                <div className="flex-1 border-r border-gray-100 bg-white flex flex-col">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                            <input
                                type="text"
                                className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 focus:ring-2 focus:ring-red-400 outline-none text-sm transition"
                                placeholder="Yasaklı ara..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="mt-2 text-xs text-gray-400 font-medium px-1 flex justify-between">
                            <span>Toplam {filteredList.length} yasaklı</span>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-3">
                        {filteredList.map(item => (
                            <div key={item.id} className="flex items-start gap-4 p-4 rounded-xl border border-red-100 bg-red-50/30 hover:shadow-md transition group">
                                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 flex-shrink-0">
                                    {item.type === 'email' ? <Mail size={20}/> : <Phone size={20}/>}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-slate-800 text-sm break-all">{item.value}</h4>
                                    <p className="text-xs text-gray-600 mt-1 flex items-start gap-1">
                                        <AlertTriangle size={12} className="mt-0.5 text-red-500"/>
                                        {item.reason}
                                    </p>
                                    <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-400">
                                        <span className="flex items-center gap-1"><Lock size={10}/> {formatDate(item.createdAt)}</span>
                                        <span>•</span>
                                        <span>By: {item.bannedBy?.split('@')[0] || 'Admin'}</span>
                                    </div>
                                </div>

                                <button
                                    onClick={() => handleUnban(item.id, item.value)}
                                    className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition opacity-0 group-hover:opacity-100"
                                    title="Engeli Kaldır"
                                >
                                    <Trash2 size={18}/>
                                </button>
                            </div>
                        ))}
                        {filteredList.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                                <UserX size={48} className="mb-2 opacity-20"/>
                                <p>Liste temiz.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* SAĞ: ENGELLEME FORMU */}
                <div className="w-96 bg-slate-50 flex flex-col border-l border-gray-100 p-6 overflow-y-auto custom-scrollbar">
                    <h2 className="font-bold text-lg text-slate-800 mb-6 flex items-center gap-2">
                        <Plus size={18} className="text-red-600"/> Yeni Engel Oluştur
                    </h2>

                    {/* --- KAYNAK SEÇİMİ (YENİ) --- */}
                    <div className="flex bg-white p-1 rounded-xl border border-gray-200 mb-6 shadow-sm">
                        <button
                            onClick={() => { setSourceMode("manual"); setForm(prev => ({...prev, value: ""})); }}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition ${sourceMode === 'manual' ? 'bg-slate-800 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            <PenTool size={14}/> Manuel
                        </button>
                        <button
                            onClick={() => { setSourceMode("user"); setForm(prev => ({...prev, value: ""})); }}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition ${sourceMode === 'user' ? 'bg-pink-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            <User size={14}/> Müşteri
                        </button>
                        <button
                            onClick={() => { setSourceMode("business"); setForm(prev => ({...prev, value: ""})); }}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition ${sourceMode === 'business' ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            <Store size={14}/> İşletme
                        </button>
                    </div>

                    <form onSubmit={handleBan} className="space-y-5">

                        {/* DİNAMİK ALAN: Manuel ise Input, Değilse Arama Kutusu */}
                        {sourceMode === 'manual' ? (
                            <>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Engel Tipi</label>
                                    <div className="flex bg-white rounded-xl border border-gray-200 p-1">
                                        <button
                                            type="button"
                                            onClick={() => setForm({...form, type: 'email'})}
                                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 ${form.type === 'email' ? 'bg-red-50 text-red-600' : 'text-gray-400'}`}
                                        >
                                            <Mail size={14}/> E-Posta
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setForm({...form, type: 'phone'})}
                                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 ${form.type === 'phone' ? 'bg-red-50 text-red-600' : 'text-gray-400'}`}
                                        >
                                            <Phone size={14}/> Telefon
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                        {form.type === 'email' ? 'E-Posta Adresi' : 'Telefon Numarası'}
                                    </label>
                                    <input
                                        type={form.type === 'email' ? 'email' : 'tel'}
                                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-red-500 outline-none text-sm font-bold text-red-600 placeholder:text-gray-300 placeholder:font-normal"
                                        placeholder={form.type === 'email' ? "ornek@mail.com" : "0555..."}
                                        value={form.value}
                                        onChange={e => setForm({...form, value: e.target.value})}
                                        required
                                    />
                                </div>
                            </>
                        ) : (
                            // --- DB SEÇİM MODU ---
                            <div className="relative">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    {sourceMode === 'user' ? 'Kullanıcı Ara' : 'İşletme Ara'}
                                </label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-3 text-gray-400" size={18}/>
                                    <input
                                        type="text"
                                        className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 focus:ring-2 focus:ring-red-500 outline-none text-sm"
                                        placeholder="İsim veya mail ile ara..."
                                        value={dbSearch}
                                        onChange={e => setDbSearch(e.target.value)}
                                    />
                                </div>

                                {/* Sonuç Listesi (Dropdown) */}
                                {dbSearch && (
                                    <div className="absolute top-full left-0 w-full bg-white border border-gray-200 rounded-xl shadow-xl mt-1 max-h-48 overflow-y-auto z-10 custom-scrollbar">
                                        {filteredDbData.map(item => (
                                            <div
                                                key={item.id}
                                                onClick={() => handleSelectEntity(item)}
                                                className="p-3 hover:bg-red-50 cursor-pointer border-b border-gray-50 last:border-0"
                                            >
                                                <p className="text-sm font-bold text-slate-800">{item.fullName}</p>
                                                <p className="text-xs text-gray-500">{item.email}</p>
                                            </div>
                                        ))}
                                        {filteredDbData.length === 0 && (
                                            <div className="p-3 text-xs text-gray-400 text-center">Sonuç bulunamadı</div>
                                        )}
                                    </div>
                                )}

                                {/* Seçili Olanın Bilgisi */}
                                {form.value && (
                                    <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg text-xs text-green-700 flex items-center gap-2">
                                        <Mail size={12}/> Seçildi: <strong>{form.value}</strong>
                                    </div>
                                )}
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Sebep</label>
                            <textarea
                                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-red-500 outline-none text-sm resize-none h-32"
                                placeholder="Örn: Küfürlü konuşma, Dolandırıcılık şüphesi..."
                                value={form.reason}
                                onChange={e => setForm({...form, reason: e.target.value})}
                                required
                            ></textarea>
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={sending}
                                className="w-full bg-red-600 text-white py-3 rounded-xl font-bold transition shadow-lg hover:shadow-red-200 hover:bg-red-700 disabled:opacity-70 flex items-center justify-center gap-2"
                            >
                                {sending ? "Engelleniyor..." : <><UserX size={18}/> Listeye Ekle</>}
                            </button>
                        </div>
                    </form>
                </div>

            </div>
        </div>
    );
}