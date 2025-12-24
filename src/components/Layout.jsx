import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function Layout({ children }) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <div className="flex min-h-screen bg-gray-50">
            {/* Sidebar */}
            <Sidebar isCollapsed={isCollapsed} toggleSidebar={() => setIsCollapsed(!isCollapsed)} />

            {/* İçerik Alanı */}
            <div
                className={`flex-1 flex flex-col transition-all duration-300 ease-in-out ${
                    isCollapsed ? "ml-20" : "ml-64"
                }`}
            >
                {/* HEADER (ÜST ÇUBUK) - Buraya eklendi */}
                <Header toggleSidebar={() => setIsCollapsed(!isCollapsed)} />

                {/* Sayfa İçeriği */}
                <div className="p-8 overflow-x-hidden">
                    {children}
                </div>
            </div>
        </div>
    );
}