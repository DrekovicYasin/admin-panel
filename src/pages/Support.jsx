import { useEffect, useState, useRef } from "react";
import { getSupportTickets, getTicketMessages, replyToTicket, closeTicket } from "../services/firestore";
import { MessageSquare, User, Send, CheckCircle, Clock, AlertCircle, Search, Filter } from "lucide-react";

export default function Support() {
    const [tickets, setTickets] = useState([]);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [messages, setMessages] = useState([]);
    const [replyText, setReplyText] = useState("");
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState("open"); // 'open' veya 'closed'

    // Otomatik scroll için referans
    const messagesEndRef = useRef(null);

    useEffect(() => {
        loadTickets();
    }, [view]);

    // Mesajlar değişince en alta kaydır
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const loadTickets = async () => {
        setLoading(true);
        const data = await getSupportTickets(view);
        setTickets(data);
        setLoading(false);
        if (selectedTicket && view === 'open' && data.find(t => t.id === selectedTicket.id)?.status === 'closed') {
            setSelectedTicket(null);
        }
    };

    useEffect(() => {
        if (selectedTicket) {
            const loadMsgs = async () => {
                const msgs = await getTicketMessages(selectedTicket.id);
                setMessages(msgs);
            };
            loadMsgs();
        }
    }, [selectedTicket]);

    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyText.trim()) return;

        const success = await replyToTicket(selectedTicket.id, replyText);
        if (success) {
            setMessages([...messages, {
                text: replyText,
                sender: "admin",
                createdAt: { seconds: Date.now() / 1000 }
            }]);
            setReplyText("");
        }
    };

    const handleClose = async () => {
        if (!window.confirm("Bu talebi çözüldü olarak işaretleyip kapatmak istiyor musun?")) return;

        const success = await closeTicket(selectedTicket.id);
        if (success) {
            setSelectedTicket(null);
            loadTickets();
        }
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return "";
        return new Date(timestamp.seconds * 1000).toLocaleTimeString("tr-TR", {hour: '2-digit', minute:'2-digit'});
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return "";
        return new Date(timestamp.seconds * 1000).toLocaleDateString("tr-TR", {month: 'short', day: 'numeric'});
    };

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up"> {/* Tam ekran yüksekliği */}

            {/* ÜST BAŞLIK ALANI */}
            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-blue-100 p-2 rounded-lg text-blue-600"><MessageSquare size={24}/></div>
                        Destek Merkezi
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Müşteri taleplerini yönetin</p>
                </div>

                {/* Segmented Control (Tab) */}
                <div className="bg-slate-100 p-1 rounded-xl flex shadow-inner">
                    <button
                        onClick={() => { setView("open"); setSelectedTicket(null); }}
                        className={`px-6 py-2 text-sm font-semibold rounded-lg transition-all ${
                            view === "open" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                        }`}
                    >
                        Açık Talepler
                    </button>
                    <button
                        onClick={() => { setView("closed"); setSelectedTicket(null); }}
                        className={`px-6 py-2 text-sm font-semibold rounded-lg transition-all ${
                            view === "closed" ? "bg-white text-green-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                        }`}
                    >
                        Geçmiş Talepler
                    </button>
                </div>
            </div>

            {/* ANA İÇERİK (GRID) */}
            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* --- SOL PANEL: TALEP LİSTESİ --- */}
                <div className="w-1/3 border-r border-gray-100 flex flex-col bg-white">
                    {/* Liste Başlığı */}
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                <span className="font-bold text-slate-700 text-sm uppercase tracking-wide">
                    {view === 'open' ? 'Gelen Kutusu' : 'Arşiv'} ({tickets.length})
                </span>
                        <Filter size={16} className="text-gray-400 cursor-pointer hover:text-blue-500"/>
                    </div>

                    {/* Liste */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {tickets.map(ticket => (
                            <div
                                key={ticket.id}
                                onClick={() => setSelectedTicket(ticket)}
                                className={`p-4 border-b border-gray-50 cursor-pointer transition-all hover:bg-slate-50 group ${
                                    selectedTicket?.id === ticket.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'border-l-4 border-l-transparent'
                                }`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${ticket.priority === 'high' ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`}></div>
                                        <span className={`font-bold text-sm ${selectedTicket?.id === ticket.id ? 'text-blue-900' : 'text-gray-800'}`}>
                                    {ticket.subject || "Konusuz"}
                                </span>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap">
                                {formatDate(ticket.createdAt)}
                            </span>
                                </div>

                                <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mb-3">
                                    {ticket.message || "Mesaj yok"}
                                </p>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-400 to-cyan-400 flex items-center justify-center text-[10px] text-white font-bold">
                                            {ticket.userName ? ticket.userName[0].toUpperCase() : "U"}
                                        </div>
                                        <span className="text-xs text-gray-600 font-medium truncate max-w-[100px]">{ticket.userName}</span>
                                    </div>
                                    {ticket.priority === 'high' && (
                                        <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">ACİL</span>
                                    )}
                                </div>
                            </div>
                        ))}

                        {tickets.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                                <MessageSquare size={48} className="mb-2 opacity-20"/>
                                <p className="text-sm">Görüntülenecek talep yok.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* --- SAĞ PANEL: CHAT EKRANI --- */}
                <div className="w-2/3 flex flex-col bg-slate-50 relative">
                    {selectedTicket ? (
                        <>
                            {/* Chat Header */}
                            <div className="h-16 px-6 bg-white border-b border-gray-200 flex justify-between items-center shadow-sm z-10">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold text-lg">
                                        {selectedTicket.userName ? selectedTicket.userName[0].toUpperCase() : "U"}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-800 leading-tight">{selectedTicket.subject}</h3>
                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                            <span className="flex items-center gap-1"><User size={10}/> {selectedTicket.userName}</span>
                                            <span>•</span>
                                            <span className="font-mono">#{selectedTicket.id.substring(0,6)}</span>
                                        </div>
                                    </div>
                                </div>

                                {view === 'open' ? (
                                    <button
                                        onClick={handleClose}
                                        className="group flex items-center gap-2 px-4 py-2 bg-white border border-green-200 text-green-700 rounded-lg text-sm font-semibold hover:bg-green-50 transition shadow-sm"
                                    >
                                        <CheckCircle size={16} className="group-hover:scale-110 transition-transform"/>
                                        Çözüldü Olarak Kapat
                                    </button>
                                ) : (
                                    <span className="flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-500 rounded-full text-xs font-bold">
                                <CheckCircle size={12}/> KAPALI
                            </span>
                                )}
                            </div>

                            {/* Chat Alanı */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-slate-50">

                                {/* Ana Talep Mesajı (Kullanıcı) */}
                                <div className="flex justify-center my-4">
                            <span className="text-[10px] font-bold text-gray-400 bg-gray-200 px-3 py-1 rounded-full">
                                {formatDate(selectedTicket.createdAt)} - Talep Oluşturuldu
                            </span>
                                </div>

                                <div className="flex justify-start">
                                    <div className="max-w-[75%]">
                                        <div className="bg-white border border-gray-200 p-4 rounded-2xl rounded-tl-none shadow-sm text-gray-800 text-sm leading-relaxed">
                                            {selectedTicket.message}
                                        </div>
                                        <span className="text-[10px] text-gray-400 mt-1 ml-2 block">
                                    {formatTime(selectedTicket.createdAt)} • {selectedTicket.userName}
                                </span>
                                    </div>
                                </div>

                                {/* Yazışmalar */}
                                {messages.map((msg, index) => (
                                    <div key={index} className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[75%] flex flex-col ${msg.sender === 'admin' ? 'items-end' : 'items-start'}`}>
                                            <div className={`px-4 py-3 rounded-2xl shadow-sm text-sm leading-relaxed ${
                                                msg.sender === 'admin'
                                                    ? 'bg-blue-600 text-white rounded-tr-none'
                                                    : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
                                            }`}>
                                                {msg.text}
                                            </div>
                                            <span className="text-[10px] text-gray-400 mt-1 mx-2 block flex items-center gap-1">
                                        {formatTime(msg.createdAt)}
                                                {msg.sender === 'admin' && <CheckCircle size={10} className="text-blue-500"/>}
                                    </span>
                                        </div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input Alanı */}
                            {view === 'open' ? (
                                <div className="p-4 bg-white border-t border-gray-200">
                                    <form onSubmit={handleReply} className="flex gap-3 items-end">
                                        <div className="flex-1 relative">
                                    <textarea
                                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 pr-10 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none resize-none text-sm transition-all"
                                        placeholder="Yanıtınızı buraya yazın..."
                                        rows="1"
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        onKeyDown={(e) => {
                                            if(e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleReply(e);
                                            }
                                        }}
                                        style={{ minHeight: '48px', maxHeight: '120px' }}
                                    ></textarea>
                                        </div>
                                        <button
                                            type="submit"
                                            className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-lg hover:shadow-blue-300/50 transition-all transform hover:scale-105 flex-shrink-0"
                                        >
                                            <Send size={20} className="ml-0.5"/>
                                        </button>
                                    </form>
                                    <p className="text-[10px] text-gray-400 text-center mt-2">
                                        Enter tuşuna basarak gönderebilirsiniz.
                                    </p>
                                </div>
                            ) : (
                                <div className="p-6 bg-gray-50 border-t border-gray-200 text-center">
                                    <p className="text-sm text-gray-500 bg-gray-200 inline-block px-4 py-2 rounded-full font-medium">
                                        🔒 Bu talep kapatılmıştır.
                                    </p>
                                </div>
                            )}
                        </>
                    ) : (
                        // BOŞ DURUM (HİÇBİR ŞEY SEÇİLMEDİ)
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-300 select-none">
                            <div className="w-32 h-32 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                                <MessageSquare size={64} className="text-slate-300"/>
                            </div>
                            <h3 className="text-xl font-bold text-slate-400">Bir talep seçin</h3>
                            <p className="text-sm text-slate-400 mt-2">Detayları görmek ve yanıtlamak için listeden seçim yapın.</p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}