import { ImageResponse } from 'next/og';

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 40,
          background: 'linear-gradient(135deg, #4338ca 0%, #6366f1 60%, #818cf8 100%)',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 220,
            height: 160,
            borderRadius: 28,
            background: 'rgba(255,255,255,0.14)',
            border: '2px solid rgba(255,255,255,0.35)',
          }}
        >
          <svg width="130" height="98" viewBox="0 0 32 24" fill="none">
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
        <div
          style={{
            fontSize: 64,
            fontWeight: 700,
            color: '#ffffff',
            letterSpacing: -1,
          }}
        >
          NFC Digital Profiles
        </div>
        <div
          style={{
            fontSize: 30,
            color: 'rgba(255,255,255,0.85)',
            maxWidth: 900,
            textAlign: 'center',
          }}
        >
          Your digital business card — shareable via NFC, QR code, or link
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
