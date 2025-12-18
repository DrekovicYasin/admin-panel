import { useEffect, useState } from "react";
import { getBusinessOwners } from "../services/firestore";
import {
    Users,
    Store,
    Calendar,
    TrendingUp,
    DollarSign,
    Activity,
    BarChart3
} from "lucide-react";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";

export default function Dashboard() {
    const [stats, setStats] = useState({
        totalBusinesses: 0,
        totalEmployees: 142,
        totalAppointments: 1250,
        monthlyRevenue: 450000
    });

    useEffect(() => {
        async function fetchData() {
            const businesses = await getBusinessOwners();
            setStats(prev => ({ ...prev, totalBusinesses: businesses.length }));
        }
        fetchData();
    }, []);

    const chartData = [
        { name: "Pzt", randevu: 40 },
        { name: "Sal", randevu: 30 },
        { name: "Çar", randevu: 55 },
        { name: "Per", randevu: 48 },
        { name: "Cum", randevu: 70 },
        { name: "Cmt", randevu: 95 },
        { name: "Paz", randevu: 85 }
    ];

    const activities = [
        { text: "Yeni işletme kaydoldu: Makas Kuaför", time: "10 dk önce", type: "new_user" },
        { text: "İbrahim randevu iptal etti", time: "32 dk önce", type: "cancel" },
        { text: "Ahmet Koç sisteme 2 foto ekledi", time: "1 saat önce", type: "update" },
        { text: "Sistem yedeklemesi tamamlandı", time: "2 saat önce", type: "system" },
        { text: "Yeni destek talebi: Ödeme sorunu", time: "5 saat önce", type: "support" },
    ];

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            {/* ===== HEADER ===== */}
            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                            <BarChart3 size={24} />
                        </div>
                        Dashboard
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">
                        Sistem genel durumu
                    </p>
                </div>

                <div className="text-xs bg-white border px-3 py-1 rounded-lg text-gray-500">
                    Son Güncelleme: {new Date().toLocaleTimeString("tr-TR")}
                </div>
            </div>

            {/* ===== MAIN CONTAINER ===== */}
            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden p-6 space-y-6">

                {/* ===== STATS ===== */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard
                        title="Toplam İşletme"
                        value={stats.totalBusinesses}
                        icon={<Store size={26} />}
                        color="blue"
                        footer="+2 bu hafta"
                    />
                    <StatCard
                        title="Bu Ayki Randevular"
                        value={stats.totalAppointments}
                        icon={<Calendar size={26} />}
                        color="purple"
                        footer="+12%"
                    />
                    <StatCard
                        title="Aktif Personel"
                        value={stats.totalEmployees}
                        icon={<Users size={26} />}
                        color="orange"
                        footer="Sabit"
                    />
                    <StatCard
                        title="Tahmini Hacim"
                        value={new Intl.NumberFormat("tr-TR", {
                            style: "currency",
                            currency: "TRY",
                            maximumSignificantDigits: 3
                        }).format(stats.monthlyRevenue)}
                        icon={<DollarSign size={26} />}
                        color="green"
                        footer="+8.2%"
                    />
                </div>

                {/* ===== LOWER GRID ===== */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">

                    {/* Chart */}
                    <div className="lg:col-span-2 bg-slate-50 rounded-xl border border-gray-200 p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-4">
                            Haftalık Randevu Yoğunluğu
                        </h3>

                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={chartData}>
                                    <defs>
                                        <linearGradient id="randevu" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip />
                                    <Area
                                        type="monotone"
                                        dataKey="randevu"
                                        stroke="#4f46e5"
                                        strokeWidth={3}
                                        fill="url(#randevu)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Activities */}
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col overflow-hidden">

                        {/* Header */}
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                            <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2 uppercase tracking-wide">
                                <Activity size={16} className="text-blue-600" />
                                Son Aktiviteler
                            </h3>
                            <span className="text-[10px] text-gray-400 font-medium">
                                Canlı
                            </span>
                        </div>

                        {/* List */}
                        <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-gray-100">
                            {activities.map((item, i) => (
                                <div
                                    key={i}
                                    className="px-6 py-4 flex gap-4 hover:bg-slate-50 transition group"
                                >
                                    <div className="relative mt-1">
                                        <span
                                            className={`w-2.5 h-2.5 rounded-full block ${
                                                item.type === "new_user"
                                                    ? "bg-green-500"
                                                    : item.type === "cancel"
                                                        ? "bg-red-500"
                                                        : item.type === "support"
                                                            ? "bg-orange-500"
                                                            : "bg-blue-500"
                                            }`}
                                        />
                                        <span className="absolute inset-0 rounded-full blur-sm opacity-40 bg-inherit"></span>
                                    </div>

                                    <div className="flex-1">
                                        <p className="text-sm text-slate-700 font-medium leading-snug group-hover:text-slate-900">
                                            {item.text}
                                        </p>
                                        <p className="text-[11px] text-gray-400 mt-1">
                                            {item.time}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-gray-100 bg-gray-50">
                            <button className="w-full py-2 text-xs font-bold text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition">
                                TÜM AKTİVİTELERİ GÖR
                            </button>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}

/* ===== STAT CARD ===== */
function StatCard({ title, value, icon, color, footer }) {
    const colorMap = {
        blue: "bg-blue-50 text-blue-600",
        purple: "bg-purple-50 text-purple-600",
        orange: "bg-orange-50 text-orange-600",
        green: "bg-green-50 text-green-600"
    };

    return (
        <div className="bg-white p-6 rounded-xl border border-gray-200 flex justify-between items-center">
            <div>
                <p className="text-gray-500 text-sm font-medium">{title}</p>
                <h3 className="text-3xl font-bold text-slate-800 mt-1">{value}</h3>
                <span className="text-xs text-green-600 font-bold flex items-center mt-2">
                    <TrendingUp size={14} className="mr-1" /> {footer}
                </span>
            </div>
            <div className={`p-3 rounded-lg ${colorMap[color]}`}>
                {icon}
            </div>
        </div>
    );
}
