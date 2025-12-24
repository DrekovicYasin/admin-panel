import { useEffect, useState } from "react";
import { getSubscriptionPlans, createSubscriptionPlan, updateSubscriptionPlan, deleteSubscriptionPlan, logAction } from "../services/firestore";
import { useAuth } from "../context/AuthContext";
import { CreditCard, Check, Plus, Trash2, Crown, Zap, Shield, Save, Pencil, X, LayoutList } from "lucide-react";

export default function SubscriptionPlans() {
    const { currentUser } = useAuth();
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);

    // Düzenleme Modu
    const [editingId, setEditingId] = useState(null);

    // Form State
    const [form, setForm] = useState({
        name: "",
        price: "",
        duration: "monthly", // monthly, yearly
        features: "" // String olarak tutuyoruz, kaydederken array yapacağız
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const data = await getSubscriptionPlans();
        setPlans(data);
        setLoading(false);
    };

    // --- DÜZENLEME MODUNU AÇ ---
    const handleEditClick = (plan) => {
        setEditingId(plan.id);
        setForm({
            name: plan.name,
            price: plan.price,
            duration: plan.duration,
            features: plan.features ? plan.features.join("\n") : ""
        });
    };

    // --- DÜZENLEME İPTAL / TEMİZLE ---
    const handleCancelEdit = () => {
        setEditingId(null);
        setForm({ name: "", price: "", duration: "monthly", features: "" });
    };

    // --- KAYDET / GÜNCELLE ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.name === "" || form.price === "") return alert("Lütfen alanları doldurun.");

        setSending(true);

        // Özellikleri satır satır ayır
        const featuresArray = form.features.split("\n").filter(line => line.trim() !== "");

        const planData = {
            name: form.name,
            price: Number(form.price),
            duration: form.duration,
            features: featuresArray
        };

        let success = false;

        if (editingId) {
            // GÜNCELLEME
            success = await updateSubscriptionPlan(editingId, planData);
            if (success) {
                await logAction(currentUser.email, "UPDATE_PLAN", `"${form.name}" paketi güncellendi.`, editingId);
            }
        } else {
            // YENİ OLUŞTURMA
            success = await createSubscriptionPlan(planData);
            if (success) {
                await logAction(currentUser.email, "CREATE_PLAN", `"${form.name}" paketi oluşturuldu.`, null);
            }
        }

        if (success) {
            alert(editingId ? "Paket güncellendi! ✅" : "Paket oluşturuldu! 💰");
            handleCancelEdit();
            fetchData();
        } else {
            alert("Hata oluştu.");
        }
        setSending(false);
    };

    const handleDelete = async (id) => {
        if(!window.confirm("Bu paketi silmek istediğine emin misin?")) return;
        const success = await deleteSubscriptionPlan(id);
        if(success) {
            await logAction(currentUser.email, "DELETE_PLAN", "Abonelik paketi silindi.", id);
            setPlans(prev => prev.filter(p => p.id !== id));
            if (editingId === id) handleCancelEdit();
        }
    };

    const getPlanIcon = (price) => {
        if (Number(price) === 0) return <Shield size={32} className="text-gray-400"/>;
        if (Number(price) < 500) return <Zap size={32} className="text-blue-500"/>;
        return <Crown size={32} className="text-yellow-500"/>;
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            {/* BAŞLIK */}
            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-green-100 p-2 rounded-lg text-green-600"><CreditCard size={24}/></div>
                        Abonelik Paketleri
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">İşletmeler için fiyatlandırma planları</p>
                </div>
            </div>

            {/* ANA PANEL (3 KOLONLU) */}
            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* KOLON 1: LİSTE (SOL) */}
                <div className="w-80 border-r border-gray-100 flex flex-col bg-white">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                        <span className="font-bold text-slate-700 text-sm uppercase">Paketler ({plans.length})</span>
                        <button onClick={handleCancelEdit} className="text-blue-600 hover:bg-blue-50 p-1 rounded transition" title="Yeni Ekle">
                            <Plus size={20}/>
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
                        {plans.map(plan => (
                            <div
                                key={plan.id}
                                onClick={() => handleEditClick(plan)}
                                className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer group ${
                                    editingId === plan.id
                                        ? 'border-green-500 bg-green-50 ring-1 ring-green-500'
                                        : 'border-gray-200 hover:border-green-300 hover:shadow-sm'
                                }`}
                            >
                                <div className="w-12 h-12 bg-white rounded-lg border border-gray-100 flex items-center justify-center shadow-sm">
                                    {getPlanIcon(plan.price)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-slate-800 text-sm">{plan.name}</h4>
                                    <div className="flex items-baseline gap-1">
                                        <span className="font-bold text-green-600 text-xs">{plan.price} TL</span>
                                        <span className="text-[10px] text-gray-400">/{plan.duration === 'monthly' ? 'ay' : 'yıl'}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleDelete(plan.id); }}
                                    className="text-gray-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition"
                                >
                                    <Trash2 size={16}/>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* KOLON 2: EDİTÖR (ORTA) */}
                <div className="flex-1 flex flex-col border-r border-gray-100 bg-white">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                            {editingId ? <><Pencil size={18} className="text-orange-500"/> Paketi Düzenle</> : <><Plus size={18} className="text-green-500"/> Yeni Paket</>}
                        </h2>
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                        <form onSubmit={handleSubmit} className="space-y-5 max-w-lg mx-auto">

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Paket Adı</label>
                                <input
                                    type="text"
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:bg-white outline-none text-sm font-bold transition"
                                    placeholder="Örn: Gold Paket"
                                    value={form.name}
                                    onChange={e => setForm({...form, name: e.target.value})}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Fiyat (TL)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:bg-white outline-none text-sm font-bold transition"
                                        placeholder="0"
                                        value={form.price}
                                        onChange={e => setForm({...form, price: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Süre</label>
                                    <select
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:bg-white outline-none text-sm transition"
                                        value={form.duration}
                                        onChange={e => setForm({...form, duration: e.target.value})}
                                    >
                                        <option value="monthly">Aylık</option>
                                        <option value="yearly">Yıllık</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Özellikler (Her satıra bir tane)</label>
                                <div className="relative">
                                    <LayoutList className="absolute left-3 top-3 text-gray-400" size={18}/>
                                    <textarea
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-3 focus:ring-2 focus:ring-green-500 focus:bg-white outline-none text-sm transition resize-none h-40"
                                        placeholder="Sınırsız Randevu&#10;SMS Bildirim&#10;Özel Rozet"
                                        value={form.features}
                                        onChange={e => setForm({...form, features: e.target.value})}
                                    ></textarea>
                                </div>
                                <p className="text-[10px] text-gray-400 mt-1 text-right">Her satır bir madde olarak görünür.</p>
                            </div>

                            <div className="pt-4 flex gap-3">
                                {editingId && (
                                    <button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition"
                                    >
                                        Vazgeç
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={sending}
                                    className={`flex-[2] text-white py-3 rounded-xl font-bold transition shadow-lg hover:shadow-green-200 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                                        editingId ? "bg-orange-500 hover:bg-orange-600" : "bg-green-600 hover:bg-green-700"
                                    }`}
                                >
                                    {sending ? "İşleniyor..." : editingId ? <><Save size={18}/> Güncelle</> : <><Save size={18}/> Paketi Oluştur</>}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>

                {/* KOLON 3: ÖNİZLEME (SAĞ) */}
                <div className="w-[420px] bg-slate-50 flex flex-col items-center justify-center border-l border-gray-100 relative overflow-hidden">
                    {/* Arka Plan Süsü */}
                    <div className="absolute inset-0 opacity-5 pointer-events-none" style={{backgroundImage: 'radial-gradient(#64748b 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>

                    <span className="absolute top-4 text-[10px] font-mono text-slate-400 bg-white px-2 py-1 rounded border shadow-sm z-10">Canlı Önizleme</span>

                    {/* PREVIEW KART */}
                    <div className="w-80 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden transform transition-all duration-300 hover:scale-105">
                        <div className="p-8 text-center border-b border-gray-50 bg-gradient-to-b from-white to-slate-50">
                            <div className="mb-4 flex justify-center scale-125">
                                {getPlanIcon(form.price)}
                            </div>
                            <h3 className="text-2xl font-bold text-slate-800">{form.name || "Paket Adı"}</h3>
                            <div className="mt-4 flex items-baseline justify-center gap-1">
                                <span className="text-5xl font-extrabold text-slate-900">{form.price || "0"}</span>
                                <span className="text-xl font-medium text-slate-500">TL</span>
                            </div>
                            <p className="text-sm text-gray-400 mt-1">/{form.duration === 'monthly' ? 'aylık' : 'yıllık'} faturalandırılır</p>
                        </div>

                        <div className="p-8 bg-white">
                            <ul className="space-y-3">
                                {form.features ? form.features.split("\n").filter(l=>l).map((feature, i) => (
                                    <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                                        <div className="mt-0.5 min-w-[18px] bg-green-100 text-green-600 rounded-full p-0.5">
                                            <Check size={12}/>
                                        </div>
                                        {feature}
                                    </li>
                                )) : (
                                    <li className="text-center text-gray-400 text-sm italic">Özellikler buraya gelecek...</li>
                                )}
                            </ul>

                            <div className="mt-8">
                                <button className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold shadow-lg hover:bg-slate-800 transition">
                                    Hemen Başla
                                </button>
                            </div>
                        </div>
                    </div>

                </div>

            </div>
        </div>
    );
}