import { useEffect, useState } from "react";
import { getAuditLogs } from "../services/firestore";
import { FileText, User, Clock, Activity, Search } from "lucide-react";

export default function AuditLogs() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        async function fetch() {
            const data = await getAuditLogs();
            setLogs(data);
            setLoading(false);
        }
        fetch();
    }, []);

    const formatDate = (timestamp) => {
        if (!timestamp) return "-";
        return new Date(timestamp.seconds * 1000).toLocaleString("tr-TR");
    };

    const filteredLogs = logs.filter(log =>
        (log.adminEmail && log.adminEmail.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (log.description && log.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (log.actionType && log.actionType.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // Aksiyon Tipine Göre Renk
    const getActionColor = (type) => {
        if (type.includes("DELETE")) return "bg-red-100 text-red-700 border-red-200";
        if (type.includes("APPROVE") || type.includes("CREATE")) return "bg-green-100 text-green-700 border-green-200";
        if (type.includes("UPDATE")) return "bg-blue-100 text-blue-700 border-blue-200";
        return "bg-gray-100 text-gray-700 border-gray-200";
    };

    if (loading) return <div className="p-10 text-center">Loglar yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-slate-200 p-2 rounded-lg text-slate-700"><FileText size={24}/></div>
                        İşlem Kütüğü (Audit Logs)
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Sistemde yapılan tüm kritik işlemlerin kaydı</p>
                </div>

                {/* Arama */}
                <div className="relative">
                    <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="Admin, işlem veya detay ara..."
                        className="w-80 bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 focus:ring-2 focus:ring-slate-400 outline-none text-sm shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col">
                {/* Tablo Başlığı */}
                <div className="grid grid-cols-12 gap-4 p-4 border-b border-gray-200 bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <div className="col-span-2 flex items-center gap-2"><Clock size={14}/> Tarih</div>
                    <div className="col-span-3 flex items-center gap-2"><User size={14}/> Admin</div>
                    <div className="col-span-2 flex items-center gap-2"><Activity size={14}/> İşlem Tipi</div>
                    <div className="col-span-5 flex items-center gap-2"><FileText size={14}/> Detay</div>
                </div>

                {/* Tablo İçeriği */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {filteredLogs.map(log => (
                        <div key={log.id} className="grid grid-cols-12 gap-4 p-4 border-b border-gray-100 hover:bg-slate-50 transition items-center text-sm">
                            <div className="col-span-2 text-gray-500 font-mono text-xs">
                                {formatDate(log.createdAt)}
                            </div>
                            <div className="col-span-3 font-medium text-slate-700 flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                                    {log.adminEmail ? log.adminEmail[0].toUpperCase() : "?"}
                                </div>
                                {log.adminEmail}
                            </div>
                            <div className="col-span-2">
                        <span className={`px-2 py-1 rounded text-[10px] font-bold border ${getActionColor(log.actionType)}`}>
                            {log.actionType}
                        </span>
                            </div>
                            <div className="col-span-5 text-gray-600 truncate" title={log.description}>
                                {log.description}
                            </div>
                        </div>
                    ))}

                    {filteredLogs.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                            <FileText size={48} className="mb-4 opacity-20"/>
                            <p>Kayıt bulunamadı.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}