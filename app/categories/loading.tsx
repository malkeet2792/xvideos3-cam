export default function CategoryLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 bg-[#050507] min-h-screen animate-pulse">
      <div className="h-8 w-56 bg-[#1c1c1c] mb-6" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 15 }).map((_, i) => (
          <div key={i} className="bg-[#12121c] border border-gray-800">
            <div className="aspect-video w-full bg-[#1e1e1e]" />
            <div className="p-3 space-y-2">
              <div className="h-4 w-full bg-white/10" />
              <div className="h-3 w-20 bg-[#1c1c1c]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
