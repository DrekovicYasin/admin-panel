import { useEffect, useState, useRef } from "react";
// 1. getCoupons EKLENDİ
import { getAnnouncements, createAnnouncement, deleteAnnouncement, logAction, getCoupons } from "../services/firestore";
import { uploadFile } from "../services/storage";
import { useAuth } from "../context/AuthContext";
import { Megaphone, Trash2, Send, Image as ImageIcon, Calendar, Repeat, Tag, Plus, X, UploadCloud, Loader } from "lucide-react";

export default function Announcements() {
    const { currentUser } = useAuth();
    const fileInputRef = useRef(null);

    const [list, setList] = useState([]);
    const [coupons, setCoupons] = useState([]); // 2. Kupon State'i EKLENDİ
    const [loading, setLoading] = useState(true);

    const [form, setForm] = useState({ title: "", body: "", imageUrl: "", code: "" });
    const [sending, setSending] = useState(false);

    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    useEffect(() => {
        fetchData();
    }, []);

    // 3. Veri Çekme Fonksiyonu GÜNCELLENDİ (Kuponları da çekiyor)
    const fetchData = async () => {
        try {
            const [annData, coupData] = await Promise.all([
                getAnnouncements(),
                getCoupons()
            ]);
            setList(annData);
            // Sadece aktif kuponları filtrele
            setCoupons(coupData.filter(c => c.isActive));
        } catch (error) {
            console.error("Veri çekme hatası:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        setUploadProgress(0);

        try {
            const url = await uploadFile(file, "announcements", (progress) => {
                setUploadProgress(Math.round(progress));
            });
            setForm(prev => ({ ...prev, imageUrl: url }));
        } catch (error) {
            alert("Resim yüklenirken hata oluştu!");
        } finally {
            setUploading(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!form.title || !form.body) return;

        setSending(true);
        const success = await createAnnouncement(form.title, form.body, form.imageUrl, form.code);

        if (success) {
            await logAction(
                currentUser.email,
                "CREATE_ANNOUNCEMENT",
                `"${form.title}" başlıklı yeni duyuru yayınlandı.`,
                null
            );

            alert("Duyuru yayınlandı! 📢");
            setForm({ title: "", body: "", imageUrl: "", code: "" });
            setUploadProgress(0);
            fetchData();
        } else {
            alert("Hata oluştu.");
        }
        setSending(false);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Bu duyuruyu yayından kaldırmak istiyor musun?")) return;

        const itemToDelete = list.find(l => l.id === id);

        const success = await deleteAnnouncement(id);
        if (success) {
            setList(prev => prev.filter(item => item.id !== id));

            await logAction(
                currentUser.email,
                "DELETE_ANNOUNCEMENT",
                `"${itemToDelete?.title || 'Bilinmeyen'}" başlıklı duyuru yayından kaldırıldı.`,
                id
            );
        }
    };

    const handleRepublish = (item) => {
        setForm({
            title: item.title,
            body: item.body,
            imageUrl: item.imageUrl || "",
            code: item.code || ""
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleClear = () => {
        setForm({ title: "", body: "", imageUrl: "", code: "" });
        setUploadProgress(0);
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return "-";
        if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleDateString("tr-TR");
        return "-";
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-orange-100 p-2 rounded-lg text-orange-600"><Megaphone size={24}/></div>
                        Kampanya Yönetimi
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Tüm kullanıcılara duyuru ve fırsat gönder</p>
                </div>
            </div>

            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* KOLON 1: LİSTE */}
                <div className="w-80 border-r border-gray-100 flex flex-col bg-white">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                        <span className="font-bold text-slate-700 text-sm uppercase">Geçmiş Duyurular ({list.length})</span>
                        <button onClick={handleClear} className="text-blue-600 hover:bg-blue-50 p-1 rounded transition" title="Temizle / Yeni">
                            <Plus size={20}/>
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
                        {list.map(item => (
                            <div
                                key={item.id}
                                className="flex flex-col gap-2 p-3 rounded-xl border border-gray-100 hover:border-orange-300 hover:shadow-sm transition group bg-white"
                            >
                                <div className="flex justify-between items-start">
                                    <h3 className="font-bold text-sm text-gray-800 line-clamp-1">{item.title}</h3>
                                    <span className="text-[10px] text-gray-400">{formatDate(item.createdAt)}</span>
                                </div>

                                <p className="text-xs text-gray-500 line-clamp-2">{item.body}</p>

                                <div className="flex justify-between items-center mt-1 border-t border-gray-50 pt-2">
                                    {item.code ? (
                                        <span className="text-[10px] font-mono font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-100">
                                            {item.code}
                                        </span>
                                    ) : <span></span>}

                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => handleRepublish(item)}
                                            className="text-blue-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded transition"
                                            title="Bilgileri Kopyala"
                                        >
                                            <Repeat size={14}/>
                                        </button>
                                        <button
                                            onClick={() => handleDelete(item.id)}
                                            className="text-gray-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded transition"
                                            title="Sil"
                                        >
                                            <Trash2 size={14}/>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* KOLON 2: EDİTÖR (ORTA) */}
                <div className="flex-1 flex flex-col border-r border-gray-100 bg-white">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                            <Send size={18} className="text-blue-500"/> Yeni Oluştur
                        </h2>
                        {(form.title || form.body) && (
                            <button onClick={handleClear} className="text-xs flex items-center gap-1 text-red-500 hover:bg-red-50 px-2 py-1 rounded">
                                <X size={14}/> Temizle
                            </button>
                        )}
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                        <form onSubmit={handleCreate} className="space-y-5 max-w-lg mx-auto">

                            {/* Resim Yükleme */}
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Görsel</label>
                                <div
                                    onClick={() => fileInputRef.current.click()}
                                    className={`relative w-full h-40 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition group ${
                                        form.imageUrl ? 'border-orange-300 bg-orange-50' : 'border-gray-300 hover:border-orange-400 hover:bg-gray-50'
                                    }`}
                                >
                                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                                    {uploading ? (
                                        <div className="flex flex-col items-center text-orange-600">
                                            <Loader size={28} className="animate-spin mb-2"/>
                                            <span className="text-xs font-bold">Yükleniyor... %{uploadProgress}</span>
                                        </div>
                                    ) : form.imageUrl ? (
                                        <>
                                            <img src={form.imageUrl} className="w-full h-full object-cover rounded-xl" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center rounded-xl">
                                                <span className="text-white font-bold text-xs flex items-center gap-1"><UploadCloud size={14}/> Değiştir</span>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-center text-gray-400 group-hover:text-orange-500 transition">
                                            <UploadCloud size={32} className="mx-auto mb-2"/>
                                            <span className="text-xs font-medium">Resim seçmek için tıkla</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Başlık *</label>
                                <input
                                    type="text"
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none text-sm font-bold transition"
                                    placeholder="Kampanya Başlığı"
                                    value={form.title}
                                    onChange={e => setForm({...form, title: e.target.value})}
                                    required
                                />
                            </div>

                            {/* --- DEĞİŞEN KISIM: DROPDOWN (Kupon Seçimi) --- */}
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Kupon Bağla (Opsiyonel)</label>
                                <div className="relative group">
                                    <Tag className="absolute left-3 top-3.5 text-gray-400 group-focus-within:text-orange-500 transition" size={18} />
                                    <select
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-3 focus:ring-2 focus:ring-orange-500 outline-none text-sm appearance-none cursor-pointer"
                                        value={form.code}
                                        onChange={e => setForm({...form, code: e.target.value})}
                                    >
                                        <option value="">Kupon Yok</option>
                                        {coupons.map(c => (
                                            <option key={c.id} value={c.code}>
                                                {c.code} ({c.discountValue} {c.type === 'percentage' ? '%' : 'TL'})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <p className="text-[10px] text-gray-400 mt-1 ml-1">Sadece aktif ve süresi dolmamış kuponlar listelenir.</p>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Metin *</label>
                                <textarea
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none text-sm transition resize-none h-32"
                                    placeholder="Duyuru detayları..."
                                    value={form.body}
                                    onChange={e => setForm({...form, body: e.target.value})}
                                    required
                                ></textarea>
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={sending || uploading}
                                    className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold transition shadow-lg hover:shadow-orange-200 hover:bg-slate-800 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {sending ? "Gönderiliyor..." : <><Megaphone size={20}/> Yayınla</>}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>

                {/* KOLON 3: ÖNİZLEME (SAĞ) */}
                <div className="w-[420px] bg-slate-50 flex items-center justify-center relative overflow-hidden border-l border-gray-100">
                    <div className="absolute inset-0 opacity-5 pointer-events-none"
                         style={{backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px'}}>
                    </div>

                    <div className="relative w-[300px] h-[600px] bg-white rounded-[2.5rem] border-[8px] border-slate-900 shadow-2xl overflow-hidden flex flex-col transform scale-90">
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-2xl z-20"></div>
                        <div className="h-8 bg-gray-50 w-full flex justify-between items-center px-5 pt-2 text-[10px] font-bold text-gray-800 z-10">
                            <span>9:41</span>
                            <span>5G</span>
                        </div>

                        <div className="flex-1 bg-gray-50 overflow-hidden relative flex flex-col">
                            <div className="p-4 flex justify-between items-center bg-white shadow-sm z-10">
                                <span className="font-bold text-lg text-slate-800">Duyurular</span>
                                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                            </div>

                            <div className="flex-1 p-4 space-y-4 overflow-y-auto no-scrollbar">

                                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden transform transition-all duration-300 hover:shadow-md">
                                    {form.imageUrl ? (
                                        <div className="h-32 w-full overflow-hidden">
                                            <img src={form.imageUrl} className="w-full h-full object-cover" />
                                        </div>
                                    ) : (
                                        <div className="h-24 w-full bg-orange-50 flex items-center justify-center text-orange-200">
                                            <ImageIcon size={32}/>
                                        </div>
                                    )}

                                    <div className="p-4">
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="font-bold text-slate-800 text-sm leading-tight">
                                                {form.title || "Başlık"}
                                            </h3>
                                        </div>
                                        <p className="text-xs text-gray-500 leading-relaxed mb-3">
                                            {form.body || "Kampanya açıklama metni buraya gelecek..."}
                                        </p>

                                        <div className="flex items-center justify-between mt-2">
                                            {form.code ? (
                                                <div className="flex items-center gap-1 bg-orange-50 border border-orange-100 px-2 py-1 rounded text-[10px] font-bold text-orange-600 font-mono">
                                                    <Tag size={10}/> {form.code}
                                                </div>
                                            ) : (
                                                <span></span>
                                            )}
                                            <span className="text-[10px] text-gray-400">Şimdi</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 opacity-50 grayscale">
                                    <div className="h-3 w-1/2 bg-gray-200 rounded mb-2"></div>
                                    <div className="h-2 w-full bg-gray-100 rounded mb-1"></div>
                                    <div className="h-2 w-3/4 bg-gray-100 rounded"></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="absolute bottom-4 text-center">
                <span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-1 rounded border shadow-sm">
                    Uygulama Önizleme
                </span>
                    </div>
                </div>

            </div>
        </div>
    );
}