export function getWalkerSvgMarkup(variant = 'man', color = '#ffffff', size = 22) {
  if (variant === 'woman') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="13" cy="4.2" r="2.1" fill="${color}" stroke="none"/>
      <path d="M10.5 3.6c-.9.3-1.6 1.1-1.6 2.1"/>
      <path d="M13 7.4l-2.1 5.6h5l-2.2-5.6z" fill="${color}" fill-opacity="0.25"/>
      <path d="M13 7.4l-2.5 2.4-2.2-.6"/>
      <path d="M13 7.4l2.7 2.2 1.8-.3"/>
      <path d="M11.6 13l-2.1 4.2-1.9 3.3"/>
      <path d="M14.3 13l1.6 4 2.1 3.5"/>
    </svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="13" cy="4.2" r="2.1" fill="${color}" stroke="none"/>
    <path d="M12.6 7.3l-1.1 5.5"/>
    <path d="M12.6 8l-2.8 2-2.1-.6"/>
    <path d="M12.6 8l2.7 2.3 2.1-.3"/>
    <path d="M11.5 12.8l-2.3 4.1-2 3.6"/>
    <path d="M11.8 12.8l2.9 3.8 1.9 3.9"/>
  </svg>`;
}

export default function WalkerIcon({ variant = 'man', size = 20, color = 'currentColor' }) {
  if (variant === 'woman') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="13" cy="4.2" r="2.1" fill={color} stroke="none" />
        <path d="M10.5 3.6c-.9.3-1.6 1.1-1.6 2.1" />
        <path d="M13 7.4l-2.1 5.6h5l-2.2-5.6z" fill={color} fillOpacity="0.2" />
        <path d="M13 7.4l-2.5 2.4-2.2-.6" />
        <path d="M13 7.4l2.7 2.2 1.8-.3" />
        <path d="M11.6 13l-2.1 4.2-1.9 3.3" />
        <path d="M14.3 13l1.6 4 2.1 3.5" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="13" cy="4.2" r="2.1" fill={color} stroke="none" />
      <path d="M12.6 7.3l-1.1 5.5" />
      <path d="M12.6 8l-2.8 2-2.1-.6" />
      <path d="M12.6 8l2.7 2.3 2.1-.3" />
      <path d="M11.5 12.8l-2.3 4.1-2 3.6" />
      <path d="M11.8 12.8l2.9 3.8 1.9 3.9" />
    </svg>
  );
}
