import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-cine-bg text-cine-text flex flex-col items-center justify-center p-6 text-center">
      <span className="font-mono text-xs text-cine-lime tracking-widest uppercase mb-2">404 • SIGNAL LOST</span>
      <h1 className="font-space font-black text-4xl mb-4">PAGE NOT FOUND</h1>
      <p className="text-zinc-400 font-inter text-sm max-w-md mb-6">
        The coordinates you entered do not correspond to any active cinema feed or surveillance radar.
      </p>
      <Link
        href="/"
        className="px-6 py-2.5 bg-cine-lime text-black font-space font-black text-xs uppercase tracking-wider border border-black shadow-brutal hover:bg-white transition-colors"
      >
        RETURN TO RADAR
      </Link>
    </div>
  );
}
