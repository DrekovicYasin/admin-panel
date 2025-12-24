import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
// logAction fonksiyonunu import et
import {
    getBusinessOwners, updateBusinessVerification, deleteBusiness,
    getUserBusinesses, getEmployees, getStoreServices, getStoreProducts, logAction
} from "../services/firestore";
// useAuth hook'unu import et (Admin bilgisini almak için)
import { useAuth } from "../context/AuthContext";
import {
    Search, MapPin, Phone, CheckCircle, XCircle, AlertCircle, Store,
    Trash2, Mail, Users, Scissors, Package, Image as ImageIcon, Briefcase
} from "lucide-react";

export default function BusinessList() {
    const { userId } = useParams();
    // Giriş yapan admin bilgisini alıyoruz
    const { currentUser } = useAuth();

    const [businesses, setBusinesses] = useState([]);
    const [filteredList, setFilteredList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [listTab, setListTab] = useState("pending");

    const [selectedBiz, setSelectedBiz] = useState(null);
    const [selectedStore, setSelectedStore] = useState(null);
    const [detailTab, setDetailTab] = useState("overview");
    const [detailsLoading, setDetailsLoading] = useState(false);

    const [employees, setEmployees] = useState([]);
    const [services, setServices] = useState([]);
    const [products, setProducts] = useState([]);

    useEffect(() => {
        fetchBusinesses();
    }, []);

    const fetchBusinesses = async () => {
        setLoading(true);
        const data = await getBusinessOwners();
        setBusinesses(data);
        setLoading(false);
    };

    // --- HARİTADAN GELEN ID'Yİ YAKALA VE OTOMATİK SEÇ ---
    useEffect(() => {
        if (userId && businesses.length > 0) {
            const targetBiz = businesses.find(b => b.id === userId);

            if (targetBiz) {
                if (targetBiz.isVerified) {
                    setListTab("active");
                } else {
                    setListTab("pending");
                }
                handleSelectBusiness(targetBiz);
            }
        }
    }, [userId, businesses]);

    useEffect(() => {
        let list = listTab === "pending"
            ? businesses.filter(b => !b.isVerified)
            : businesses.filter(b => b.isVerified === true);

        if (searchTerm) {
            list = list.filter(b =>
                (b.fullName && b.fullName.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (b.email && b.email.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }
        setFilteredList(list);
    }, [businesses, listTab, searchTerm]);

    const handleSelectBusiness = async (biz) => {
        setSelectedBiz(biz);
        setDetailsLoading(true);
        setDetailTab("overview");
        setSelectedStore(null);

        try {
            const stores = await getUserBusinesses(biz.id);

            if (stores.length > 0) {
                const store = stores[0];
                setSelectedStore(store);

                const [empData, servData, prodData] = await Promise.all([
                    getEmployees(biz.id, store.id),
                    getStoreServices(store.id),
                    getStoreProducts(store.id)
                ]);

                setEmployees(empData);
                setServices(servData);
                setProducts(prodData);
            } else {
                setEmployees([]);
                setServices([]);
                setProducts([]);
            }
        } catch (error) {
            console.error("Detay hatası:", error);
        } finally {
            setDetailsLoading(false);
        }
    };

    // --- DURUM GÜNCELLEME (LOGLU) ---
    const handleStatusChange = async (status) => {
        if (!selectedBiz) return;
        const action = status ? "ONAYLAMAK" : "ASKIYA ALMAK";
        if (!window.confirm(`${selectedBiz.fullName} adlı işletmeyi ${action} istediğine emin misin?`)) return;

        const success = await updateBusinessVerification(selectedBiz.id, status);
        if (success) {
            const updatedList = businesses.map(b => b.id === selectedBiz.id ? { ...b, isVerified: status } : b);
            setBusinesses(updatedList);
            setSelectedBiz(prev => ({ ...prev, isVerified: status }));

            // --- LOGLAMA ---
            await logAction(
                currentUser.email,
                status ? "APPROVE_BUSINESS" : "SUSPEND_BUSINESS",
                `"${selectedBiz.fullName}" işletmesi ${status ? "onaylandı" : "askıya alındı"}.`,
                selectedBiz.id
            );

            alert("Durum güncellendi.");
        }
    };

    // --- SİLME İŞLEMİ (LOGLU) ---
    const handleDelete = async () => {
        if (!selectedBiz) return;
        if (!window.confirm("BU KAYDI TAMAMEN SİLMEK İSTEDİĞİNE EMİN MİSİN?")) return;

        const success = await deleteBusiness(selectedBiz.id);
        if (success) {
            setBusinesses(prev => prev.filter(b => b.id !== selectedBiz.id));

            // --- LOGLAMA ---
            await logAction(
                currentUser.email,
                "DELETE_BUSINESS",
                `"${selectedBiz.fullName}" işletme kaydı kalıcı olarak silindi.`,
                selectedBiz.id
            );

            setSelectedBiz(null);
            alert("Silindi.");
        }
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            {/* BAŞLIK */}
            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600"><Briefcase size={24}/></div>
                        İşletme Yönetimi
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Kuaförlerin onay ve içerik kontrol paneli</p>
                </div>
            </div>

            {/* ANA PANEL (SPLIT VIEW) */}
            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* KOLON 1: LİSTE (SOL) */}
                <div className="w-96 border-r border-gray-100 flex flex-col bg-white">

                    {/* Tab ve Arama */}
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-3">
                        <div className="flex bg-white rounded-lg p-1 shadow-sm border border-gray-200">
                            <button
                                onClick={() => { setListTab("pending"); setSelectedBiz(null); }}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-2 ${listTab === 'pending' ? 'bg-orange-100 text-orange-700' : 'text-gray-500 hover:bg-gray-50'}`}
                            >
                                <AlertCircle size={14}/> Bekleyen ({businesses.filter(b => !b.isVerified).length})
                            </button>
                            <button
                                onClick={() => { setListTab("active"); setSelectedBiz(null); }}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-2 ${listTab === 'active' ? 'bg-green-100 text-green-700' : 'text-gray-500 hover:bg-gray-50'}`}
                            >
                                <CheckCircle size={14}/> Aktif ({businesses.filter(b => b.isVerified).length})
                            </button>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                            <input
                                type="text"
                                placeholder="İşletme ara..."
                                className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 focus:ring-2 focus:ring-indigo-400 outline-none text-sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Liste */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {filteredList.map(biz => (
                            <div
                                key={biz.id}
                                onClick={() => handleSelectBusiness(biz)}
                                className={`p-4 border-b border-gray-50 cursor-pointer transition-all hover:bg-indigo-50 group flex items-center gap-3 ${
                                    selectedBiz?.id === biz.id ? 'bg-indigo-50 border-l-4 border-l-indigo-600' : 'border-l-4 border-l-transparent'
                                }`}
                            >
                                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center overflow-hidden border border-gray-200">
                                    {biz.avatarUrl ? <img src={biz.avatarUrl} className="w-full h-full object-cover"/> : <Store size={20} className="text-gray-400"/>}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className={`font-bold text-sm truncate ${selectedBiz?.id === biz.id ? 'text-indigo-800' : 'text-gray-800'}`}>
                                        {biz.fullName || "İsimsiz"}
                                    </h4>
                                    <div className="text-xs text-gray-500 truncate flex items-center gap-1">
                                        <Mail size={10}/> {biz.email}
                                    </div>
                                    <div className="flex gap-2 mt-1">
                                        {biz.phone ? <span className="text-[10px] bg-green-50 text-green-600 px-1.5 rounded border border-green-100">Tel Var</span> : <span className="text-[10px] bg-red-50 text-red-600 px-1.5 rounded border border-red-100">Tel Yok</span>}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {filteredList.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                                <Store size={48} className="mb-2 opacity-20"/>
                                <p className="text-sm">Bu filtrede işletme bulunamadı.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* KOLON 2: DETAY KOKPİTİ (SAĞ) */}
                <div className="flex-1 bg-slate-50 flex flex-col relative">
                    {selectedBiz ? (
                        <div className="flex flex-col h-full bg-white animate-fade-in">

                            {/* Header */}
                            <div className="relative h-40 bg-gradient-to-r from-slate-800 to-slate-900 overflow-hidden">
                                {selectedStore?.media?.coverUrls?.[0] && (
                                    <img src={selectedStore.media.coverUrls[0]} className="absolute inset-0 w-full h-full object-cover opacity-40" />
                                )}

                                <div className="absolute bottom-0 left-0 w-full p-6 flex items-end justify-between bg-gradient-to-t from-black/80 to-transparent">
                                    <div className="flex items-end gap-4">
                                        <div className="w-20 h-20 bg-white rounded-xl border-4 border-white shadow-lg overflow-hidden -mb-10 z-10">
                                            {selectedStore?.media?.gallery?.logoUrl ? (
                                                <img src={selectedStore.media.gallery.logoUrl} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-100"><Store size={32}/></div>
                                            )}
                                        </div>
                                        <div className="text-white mb-1">
                                            <h2 className="text-2xl font-bold leading-tight">{selectedStore?.name || selectedBiz.fullName}</h2>
                                            <p className="text-sm opacity-80 flex items-center gap-2"><MapPin size={14}/> {typeof selectedStore?.address === 'object' ? selectedStore.address.district : (selectedStore?.address || "Adres Yok")}</p>
                                        </div>
                                    </div>

                                    {/* Aksiyon Butonları */}
                                    <div className="flex gap-2 mb-1">
                                        {selectedBiz.isVerified ? (
                                            <button
                                                onClick={() => handleStatusChange(false)}
                                                className="bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-red-500 hover:border-red-500 px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2"
                                            >
                                                <XCircle size={16}/> Askıya Al
                                            </button>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={() => handleDelete()}
                                                    className="bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-red-600 hover:border-red-600 px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2"
                                                >
                                                    <Trash2 size={16}/> Reddet
                                                </button>
                                                <button
                                                    onClick={() => handleStatusChange(true)}
                                                    className="bg-green-500 text-white hover:bg-green-600 px-6 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2 shadow-lg shadow-green-900/20"
                                                >
                                                    <CheckCircle size={16}/> Onayla
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Tab Menu */}
                            <div className="mt-12 px-6 border-b border-gray-200 flex gap-6 overflow-x-auto">
                                {[
                                    { id: "overview", icon: Store, label: "Genel Bakış" },
                                    { id: "employees", icon: Users, label: `Çalışanlar (${employees.length})` },
                                    { id: "services", icon: Scissors, label: `Hizmetler (${services.length})` },
                                    { id: "products", icon: Package, label: `Ürünler (${products.length})` },
                                    { id: "gallery", icon: ImageIcon, label: "Galeri" },
                                ].map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setDetailTab(tab.id)}
                                        className={`py-4 text-sm font-medium flex items-center gap-2 relative transition-colors ${
                                            detailTab === tab.id ? 'text-indigo-600' : 'text-gray-500 hover:text-gray-800'
                                        }`}
                                    >
                                        <tab.icon size={16}/> {tab.label}
                                        {detailTab === tab.id && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 rounded-t-full"></div>}
                                    </button>
                                ))}
                            </div>

                            {/* İçerik Alanı */}
                            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-50/50">
                                {detailsLoading ? (
                                    <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-4"></div>
                                        Veriler getiriliyor...
                                    </div>
                                ) : !selectedStore ? (
                                    <div className="flex flex-col items-center justify-center h-64 text-gray-400 border-2 border-dashed border-gray-200 rounded-2xl">
                                        <Store size={48} className="mb-2 opacity-20"/>
                                        <p>Bu kullanıcının oluşturulmuş bir dükkan kaydı yok.</p>
                                    </div>
                                ) : (
                                    <>
                                        {/* 1. GENEL BAKIŞ */}
                                        {detailTab === 'overview' && (
                                            <div className="grid grid-cols-2 gap-6">
                                                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                                                    <h3 className="font-bold text-gray-800 border-b pb-2">Patron Bilgileri</h3>
                                                    <div className="flex items-center gap-3 text-sm text-gray-600">
                                                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"><Store size={16}/></div>
                                                        <div>
                                                            <p className="text-xs text-gray-400">Ad Soyad</p>
                                                            <p className="font-medium">{selectedBiz.fullName}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3 text-sm text-gray-600">
                                                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"><Mail size={16}/></div>
                                                        <div>
                                                            <p className="text-xs text-gray-400">Email</p>
                                                            <p className="font-medium">{selectedBiz.email}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3 text-sm text-gray-600">
                                                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"><Phone size={16}/></div>
                                                        <div>
                                                            <p className="text-xs text-gray-400">Telefon</p>
                                                            <p className="font-medium">{selectedBiz.phone || "-"}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                                                    <h3 className="font-bold text-gray-800 border-b pb-2">Dükkan Detayları</h3>
                                                    <p className="text-sm text-gray-600">
                                                        <span className="font-bold">ID:</span> <span className="font-mono bg-gray-100 px-1 rounded">{selectedStore.id}</span>
                                                    </p>
                                                    <p className="text-sm text-gray-600">
                                                        <span className="font-bold">Adres:</span> {typeof selectedStore.address === 'object' ? `${selectedStore.address.street}, ${selectedStore.address.district}/${selectedStore.address.city}` : selectedStore.address}
                                                    </p>
                                                    <div className="flex gap-2 mt-4">
                                                        <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-xs font-bold border border-blue-100">
                                                            {employees.length} Personel
                                                        </div>
                                                        <div className="bg-purple-50 text-purple-700 px-3 py-1 rounded-lg text-xs font-bold border border-purple-100">
                                                            {services.length} Hizmet
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* 2. ÇALIŞANLAR */}
                                        {detailTab === 'employees' && (
                                            <div className="grid grid-cols-2 gap-4">
                                                {employees.map(emp => (
                                                    <div key={emp.id} className="bg-white p-4 rounded-xl border border-gray-200 flex items-center gap-4 shadow-sm">
                                                        <div className="w-12 h-12 bg-gray-100 rounded-full overflow-hidden">
                                                            {emp.photoUrl ? <img src={emp.photoUrl} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center font-bold text-gray-400">{emp.fullName?.[0]}</div>}
                                                        </div>
                                                        <div>
                                                            <h4 className="font-bold text-gray-800">{emp.fullName}</h4>
                                                            <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded font-medium">{emp.role}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                                {employees.length === 0 && <p className="text-gray-400 col-span-2 text-center">Çalışan yok.</p>}
                                            </div>
                                        )}

                                        {/* 3. HİZMETLER */}
                                        {detailTab === 'services' && (
                                            <div className="grid grid-cols-2 gap-4">
                                                {services.map(srv => (
                                                    <div key={srv.id} className="bg-white p-4 rounded-xl border border-gray-200 hover:shadow-md transition">
                                                        <div className="flex justify-between items-start">
                                                            <h4 className="font-bold text-gray-800">{srv.name}</h4>
                                                            <span className="font-bold text-green-600">{srv.price} TL</span>
                                                        </div>
                                                        <div className="text-xs text-gray-500 mt-2 flex gap-3">
                                                            <span>{srv.duration} dk</span>
                                                            <span>• {srv.category || "Genel"}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                                {services.length === 0 && <p className="text-gray-400 col-span-2 text-center">Hizmet yok.</p>}
                                            </div>
                                        )}

                                        {/* 4. ÜRÜNLER */}
                                        {detailTab === 'products' && (
                                            <div className="grid grid-cols-3 gap-4">
                                                {products.map(prd => (
                                                    <div key={prd.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                                                        <div className="h-32 bg-gray-100 flex items-center justify-center">
                                                            {prd.imageUrl ? <img src={prd.imageUrl} className="w-full h-full object-cover"/> : <Package size={32} className="text-gray-300"/>}
                                                        </div>
                                                        <div className="p-3">
                                                            <h4 className="font-bold text-sm text-gray-800 truncate">{prd.name}</h4>
                                                            <div className="flex justify-between mt-2">
                                                                <span className="text-xs font-bold text-green-600">{prd.price} TL</span>
                                                                <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-500">Stok: {prd.stock}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                                {products.length === 0 && <p className="text-gray-400 col-span-3 text-center">Ürün yok.</p>}
                                            </div>
                                        )}

                                        {/* 5. GALERİ */}
                                        {detailTab === 'gallery' && (
                                            <div className="grid grid-cols-3 gap-4">
                                                {selectedStore.media?.coverUrls?.map((url, i) => (
                                                    <div key={i} className="aspect-square bg-gray-100 rounded-xl overflow-hidden border border-gray-200 group">
                                                        <img src={url} className="w-full h-full object-cover group-hover:scale-105 transition duration-500"/>
                                                    </div>
                                                ))}
                                                {(!selectedStore.media?.coverUrls || selectedStore.media.coverUrls.length === 0) && (
                                                    <p className="text-gray-400 col-span-3 text-center">Galeri boş.</p>
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-300 select-none">
                            <div className="w-32 h-32 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                                <Store size={64} className="text-slate-300"/>
                            </div>
                            <h3 className="text-xl font-bold text-slate-400">Bir işletme seçin</h3>
                            <p className="text-sm text-slate-400 mt-2">Detayları görmek ve yönetmek için soldaki listeden tıklayın.</p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}