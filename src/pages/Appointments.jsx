import { useEffect, useState } from "react";
import { getAllAppointments, updateAppointmentStatus, logAction } from "../services/firestore";
import { useAuth } from "../context/AuthContext";
import {
    Calendar, User, Search, Filter, XCircle, Clock,
    Scissors, Phone, Mail, CheckCircle, AlertCircle, DollarSign, ChevronRight
} from "lucide-react";

export default function Appointments() {

    const { currentUser } = useAuth();

    const [appointments, setAppointments] = useState([]);
    const [selectedApt, setSelectedApt] = useState(null);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        async function fetchData() {
            const data = await getAllAppointments(100);
            const uniqueData = Array.from(new Map(data.map(item => [item.id, item])).values());
            setAppointments(uniqueData);
            setLoading(false);
        }
        fetchData();
    }, []);

    const handleCancel = async () => {
        if (!selectedApt) return;
        if (!window.confirm(`${selectedApt.customerName} adlı kişinin randevusunu İPTAL etmek istediğine emin misin?`)) return;

        const success = await updateAppointmentStatus(selectedApt.referencePath, "cancelled");

        if (success) {
            const updatedList = appointments.map(item =>
                item.id === selectedApt.id ? { ...item, status: 'cancelled' } : item
            );
            setAppointments(updatedList);
            setSelectedApt({ ...selectedApt, status: 'cancelled', _status: 'cancelled' });

            // ------------------------------------------------------------------
            await logAction(
                currentUser.email,
                "CANCEL_APPOINTMENT",
                `"${selectedApt.customerName}" müşterisinin "${selectedApt.serviceName || 'Bilinmeyen Hizmet'}" randevusu iptal edildi.`,
                selectedApt.id
            );
            // ------------------------------------------------------------------

            alert("Randevu iptal edildi.");
        } else {
            alert("Bir hata oluştu. Yetkiniz olmayabilir.");
        }
    };

    const processedAppointments = appointments.map(apt => {
        const serviceName = apt.services && apt.services.length > 0
            ? apt.services[0].serviceName
            : "Hizmet Yok";

        let standardizedStatus = apt.status;
        if (apt.status === 'done') standardizedStatus = 'completed';

        return {
            ...apt,
            _serviceName: serviceName,
            _status: standardizedStatus,
            _price: apt.totalPrice || 0,
            _date: apt.reservationStartTimestamp
        };
    });

    const filteredAppointments = processedAppointments.filter(apt => {
        const statusMatch = filterStatus === "all" || apt._status === filterStatus;
        const searchMatch =
            (apt.customerName && apt.customerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (apt._serviceName && apt._serviceName.toLowerCase().includes(searchTerm.toLowerCase()));

        return statusMatch && searchMatch;
    });

    const formatDate = (dateObj) => {
        if (!dateObj || !dateObj.seconds) return "-";
        return new Date(dateObj.seconds * 1000).toLocaleString("tr-TR", {
            day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
        });
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            {/* BAŞLIK */}
            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-blue-100 p-2 rounded-lg text-blue-600"><Calendar size={24}/></div>
                        Randevu Yönetimi
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Rezervasyonları izle ve yönet</p>
                </div>
            </div>

            {/* ANA PANEL */}
            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* SOL: LİSTE (Compact) */}
                <div className="w-1/3 border-r border-gray-100 flex flex-col bg-white">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                            <input
                                type="text"
                                placeholder="Ara..."
                                className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 focus:ring-2 focus:ring-blue-400 outline-none text-sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                            {['all', 'pending', 'completed', 'cancelled'].map(status => (
                                <button
                                    key={status}
                                    onClick={() => setFilterStatus(status)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                        filterStatus === status
                                            ? 'bg-slate-800 text-white border-slate-800'
                                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                    }`}
                                >
                                    {status === 'all' ? 'Tümü' : status === 'pending' ? 'Bekleyen' : status === 'completed' ? 'Biten' : 'İptal'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {filteredAppointments.map(apt => (
                            <div
                                key={apt.id}
                                onClick={() => setSelectedApt(apt)}
                                className={`p-4 border-b border-gray-50 cursor-pointer transition-all flex items-center justify-between group ${
                                    selectedApt?.id === apt.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                                }`}
                            >
                                <div>
                                    <h4 className={`font-bold text-sm ${selectedApt?.id === apt.id ? 'text-blue-900' : 'text-gray-800'}`}>
                                        {apt.customerName || "Misafir"}
                                    </h4>
                                    <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                        <Scissors size={10}/> {apt._serviceName}
                                    </div>
                                    <div className="text-[10px] text-gray-400 mt-1">
                                        {formatDate(apt._date)}
                                    </div>
                                </div>
                                <div className="text-right">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                apt._status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                    apt._status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                                {apt._status}
                            </span>
                                    <div className="font-bold text-slate-700 text-xs mt-1">{apt._price} TL</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* SAĞ: DETAY PANELİ (Full Height Style) */}
                <div className="w-2/3 bg-slate-50 flex flex-col">
                    {selectedApt ? (
                        <div className="flex flex-col h-full bg-white animate-fade-in">

                            {/* Header (Duruma Göre Renk) */}
                            <div className={`p-8 flex justify-between items-start text-white ${
                                selectedApt._status === 'pending' ? 'bg-gradient-to-r from-yellow-400 to-orange-500' :
                                    selectedApt._status === 'completed' ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
                                        'bg-gradient-to-r from-red-500 to-rose-600'
                            }`}>
                                <div>
                                    <div className="flex items-center gap-2 opacity-90 text-sm font-medium mb-1">
                                        <Calendar size={16}/> {formatDate(selectedApt._date)}
                                    </div>
                                    <h2 className="text-3xl font-bold">{selectedApt.customerName}</h2>
                                    <p className="opacity-80 text-sm mt-1">Rezervasyon ID: #{selectedApt.id.substring(0,8)}</p>
                                </div>
                                <div className="bg-white/20 backdrop-blur-md p-3 rounded-xl border border-white/30 text-center min-w-[100px]">
                                    <span className="block text-xs font-bold uppercase opacity-80">Tutar</span>
                                    <span className="block text-2xl font-bold">{selectedApt._price} TL</span>
                                </div>
                            </div>

                            {/* İçerik */}
                            <div className="p-8 space-y-8 flex-1 overflow-y-auto">

                                {/* İletişim Bilgileri */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                        <span className="text-xs font-bold text-slate-400 uppercase block mb-2">Müşteri İletişim</span>
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-sm text-slate-700">
                                                <Phone size={16} className="text-slate-400"/> {selectedApt.customerPhone || "Yok"}
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-slate-700">
                                                <Mail size={16} className="text-slate-400"/> {selectedApt.customerEmail || "Yok"}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                        <span className="text-xs font-bold text-slate-400 uppercase block mb-2">Hizmet Detayı</span>
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-sm text-slate-700">
                                                <Scissors size={16} className="text-slate-400"/> {selectedApt._serviceName}
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-slate-700">
                                                <User size={16} className="text-slate-400"/> Personel: <strong>{selectedApt.employeeName}</strong>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Aksiyon Alanı */}
                                <div className="pt-6 border-t border-slate-100">
                                    {selectedApt._status === 'pending' ? (
                                        <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-6 text-center">
                                            <h3 className="text-yellow-800 font-bold mb-2">İşlem Gerekli mi?</h3>
                                            <p className="text-sm text-yellow-600 mb-4">Bu randevu henüz gerçekleşmedi. Gerekirse iptal edebilirsiniz.</p>
                                            <button
                                                onClick={handleCancel}
                                                className="bg-white border border-red-200 text-red-600 px-6 py-2 rounded-lg font-bold hover:bg-red-50 transition shadow-sm flex items-center justify-center gap-2 mx-auto"
                                            >
                                                <XCircle size={18}/> Randevuyu İptal Et
                                            </button>
                                        </div>
                                    ) : selectedApt._status === 'completed' ? (
                                        <div className="bg-green-50 border border-green-100 rounded-xl p-6 flex flex-col items-center justify-center text-green-700">
                                            <CheckCircle size={48} className="mb-2 opacity-50"/>
                                            <span className="font-bold">Bu randevu başarıyla tamamlandı.</span>
                                        </div>
                                    ) : (
                                        <div className="bg-red-50 border border-red-100 rounded-xl p-6 flex flex-col items-center justify-center text-red-700">
                                            <XCircle size={48} className="mb-2 opacity-50"/>
                                            <span className="font-bold">Bu randevu iptal edilmiştir.</span>
                                        </div>
                                    )}
                                </div>

                            </div>
                        </div>
                    ) : (
                        // BOŞ DURUM
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                            <Calendar size={80} className="mb-4 text-slate-200"/>
                            <h3 className="text-xl font-bold text-slate-400">Detayları Görüntüle</h3>
                            <p className="text-sm text-slate-400 mt-2">Listeden bir randevu seçin.</p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}