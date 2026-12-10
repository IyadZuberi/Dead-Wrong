import type { Hat } from "@/lib/types";

export function Blob({ color, hat, ghost = false, size = 64 }: { color: string; hat: Hat; ghost?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden style={{ opacity: ghost ? 0.6 : 1, filter: ghost ? "drop-shadow(0 0 8px #8fa8ff)" : undefined }}>
      <path d="M12 62c-4-22 6-44 28-44s32 22 28 44c-2 8-14 10-28 10S14 70 12 62z" fill={ghost ? "#cfd8ff" : color} stroke="#0e0830" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="30" cy="46" r="7" fill="#fff8e7" stroke="#0e0830" strokeWidth="3" />
      <circle cx="50" cy="46" r="7" fill="#fff8e7" stroke="#0e0830" strokeWidth="3" />
      {ghost ? (<><path d="M27 43l6 6M33 43l-6 6M47 43l6 6M53 43l-6 6" stroke="#0e0830" strokeWidth="3" strokeLinecap="round" /></>) : (<><circle cx="31" cy="47" r="3" fill="#0e0830" /><circle cx="51" cy="47" r="3" fill="#0e0830" /></>)}
      {hat === "crown" && <path d="M22 20l6-10 6 8 6-12 6 12 6-8 6 10z" fill="#ffd93d" stroke="#0e0830" strokeWidth="3" strokeLinejoin="round" />}
      {hat === "cone" && <path d="M28 22L40 0l12 22z" fill="#ff4fa3" stroke="#0e0830" strokeWidth="3" strokeLinejoin="round" />}
      {hat === "propeller" && <><rect x="30" y="14" width="20" height="8" rx="3" fill="#35e0ff" stroke="#0e0830" strokeWidth="3" /><path d="M20 8h40" stroke="#0e0830" strokeWidth="4" strokeLinecap="round" /><path d="M40 8v6" stroke="#0e0830" strokeWidth="3" /></>}
      {hat === "mug" && <><rect x="28" y="6" width="22" height="18" rx="3" fill="#fff8e7" stroke="#0e0830" strokeWidth="3" /><path d="M50 10h5a4 4 0 010 10h-5" fill="none" stroke="#0e0830" strokeWidth="3" /></>}
      {hat === "traffic" && <><path d="M32 22l4-18h8l4 18z" fill="#ff9a3d" stroke="#0e0830" strokeWidth="3" strokeLinejoin="round" /><path d="M34 14h12" stroke="#fff8e7" strokeWidth="3" /></>}
    </svg>
  );
}
