import { createContext, useContext, useEffect, useState } from "react";
// Artık setAuthTenantId fonksiyonu firebase.js içinde var, hata vermeyecek.
import { auth, setAuthTenantId } from "../config/firebase";
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { DEFAULT_TENANT_ID } from "../config/tenants";

const AuthContext = createContext();

const TENANT_STORAGE_KEY = "saloon_admin_tenant_id";

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [tenantId, setTenantIdState] = useState(() => {
        try {
            return localStorage.getItem(TENANT_STORAGE_KEY) ?? DEFAULT_TENANT_ID;
        } catch {
            return DEFAULT_TENANT_ID;
        }
    });

    const adminEmails = [
        "yasingulsuyu@gmail.com",
        "ibrahim.yur@hotmail.com",
        "by.rafet.tanriverdi@gmail.com"
    ];

    function setTenantId(nextTenantId) {
        const normalized = nextTenantId ?? "";
        setTenantIdState(normalized);
        setAuthTenantId(normalized);
        try {
            localStorage.setItem(TENANT_STORAGE_KEY, normalized);
        } catch {
            // ignore
        }
    }

    async function login(email, password, nextTenantId = tenantId) {
        setAuthTenantId(nextTenantId);
        setTenantIdState(nextTenantId);
        try {
            localStorage.setItem(TENANT_STORAGE_KEY, nextTenantId ?? "");
        } catch {
            // ignore
        }

        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        const formattedEmail = user.email.toLowerCase().trim();

        if (adminEmails.includes(formattedEmail)) {
            console.log("✅ Admin Onayı Verildi.");
            setCurrentUser(user);
            return user;
        } else {
            console.warn("⛔ Yetkisiz Giriş.");
            await signOut(auth);
            throw new Error("Bu panele erişim yetkiniz yok!");
        }
    }

    async function register(email, password, nextTenantId = tenantId) {
        setAuthTenantId(nextTenantId);
        setTenantIdState(nextTenantId);
        try {
            localStorage.setItem(TENANT_STORAGE_KEY, nextTenantId ?? "");
        } catch {
            // ignore
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        const formattedEmail = user.email.toLowerCase().trim();
        if (adminEmails.includes(formattedEmail)) {
            setCurrentUser(user);
            return user;
        }

        await signOut(auth);
        throw new Error("Hesap oluşturuldu ancak bu panele erişim yetkiniz yok!");
    }

    function logout() {
        return signOut(auth);
    }

    useEffect(() => {
        setAuthTenantId(tenantId);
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
    }, [tenantId]);

    const value = {
        currentUser,
        login,
        logout,
        register,
        tenantId,
        setTenantId
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
}