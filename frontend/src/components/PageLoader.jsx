export default function PageLoader({ fullScreen = false }) {
  return (
    <div className={`flex items-center justify-center ${fullScreen ? 'h-screen' : 'h-64'}`}>
      <div
        className="animate-spin rounded-full h-10 w-10 border-2 border-slate-200 border-t-[#166534]"
        role="status"
        aria-label="Chargement"
      />
    </div>
  );
}
