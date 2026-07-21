export default function Loading() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-neutral-950">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-yellow-500/20 border-t-yellow-500 rounded-full animate-spin" />
                <p className="text-gray-400 text-sm font-light tracking-wider uppercase">Loading...</p>
            </div>
        </div>
    );
}
