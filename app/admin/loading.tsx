export default function AdminLoading() {
  return (
    <div className="w-full space-y-6">
      <div className="fixed top-0 left-0 right-0 h-0.5 bg-slate-200 z-50 overflow-hidden">
        <div className="h-full bg-[#0891b2] w-1/3" />
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-2">
          <div className="h-7 w-56 bg-slate-200 rounded-lg" />
          <div className="h-4 w-80 bg-slate-200/70 rounded-md" />
        </div>
        <div className="h-9 w-32 bg-slate-200 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-44 rounded-xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 bg-slate-200 rounded-md" />
              <div className="h-5 w-12 bg-slate-100 rounded-md" />
            </div>
            <div className="space-y-2 pt-2">
              <div className="h-4 w-full bg-slate-100 rounded-md" />
              <div className="h-4 w-4/5 bg-slate-100 rounded-md" />
              <div className="h-4 w-2/3 bg-slate-100 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
