export default function Loading() {
  return (
    <div className="min-h-screen bg-black text-[#e5e5e5]">
      <main className="max-w-[1360px] mx-auto px-4 py-6">
        <div className="h-7 w-48 bg-[#161622] rounded animate-pulse mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-7 sm:gap-x-5 sm:gap-y-7">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-video w-full bg-[#161622] rounded animate-pulse" />
              <div className="h-4 w-5/6 bg-[#161622] rounded animate-pulse" />
              <div className="h-3 w-1/3 bg-[#121212] rounded animate-pulse" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
