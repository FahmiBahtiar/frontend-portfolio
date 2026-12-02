// Open Graph Image Generator menggunakan Next.js Image Response (Arctic Ice Theme)
import { ImageResponse } from 'next/og';
import { getHeroProfileServer } from '@/lib/services/server-data';

export const runtime = 'edge';

export const alt = 'Fahmi Bahtiar Portfolio';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  try {
    const hero = await getHeroProfileServer();
    
    const name = hero?.name || 'Fahmi Bahtiar';
    const title = hero?.titles?.[0] || 'Backend Developer';
    const passions = hero?.passions || 'Coding • Aviation • Mountaineering';

    return new ImageResponse(
      (
        <div
          style={{
            backgroundColor: '#E2F4F3',
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '80px',
            position: 'relative',
          }}
        >
          {/* Content Card */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              position: 'relative',
              zIndex: 1,
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              border: '1px solid rgba(12, 40, 45, 0.12)',
              padding: '48px 64px',
              boxShadow: '0 12px 32px rgba(12, 40, 45, 0.08)',
            }}
          >
            {/* Logo/Badge */}
            <div
              style={{
                fontSize: 88,
                fontWeight: 600,
                color: '#0891b2',
                marginBottom: 12,
              }}
            >
              B
            </div>
            
            {/* Name */}
            <div
              style={{
                fontSize: 60,
                fontWeight: 600,
                color: '#0c282d',
                marginBottom: 12,
                letterSpacing: '-0.02em',
              }}
            >
              {name}
            </div>
            
            {/* Title */}
            <div
              style={{
                fontSize: 32,
                fontWeight: 500,
                color: '#0891b2',
                marginBottom: 20,
              }}
            >
              {title}
            </div>
            
            {/* Passions */}
            <div
              style={{
                fontSize: 24,
                color: '#2d5f68',
                marginBottom: 24,
                fontWeight: 400,
              }}
            >
              {passions}
            </div>
            
            {/* URL */}
            <div
              style={{
                fontSize: 22,
                color: '#0c282d',
                fontFamily: 'monospace',
                fontWeight: 500,
                padding: '8px 20px',
                borderRadius: '10px',
                backgroundColor: '#E2F4F3',
                border: '1px solid rgba(12, 40, 45, 0.1)',
              }}
            >
              blimbing.me
            </div>
          </div>
        </div>
      ),
      {
        ...size,
      }
    );
  } catch (error) {
    console.error('Error generating OG image:', error);
    
    // Fallback image
    return new ImageResponse(
      (
        <div
          style={{
            backgroundColor: '#E2F4F3',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 60,
            fontWeight: 600,
            color: '#0c282d',
          }}
        >
          Fahmi Bahtiar Portfolio
        </div>
      ),
      {
        ...size,
      }
    );
  }
}
