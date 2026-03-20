"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard, Key, BarChart2, Cpu, Users, LogOut, Settings, Server, FlaskConical,
} from "lucide-react";
import { authService } from "@/services/authService";

const userNav = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/keys", label: "API Keys", icon: Key },
    { href: "/dashboard/usage", label: "Usage & Billing", icon: BarChart2 },
    { href: "/dashboard/models", label: "Models", icon: Cpu },
    { href: "/user/playground", label: "Playground", icon: FlaskConical },
];

const adminNav = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/models", label: "Manage Models", icon: Cpu },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/containers", label: "Containers", icon: Server },
    { href: "/user/playground", label: "Playground", icon: FlaskConical },
];

interface SidebarProps {
    isAdmin?: boolean;
}

export default function Sidebar({ isAdmin = false }: SidebarProps) {
    const pathname = usePathname();
    const nav = isAdmin ? adminNav : userNav;

    return (
        <aside className="flex flex-col w-64 min-h-screen shrink-0 border-r border-zinc-800 bg-zinc-900/60 backdrop-blur-xl px-4 py-6">
            {/* Logo */}
            <div className="flex items-center gap-3 px-2 mb-8">
                <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-lg">
                    🧠
                </div>
                <div>
                    <span className="text-lg font-bold gradient-text">Brain</span>
                    {isAdmin && (
                        <span className="ml-2 text-xs bg-violet-900/60 text-violet-300 px-1.5 py-0.5 rounded-md border border-violet-700/40">
                            Admin
                        </span>
                    )}
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-1">
                <p className="text-xs font-semibold text-zinc-600 uppercase tracking-widest px-3 mb-2">
                    {isAdmin ? "Admin" : "Menu"}
                </p>
                {nav.map(({ href, label, icon: Icon }) => {
                    const active = pathname === href || pathname.startsWith(href + "/");
                    return (
                        <Link
                            key={href}
                            href={href}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${active
                                ? "nav-active text-white"
                                : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                                }`}
                        >
                            <Icon size={17} className={active ? "text-white" : "text-zinc-500 group-hover:text-white transition-colors"} />
                            {label}
                        </Link>
                    );
                })}
            </nav>

            {/* Bottom */}
            <div className="mt-auto border-t border-zinc-800 pt-4 space-y-1">
                <Link
                    href="/settings"
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white transition-all"
                >
                    <Settings size={17} className="text-zinc-500" /> Settings
                </Link>
                <button
                    onClick={() => authService.logout()}
                    className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-zinc-400 hover:bg-red-950/50 hover:text-red-400 transition-all"
                >
                    <LogOut size={17} className="text-zinc-500" /> Logout
                </button>
            </div>
        </aside>
    );
}
