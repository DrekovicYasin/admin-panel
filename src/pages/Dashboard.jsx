import { useEffect, useState } from "react";
import { getBusinessOwners, getAllUsers, getAllAppointments, getAllReviews } from "../services/firestore";
import {
    Users, Store, Calendar, TrendingUp, DollarSign, Activity,
    CheckCircle, XCircle, Clock, Star, MessageSquare
} from "lucide-react";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';

export default function Dashboard() {
    const [stats, setStats] = useState({
        userCount: 0,
        businessCount: 0,
        appointmentCount: 0,
        reviewCount: 0,
        totalRevenue: 0,
        pendingAppointments: 0
    });
    const [recentAppointments, setRecentAppointments] = useState([]);
    const [loading, setLoading] = useState(true);

    // Grafik Verileri
    const [pieData, setPieData] = useState([]);

    useEffect(() => {
        async function fetchDashboardData() {
            // Paralel olarak tüm verileri çekelim
            const [users, businesses, appointments, reviews] = await Promise.all([
                getAllUsers(),
                getBusinessOwners(),
                getAllAppointments(100), // Son 100 randevu istatistik için yeterli
                getAllReviews(100)
            ]);

            // --- HESAPLAMALAR ---

            // 1. Ciro Hesabı (Sadece tamamlanan randevular)
            const revenue = appointments
                .filter(a => a.status === 'done' || a.status === 'completed')
                .reduce((acc, curr) => acc + (Number(curr.totalPrice) || 0), 0);

            // 2. Bekleyen Randevular
            const pending = appointments.filter(a => a.status === 'pending').length;

            // 3. Pasta Grafik Verisi (Durum Dağılımı)
            const statusCounts = {
                completed: appointments.filter(a => a.status === 'done' || a.status === 'completed').length,
                pending: pending,
                cancelled: appointments.filter(a => a.status === 'cancelled').length
            };

            const pData = [
                { name: 'Tamamlanan', value: statusCounts.completed, color: '#10b981' }, // Yeşil
                { name: 'Bekleyen', value: statusCounts.pending, color: '#f59e0b' },   // Sarı
                { name: 'İptal', value: statusCounts.cancelled, color: '#ef4444' }     // Kırmızı
            ];

            setStats({
                userCount: users.length,
                businessCount: businesses.length,
                appointmentCount: appointments.length,
                reviewCount: reviews.length,
                totalRevenue: revenue,
                pendingAppointments: pending
            });

            setRecentAppointments(appointments.slice(0, 6)); // Son 6 işlem
            setPieData(pData);
            setLoading(false);
        }

        fetchDashboardData();
    }, []);

    // Para Birimi Formatla
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumSignificantDigits: 3 }).format(amount);
    };

    const formatDate = (dateObj) => {
        if (!dateObj || !dateObj.seconds) return "-";
        return new Date(dateObj.seconds * 1000).toLocaleDateString("tr-TR", {day: 'numeric', month: 'short'});
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Genel Bakış</h1>
                    <p className="text-gray-500 text-sm">Saloon App ekosistem özeti</p>
                </div>
                <div className="text-xs font-mono text-gray-400 bg-white border px-3 py-1 rounded-lg">
                    Son Güncelleme: {new Date().toLocaleTimeString()}
                </div>
            </div>

            {/* --- 1. İSTATİSTİK KARTLARI --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                {/* Kart 1: Ciro */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-start">
                    <div>
                        <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Toplam Ciro</p>
                        <h3 className="text-3xl font-bold text-slate-800 mt-2">{formatCurrency(stats.totalRevenue)}</h3>
                        <span className="text-green-500 text-xs font-bold flex items-center mt-2">
              <TrendingUp size={14} className="mr-1" /> Tahmini Kazanç
            </span>
                    </div>
                    <div className="p-3 bg-green-50 rounded-xl text-green-600 shadow-sm">
                        <DollarSign size={24} />
                    </div>
                </div>

                {/* Kart 2: Randevular */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-start">
                    <div>
                        <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Randevular</p>
                        <h3 className="text-3xl font-bold text-slate-800 mt-2">{stats.appointmentCount}</h3>
                        <span className="text-orange-500 text-xs font-bold flex items-center mt-2">
              <Clock size={14} className="mr-1" /> {stats.pendingAppointments} Bekleyen
            </span>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-xl text-orange-600 shadow-sm">
                        <Calendar size={24} />
                    </div>
                </div>

                {/* Kart 3: Kullanıcılar */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-start">
                    <div>
                        <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Kullanıcılar</p>
                        <h3 className="text-3xl font-bold text-slate-800 mt-2">{stats.userCount}</h3>
                        <span className="text-blue-500 text-xs font-bold flex items-center mt-2">
              <Store size={14} className="mr-1" /> {stats.businessCount} İşletme
            </span>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-xl text-blue-600 shadow-sm">
                        <Users size={24} />
                    </div>
                </div>

                {/* Kart 4: Yorumlar */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-start">
                    <div>
                        <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Değerlendirme</p>
                        <h3 className="text-3xl font-bold text-slate-800 mt-2">{stats.reviewCount}</h3>
                        <span className="text-yellow-500 text-xs font-bold flex items-center mt-2">
              <Star size={14} className="mr-1" /> Müşteri Yorumu
            </span>
                    </div>
                    <div className="p-3 bg-yellow-50 rounded-xl text-yellow-600 shadow-sm">
                        <MessageSquare size={24} />
                    </div>
                </div>
            </div>

            {/* --- 2. GRAFİKLER VE LİSTE --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* SOL: Randevu Durumu (Pasta Grafik) */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 lg:col-span-1 flex flex-col">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Randevu Dağılımı</h3>
                    <div className="flex-1 min-h-[250px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none"/>
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        {/* Ortadaki Toplam */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-3xl font-bold text-slate-800">{stats.appointmentCount}</span>
                            <span className="text-xs text-gray-400">Toplam</span>
                        </div>
                    </div>
                    <div className="flex justify-center gap-4 mt-4">
                        {pieData.map((item, i) => (
                            <div key={i} className="flex items-center gap-2 text-xs font-medium text-gray-600">
                                <div className="w-2 h-2 rounded-full" style={{backgroundColor: item.color}}></div>
                                {item.name}
                            </div>
                        ))}
                    </div>
                </div>

                {/* SAĞ: Son Aktiviteler (Canlı Akış) */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 lg:col-span-2">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                            <Activity size={20} className="text-blue-500"/> Son İşlemler
                        </h3>
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">Canlı</span>
                    </div>

                    <div className="space-y-4">
                        {recentAppointments.map((apt) => (
                            <div key={apt.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition border border-transparent hover:border-slate-100">
                                <div className="flex items-center gap-4">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm ${
                                        apt.status === 'pending' ? 'bg-orange-400' :
                                            apt.status === 'cancelled' ? 'bg-red-400' : 'bg-green-500'
                                    }`}>
                                        {apt.status === 'pending' ? <Clock size={18}/> :
                                            apt.status === 'cancelled' ? <XCircle size={18}/> : <CheckCircle size={18}/>}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-sm text-slate-800">
                                            {apt.customerName || "Misafir"}
                                        </h4>
                                        <p className="text-xs text-gray-500 flex items-center gap-1">
                                            {apt.services && apt.services[0] ? apt.services[0].serviceName : "Hizmet"}
                                            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                                            {formatDate(apt.reservationStartTimestamp)}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="font-bold text-sm text-slate-700">{apt.totalPrice} TL</div>
                                    <span className="text-[10px] text-gray-400">{apt.employeeName}</span>
                                </div>
                            </div>
                        ))}
                        {recentAppointments.length === 0 && (
                            <div className="text-center py-10 text-gray-400">
                                Henüz işlem hareketi yok.
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}