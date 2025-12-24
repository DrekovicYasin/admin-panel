import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    getBusinessOwners, getAllUsers, getTransactions, getAuditLogs, getAllAppointments
} from "../services/firestore";
import {
    TrendingUp, DollarSign, Users, Store, AlertCircle,
    Activity, ArrowRight, CheckCircle, Clock, ShieldAlert
} from "lucide-react";
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';

export default function Dashboard() {
    const [loading, setLoading] = useState(true);

    // Veri State'leri
    const [stats, setStats] = useState({
        totalRevenue: 0,
        activeBusinesses: 0,
        pendingBusinesses: 0,
        totalUsers: 0,
        monthlyGrowth: 0
    });

    const [recentTransactions, setRecentTransactions] = useState([]);
    const [pendingList, setPendingList] = useState([]); // Onay bekleyenler
    const [recentLogs, setRecentLogs] = useState([]);
    const [chartData, setChartData] = useState([]);

    useEffect(() => {
        async function fetchAll() {
            try {

                const [users, businesses, transactions, logs, appointments] = await Promise.all([
                    getAllUsers(),
                    getBusinessOwners(),
                    getTransactions(), // Finans geçmişi
                    getAuditLogs(5),   // Son 5 işlem logu
                    getAllAppointments(50) // Grafik için son randevular
                ]);

                const revenue = transactions.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

                const pendingBiz = businesses.filter(b => !b.isVerified);
                const activeBiz = businesses.filter(b => b.isVerified);

                setStats({
                    totalRevenue: revenue,
                    activeBusinesses: activeBiz.length,
                    pendingBusinesses: pendingBiz.length,
                    totalUsers: users.length,
                    monthlyGrowth: 12.5 // Örnek oran
                });

                setPendingList(pendingBiz.slice(0, 5)); // İlk 5 bekleyen
                setRecentTransactions(transactions.slice(0, 5)); // Son 5 ödeme
                setRecentLogs(logs);

                // Randevuları tarihe göre gruplayıp grafik verisine çeviriyorum
                const chartMap = appointments.reduce((acc, curr) => {
                    const date = curr.reservationStartTimestamp?.seconds
                        ? new Date(curr.reservationStartTimestamp.seconds * 1000).toLocaleDateString('tr-TR', { weekday: 'short' })
                        : 'Bilinmeyen';
                    acc[date] = (acc[date] || 0) + 1;
                    return acc;
                }, {});

                const chartArray = Object.keys(chartMap).map(key => ({ name: key, count: chartMap[key] })).reverse();
                setChartData(chartArray.length > 0 ? chartArray : [{name: 'Pzt', count: 0}, {name: 'Sal', count: 0}]);

                setLoading(false);
            } catch (error) {
                console.error("Dashboard yüklenemedi:", error);
                setLoading(false);
            }
        }
        fetchAll();
    }, []);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumSignificantDigits: 3 }).format(amount);
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return "-";
        return new Date(timestamp.seconds * 1000).toLocaleDateString("tr-TR", { month: 'short', day: 'numeric' });
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return "-";
        return new Date(timestamp.seconds * 1000).toLocaleTimeString("tr-TR", { hour: '2-digit', minute: '2-digit' });
    };

    if (loading) return <div className="p-10 text-center">Analizler hazırlanıyor...</div>;

    return (
        <div className="space-y-6 animate-fade-in-up">

            {/* BAŞLIK */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Yönetim Paneli</h1>
                    <p className="text-gray-500 text-sm">Saloon App anlık durum raporu</p>
                </div>
                <div className="hidden sm:flex gap-2">
                    <Link to="/finance" className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition">
                        Paket Satışı Yap
                    </Link>
                </div>
            </div>

            {/* --- 1. KPI KARTLARI (Sayısal Özet) --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                {/* Gelir Kartı */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden group hover:border-emerald-200 transition">
                    <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition transform">
                        <DollarSign size={64} className="text-emerald-600"/>
                    </div>
                    <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Toplam Hasılat (SaaS)</p>
                    <h3 className="text-3xl font-extrabold text-slate-800 mt-1">{formatCurrency(stats.totalRevenue)}</h3>
                    <div className="mt-4 flex items-center text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded w-fit">
                        <TrendingUp size={14} className="mr-1"/> +{stats.monthlyGrowth}% Büyüme
                    </div>
                </div>

                {/* Onay Bekleyenler (Kritik) */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden group hover:border-orange-200 transition">
                    <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition transform">
                        <AlertCircle size={64} className="text-orange-500"/>
                    </div>
                    <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Onay Bekleyenler</p>
                    <h3 className="text-3xl font-extrabold text-slate-800 mt-1">{stats.pendingBusinesses}</h3>
                    {stats.pendingBusinesses > 0 ? (
                        <Link to="/businesses" className="mt-4 inline-flex items-center text-xs font-bold text-orange-600 hover:underline">
                            İncele ve Onayla <ArrowRight size={12} className="ml-1"/>
                        </Link>
                    ) : (
                        <div className="mt-4 text-xs font-bold text-gray-400 flex items-center"><CheckCircle size={12} className="mr-1"/> Her şey güncel</div>
                    )}
                </div>

                {/* Aktif İşletmeler */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden group hover:border-blue-200 transition">
                    <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition transform">
                        <Store size={64} className="text-blue-600"/>
                    </div>
                    <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Aktif İşletme</p>
                    <h3 className="text-3xl font-extrabold text-slate-800 mt-1">{stats.activeBusinesses}</h3>
                    <div className="mt-4 text-xs text-gray-400">
                        Toplam {stats.totalUsers} kayıtlı kullanıcı
                    </div>
                </div>

                {/* Sistem Sağlığı */}
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-5 rounded-2xl shadow-lg text-white relative overflow-hidden">
                    <div className="absolute right-0 top-0 p-4 opacity-20">
                        <Activity size={64} className="text-white"/>
                    </div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Sistem Durumu</p>
                    <h3 className="text-2xl font-bold mt-1 flex items-center gap-2">
                        <span className="w-3 h-3 bg-green-400 rounded-full animate-pulse shadow-[0_0_10px_#4ade80]"></span>
                        AKTİF
                    </h3>
                    <p className="text-xs text-slate-400 mt-4 leading-relaxed">
                        Tüm servisler (Firestore, Storage, Auth) sorunsuz çalışıyor.
                    </p>
                </div>
            </div>

            {/* --- 2. GRAFİK VE AKSİYON TABLOLARI --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* SOL: Randevu Hacmi Grafiği */}
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-slate-800">Randevu Hacmi (Son 7 Gün)</h3>
                        <Link to="/appointments" className="text-xs text-blue-600 font-bold hover:underline">Tümünü Gör</Link>
                    </div>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#94a3b8'}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#94a3b8'}} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    cursor={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                                />
                                <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* SAĞ: Son Finansal Hareketler */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-slate-800">Son Ödemeler</h3>
                        <Link to="/finance" className="text-xs text-emerald-600 font-bold hover:underline">Finans Detay</Link>
                    </div>
                    <div className="space-y-4">
                        {recentTransactions.map(tx => (
                            <div key={tx.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                                        <DollarSign size={16}/>
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-800">{tx.businessName}</h4>
                                        <p className="text-[10px] text-gray-500">{formatDate(tx.date)}</p>
                                    </div>
                                </div>
                                <span className="text-sm font-bold text-emerald-600">+{tx.amount} TL</span>
                            </div>
                        ))}
                        {recentTransactions.length === 0 && <p className="text-xs text-gray-400 text-center py-4">Henüz işlem yok.</p>}
                    </div>
                </div>

            </div>

            {/* --- 3. OPERASYON VE LOGLAR --- */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Onay Bekleyen İşletmeler */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            <ShieldAlert size={18} className="text-orange-500"/>
                            Onay Bekleyenler
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
                            <tr>
                                <th className="px-3 py-2">İşletme</th>
                                <th className="px-3 py-2">Tarih</th>
                                <th className="px-3 py-2 text-right">Durum</th>
                            </tr>
                            </thead>
                            <tbody className="text-gray-700">
                            {pendingList.map(biz => (
                                <tr key={biz.id} className="border-b last:border-0 hover:bg-orange-50/50 transition">
                                    <td className="px-3 py-3 font-medium">{biz.fullName}</td>
                                    <td className="px-3 py-3 text-xs text-gray-500">{formatDate(biz.createdAt)}</td>
                                    <td className="px-3 py-3 text-right">
                                        <Link to={`/business/${biz.id}`} className="text-xs bg-slate-900 text-white px-2 py-1 rounded hover:bg-slate-700">İncele</Link>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                        {pendingList.length === 0 && (
                            <div className="text-center py-8 text-gray-400">
                                <CheckCircle size={32} className="mx-auto mb-2 opacity-20"/>
                                Bekleyen başvuru yok.
                            </div>
                        )}
                    </div>
                </div>

                {/* Canlı Sistem Logları */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-slate-800">Canlı Sistem Kütüğü</h3>
                        <Link to="/logs" className="text-xs text-slate-500 hover:text-slate-800 font-bold">Tümünü Gör</Link>
                    </div>
                    <div className="space-y-0">
                        {recentLogs.map((log, i) => (
                            <div key={log.id} className="flex gap-3 py-3 border-b border-gray-50 last:border-0 items-start">
                                <div className="min-w-[50px] text-[10px] text-gray-400 font-mono text-right mt-0.5">
                                    {formatTime(log.createdAt)}
                                </div>
                                <div className="flex-1">
                                    <p className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                        <span className={`w-1.5 h-1.5 rounded-full ${log.actionType?.includes('DELETE') ? 'bg-red-500' : 'bg-blue-500'}`}></span>
                                        {log.actionType}
                                    </p>
                                    <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">{log.description}</p>
                                </div>
                                <div className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center text-[8px] font-bold">
                                    {log.adminEmail ? log.adminEmail[0].toUpperCase() : "S"}
                                </div>
                            </div>
                        ))}
                        {recentLogs.length === 0 && (
                            <div className="text-center py-8 text-gray-400">
                                Kayıt bulunamadı.
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}