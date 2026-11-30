import { OG_COLS, OG_GAP, OG_SIZE, OG_TILE } from '@/lib/og/tiles'

export function OgMural({
  tiles,
  title,
  subtitle,
  avatar,
  avatarRound = true,
}: {
  tiles: string[]
  title: string
  subtitle: string
  avatar: string | null
  avatarRound?: boolean
}) {
  return (
    <div
      style={{
        width: OG_SIZE.width,
        height: OG_SIZE.height,
        display: 'flex',
        position: 'relative',
        background: 'linear-gradient(135deg, #1a1730 0%, #3b2f7a 48%, #1a1730 100%)',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: OG_TILE.width * OG_COLS + OG_GAP * (OG_COLS - 1),
          height: OG_SIZE.height,
          display: 'flex',
          flexWrap: 'wrap',
          gap: OG_GAP,
        }}
      >
        {tiles.map((src, i) => (
          <img
            key={i}
            src={src}
            alt=""
            width={OG_TILE.width}
            height={OG_TILE.height}
            style={{ width: OG_TILE.width, height: OG_TILE.height, objectFit: 'cover', borderRadius: 14 }}
          />
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: OG_SIZE.width,
          height: OG_SIZE.height,
          display: 'flex',
          background: 'radial-gradient(ellipse at center, rgba(10,8,24,0.05) 35%, rgba(10,8,24,0.45) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: OG_SIZE.width,
          height: OG_SIZE.height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 32,
            padding: '40px 56px',
            maxWidth: 820,
            borderRadius: 44,
            background: 'rgba(22,18,44,0.78)',
            border: '2px solid rgba(255,255,255,0.22)',
            boxShadow: '0 30px 80px rgba(0,0,0,0.55)',
          }}
        >
          {avatar && (
            <img
              src={avatar}
              alt=""
              width={132}
              height={132}
              style={{
                width: 132,
                height: 132,
                borderRadius: avatarRound ? 66 : 30,
                border: avatarRound ? '4px solid rgba(255,255,255,0.35)' : 'none',
              }}
            />
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
            <div
              style={{
                fontSize: 64,
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '-0.03em',
                lineHeight: 1.05,
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: 32, color: '#d8ccff' }}>{subtitle}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
