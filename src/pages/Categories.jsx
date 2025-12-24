import { useEffect, useState, useRef } from "react";
import { getCategories, createCategory, updateCategory, deleteCategory, logAction } from "../services/firestore";
import { uploadFile } from "../services/storage";
import { useAuth } from "../context/AuthContext";
import {
    // Genel UI İkonları
    Tag, Plus, Save, Trash2, Pencil, Image as ImageIcon, UploadCloud, Loader, RefreshCw,
    // Kategori İkonları (Lucide)
    Scissors, Hand, Sparkles, Zap, Sun, Palette,
    Feather, PenTool, Eye, Activity, Heart, Dog, Droplet, UserCheck
} from "lucide-react";

export default function Categories() {
    const { currentUser } = useAuth();
    const fileInputRef = useRef(null);

    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const [form, setForm] = useState({
        name: "",
        type: "unisex",
        iconUrl: "", // Buraya artık "icon:scissors" gibi metin de gelebilir
        order: 1
    });

    // --- GENİŞLETİLMİŞ & MİNİMALİST LİSTE ---
    // iconUrl kısmına 'icon:KON_ADI' yazarak Lucide ikonlarını çağırıyoruz.
    const seedData = [
        { name: "Erkek Berberi", type: "male", order: 1, iconUrl: "icon:scissors" }, // Makas
        { name: "Kadın Kuaförü", type: "female", order: 2, iconUrl: "icon:scissors" },
        { name: "Manikür & Pedikür", type: "female", order: 3, iconUrl: "icon:hand" }, // El
        { name: "Cilt Bakımı", type: "female", order: 4, iconUrl: "icon:sparkles" }, // Işıltı
        { name: "Epilasyon & Lazer", type: "unisex", order: 5, iconUrl: "icon:zap" }, // Şimşek/Lazer
        { name: "Makyaj", type: "female", order: 6, iconUrl: "icon:palette" }, // Palet
        { name: "SPA & Masaj", type: "unisex", order: 7, iconUrl: "icon:feather" }, // Tüy/Rahatlık
        { name: "Dövme & Piercing", type: "unisex", order: 8, iconUrl: "icon:pentool" }, // Kalem/İğne
        { name: "Solaryum", type: "unisex", order: 9, iconUrl: "icon:sun" }, // Güneş
        { name: "Kaş & Kirpik", type: "female", order: 10, iconUrl: "icon:eye" }, // Göz
        { name: "Diyetisyen", type: "unisex", order: 11, iconUrl: "icon:activity" }, // Nabız/Sağlık
        { name: "Estetik", type: "unisex", order: 12, iconUrl: "icon:heart" }, // Kalp
        { name: "Pet Kuaför", type: "unisex", order: 13, iconUrl: "icon:dog" }, // Köpek
        { name: "Hamam & Sauna", type: "unisex", order: 14, iconUrl: "icon:droplet" }, // Su damlası
        { name: "Kişisel Bakım", type: "male", order: 15, iconUrl: "icon:usercheck" } // Kullanıcı onay
    ];

    // --- İKON HARİTASI (String -> Component) ---
    const iconMap = {
        scissors: Scissors,
        hand: Hand,
        sparkles: Sparkles,
        zap: Zap,
        sun: Sun,
        palette: Palette,
        feather: Feather,
        pentool: PenTool,
        eye: Eye,
        activity: Activity,
        heart: Heart,
        dog: Dog,
        droplet: Droplet,
        usercheck: UserCheck
    };

    // İkon Render Fonksiyonu (Resim mi yoksa İkon mu?)
    const renderIcon = (urlOrName) => {
        if (!urlOrName) return <Tag className="text-gray-300" />;

        // Eğer "icon:" ile başlıyorsa Lucide ikonunu getir
        if (urlOrName.startsWith("icon:")) {
            const iconName = urlOrName.split(":")[1];
            const IconComponent = iconMap[iconName] || Tag;
            return <IconComponent size={24} className="text-slate-700" />;
        }

        // Değilse resim olarak göster
        return <img src={urlOrName} className="w-full h-full object-contain" alt="icon" />;
    };

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const data = await getCategories();
        // Çift kayıtları temizle
        const uniqueData = Array.from(new Map(data.map(item => [item.name + item.type, item])).values());

        // Sıralama yap (order'a göre)
        uniqueData.sort((a, b) => (a.order || 99) - (b.order || 99));

        setCategories(uniqueData);
        setLoading(false);

        if (!editingId && uniqueData.length > 0) {
            const maxOrder = Math.max(...uniqueData.map(c => c.order || 0));
            setForm(prev => ({ ...prev, order: maxOrder + 1 }));
        }
    };

    const handleSeedData = async () => {
        if (categories.length > 0) {
            if (!window.confirm("Listede zaten kategoriler var. Yine de hazır paketi yüklemek istiyor musun? (Çift kayıt olabilir)")) return;
        }

        setSending(true);
        for (const cat of seedData) {
            // Aynısından yoksa ekle (İsim kontrolü)
            const exists = categories.find(c => c.name === cat.name && c.type === cat.type);
            if (!exists) {
                await createCategory(cat);
            }
        }
        await logAction(currentUser.email, "SEED_CATEGORIES", "Hazır kategori paketi yüklendi.", null);
        fetchData();
        setSending(false);
        alert("Kategoriler güncellendi! 🚀");
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        try {
            const url = await uploadFile(file, "categories", (p) => setUploadProgress(Math.round(p)));
            setForm(prev => ({ ...prev, iconUrl: url }));
        } catch (error) {
            alert("Yükleme hatası");
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name) return;
        setSending(true);

        const data = { ...form, order: Number(form.order) };
        let success = false;

        if (editingId) {
            success = await updateCategory(editingId, data);
            if(success) await logAction(currentUser.email, "UPDATE_CATEGORY", `"${form.name}" kategorisi güncellendi.`, editingId);
        } else {
            success = await createCategory(data);
            if(success) await logAction(currentUser.email, "CREATE_CATEGORY", `"${form.name}" kategorisi oluşturuldu.`, null);
        }

        if (success) {
            setForm({ name: "", type: "unisex", iconUrl: "", order: form.order + 1 });
            setEditingId(null);
            fetchData();
        }
        setSending(false);
    };

    const handleEdit = (cat) => {
        setEditingId(cat.id);
        setForm({ name: cat.name, type: cat.type, iconUrl: cat.iconUrl, order: cat.order });
    };

    const handleDelete = async (id) => {
        if(!window.confirm("Silmek istediğine emin misin?")) return;
        const success = await deleteCategory(id);
        if(success) {
            await logAction(currentUser.email, "DELETE_CATEGORY", "Kategori silindi.", id);
            setCategories(prev => prev.filter(c => c.id !== id));
            if(editingId === id) { setEditingId(null); setForm({ name: "", type: "unisex", iconUrl: "", order: 1 }); }
        }
    };

    const getTypeBadge = (type) => {
        if(type === 'male') return <span className="bg-blue-50 text-blue-700 text-[10px] px-2 py-0.5 rounded font-bold uppercase border border-blue-100">Erkek</span>;
        if(type === 'female') return <span className="bg-pink-50 text-pink-700 text-[10px] px-2 py-0.5 rounded font-bold uppercase border border-pink-100">Kadın</span>;
        return <span className="bg-purple-50 text-purple-700 text-[10px] px-2 py-0.5 rounded font-bold uppercase border border-purple-100">Unisex</span>;
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600"><Tag size={24}/></div>
                        Kategori Yönetimi
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Hizmet kategorilerini ve ikonlarını düzenle</p>
                </div>

                <button
                    onClick={handleSeedData}
                    className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-700 transition shadow-lg hover:shadow-xl"
                >
                    <RefreshCw size={16}/> Hazır Paket Yükle
                </button>
            </div>

            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* SOL: LİSTE */}
                <div className="flex-1 border-r border-gray-100 bg-white flex flex-col">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                        <span className="font-bold text-slate-700 text-sm uppercase">Kategoriler ({categories.length})</span>
                        <button onClick={() => { setEditingId(null); setForm({ name: "", type: "unisex", iconUrl: "", order: categories.length + 1 }) }} className="text-blue-600 hover:bg-blue-50 p-1 rounded transition">
                            <Plus size={20}/>
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                            {categories.map(cat => (
                                <div key={cat.id} className={`flex items-center gap-3 p-3 rounded-xl border transition group ${editingId === cat.id ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' : 'border-gray-200 hover:border-emerald-300 hover:shadow-sm'}`}>
                                    {/* İKON ALANI */}
                                    <div className="w-12 h-12 bg-white rounded-lg border border-gray-100 flex items-center justify-center p-2 shadow-sm">
                                        {renderIcon(cat.iconUrl)}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <h4 className="font-bold text-slate-800 text-sm">{cat.name}</h4>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-mono border border-gray-200">#{cat.order}</span>
                                            {getTypeBadge(cat.type)}
                                        </div>
                                    </div>

                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleEdit(cat)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded"><Pencil size={16}/></button>
                                        <button onClick={() => handleDelete(cat.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded"><Trash2 size={16}/></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* SAĞ: FORM */}
                <div className="w-96 bg-slate-50 flex flex-col border-l border-gray-100 p-6 overflow-y-auto custom-scrollbar">
                    <h2 className="font-bold text-lg text-slate-800 mb-6 flex items-center gap-2">
                        {editingId ? <><Pencil size={18} className="text-orange-500"/> Düzenle</> : <><Plus size={18} className="text-emerald-500"/> Yeni Ekle</>}
                    </h2>

                    <form onSubmit={handleSubmit} className="space-y-5">

                        {/* Resim Yükleme */}
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">İkon / Görsel</label>

                            {/* ÖNİZLEME */}
                            <div className="flex items-center justify-center mb-3">
                                <div className="w-20 h-20 bg-white rounded-full border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                                    {renderIcon(form.iconUrl)}
                                </div>
                            </div>

                            <div onClick={() => fileInputRef.current.click()} className={`relative w-full h-24 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition ${form.iconUrl ? 'border-emerald-300 bg-emerald-50' : 'border-gray-300 hover:border-emerald-400 hover:bg-white'}`}>
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                                {uploading ? (
                                    <div className="flex flex-col items-center text-emerald-600"><Loader size={20} className="animate-spin mb-1"/><span className="text-xs font-bold">%{uploadProgress}</span></div>
                                ) : (
                                    <div className="text-center text-gray-400"><UploadCloud size={24} className="mx-auto mb-1"/><span className="text-xs">Dosya Yükle</span></div>
                                )}
                            </div>

                            {/* Manuel İkon Girişi (Gelişmiş) */}
                            <div className="mt-2">
                                <input type="text" className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500 outline-none text-gray-500" placeholder="veya 'icon:scissors' yaz..." value={form.iconUrl} onChange={e => setForm({...form, iconUrl: e.target.value})} />
                                <p className="text-[9px] text-gray-400 mt-1 ml-1">İpucu: icon:scissors, icon:hand, icon:zap ...</p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Kategori Adı</label>
                            <input type="text" className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-bold" placeholder="Örn: Berber" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tür</label>
                                <select className="w-full bg-white border border-gray-200 rounded-xl px-3 py-3 focus:ring-2 focus:ring-emerald-500 outline-none text-sm" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                                    <option value="unisex">Unisex</option>
                                    <option value="male">Erkek</option>
                                    <option value="female">Kadın</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Sıra</label>
                                <input type="number" className="w-full bg-white border border-gray-200 rounded-xl px-3 py-3 focus:ring-2 focus:ring-emerald-500 outline-none text-sm text-center" value={form.order} onChange={e => setForm({...form, order: e.target.value})} />
                            </div>
                        </div>

                        <div className="pt-4 flex gap-2">
                            {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ name: "", type: "unisex", iconUrl: "", order: categories.length + 1 }); }} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition">İptal</button>}
                            <button type="submit" disabled={sending} className={`flex-[2] text-white py-3 rounded-xl font-bold transition shadow-lg hover:shadow-emerald-200 flex items-center justify-center gap-2 ${editingId ? "bg-orange-500 hover:bg-orange-600" : "bg-emerald-600 hover:bg-emerald-700"}`}>
                                {sending ? "Kaydediliyor..." : editingId ? <><Save size={18}/> Güncelle</> : <><Save size={18}/> Kaydet</>}
                            </button>
                        </div>
                    </form>
                </div>

            </div>
        </div>
    );
}