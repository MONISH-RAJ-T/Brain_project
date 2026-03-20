"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import { authService } from "@/services/authService";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const [isAdmin, setIsAdmin] = useState(false);
    const [ready, setReady] = useState(false);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        authService.me()
            .then((user) => {
                const admin = user.role === "admin";
                setIsAdmin(admin);
                // Redirect admin away from user dashboard, and user away from admin
                if (admin && pathname.startsWith("/dashboard")) {
                    router.replace("/admin");
                } else if (!admin && pathname.startsWith("/admin")) {
                    router.replace("/dashboard");
                }
            })
            .catch(() => router.replace("/login"))
            .finally(() => setReady(true));
    }, [pathname]);

    if (!ready) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-950">
                <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-zinc-950">
            <Sidebar isAdmin={isAdmin} />
            <main className="flex-1 p-8 overflow-y-auto max-w-screen-xl">{children}</main>
        </div>
    );
}
