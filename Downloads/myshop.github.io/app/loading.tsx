export default function Loading() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-accent-green/30 border-t-accent-green rounded-full animate-spin" />
        <p className="text-sm opacity-70">Loading...</p>
      </div>
    </div>
  );
}