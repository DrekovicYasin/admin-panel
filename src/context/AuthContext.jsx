import { createContext, useContext, useEffect, useState } from "react";
import { auth } from "../config/firebase";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";

const AuthContext = createContext();

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const adminEmails = [
        "yasingulsuyu@gmail.com",
        "ibrahim.yur@hotmail.com",
        "by.rafet.tanriverdi@gmail.com"
    ];

    async function login(email, password) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        const formattedEmail = user.email.toLowerCase().trim();

        if (adminEmails.includes(formattedEmail)) {
            console.log("✅ Admin Onayı Verildi.");
            // Hız sorunu için state'i manuel güncelliyoruz
            setCurrentUser(user);
            return user;
        } else {
            console.warn("⛔ Yetkisiz Giriş.");
            await signOut(auth);
            throw new Error("Bu panele erişim yetkiniz yok!");
        }
    }

    function logout() {
        return signOut(auth);
    }

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                const formattedEmail = user.email.toLowerCase().trim();
                if (adminEmails.includes(formattedEmail)) {
                    setCurrentUser(user);
                } else {
                    signOut(auth);
                    setCurrentUser(null);
                }
            } else {
                setCurrentUser(null);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    // HATA BURADAYDI: value değişkenini düzgün tanımladık
    const value = {
        currentUser,
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
}