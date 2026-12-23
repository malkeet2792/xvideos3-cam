export default function WatchLoading() {
  return (
    <div className="min-h-screen bg-black text-[#e5e5e5]">
      <main className="max-w-[1360px] mx-auto px-4 py-6">
        <div className="w-full aspect-video bg-[#12121c] rounded-xl animate-pulse mb-4" />
        <div className="h-7 w-3/4 bg-[#161622] rounded animate-pulse mb-2" />
        <div className="h-4 w-1/3 bg-[#12121c] rounded animate-pulse mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-7 sm:gap-x-5 sm:gap-y-7">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-video w-full bg-[#161622] rounded animate-pulse" />
              <div className="h-4 w-5/6 bg-[#161622] rounded animate-pulse" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
