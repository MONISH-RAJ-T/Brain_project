import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
    title: "Brain AI Gateway",
    description: "Centralized self-hosted AI Model Gateway — private OpenAI alternative.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body className="font-sans bg-zinc-950 text-white antialiased">
                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: {
                            background: "#18181b",
                            color: "#fafafa",
                            border: "1px solid #3f3f46",
                            borderRadius: "12px",
                            fontSize: "14px",
                        },
                    }}
                />
                {children}
            </body>
        </html>
    );
}
