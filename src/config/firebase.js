import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyDBqudxtAtfHQ9YVB-9u2gH2fZkemTb_eg",
    authDomain: "saloonapp-78b00.firebaseapp.com",
    projectId: "saloonapp-78b00",
    storageBucket: "saloonapp-78b00.firebasestorage.app",
    messagingSenderId: "471247774127",
    appId: "1:471247774127:web:25d48fbd391773e6c4cf5a",
    measurementId: "G-NE3X63057P"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export function setAuthTenantId(tenantId) {
    auth.tenantId = tenantId ? String(tenantId) : null;
}
