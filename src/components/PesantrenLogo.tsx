interface PesantrenLogoProps {
  className?: string;
  variant?: 'gold' | 'dark';
}

export function PesantrenLogo({ className = 'w-10 h-10', variant = 'gold' }: PesantrenLogoProps) {
  const stroke = variant === 'gold' ? '#d4af37' : '#064e3b';
  const fill = variant === 'gold' ? '#f5e6b3' : '#064e3b';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Lambang PP Miftahul Ulum Kalisat"
    >
      {/* Octagonal Islamic Star Frame */}
      <rect
        x="12"
        y="12"
        width="40"
        height="40"
        rx="4"
        stroke={stroke}
        strokeWidth="2.5"
      />
      <rect
        x="12"
        y="12"
        width="40"
        height="40"
        rx="4"
        transform="rotate(45 32 32)"
        stroke={stroke}
        strokeWidth="2.5"
      />
      {/* Stylized Dome & Minaret */}
      <path
        d="M22 39C22 30 27 24 32 20C37 24 42 30 42 39H22Z"
        fill={fill}
        fillOpacity="0.2"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M32 15V20" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      <circle cx="32" cy="14" r="1.5" fill={stroke} />
      {/* Base Arch */}
      <path
        d="M28 39V33C28 30.8 29.8 29 32 29C34.2 29 36 30.8 36 33V39"
        stroke={stroke}
        strokeWidth="2"
      />
      <path d="M19 42H45" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
