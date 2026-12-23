import { ImageResponse } from 'next/og';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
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
          borderRadius: '7px',
          border: '2px solid #8B5CF6',
          fontFamily: 'Arial, sans-serif',
          fontWeight: 900,
          fontSize: '12px',
          letterSpacing: '-0.5px',
        }}
      >
        <span style={{ color: '#8B5CF6' }}>IS</span>
        <span style={{ color: '#ffffff' }}>V</span>
      </div>
    ),
    { ...size }
  );
}
