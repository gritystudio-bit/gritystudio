interface BrandLogoProps {
  variant?: 'dark' | 'light';
  className?: string;
}

export function BrandLogo({ variant = 'dark', className = 'h-9 w-auto' }: BrandLogoProps) {
  const studioFill = variant === 'dark' ? '#FFFFFF' : '#171717';

  return (
    <svg
      viewBox="0 0 214 86"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Grity Studio"
    >
      {/* Monograma G oficial do Brandbook Grity Studio (arco circular aberto em 45° + barra inclinada -28°) */}
      <path
        d="M59.33 12.67A33 33 0 1 0 59.33 59.33L54.38 54.38A26 26 0 1 1 54.38 17.62Z"
        fill="#FF7A00"
      />
      <polygon points="32.4,30 66.4,30 61.6,39 27.6,39" fill="#FF7A00" />

      {/* Wordmark Grity */}
      <text
        x="79"
        y="53"
        fill="#FF7A00"
        fontFamily="Montserrat, Inter, sans-serif"
        fontSize="50"
        fontWeight="800"
        letterSpacing="-2.8"
      >
        Grity
      </text>

      {/* Descritor STUDIO centralizado abaixo da assinatura */}
      <text
        x="107"
        y="79"
        textAnchor="middle"
        fill={studioFill}
        fontFamily="Montserrat, Inter, sans-serif"
        fontSize="10.5"
        fontWeight="500"
        letterSpacing="7.5"
      >
        STUDIO
      </text>
    </svg>
  );
}
