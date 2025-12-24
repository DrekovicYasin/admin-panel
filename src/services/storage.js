import { storage } from "../config/firebase";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";

/**
 * Dosya yükleme fonksiyonu
 * @param {File} file - Yüklenecek dosya objesi
 * @param {string} folder - Klasör adı (örn: "banners", "announcements")
 * @param {function} onProgress - (Opsiyonel) Yüzdelik ilerlemeyi döner
 * @returns {Promise<string>} - Yüklenen dosyanın URL'i
 */
export const uploadFile = (file, folder = "uploads", onProgress) => {
    return new Promise((resolve, reject) => {
        if (!file) {
            reject("Dosya seçilmedi");
            return;
        }

        // Dosya ismini benzersiz yap
        const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
        const storageRef = ref(storage, `${folder}/${fileName}`);

        const uploadTask = uploadBytesResumable(storageRef, file);

        uploadTask.on(
            "state_changed",
            (snapshot) => {
                // İlerleme yüzdesi
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                if (onProgress) onProgress(progress);
            },
            (error) => {
                // Hata durumu
                console.error("Yükleme hatası:", error);
                reject(error);
            },
            async () => {
                // Başarılı
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(downloadURL);
            }
        );
    });
};