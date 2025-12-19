import { useState } from "react";
import Sidebar from "./Sidebar";

export default function Layout({ children }) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <div className="flex min-h-screen bg-gray-50">
            <Sidebar isCollapsed={isCollapsed} toggleSidebar={() => setIsCollapsed(!isCollapsed)} />

            <div
                className={`flex-1 transition-all duration-300 ease-in-out ${
                    isCollapsed ? "ml-20" : "ml-64"
                } p-8`}
            >
                {children}
            </div>
        </div>
    );
}