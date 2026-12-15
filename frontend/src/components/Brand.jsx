import { useId } from 'react';

export default function Brand({ compact = false }) {
  const gradient = useId();
  return <span className="loco-brand">
    <svg viewBox="0 0 64 54" fill="none" aria-hidden="true">
      <defs><linearGradient id={gradient} x1="20" y1="0" x2="35" y2="54" gradientUnits="userSpaceOnUse"><stop stopColor="#ff8114" /><stop offset=".5" stopColor="#ff3828" /><stop offset="1" stopColor="#f50950" /></linearGradient></defs>
      <path d="M29 4c18-4 32 10 32 25 0 14-11 24-25 24-10 0-19-5-23-13H5a3 3 0 010-6h13a3 3 0 000-6H2a3 3 0 010-6h20a3 3 0 000-6H12a3 3 0 010-6h22l-5-6Z" fill={`url(#${gradient})`} />
      <circle cx="39" cy="30" r="16" fill="#070b10" /><ellipse cx="34" cy="30" rx="3" ry="6" fill="#ff3c34" /><ellipse cx="44" cy="30" rx="3" ry="6" fill="#ff3c34" />
    </svg>
    {!compact && <span>LOCO</span>}
  </span>;
}
