import { db } from "../config/firebase";
import { collection, getDocs, query, where, collectionGroup, orderBy, limit, doc, getDoc, serverTimestamp, addDoc, deleteDoc, updateDoc } from "firebase/firestore";

// 1. Tüm İşletme Sahiplerini Getir (business collection)
export const getBusinessOwners = async () => {
    try {
        const q = query(collection(db, "business"), where("role", "==", "business"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("İşletmeler çekilemedi:", error);
        return [];
    }
};

// 2. Bir kullanıcının dükkanlarını getir (stores collection -> ownerUid ile eşleştir)
export const getUserBusinesses = async (userId) => {
    try {
        const q = query(collection(db, "stores"), where("ownerUid", "==", userId));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Dükkan verisi çekilemedi:", error);
        return [];
    }
};

// 3. Bir dükkanın çalışanlarını getir (stores -> {storeId} -> employees)
export const getEmployees = async (userId, storeId) => {
    try {
        // userId parametresine artık gerek yok çünkü employees doğrudan store altında.
        const subColRef = collection(db, "stores", storeId, "employees");
        const snapshot = await getDocs(subColRef);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Çalışanlar çekilemedi:", error);
        return [];
    }
};

// 4. Bir dükkanın randevularını getir (stores -> {storeId} -> appointments)
export const getStoreAppointments = async (storeId) => {
    try {
        const subColRef = collection(db, "stores", storeId, "appointments");
        const snapshot = await getDocs(subColRef);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Randevular çekilemedi:", error);
        return [];
    }
};

// 5. Bir dükkanın hizmetlerini getir (stores -> {storeId} -> services)
export const getStoreServices = async (storeId) => {
    try {
        const subColRef = collection(db, "stores", storeId, "services");
        const snapshot = await getDocs(subColRef);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Hizmetler çekilemedi:", error);
        return [];
    }
};

// 6. Bir dükkanın ürünlerini getir (stores -> {storeId} -> products)
export const getStoreProducts = async (storeId) => {
    try {
        const subColRef = collection(db, "stores", storeId, "products");
        const snapshot = await getDocs(subColRef);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Ürünler çekilemedi:", error);
        return [];
    }
};

// 7. SİSTEMDEKİ SON RANDEVULARI GETİR
export const getAllAppointments = async (limitCount = 50) => {
    try {
        const appointmentsRef = collectionGroup(db, 'appointments');
        const q = query(appointmentsRef, orderBy('reservationStartTimestamp', 'desc'), limit(limitCount));

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            referencePath: doc.ref.path // <--- KRİTİK NOKTA: Belgenin tam yolunu kaydediyoruz
        }));
    } catch (error) {
        console.error("Global randevular çekilemedi:", error);
        return [];
    }
};

// 8. TÜM MÜŞTERİLERİ GETİR (users collection)
export const getAllUsers = async () => {
    try {
        const usersRef = collection(db, "users");
        const snapshot = await getDocs(usersRef);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Kullanıcılar çekilemedi:", error);
        return [];
    }
};

// ...

// 9. KULLANICININ ALT KOLEKSİYONLARINI GETİR
export const getUserSubData = async (userId, subCollectionName) => {
    try {
        const subColRef = collection(db, "users", userId, subCollectionName);
        const snapshot = await getDocs(subColRef);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error(`${subCollectionName} verisi çekilemedi:`, error);
        return [];
    }
};

// 10. ID İLE TEK KULLANICI GETİR
export const getUserById = async (userId) => {
    try {
        const docRef = doc(db, "users", userId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
        } else {
            return null;
        }
    } catch (error) {
        console.error("Kullanıcı detayı çekilemedi:", error);
        return null;
    }
};

// 11. SİSTEM AYARLARINI GETİR
export const getSystemSettings = async () => {
    try {
        const docRef = doc(db, "system", "general");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data();
        } else {
            // Eğer ayar yoksa varsayılan oluştur
            return { maintenanceMode: false, allowRegistrations: true };
        }
    } catch (error) {
        console.error("Ayarlar çekilemedi:", error);
        return { maintenanceMode: false, allowRegistrations: true };
    }
};

// 12. SİSTEM AYARINI GÜNCELLE
export const updateSystemSettings = async (newSettings) => {
    try {
        const docRef = doc(db, "system", "general");
        await setDoc(docRef, newSettings, { merge: true });
        return true;
    } catch (error) {
        console.error("Ayar güncellenemedi:", error);
        return false;
    }
};

// 13. RANDEVU DURUMUNU GÜNCELLE
export const updateAppointmentStatus = async (docPath, newStatus) => {
    try {
        // docPath: "stores/storeId/appointments/aptId" gibi bir string
        const docRef = doc(db, docPath);
        await updateDoc(docRef, {
            status: newStatus,
            // İptal edilirse, iptal edilme zamanını da yazalım (İsteğe bağlı)
            updatedAt: new Date()
        });
        return true;
    } catch (error) {
        console.error("Güncelleme hatası:", error);
        return false;
    }
};

// 14. KULLANICIYA BİLDİRİM GÖNDER
export const sendUserNotification = async (userId, title, body) => {
    try {
        const notifRef = collection(db, "users", userId, "notifications");
        await addDoc(notifRef, {
            title: title,
            body: body,
            createdAt: serverTimestamp(), // Firebase sunucu saati
            read: false,
            type: "admin_message" // Mobil uygulama bunu özel bir ikonla gösterebilir
        });
        return true;
    } catch (error) {
        console.error("Bildirim hatası:", error);
        return false;
    }
};

// 15. TÜM YORUMLARI GETİR (Global)
export const getAllReviews = async (limitCount = 50) => {
    try {
        const reviewsRef = collectionGroup(db, 'reviews');
        // En yeni yorum en başta
        const q = query(reviewsRef, orderBy('createdAt', 'desc'), limit(limitCount));

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            referencePath: doc.ref.path // Silmek için tam yol lazım
        }));
    } catch (error) {
        console.error("Yorumlar çekilemedi:", error);
        return [];
    }
};

// 16. YORUM SİL
export const deleteReview = async (docPath) => {
    try {
        const docRef = doc(db, docPath);
        await deleteDoc(docRef);
        return true;
    } catch (error) {
        console.error("Yorum silinemedi:", error);
        return false;
    }
};

// 17. İŞLETME ONAY DURUMUNU GÜNCELLE
export const updateBusinessVerification = async (userId, isVerified) => {
    try {
        const docRef = doc(db, "business", userId); // Senin ana koleksiyonun 'business' idi
        await updateDoc(docRef, {
            isVerified: isVerified
        });
        return true;
    } catch (error) {
        console.error("İşletme durumu güncellenemedi:", error);
        return false;
    }
};

// 18. İŞLETME KAYDINI SİL (REDDET)
export const deleteBusiness = async (userId) => {
    try {
        const docRef = doc(db, "business", userId);
        await deleteDoc(docRef);
        return true;
    } catch (error) {
        console.error("İşletme silinemedi:", error);
        return false;
    }
};

// 19. TÜM DUYURULARI GETİR
export const getAnnouncements = async () => {
    try {
        const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Duyurular çekilemedi:", error);
        return [];
    }
};

// 20. YENİ DUYURU OLUŞTUR
export const createAnnouncement = async (title, body, imageUrl = null, code = null) => {
    try {
        await addDoc(collection(db, "announcements"), {
            title,
            body,
            imageUrl,
            code, // <-- YENİ EKLENDİ
            createdAt: serverTimestamp(),
            isActive: true
        });
        return true;
    } catch (error) {
        console.error("Duyuru oluşturulamadı:", error);
        return false;
    }
};

// 21. DUYURU SİL
export const deleteAnnouncement = async (id) => {
    try {
        await deleteDoc(doc(db, "announcements", id));
        return true;
    } catch (error) {
        console.error("Duyuru silinemedi:", error);
        return false;
    }
};

// 22. BANNERLARI GETİR (Sıraya Göre)
export const getBanners = async () => {
    try {
        const q = query(collection(db, "banners"), orderBy("order", "asc"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Bannerlar çekilemedi:", error);
        return [];
    }
};

// 23. YENİ BANNER OLUŞTUR
export const createBanner = async (data) => {
    try {
        await addDoc(collection(db, "banners"), {
            ...data,
            createdAt: serverTimestamp(),
            isActive: true
        });
        return true;
    } catch (error) {
        console.error("Banner oluşturulamadı:", error);
        return false;
    }
};

// 24. BANNER SİL
export const deleteBanner = async (id) => {
    try {
        await deleteDoc(doc(db, "banners", id));
        return true;
    } catch (error) {
        console.error("Banner silinemedi:", error);
        return false;
    }
};

// 25. BANNER GÜNCELLE
export const updateBanner = async (id, updatedData) => {
    try {
        const docRef = doc(db, "banners", id);
        // updatedData içinde ne varsa (title, image vs.) sadece onları günceller
        await updateDoc(docRef, updatedData);
        return true;
    } catch (error) {
        console.error("Banner güncellenemedi:", error);
        return false;
    }
};

// ... (importlar aynı)

// 25. DESTEK TALEPLERİNİ GETİR
export const getSupportTickets = async (status = "open") => {
    try {
        const q = query(
            collection(db, "support_tickets"),
            where("status", "==", status),
            orderBy("createdAt", "desc")
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Destek talepleri çekilemedi:", error);
        return [];
    }
};

// 26. TALEBE CEVAP YAZ (Alt koleksiyon olarak mesaj ekle)
export const replyToTicket = async (ticketId, message, adminName = "Admin") => {
    try {
        // 1. Mesajı ticket'ın altına ekle
        await addDoc(collection(db, "support_tickets", ticketId, "messages"), {
            text: message,
            sender: "admin", // veya 'user'
            senderName: adminName,
            createdAt: serverTimestamp()
        });

        // 2. Ticket'ın "son güncelleme" tarihini değiştir
        await updateDoc(doc(db, "support_tickets", ticketId), {
            updatedAt: serverTimestamp(),
            hasUnreadMessage: true // Kullanıcı görsün diye
        });

        return true;
    } catch (error) {
        console.error("Cevap gönderilemedi:", error);
        return false;
    }
};

// 27. TALEBİN MESAJLARINI GETİR
export const getTicketMessages = async (ticketId) => {
    try {
        const q = query(
            collection(db, "support_tickets", ticketId, "messages"),
            orderBy("createdAt", "asc")
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Mesajlar çekilemedi:", error);
        return [];
    }
};

// 28. TALEBİ KAPAT / ÇÖZÜLDÜ İŞARETLE
export const closeTicket = async (ticketId) => {
    try {
        await updateDoc(doc(db, "support_tickets", ticketId), {
            status: "closed",
            closedAt: serverTimestamp()
        });
        return true;
    } catch (error) {
        console.error("Talep kapatılamadı:", error);
        return false;
    }
};

// 29. HARİTA İÇİN TÜM DÜKKANLARI GETİR
export const getStoresForMap = async () => {
    try {
        const q = query(collection(db, "stores"));
        const snapshot = await getDocs(q);

        // Sadece koordinatı olanları filtrele ve temizle
        return snapshot.docs
            .map(doc => {
                const data = doc.data();
                // Koordinat formatı bazen değişebilir, iki ihtimali de kontrol edelim:
                // 1. location.geopoint (Firestore GeoPoint)
                // 2. latitude / longitude (Düz alanlar)

                let lat = null;
                let lng = null;

                if (data.location?.geopoint) {
                    lat = data.location.geopoint._lat || data.location.geopoint.latitude;
                    lng = data.location.geopoint._long || data.location.geopoint.longitude;
                } else if (data.latitude && data.longitude) {
                    lat = data.latitude;
                    lng = data.longitude;
                }

                return { id: doc.id, ...data, lat, lng };
            })
            .filter(store => store.lat && store.lng); // Koordinatı olmayanları at
    } catch (error) {
        console.error("Harita verileri çekilemedi:", error);
        return [];
    }
};

// 30. LOG KAYDI OLUŞTUR (Bu fonksiyonu diğer sayfalarda çağıracağız)
export const logAction = async (adminEmail, actionType, description, targetId = null) => {
    try {
        await addDoc(collection(db, "audit_logs"), {
            adminEmail,       // İşlemi yapan kişi
            actionType,       // Örn: "DELETE_REVIEW", "APPROVE_BUSINESS"
            description,      // Örn: "Ahmet Yılmaz'ın yorumu silindi."
            targetId,         // Etkilenen öğenin ID'si
            createdAt: serverTimestamp()
        });
    } catch (error) {
        console.error("Log tutulamadı:", error); // Log tutulamazsa akışı bozmasın, sadece konsola yazsın
    }
};

// 31. LOGLARI GETİR
export const getAuditLogs = async (limitCount = 100) => {
    try {
        const q = query(collection(db, "audit_logs"), orderBy("createdAt", "desc"), limit(limitCount));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Loglar çekilemedi:", error);
        return [];
    }
};

// 32. GENEL GÜNCELLEME FONKSİYONU (Her şey için)
export const updateDocument = async (collectionName, docId, data) => {
    try {
        const docRef = doc(db, collectionName, docId);
        await updateDoc(docRef, data);
        return true;
    } catch (error) {
        console.error(`${collectionName} güncellenemedi:`, error);
        return false;
    }
};

// 33. KATEGORİLERİ GETİR
export const getCategories = async () => {
    try {
        const q = query(collection(db, "categories"), orderBy("order", "asc"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Kategoriler çekilemedi:", error);
        return [];
    }
};

// 34. KATEGORİ EKLE / GÜNCELLE / SİL
export const createCategory = async (data) => {
    try {
        await addDoc(collection(db, "categories"), {
            ...data,
            createdAt: serverTimestamp()
        });
        return true;
    } catch (error) {
        console.error("Kategori eklenemedi:", error);
        return false;
    }
};

export const updateCategory = async (id, data) => {
    try {
        await updateDoc(doc(db, "categories", id), data);
        return true;
    } catch (error) {
        console.error("Kategori güncellenemedi:", error);
        return false;
    }
};

export const deleteCategory = async (id) => {
    try {
        await deleteDoc(doc(db, "categories", id));
        return true;
    } catch (error) {
        console.error("Kategori silinemedi:", error);
        return false;
    }
};

// 35. PAKETLERİ GETİR
export const getSubscriptionPlans = async () => {
    try {
        const q = query(collection(db, "subscription_plans"), orderBy("price", "asc")); // Fiyata göre sıralı
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Paketler çekilemedi:", error);
        return [];
    }
};

// 36. PAKET OLUŞTUR
export const createSubscriptionPlan = async (data) => {
    try {
        await addDoc(collection(db, "subscription_plans"), {
            ...data,
            createdAt: serverTimestamp(),
            isActive: true
        });
        return true;
    } catch (error) {
        console.error("Paket oluşturulamadı:", error);
        return false;
    }
};

// 37. PAKET SİL
export const deleteSubscriptionPlan = async (id) => {
    try {
        await deleteDoc(doc(db, "subscription_plans", id));
        return true;
    } catch (error) {
        console.error("Paket silinemedi:", error);
        return false;
    }
};

// 38. PAKET GÜNCELLE
export const updateSubscriptionPlan = async (id, data) => {
    try {
        const docRef = doc(db, "subscription_plans", id);
        await updateDoc(docRef, data);
        return true;
    } catch (error) {
        console.error("Paket güncellenemedi:", error);
        return false;
    }
};

// 39. ABONELİKLERİ GETİR
export const getSubscriptions = async () => {
    try {
        const q = query(collection(db, "subscriptions"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Abonelikler çekilemedi:", error);
        return [];
    }
};

// 40. YENİ ABONELİK TANIMLA (Manuel)
export const assignSubscription = async (businessId, businessName, plan, durationDays) => {
    try {
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(startDate.getDate() + durationDays);

        // 1. Abonelik Kaydı
        await addDoc(collection(db, "subscriptions"), {
            businessId,
            businessName,
            planName: plan.name,
            price: plan.price,
            status: "active",
            startDate: serverTimestamp(),
            endDate: endDate, // Bitiş tarihi
            createdAt: serverTimestamp()
        });

        // 2. İşlem Kaydı (Transaction) - Raporda görünsün diye
        await addDoc(collection(db, "transactions"), {
            businessId,
            businessName,
            amount: plan.price,
            description: `Yönetici tarafından atandı: ${plan.name}`,
            type: "income",
            date: serverTimestamp()
        });

        return true;
    } catch (error) {
        console.error("Abonelik atanamadı:", error);
        return false;
    }
};

// 41. İŞLEMLERİ (GELİR) GETİR
export const getTransactions = async () => {
    try {
        const q = query(collection(db, "transactions"), orderBy("date", "desc"), limit(50));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("İşlemler çekilemedi:", error);
        return [];
    }
};

// 42. ADMİN BİLDİRİMLERİNİ GETİR
export const getAdminNotifications = async () => {
    try {
        const q = query(collection(db, "admin_notifications"), orderBy("createdAt", "desc"), limit(50));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Bildirimler çekilemedi:", error);
        return [];
    }
};

// 43. BİLDİRİMİ OKUNDU YAP
export const markNotificationRead = async (id) => {
    try {
        await updateDoc(doc(db, "admin_notifications", id), { isRead: true });
        return true;
    } catch (error) {
        console.error("Okundu yapılamadı:", error);
        return false;
    }
};

// 44. BİLDİRİM SİL
export const deleteNotification = async (id) => {
    try {
        await deleteDoc(doc(db, "admin_notifications", id));
        return true;
    } catch (error) {
        console.error("Silinemedi:", error);
        return false;
    }
};

// 45. TEST İÇİN: SAHTE BİLDİRİM OLUŞTURUR (Sistem tarafından tetiklenmiş gibi)
export const createTestNotification = async (type) => {
    const types = {
        user: { title: "Yeni Kullanıcı", body: "Ahmet sisteme kayıt oldu.", icon: "user" },
        order: { title: "Yeni Ödeme", body: "Gold Paket satın alındı (499 TL).", icon: "money" },
        alert: { title: "Sistem Uyarısı", body: "Veritabanı kullanımı %80'e ulaştı.", icon: "alert" },
        support: { title: "Yeni Destek Talebi", body: "Mustafa Bey acil yardım istiyor.", icon: "support" }
    };

    const data = types[type] || types.user;

    try {
        await addDoc(collection(db, "admin_notifications"), {
            ...data,
            isRead: false,
            createdAt: serverTimestamp()
        });
        return true;
    } catch (error) {
        return false;
    }
};

// 46. KUPONLARI GETİR
export const getCoupons = async () => {
    try {
        const q = query(collection(db, "coupons"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Kuponlar çekilemedi:", error);
        return [];
    }
};

// 47. KUPON OLUŞTUR
export const createCoupon = async (data) => {
    try {
        await addDoc(collection(db, "coupons"), {
            ...data,
            usageCount: 0, // Henüz kimse kullanmadı
            isActive: true,
            createdAt: serverTimestamp()
        });
        return true;
    } catch (error) {
        console.error("Kupon oluşturulamadı:", error);
        return false;
    }
};

// 48. KUPON SİL
export const deleteCoupon = async (id) => {
    try {
        await deleteDoc(doc(db, "coupons", id));
        return true;
    } catch (error) {
        console.error("Kupon silinemedi:", error);
        return false;
    }
};

// 49. KUPON DURUMUNU DEĞİŞTİR (Aktif/Pasif)
export const toggleCouponStatus = async (id, currentStatus) => {
    try {
        await updateDoc(doc(db, "coupons", id), { isActive: !currentStatus });
        return true;
    } catch (error) {
        return false;
    }
};

// 50. KARA LİSTEYİ GETİR
export const getBlacklist = async () => {
    try {
        const q = query(collection(db, "blacklist"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Kara liste çekilemedi:", error);
        return [];
    }
};

// 51. KARA LİSTEYE EKLE (BANLA)
export const addToBlacklist = async (data) => {
    try {
        // Önce var mı diye bakabiliriz ama şimdilik direkt ekleyelim
        await addDoc(collection(db, "blacklist"), {
            ...data,
            createdAt: serverTimestamp()
        });
        return true;
    } catch (error) {
        console.error("Banlama başarısız:", error);
        return false;
    }
};

// 52. KARA LİSTEDEN ÇIKAR (AFFET)
export const removeFromBlacklist = async (id) => {
    try {
        await deleteDoc(doc(db, "blacklist", id));
        return true;
    } catch (error) {
        console.error("Ban kaldırılamadı:", error);
        return false;
    }
};