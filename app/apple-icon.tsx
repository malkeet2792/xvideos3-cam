import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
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
          backgroundColor: '#0a0a0a',
          borderRadius: '36px',
          border: '8px solid #8B5CF6',
          fontFamily: 'Arial, sans-serif',
          fontWeight: 900,
          fontSize: '64px',
          letterSpacing: '-2px',
        }}
      >
        <span style={{ color: '#8B5CF6' }}>IS</span>
        <span style={{ color: '#ffffff' }}>V</span>
      </div>
    ),
    { ...size }
  );
}
