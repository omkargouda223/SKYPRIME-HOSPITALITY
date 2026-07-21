import Link from "next/link";

export default function NotFound() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-black">
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-yellow-500/20 rounded-full blur-[100px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-[100px]" />
            <div className="relative z-10 text-center p-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl max-w-md w-full mx-4">
                <h1 className="text-8xl font-black bg-clip-text text-transparent bg-gradient-to-b from-yellow-400 to-yellow-600 mb-4">404</h1>
                <h2 className="text-2xl font-bold text-white mb-2">Page Not Found</h2>
                <p className="text-gray-400 mb-8 text-sm">The page you&apos;re looking for doesn&apos;t exist or has been moved.</p>
                <Link href="/" className="px-8 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-bold rounded-lg hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] transition inline-block">Return Home</Link>
            </div>
        </div>
    );
}
