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