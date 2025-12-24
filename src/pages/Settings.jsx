import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getSystemSettings, updateSystemSettings, logAction } from "../services/firestore";
import {
    User, Shield, Server, Save, Bell, LogOut,
    Power, Activity, Lock, Users, Radio, CheckCircle
} from "lucide-react";

export default function Settings() {
    const { currentUser, logout } = useAuth();

    const [settings, setSettings] = useState({
        maintenanceMode: false,
        allowRegistrations: true,
        pushNotificationsEnabled: true
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const adminList = [
        "yasingulsuyu@gmail.com",
        "ibrahim.yur@hotmail.com",
        "by.rafet.tanriverdi@gmail.com"
    ];

    useEffect(() => {
        async function load() {
            const data = await getSystemSettings();
            setSettings(prev => ({ ...prev, ...data }));
            setLoading(false);
        }
        load();
    }, []);

    const handleToggle = async (key) => {
        const newValue = !settings[key];
        setSettings(prev => ({ ...prev, [key]: newValue }));

        setSaving(true);

        await updateSystemSettings({ [key]: newValue });

        let settingName = key;
        if (key === "maintenanceMode") settingName = "Bakım Modu";
        if (key === "allowRegistrations") settingName = "Yeni Üye Alımı";
        if (key === "pushNotificationsEnabled") settingName = "Bildirim Sistemi";

        const statusText = newValue ? "AKTİF EDİLDİ" : "PASİF EDİLDİ";

        await logAction(
            currentUser.email,
            "SYSTEM_SETTING_CHANGE",
            `"${settingName}" özelliği ${statusText}.`,
            key
        );

        setTimeout(() => setSaving(false), 800);
    };

    if (loading) return <div className="p-10 text-center">Ayarlar yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            {/* BAŞLIK */}
            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-slate-200 p-2 rounded-lg text-slate-700"><Shield size={24}/></div>
                        Sistem Ayarları
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Yönetici profili ve uygulama kontrolleri</p>
                </div>

                {saving && (
                    <span className="text-green-600 text-sm font-bold flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm border border-green-100 animate-pulse">
             <Save size={16}/> Değişiklikler Kaydedildi
           </span>
                )}
            </div>

            {/* ANA PANEL (3 KOLONLU) */}
            <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex">

                {/* KOLON 1: PROFİL & EKİP (SOL) */}
                <div className="w-80 border-r border-gray-100 flex flex-col bg-slate-50/50">
                    <div className="p-6 border-b border-gray-100 text-center">
                        <div className="w-24 h-24 mx-auto bg-white border-4 border-slate-200 rounded-full flex items-center justify-center text-slate-600 font-bold text-3xl shadow-sm mb-3">
                            {currentUser?.email?.[0].toUpperCase()}
                        </div>
                        <h3 className="font-bold text-gray-800 text-lg">Admin</h3>
                        <p className="text-xs text-gray-500 break-all px-2">{currentUser?.email}</p>
                        <span className="inline-flex items-center gap-1 mt-3 px-3 py-1 bg-purple-100 text-purple-700 text-xs font-bold rounded-full border border-purple-200">
                    <Shield size={10}/> Süper Yönetici
                </span>
                    </div>

                    <div className="flex-1 p-6 overflow-y-auto">
                        <h4 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                            <Users size={14}/> Yetkili Ekip
                        </h4>
                        <div className="space-y-2">
                            {adminList.map((email, i) => (
                                <div key={i} className="flex items-center gap-2 p-2 bg-white border border-gray-100 rounded-lg shadow-sm">
                                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-[10px] text-white font-bold">
                                        {email[0].toUpperCase()}
                                    </div>
                                    <span className="text-xs text-gray-600 truncate">{email}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="p-4 border-t border-gray-200 bg-white">
                        <button
                            onClick={() => logout()}
                            className="w-full flex items-center justify-center gap-2 text-red-600 bg-red-50 hover:bg-red-100 py-2.5 rounded-xl font-bold transition text-sm"
                        >
                            <LogOut size={16}/> Oturumu Kapat
                        </button>
                    </div>
                </div>

                {/* KOLON 2: KONTROL PANELİ (ORTA) */}
                <div className="flex-1 flex flex-col border-r border-gray-100 bg-white">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                            <Power size={18} className="text-orange-500"/> Operasyonel Kontroller
                        </h2>
                    </div>

                    <div className="flex-1 p-8 space-y-6 overflow-y-auto custom-scrollbar">

                        {/* Switch 1 */}
                        <div className={`p-5 rounded-2xl border transition-all ${settings.maintenanceMode ? 'border-red-200 bg-red-50' : 'border-gray-100 bg-white hover:border-gray-300'}`}>
                            <div className="flex justify-between items-center">
                                <div className="flex gap-4">
                                    <div className={`p-3 rounded-xl ${settings.maintenanceMode ? 'bg-red-200 text-red-700' : 'bg-gray-100 text-gray-500'}`}>
                                        <Lock size={24}/>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-800">Bakım Modu</h3>
                                        <p className="text-sm text-gray-500 mt-1">Uygulama erişimini geçici olarak kapatır.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleToggle('maintenanceMode')}
                                    className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 ${settings.maintenanceMode ? 'bg-red-500' : 'bg-gray-200'}`}
                                >
                                    <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${settings.maintenanceMode ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </button>
                            </div>
                        </div>

                        {/* Switch 2 */}
                        <div className={`p-5 rounded-2xl border transition-all ${settings.allowRegistrations ? 'border-green-200 bg-green-50' : 'border-gray-100 bg-white hover:border-gray-300'}`}>
                            <div className="flex justify-between items-center">
                                <div className="flex gap-4">
                                    <div className={`p-3 rounded-xl ${settings.allowRegistrations ? 'bg-green-200 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                        <User size={24}/>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-800">Yeni Üye Alımı</h3>
                                        <p className="text-sm text-gray-500 mt-1">Yeni kullanıcıların kayıt olmasını sağlar.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleToggle('allowRegistrations')}
                                    className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 ${settings.allowRegistrations ? 'bg-green-500' : 'bg-gray-200'}`}
                                >
                                    <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${settings.allowRegistrations ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </button>
                            </div>
                        </div>

                        {/* Switch 3 */}
                        <div className={`p-5 rounded-2xl border transition-all ${settings.pushNotificationsEnabled ? 'border-blue-200 bg-blue-50' : 'border-gray-100 bg-white hover:border-gray-300'}`}>
                            <div className="flex justify-between items-center">
                                <div className="flex gap-4">
                                    <div className={`p-3 rounded-xl ${settings.pushNotificationsEnabled ? 'bg-blue-200 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                                        <Bell size={24}/>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-800">Bildirim Sistemi</h3>
                                        <p className="text-sm text-gray-500 mt-1">Global push bildirimlerini aktif/pasif yapar.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleToggle('pushNotificationsEnabled')}
                                    className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 ${settings.pushNotificationsEnabled ? 'bg-blue-500' : 'bg-gray-200'}`}
                                >
                                    <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${settings.pushNotificationsEnabled ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </button>
                            </div>
                        </div>

                    </div>
                </div>

                {/* KOLON 3: SİSTEM DURUMU (SAĞ) */}
                <div className="w-[320px] bg-slate-50 flex flex-col relative overflow-hidden border-l border-gray-100">
                    {/* Arka Plan Deseni */}
                    <div className="absolute inset-0 opacity-5 pointer-events-none"
                         style={{backgroundImage: 'radial-gradient(#64748b 1px, transparent 1px)', backgroundSize: '20px 20px'}}>
                    </div>

                    <div className="p-6 border-b border-gray-200 bg-white/50 backdrop-blur-sm z-10">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            <Server size={18} className="text-slate-500"/> Sunucu Durumu
                        </h3>
                    </div>

                    <div className="flex-1 p-6 flex flex-col items-center justify-center text-center z-10">

                        {/* Durum Göstergesi */}
                        <div className={`w-40 h-40 rounded-full flex items-center justify-center mb-6 shadow-xl transition-all duration-500 ${
                            settings.maintenanceMode
                                ? 'bg-red-100 shadow-red-200'
                                : 'bg-green-100 shadow-green-200'
                        }`}>
                            <div className={`w-32 h-32 rounded-full flex items-center justify-center bg-white shadow-inner`}>
                                <Activity size={48} className={settings.maintenanceMode ? 'text-red-500' : 'text-green-500'} />
                            </div>
                            {!settings.maintenanceMode && (
                                <div className="absolute w-40 h-40 rounded-full bg-green-400 opacity-20 animate-ping"></div>
                            )}
                        </div>

                        <h2 className="text-2xl font-bold text-slate-800 mb-1">
                            {settings.maintenanceMode ? "BAKIM MODU" : "SİSTEM AKTİF"}
                        </h2>
                        <p className="text-sm text-gray-500">
                            {settings.maintenanceMode
                                ? "Kullanıcılar uygulamaya erişemiyor."
                                : "Tüm servisler normal çalışıyor."}
                        </p>

                        {/* Alt Bilgiler */}
                        <div className="w-full mt-10 space-y-3">
                            <div className="flex justify-between text-xs text-gray-600 border-b border-gray-200 pb-2">
                                <span>Veritabanı</span>
                                <span className="flex items-center gap-1 text-green-600 font-bold"><CheckCircle size={10}/> Bağlı</span>
                            </div>
                            <div className="flex justify-between text-xs text-gray-600 border-b border-gray-200 pb-2">
                                <span>Depolama</span>
                                <span className="flex items-center gap-1 text-green-600 font-bold"><CheckCircle size={10}/> %12 Dolu</span>
                            </div>
                            <div className="flex justify-between text-xs text-gray-600 pb-2">
                                <span>Versiyon</span>
                                <span className="font-mono font-bold">v1.2.4</span>
                            </div>
                        </div>

                    </div>

                    <div className="p-4 text-center text-[10px] text-gray-400 bg-slate-100">
                        Saloon App Admin Panel &copy; 2025
                    </div>
                </div>

            </div>
        </div>
    );
}