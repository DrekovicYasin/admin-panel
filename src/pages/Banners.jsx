import { useEffect, useState, useRef } from "react";
import { getBanners, createBanner, deleteBanner, updateBanner, logAction } from "../services/firestore";
import { uploadFile } from "../services/storage"; // YENİ: Storage servisi
import { useAuth } from "../context/AuthContext";
import { Image as ImageIcon, Trash2, Save, Layers, Link as LinkIcon, Type, Pencil, X, Plus, UploadCloud, Loader } from "lucide-react";

export default function Banners() {
    const { currentUser } = useAuth();
    const fileInputRef = useRef(null); // Dosya inputuna erişim için

    const [banners, setBanners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [editingId, setEditingId] = useState(null);

    // Resim Yükleme State'leri
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const [form, setForm] = useState({
        imageUrl: "",
        title: "",
        subtitle: "",
        target: "",
        order: 1
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const data = await getBanners();

        // --- DÜZELTME: Çift kayıtları temizle ---
        const uniqueData = Array.from(new Map(data.map(item => [item.id, item])).values());

        setBanners(uniqueData);
        setLoading(false);

        if (!editingId && uniqueData.length > 0) {
            const maxOrder = Math.max(...uniqueData.map(b => b.order || 0));
            setForm(prev => ({ ...prev, order: maxOrder + 1 }));
        }
    };

    // --- RESİM YÜKLEME FONKSİYONU ---
    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        setUploadProgress(0);

        try {
            // storage.js'deki fonksiyonu kullanıyoruz
            const url = await uploadFile(file, "banners", (progress) => {
                setUploadProgress(Math.round(progress));
            });

            // URL gelince forma yaz
            setForm(prev => ({ ...prev, imageUrl: url }));
        } catch (error) {
            alert("Resim yüklenirken hata oluştu!");
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.imageUrl) return alert("Lütfen bir görsel yükleyin veya URL girin.");

        setSending(true);
        let success = false;

        const bannerData = {
            imageUrl: form.imageUrl,
            title: form.title,
            subtitle: form.subtitle,
            target: form.target,
            order: Number(form.order)
        };

        if (editingId) {
            success = await updateBanner(editingId, bannerData);
            if (success) {
                await logAction(currentUser.email, "UPDATE_BANNER", `"${form.title}" banner güncellendi.`, editingId);
            }
        } else {
            success = await createBanner(bannerData);
            if (success) {
                await logAction(currentUser.email, "CREATE_BANNER", `"${form.title}" banner eklendi.`, null);
            }
        }

        if (success) {
            alert(editingId ? "Güncellendi! ✅" : "Eklendi! 🎨");
            handleCancelEdit();
            fetchData();
        } else {
            alert("Hata oluştu.");
        }
        setSending(false);
    };

    const handleEditClick = (banner) => {
        setEditingId(banner.id);
        setForm({
            imageUrl: banner.imageUrl || "",
            title: banner.title || "",
            subtitle: banner.subtitle || "",
            target: banner.target || "",
            order: banner.order || 1
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setForm({
            imageUrl: "",
            title: "",
            subtitle: "",
            target: "",
            order: banners.length > 0 ? Math.max(...banners.map(b => b.order || 0)) + 1 : 1
        });
        setUploadProgress(0);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Silmek istediğine emin misin?")) return;
        const itemToDelete = banners.find(b => b.id === id);
        const success = await deleteBanner(id);
        if (success) {
            await logAction(currentUser.email, "DELETE_BANNER", `"${itemToDelete?.title}" banner silindi.`, id);
            setBanners(prev => prev.filter(b => b.id !== id));
            if (editingId === id) handleCancelEdit();
        }
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-purple-100 p-2 rounded-lg text-purple-600"><Layers size={24}/></div>
                        Vitrin Yönetimi
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Uygulama açılış slider'ını düzenle</p>
                </div>
            </div>

            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* SOL LİSTE */}
                <div className="w-80 border-r border-gray-100 flex flex-col bg-white">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                        <span className="font-bold text-slate-700 text-sm uppercase">Yayındakiler ({banners.length})</span>
                        <button onClick={handleCancelEdit} className="text-blue-600 hover:bg-blue-50 p-1 rounded transition" title="Yeni Ekle">
                            <Plus size={20}/>
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
                        {banners.map(b => (
                            <div
                                key={b.id}
                                className={`flex gap-3 p-2 rounded-xl border transition-all cursor-pointer group ${
                                    editingId === b.id
                                        ? 'border-purple-500 bg-purple-50 ring-1 ring-purple-500'
                                        : 'border-gray-100 hover:border-blue-300 hover:shadow-sm'
                                }`}
                                onClick={() => handleEditClick(b)}
                            >
                                <div className="w-16 h-12 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0 border border-gray-200">
                                    <img src={b.imageUrl} className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col justify-center">
                                    <p className="text-sm font-bold text-gray-800 truncate">{b.title || "Başlıksız"}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-mono">#{b.order}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleDelete(b.id); }}
                                    className="text-gray-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition"
                                >
                                    <Trash2 size={16}/>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ORTA EDİTÖR */}
                <div className="flex-1 flex flex-col border-r border-gray-100 bg-white">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                            {editingId ? <><Pencil size={18} className="text-orange-500"/> Düzenle</> : <><Plus size={18} className="text-purple-500"/> Yeni Ekle</>}
                        </h2>
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                        <form onSubmit={handleSubmit} className="space-y-5 max-w-lg mx-auto">

                            {/* --- RESİM YÜKLEME ALANI (YENİ) --- */}
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Görsel</label>

                                <div
                                    onClick={() => fileInputRef.current.click()}
                                    className={`relative w-full h-48 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition group ${
                                        form.imageUrl ? 'border-purple-300 bg-purple-50' : 'border-gray-300 hover:border-purple-400 hover:bg-gray-50'
                                    }`}
                                >
                                    {/* Gizli Input */}
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept="image/*"
                                    />

                                    {uploading ? (
                                        <div className="flex flex-col items-center text-purple-600">
                                            <Loader size={32} className="animate-spin mb-2"/>
                                            <span className="text-sm font-bold">Yükleniyor... %{uploadProgress}</span>
                                        </div>
                                    ) : form.imageUrl ? (
                                        <>
                                            <img src={form.imageUrl} className="w-full h-full object-cover rounded-xl" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center rounded-xl">
                                                <span className="text-white font-bold flex items-center gap-2"><Pencil size={16}/> Değiştir</span>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-center text-gray-400 group-hover:text-purple-500 transition">
                                            <UploadCloud size={48} className="mx-auto mb-2"/>
                                            <span className="text-sm font-medium">Resim seçmek için tıkla</span>
                                            <p className="text-[10px] mt-1 text-gray-300">JPG, PNG, WEBP</p>
                                        </div>
                                    )}
                                </div>

                                {/* URL Elle Girme (Yedek) */}
                                <div className="mt-2 relative">
                                    <input
                                        type="text"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-3 pr-3 py-2 text-xs text-gray-500 focus:ring-1 focus:ring-purple-500 outline-none"
                                        placeholder="Veya direkt resim linki yapıştır..."
                                        value={form.imageUrl}
                                        onChange={e => setForm({...form, imageUrl: e.target.value})}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Başlık</label>
                                    <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:bg-white outline-none text-sm font-bold"
                                           placeholder="Başlık" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Sıra</label>
                                    <input type="number" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:bg-white outline-none text-sm text-center"
                                           value={form.order} onChange={e => setForm({...form, order: e.target.value})} />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Alt Başlık</label>
                                <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:bg-white outline-none text-sm"
                                       placeholder="Kısa açıklama..." value={form.subtitle} onChange={e => setForm({...form, subtitle: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Link / Hedef</label>
                                <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:bg-white outline-none text-sm font-mono text-gray-600"
                                       placeholder="store/ID" value={form.target} onChange={e => setForm({...form, target: e.target.value})} />
                            </div>

                            <div className="pt-4 flex gap-3">
                                {editingId && (
                                    <button type="button" onClick={handleCancelEdit} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition">Vazgeç</button>
                                )}
                                <button type="submit" disabled={sending || uploading} className={`flex-[2] text-white py-3 rounded-xl font-bold transition shadow-lg shadow-purple-200 hover:shadow-purple-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${editingId ? "bg-orange-500 hover:bg-orange-600" : "bg-purple-600 hover:bg-purple-700"}`}>
                                    {sending ? "Kaydediliyor..." : editingId ? <><Save size={18}/> Güncelle</> : <><Save size={18}/> Vitrine Ekle</>}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>

                {/* SAĞ ÖNİZLEME (MOCKUP) */}
                <div className="w-[420px] bg-slate-50 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 opacity-5 pointer-events-none" style={{backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>

                    <div className="relative w-[300px] h-[600px] bg-black rounded-[2.5rem] border-[8px] border-slate-900 shadow-2xl overflow-hidden flex flex-col transform scale-90">
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-2xl z-20"></div>
                        <div className="h-8 bg-white w-full flex justify-between items-center px-5 pt-2 text-[10px] font-bold text-gray-800 z-10"><span>9:41</span><span>5G</span></div>

                        <div className="flex-1 bg-gray-50 overflow-hidden relative">
                            <div className="p-4 flex justify-between items-center"><span className="font-bold text-lg text-slate-800">Saloon</span><div className="w-8 h-8 bg-gray-200 rounded-full"></div></div>

                            <div className="px-4 mt-2">
                                <div className="relative w-full aspect-[16/9] bg-gray-200 rounded-2xl overflow-hidden shadow-md group">
                                    {form.imageUrl ? <img src={form.imageUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex flex-col items-center justify-center text-gray-300"><ImageIcon size={32}/><span className="text-[10px] mt-1">Görsel Yok</span></div>}
                                    {(form.title || form.subtitle) && <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 to-transparent p-4 text-white"><h3 className="font-bold text-lg leading-tight">{form.title}</h3><p className="text-xs opacity-90 mt-0.5">{form.subtitle}</p></div>}
                                </div>
                                <div className="flex justify-center gap-1 mt-3 mb-6"><div className="w-1.5 h-1.5 bg-purple-600 rounded-full"></div><div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div><div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div></div>
                                <div className="space-y-3 opacity-40 grayscale-[30%]"><div className="h-4 bg-gray-300 rounded w-1/3"></div><div className="flex gap-2 overflow-hidden">{[1,2,3].map(i => <div key={i} className="w-20 h-20 bg-gray-200 rounded-xl flex-shrink-0"></div>)}</div><div className="h-4 bg-gray-300 rounded w-1/2 mt-4"></div><div className="h-32 bg-white rounded-xl border border-gray-200"></div></div>
                            </div>
                        </div>
                    </div>
                    <div className="absolute bottom-4 text-center"><span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-1 rounded border shadow-sm">Live Preview</span></div>
                </div>

            </div>
        </div>
    );
}