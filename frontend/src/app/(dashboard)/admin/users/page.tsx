"use client";
import { useEffect, useState } from "react";
import { adminService } from "@/services/adminService";
import { Users, ShieldOff, ShieldCheck, Search } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminUsersPage() {
    const [users, setUsers] = useState<any[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        adminService.getAllUsers().then(setUsers).finally(() => setLoading(false));
    }, []);

    async function toggleUser(userId: number, isActive: boolean) {
        try {
            if (isActive) {
                await adminService.disableUser(userId);
                toast.success("User disabled");
            } else {
                await adminService.enableUser(userId);
                toast.success("User enabled");
            }
            setUsers(p => p.map(u => u.id === userId ? { ...u, is_active: !isActive } : u));
        } catch {
            toast.error("Action failed");
        }
    }

    const filtered = users.filter(u =>
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        u.full_name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div>
            <div className="mb-8">
                <div className="flex items-center gap-2 mb-1">
                    <Users size={22} className="text-violet-400" />
                    <h1 className="text-2xl font-bold text-white">User Management</h1>
                </div>
                <p className="text-zinc-400 text-sm">View, manage, and suspend user accounts.</p>
            </div>

            {/* Search */}
            <div className="relative mb-6">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none focus:border-violet-500 transition"
                />
            </div>

            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3, 4].map(i => <div key={i} className="glass rounded-xl h-16 animate-pulse" />)}
                </div>
            ) : (
                <div className="glass rounded-2xl border border-white/5 overflow-hidden">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-zinc-800 text-zinc-500 uppercase text-xs tracking-wider">
                                <th className="px-6 py-4 text-left">User</th>
                                <th className="px-6 py-4 text-left">Email</th>
                                <th className="px-6 py-4 text-left">Role</th>
                                <th className="px-6 py-4 text-left">Status</th>
                                <th className="px-6 py-4 text-left">Joined</th>
                                <th className="px-6 py-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/60">
                            {filtered.map(u => (
                                <tr key={u.id} className="hover:bg-zinc-800/30 transition-colors">
                                    <td className="px-6 py-4 font-medium text-white">{u.full_name}</td>
                                    <td className="px-6 py-4 text-zinc-400 font-mono text-xs">{u.email}</td>
                                    <td className="px-6 py-4">
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.role === "admin"
                                                ? "bg-violet-900/60 text-violet-300 border border-violet-700/40"
                                                : "bg-zinc-800 text-zinc-400"
                                            }`}>
                                            {u.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.is_active
                                                ? "bg-emerald-900/40 text-emerald-400"
                                                : "bg-red-900/40 text-red-400"
                                            }`}>
                                            {u.is_active ? "Active" : "Disabled"}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-zinc-500 text-xs">
                                        {new Date(u.created_at).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {u.role !== "admin" && (
                                            <button
                                                onClick={() => toggleUser(u.id, u.is_active)}
                                                className={`flex items-center gap-1.5 ml-auto px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${u.is_active
                                                        ? "bg-red-900/30 text-red-400 hover:bg-red-900/50"
                                                        : "bg-emerald-900/30 text-emerald-400 hover:bg-emerald-900/50"
                                                    }`}
                                            >
                                                {u.is_active
                                                    ? <><ShieldOff size={13} /> Disable</>
                                                    : <><ShieldCheck size={13} /> Enable</>
                                                }
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filtered.length === 0 && (
                        <p className="text-center text-zinc-500 py-12">No users found.</p>
                    )}
                </div>
            )}
        </div>
    );
}
