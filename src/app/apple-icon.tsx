import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
          borderRadius: 36,
        }}
      >
        <svg width="120" height="90" viewBox="0 0 32 24" fill="none">
          <circle cx="13" cy="8" r="4.2" fill="#ffffff" />
          <path d="M5.5 21c0-4.6 3.6-7.4 7.5-7.4s7.5 2.8 7.5 7.4" fill="#ffffff" />
          <path
            d="M22.5 5.5c1.4 1.3 2.3 3.1 2.3 5s-.9 3.7-2.3 5"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
            opacity={0.9}
          />
          <path
            d="M25.6 3c2.3 2.1 3.7 5 3.7 7.5s-1.4 5.4-3.7 7.5"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
            opacity={0.6}
          />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
