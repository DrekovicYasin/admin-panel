import { useEffect, useState } from "react";
import { getCoupons, createCoupon, deleteCoupon, toggleCouponStatus, logAction } from "../services/firestore";
import { useAuth } from "../context/AuthContext";
import { Ticket, Trash2, Plus, Calendar, Hash, Users, ToggleLeft, ToggleRight, Save, Percent, DollarSign } from "lucide-react";

export default function Coupons() {
    const { currentUser } = useAuth();
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);

    // Form
    const [form, setForm] = useState({
        code: "",
        discountValue: "",
        type: "percentage", // 'percentage' (%) veya 'fixed' (TL)
        usageLimit: "",
        expireDate: ""
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const data = await getCoupons();
        setCoupons(data);
        setLoading(false);
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!form.code || !form.discountValue || !form.usageLimit) return alert("Alanları doldurun.");

        setSending(true);
        const success = await createCoupon({
            code: form.code.toUpperCase(), // Kodlar hep büyük harf
            discountValue: Number(form.discountValue),
            type: form.type,
            usageLimit: Number(form.usageLimit),
            expireDate: form.expireDate ? new Date(form.expireDate).toISOString() : null
        });

        if (success) {
            await logAction(currentUser.email, "CREATE_COUPON", `"${form.code.toUpperCase()}" kuponu oluşturuldu.`, null);
            alert("Kupon oluşturuldu! 🎫");
            setForm({ code: "", discountValue: "", type: "percentage", usageLimit: "", expireDate: "" });
            fetchData();
        } else {
            alert("Hata oluştu.");
        }
        setSending(false);
    };

    const handleDelete = async (id) => {
        if(!window.confirm("Silmek istediğine emin misin?")) return;
        const success = await deleteCoupon(id);
        if(success) setCoupons(prev => prev.filter(c => c.id !== id));
    };

    const handleToggle = async (c) => {
        const success = await toggleCouponStatus(c.id, c.isActive);
        if(success) {
            setCoupons(prev => prev.map(item => item.id === c.id ? {...item, isActive: !item.isActive} : item));
        }
    };

    const formatDate = (isoString) => {
        if(!isoString) return "Süresiz";
        return new Date(isoString).toLocaleDateString("tr-TR");
    };

    if (loading) return <div className="p-10 text-center">Kuponlar yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-pink-100 p-2 rounded-lg text-pink-600"><Ticket size={24}/></div>
                        Kupon Yönetimi
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">İndirim kodları ve promosyon süreçleri</p>
                </div>
            </div>

            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* SOL: KUPON LİSTESİ */}
                <div className="flex-1 border-r border-gray-100 bg-white flex flex-col">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                        <span className="font-bold text-slate-700 text-sm uppercase">Aktif Kampanyalar ({coupons.length})</span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-3">
                        {coupons.map(coupon => (
                            <div key={coupon.id} className={`flex items-center justify-between p-4 rounded-xl border transition ${coupon.isActive ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50 opacity-60'}`}>
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center font-bold text-lg ${coupon.isActive ? 'bg-pink-50 text-pink-600' : 'bg-gray-200 text-gray-400'}`}>
                                        {coupon.type === 'percentage' ? '%' : '₺'}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-800 text-lg tracking-wide">{coupon.code}</h3>
                                        <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                                            <span className="flex items-center gap-1"><Hash size={12}/> {coupon.discountValue} {coupon.type === 'percentage' ? 'İndirim' : 'TL'}</span>
                                            <span className="flex items-center gap-1"><Users size={12}/> {coupon.usageCount} / {coupon.usageLimit}</span>
                                            <span className="flex items-center gap-1"><Calendar size={12}/> {formatDate(coupon.expireDate)}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button onClick={() => handleToggle(coupon)} className={`transition ${coupon.isActive ? 'text-green-500' : 'text-gray-400'}`}>
                                        {coupon.isActive ? <ToggleRight size={28}/> : <ToggleLeft size={28}/>}
                                    </button>
                                    <button onClick={() => handleDelete(coupon.id)} className="p-2 text-gray-300 hover:text-red-500 transition">
                                        <Trash2 size={18}/>
                                    </button>
                                </div>
                            </div>
                        ))}
                        {coupons.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                                <Ticket size={48} className="mb-2 opacity-20"/>
                                <p>Henüz kupon oluşturulmamış.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* SAĞ: YENİ KUPON FORMU */}
                <div className="w-96 bg-slate-50 flex flex-col border-l border-gray-100 p-6 overflow-y-auto custom-scrollbar">
                    <h2 className="font-bold text-lg text-slate-800 mb-6 flex items-center gap-2">
                        <Plus size={18} className="text-pink-500"/> Yeni Kupon
                    </h2>

                    <form onSubmit={handleCreate} className="space-y-5">

                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Kupon Kodu</label>
                            <input
                                type="text"
                                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-pink-500 outline-none text-lg font-mono font-bold text-pink-600 uppercase placeholder:text-gray-300"
                                placeholder="YAZ2025"
                                value={form.code}
                                onChange={e => setForm({...form, code: e.target.value.toUpperCase()})}
                                maxLength={15}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Değer</label>
                                <input
                                    type="number"
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-3 focus:ring-2 focus:ring-pink-500 outline-none text-sm font-bold"
                                    placeholder="20"
                                    value={form.discountValue}
                                    onChange={e => setForm({...form, discountValue: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tip</label>
                                <div className="flex bg-white rounded-xl border border-gray-200 p-1">
                                    <button
                                        type="button"
                                        onClick={() => setForm({...form, type: 'percentage'})}
                                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex justify-center ${form.type === 'percentage' ? 'bg-pink-100 text-pink-600' : 'text-gray-400'}`}
                                    >
                                        <Percent size={14}/>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setForm({...form, type: 'fixed'})}
                                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex justify-center ${form.type === 'fixed' ? 'bg-pink-100 text-pink-600' : 'text-gray-400'}`}
                                    >
                                        <DollarSign size={14}/>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Kullanım Limiti</label>
                            <input
                                type="number"
                                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-pink-500 outline-none text-sm"
                                placeholder="Örn: 100 kişi"
                                value={form.usageLimit}
                                onChange={e => setForm({...form, usageLimit: e.target.value})}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Son Kullanma Tarihi</label>
                            <input
                                type="date"
                                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-pink-500 outline-none text-sm text-gray-600"
                                value={form.expireDate}
                                onChange={e => setForm({...form, expireDate: e.target.value})}
                            />
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={sending}
                                className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold transition shadow-lg hover:shadow-pink-200 hover:bg-slate-800 disabled:opacity-70 flex items-center justify-center gap-2"
                            >
                                {sending ? "Oluşturuluyor..." : <><Save size={18}/> Kuponu Oluştur</>}
                            </button>
                        </div>

                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-xs text-blue-700 leading-relaxed">
                            <span className="font-bold block mb-1">💡 Bilgi:</span>
                            Oluşturduğunuz kuponlar, mobil uygulamada ödeme ekranında kullanılabilir. Süresi dolan veya limiti biten kuponlar otomatik geçersiz olur.
                        </div>

                    </form>
                </div>

            </div>
        </div>
    );
}