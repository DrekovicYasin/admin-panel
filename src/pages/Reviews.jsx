import { useEffect, useState } from "react";
import { getAllReviews, deleteReview, logAction } from "../services/firestore";
import { useAuth } from "../context/AuthContext";
import { Star, Trash2, User, MessageSquare, MapPin, Search, Calendar, Quote } from "lucide-react";

export default function Reviews() {
    const { currentUser } = useAuth();

    const [reviews, setReviews] = useState([]);
    const [selectedReview, setSelectedReview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        async function fetchData() {
            const data = await getAllReviews(50);
            const uniqueReviews = Array.from(new Map(data.map(item => [item.id, item])).values());
            setReviews(uniqueReviews);
            setLoading(false);
        }
        fetchData();
    }, []);

    const handleDelete = async () => {
        if (!selectedReview) return;
        if (!window.confirm("Bu yorumu kalıcı olarak silmek istediğine emin misin?")) return;

        const success = await deleteReview(selectedReview.referencePath);

        if (success) {
            setReviews(prev => prev.filter(r => r.id !== selectedReview.id));
            await logAction(
                currentUser.email,
                "DELETE_REVIEW",
                `"${selectedReview.customerName}" kullanıcısının, "${selectedReview.businessName}" işletmesine yaptığı yorum silindi.`,
                selectedReview.id
            );

            setSelectedReview(null);
            alert("Yorum silindi.");
        } else {
            alert("Silinirken hata oluştu.");
        }
    };

    const filteredReviews = reviews.filter(r =>
        (r.customerName && r.customerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (r.businessName && r.businessName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (r.review && r.review.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const renderStars = (rating) => {
        return [...Array(5)].map((_, i) => (
            <Star
                key={i}
                size={16}
                className={i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}
            />
        ));
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return "-";
        if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleDateString("tr-TR");
        return "-";
    };

    if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            {/* BAŞLIK */}
            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-yellow-100 p-2 rounded-lg text-yellow-600"><Star size={24}/></div>
                        Yorum Moderasyonu
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Müşteri geri bildirimlerini incele ve yönet</p>
                </div>
            </div>

            {/* ANA PANEL (2 KOLONLU) */}
            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* KOLON 1: LİSTE (SOL) */}
                <div className="w-1/3 border-r border-gray-100 flex flex-col bg-white">

                    {/* Arama Kutusu */}
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                            <input
                                type="text"
                                className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 focus:ring-2 focus:ring-yellow-400 outline-none text-sm transition"
                                placeholder="Müşteri, dükkan veya yorum ara..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Yorum Listesi */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {filteredReviews.map(review => (
                            <div
                                key={review.id}
                                onClick={() => setSelectedReview(review)}
                                className={`p-4 border-b border-gray-50 cursor-pointer transition-all hover:bg-yellow-50 group ${
                                    selectedReview?.id === review.id ? 'bg-yellow-50 border-l-4 border-l-yellow-400' : 'border-l-4 border-l-transparent'
                                }`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                            {review.customerPhotoUrl ? (
                                                <img src={review.customerPhotoUrl} className="w-full h-full object-cover"/>
                                            ) : (
                                                <User size={14} className="text-gray-500"/>
                                            )}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-sm text-gray-800">{review.customerName || "Anonim"}</h4>
                                            <div className="flex gap-0.5">{renderStars(review.rating || 0)}</div>
                                        </div>
                                    </div>
                                    <span className="text-[10px] text-gray-400 whitespace-nowrap">
                                {formatDate(review.createdAt)}
                            </span>
                                </div>
                                <p className="text-xs text-gray-500 line-clamp-2 italic">
                                    "{review.review || "Yorum yok"}"
                                </p>
                                <div className="flex items-center gap-1 mt-2 text-[10px] text-gray-400 font-medium">
                                    <MapPin size={10}/> {review.businessName || "İşletme"}
                                </div>
                            </div>
                        ))}

                        {filteredReviews.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                                <MessageSquare size={48} className="mb-2 opacity-20"/>
                                <p className="text-sm">Yorum bulunamadı.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* KOLON 2: DETAY (SAĞ) */}
                <div className="w-2/3 bg-slate-50 flex flex-col relative items-center justify-center p-8">
                    {selectedReview ? (
                        <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-gray-200 p-8 relative animate-fade-in-up">

                            {/* Üst Bilgi */}
                            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
                                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border-2 border-white shadow-md">
                                    {selectedReview.customerPhotoUrl ? (
                                        <img src={selectedReview.customerPhotoUrl} className="w-full h-full object-cover"/>
                                    ) : (
                                        <User size={32} className="text-gray-400"/>
                                    )}
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-gray-800">{selectedReview.customerName || "Anonim Kullanıcı"}</h2>
                                    <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                                        <Calendar size={14}/> {formatDate(selectedReview.createdAt)}
                                    </div>
                                </div>
                                <div className="ml-auto flex flex-col items-end">
                                    <div className="flex gap-1">{renderStars(selectedReview.rating || 0)}</div>
                                    <span className="text-xs font-bold text-yellow-500 mt-1">{selectedReview.rating}/5 Puan</span>
                                </div>
                            </div>

                            {/* Yorum Metni */}
                            <div className="mb-8 relative">
                                <Quote size={40} className="absolute -top-4 -left-6 text-gray-100 transform -scale-x-100"/>
                                <p className="text-gray-700 text-lg leading-relaxed italic relative z-10">
                                    "{selectedReview.review || "Bu kullanıcı metin girmeden puan vermiş."}"
                                </p>
                            </div>

                            {/* İşletme Kartı */}
                            <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-between border border-gray-100 mb-8">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white p-2 rounded-lg border border-gray-200 text-gray-500">
                                        <MapPin size={20}/>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-400 uppercase font-bold">Yapılan İşletme</p>
                                        <p className="font-bold text-gray-800">{selectedReview.businessName || "Bilinmiyor"}</p>
                                    </div>
                                </div>
                                {selectedReview.employeeName && (
                                    <div className="text-right">
                                        <p className="text-xs text-gray-400 uppercase font-bold">Personel</p>
                                        <p className="font-medium text-gray-700">{selectedReview.employeeName}</p>
                                    </div>
                                )}
                            </div>

                            {/* Aksiyon */}
                            <div className="flex justify-end">
                                <button
                                    onClick={handleDelete}
                                    className="bg-red-50 text-red-600 px-6 py-3 rounded-xl font-bold hover:bg-red-600 hover:text-white transition flex items-center gap-2 shadow-sm hover:shadow-red-200"
                                >
                                    <Trash2 size={20}/> Bu Yorumu Sil
                                </button>
                            </div>

                        </div>
                    ) : (
                        <div className="text-center text-gray-400 select-none">
                            <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center mb-6 shadow-sm mx-auto">
                                <MessageSquare size={64} className="text-slate-200"/>
                            </div>
                            <h3 className="text-xl font-bold text-slate-500">Bir yorum seçin</h3>
                            <p className="text-sm text-slate-400 mt-2">Detayları görmek ve yönetmek için listeden tıklayın.</p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}