import { useEffect, useState } from "react";
import { getSubscriptions, getTransactions, getBusinessOwners, getSubscriptionPlans, assignSubscription, logAction } from "../services/firestore";
import { useAuth } from "../context/AuthContext";
import { DollarSign, CreditCard, Calendar, UserCheck, Plus, Search, CheckCircle, Clock, AlertCircle, X } from "lucide-react";

export default function Finance() {
    const { currentUser } = useAuth();

    const [subscriptions, setSubscriptions] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("subs"); // 'subs' | 'trans'

    // Modal ve Form Data
    const [showModal, setShowModal] = useState(false);
    const [businesses, setBusinesses] = useState([]);
    const [plans, setPlans] = useState([]);

    const [form, setForm] = useState({
        businessId: "",
        planId: ""
    });
    const [sending, setSending] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const [subsData, transData] = await Promise.all([
            getSubscriptions(),
            getTransactions()
        ]);
        setSubscriptions(subsData);
        setTransactions(transData);
        setLoading(false);
    };

    // Modal açılınca listeleri çek
    const openModal = async () => {
        setShowModal(true);
        const [bizList, planList] = await Promise.all([
            getBusinessOwners(),
            getSubscriptionPlans()
        ]);
        setBusinesses(bizList);
        setPlans(planList);
    };

    const handleAssign = async (e) => {
        e.preventDefault();
        if(!form.businessId || !form.planId) return alert("Seçim yapmalısınız.");

        setSending(true);

        const selectedBiz = businesses.find(b => b.id === form.businessId);
        const selectedPlan = plans.find(p => p.id === form.planId);
        const duration = selectedPlan.duration === 'monthly' ? 30 : 365;

        const success = await assignSubscription(selectedBiz.id, selectedBiz.fullName, selectedPlan, duration);

        if(success) {
            await logAction(currentUser.email, "ASSIGN_PLAN", `"${selectedBiz.fullName}" için "${selectedPlan.name}" tanımlandı.`, null);
            alert("Paket tanımlandı! 🎉");
            setShowModal(false);
            fetchData();
        } else {
            alert("Hata oluştu.");
        }
        setSending(false);
    };

    // Helper: Toplam Gelir
    const totalRevenue = transactions.reduce((acc, curr) => acc + (curr.amount || 0), 0);

    const formatDate = (timestamp) => {
        if (!timestamp) return "-";
        if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleDateString("tr-TR");
        return new Date(timestamp).toLocaleDateString("tr-TR"); // JS Date objesi gelirse
    };

    if (loading) return <div className="p-10 text-center">Hesaplar kontrol ediliyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            {/* BAŞLIK */}
            <div className="flex justify-between items-center mb-6 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600"><DollarSign size={24}/></div>
                        Finans & Abonelik
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Gelir takibi ve paket atama</p>
                </div>

                <button
                    onClick={openModal}
                    className="bg-slate-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-slate-800 transition shadow-lg"
                >
                    <Plus size={18}/> Manuel Paket Tanımla
                </button>
            </div>

            {/* KARTLAR */}
            <div className="grid grid-cols-3 gap-6 mb-6">
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl"><DollarSign size={24}/></div>
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase">Toplam Gelir</p>
                        <h3 className="text-2xl font-bold text-slate-800">{totalRevenue} TL</h3>
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><UserCheck size={24}/></div>
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase">Aktif Aboneler</p>
                        <h3 className="text-2xl font-bold text-slate-800">{subscriptions.filter(s => s.status === 'active').length}</h3>
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-orange-100 text-orange-600 rounded-xl"><Clock size={24}/></div>
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase">Son İşlem</p>
                        <h3 className="text-sm font-bold text-slate-800">{transactions.length > 0 ? formatDate(transactions[0].date) : "-"}</h3>
                    </div>
                </div>
            </div>

            {/* LİSTE ALANI */}
            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col">

                {/* TAB */}
                <div className="flex border-b border-gray-200">
                    <button
                        onClick={() => setActiveTab("subs")}
                        className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition ${activeTab === 'subs' ? 'border-emerald-500 text-emerald-600 bg-emerald-50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}
                    >
                        Aktif Abonelikler
                    </button>
                    <button
                        onClick={() => setActiveTab("trans")}
                        className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition ${activeTab === 'trans' ? 'border-blue-500 text-blue-600 bg-blue-50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}
                    >
                        Ödeme Geçmişi (Log)
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">İşletme</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">{activeTab === 'subs' ? 'Paket' : 'Açıklama'}</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Tutar</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Tarih</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Durum</th>
                        </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                        {activeTab === 'subs' ? (
                            subscriptions.map(sub => (
                                <tr key={sub.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{sub.businessName}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{sub.planName}</td>
                                    <td className="px-6 py-4 text-sm font-bold text-emerald-600">{sub.price} TL</td>
                                    <td className="px-6 py-4 text-xs text-gray-500">
                                        Başlangıç: {formatDate(sub.startDate)} <br/>
                                        Bitiş: {formatDate(sub.endDate)}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold uppercase">Aktif</span>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            transactions.map(trs => (
                                <tr key={trs.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{trs.businessName}</td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{trs.description}</td>
                                    <td className="px-6 py-4 text-sm font-bold text-emerald-600">+{trs.amount} TL</td>
                                    <td className="px-6 py-4 text-xs text-gray-500">{formatDate(trs.date)}</td>
                                    <td className="px-6 py-4">
                                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold uppercase">Tamamlandı</span>
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                    {(activeTab === 'subs' && subscriptions.length === 0) || (activeTab === 'trans' && transactions.length === 0) ? (
                        <div className="p-10 text-center text-gray-400">Veri bulunamadı.</div>
                    ) : null}
                </div>

            </div>

            {/* MODAL */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up">
                        <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
                            <h3 className="font-bold">Paket Tanımla</h3>
                            <button onClick={() => setShowModal(false)}><X size={20}/></button>
                        </div>
                        <form onSubmit={handleAssign} className="p-6 space-y-4">
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase">İşletme Seç</label>
                                <select className="w-full border rounded-lg p-2 mt-1 outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                                        value={form.businessId} onChange={e => setForm({...form, businessId: e.target.value})}>
                                    <option value="">Seçiniz...</option>
                                    {businesses.map(b => <option key={b.id} value={b.id}>{b.fullName} ({b.email})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase">Paket Seç</label>
                                <select className="w-full border rounded-lg p-2 mt-1 outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                                        value={form.planId} onChange={e => setForm({...form, planId: e.target.value})}>
                                    <option value="">Seçiniz...</option>
                                    {plans.map(p => <option key={p.id} value={p.id}>{p.name} - {p.price} TL</option>)}
                                </select>
                            </div>
                            <button type="submit" disabled={sending} className="w-full bg-emerald-600 text-white py-2 rounded-lg font-bold hover:bg-emerald-700 disabled:opacity-50">
                                {sending ? "İşleniyor..." : "Tanımla ve Başlat"}
                            </button>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}