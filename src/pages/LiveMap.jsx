import { useEffect, useState } from "react";
import { getStoresForMap } from "../services/firestore";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Search, MapPin, Navigation, ExternalLink, Globe } from "lucide-react"; // Globe ikonu eklendi
import { Link } from "react-router-dom";
import L from "leaflet";

// Leaflet varsayılan ikon düzeltmesi
import iconMarker from 'leaflet/dist/images/marker-icon.png';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl: iconMarker,
    iconRetinaUrl: iconRetina,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Haritayı hareket ettiren bileşen
function FlyToLocation({ target }) {
    const map = useMap();
    useEffect(() => {
        if (target) {
            map.flyTo([target.lat, target.lng], 15, { duration: 2 });
        }
    }, [target, map]);
    return null;
}

export default function LiveMap() {
    const [stores, setStores] = useState([]);
    const [selectedStore, setSelectedStore] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetch() {
            const data = await getStoresForMap();
            setStores(data);
            setLoading(false);
        }
        fetch();
    }, []);

    const filteredStores = stores.filter(s =>
        s.name && s.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) return <div className="p-10 text-center">Harita yükleniyor...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">

            {/* --- BAŞLIK ALANI (YENİ EKLENDİ) --- */}
            <div className="flex justify-between items-center mb-4 px-1">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <div className="bg-sky-100 p-2 rounded-lg text-sky-600"><Globe size={24}/></div>
                        Canlı Harita
                    </h1>
                    <p className="text-gray-500 text-sm ml-12">Tüm işletmelerin anlık konumlarını izle</p>
                </div>
            </div>

            {/* ANA İÇERİK */}
            <div className="flex flex-1 gap-4 overflow-hidden">

                {/* SOL: DÜKKAN LİSTESİ */}
                <div className="w-80 bg-white rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-gray-100 bg-gray-50">
                        <h2 className="font-bold text-slate-800 flex items-center gap-2 mb-3">
                            <MapPin size={20} className="text-slate-600"/> Lokasyonlar
                        </h2>
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
                            <input
                                type="text"
                                placeholder="Dükkan ara..."
                                className="w-full border rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-sky-400 outline-none"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
                        {filteredStores.map(store => (
                            <div
                                key={store.id}
                                onClick={() => setSelectedStore(store)}
                                className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition border ${
                                    selectedStore?.id === store.id
                                        ? 'bg-sky-50 border-sky-300 shadow-sm'
                                        : 'bg-white border-transparent hover:border-gray-200 hover:bg-gray-50'
                                }`}
                            >
                                <div className="w-10 h-10 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                                    {store.media?.gallery?.logoUrl ? (
                                        <img src={store.media.gallery.logoUrl} className="w-full h-full object-cover"/>
                                    ) : (
                                        <MapPin size={20} className="m-auto mt-2 text-gray-400"/>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-sm text-gray-800 truncate">{store.name}</h4>
                                    <p className="text-[10px] text-gray-500 truncate">
                                        {typeof store.address === 'object' ? store.address.district : 'Konum'}
                                    </p>
                                </div>
                                <Navigation size={16} className={`text-gray-400 ${selectedStore?.id === store.id ? 'text-sky-600' : ''}`}/>
                            </div>
                        ))}
                    </div>
                    <div className="p-3 bg-gray-50 text-center text-xs text-gray-400 border-t">
                        Toplam {stores.length} lokasyon
                    </div>
                </div>

                {/* SAĞ: HARİTA (GRİ TEMA) */}
                <div className="flex-1 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden relative z-0">
                    <MapContainer
                        center={[39.9207, 32.8541]}
                        zoom={6}
                        scrollWheelZoom={true}
                        className="w-full h-full"
                    >
                        {/* CARTO DB LIGHT */}
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
                            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                        />

                        <FlyToLocation target={selectedStore} />

                        {stores.map(store => (
                            <Marker
                                key={store.id}
                                position={[store.lat, store.lng]}
                                eventHandlers={{
                                    click: () => setSelectedStore(store),
                                }}
                            >
                                <Popup className="custom-popup">
                                    <div className="text-center w-40">
                                        <div className="w-full h-24 bg-gray-100 rounded-lg mb-2 overflow-hidden border border-gray-200">
                                            {store.media?.coverUrls?.[0] ? (
                                                <img src={store.media.coverUrls[0]} className="w-full h-full object-cover"/>
                                            ) : (
                                                <div className="pt-8 text-gray-400 text-xs">Görsel Yok</div>
                                            )}
                                        </div>
                                        <h3 className="font-bold text-sm text-slate-800 mb-1">{store.name}</h3>

                                        {/* DETAYA GİT LİNKİ */}
                                        <Link
                                            to={`/business/${store.ownerUid}`}
                                            className="flex items-center justify-center gap-1 w-full bg-blue-600 !text-white text-[10px] py-1.5 rounded-md hover:bg-blue-700 transition shadow-sm font-medium no-underline"
                                        >
                                            <ExternalLink size={10} className="!text-white"/> Detaya Git
                                        </Link>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                </div>

            </div>
        </div>
    );
}