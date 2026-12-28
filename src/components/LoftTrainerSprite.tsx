import type { WalkDirection } from '../loft-navigation';

export type WalkFrame = 0 | 1 | 2;

export interface LoftTrainerSpriteProps {
  direction: WalkDirection;
  walkFrame: WalkFrame;
  /** Shows the Pokemon-style `[!]` interact cue when near a framed work. */
  nearbyTitle: string | null;
  onInteractClick?: () => void;
}

function assertNever(value: never): never {
  throw new Error(`Unexpected walk direction: ${String(value)}`);
}

/**
 * Crisp 16x24 pixel-art SVG sprite: hipster Ash Ketchum-style gallery trainer
 * (terracotta & cream snapback cap, dark tousled hair, layered streetwear jacket,
 * crossbody canvas bag & 35mm film camera, cuffed jeans, retro sneakers).
 */
function renderSpritePixels(direction: WalkDirection, walkFrame: WalkFrame) {
  const leftLegY = walkFrame === 1 ? 19 : 20;
  const rightLegY = walkFrame === 2 ? 19 : 20;
  const bobY = walkFrame === 0 ? 0 : -1;

  switch (direction) {
    case 'down':
      return (
        <g transform={`translate(0 ${bobY})`}>
          {/* Cap crown & white front panel (Ash-inspired terracotta/cream) */}
          <rect x="4" y="1" width="8" height="2" fill="#a63c32" />
          <rect x="3" y="3" width="10" height="2" fill="#a63c32" />
          <rect x="5" y="2" width="6" height="2" fill="#f7f1e6" />
          <rect x="7" y="2" width="2" height="1" fill="#2d6b59" />
          {/* Cap brim */}
          <rect x="3" y="5" width="10" height="1" fill="#7d2921" />
          {/* Hair & face */}
          <rect x="3" y="6" width="2" height="3" fill="#1a1714" />
          <rect x="11" y="6" width="2" height="3" fill="#1a1714" />
          <rect x="5" y="6" width="6" height="4" fill="#efd0b1" />
          {/* Eyes & subtle stubble/cheek */}
          <rect x="6" y="7" width="1" height="2" fill="#1a1714" />
          <rect x="9" y="7" width="1" height="2" fill="#1a1714" />
          {/* Layered streetwear chore jacket over cream tee */}
          <rect x="3" y="10" width="10" height="6" fill="#2d3b4e" />
          <rect x="6" y="10" width="4" height="6" fill="#f4efe6" />
          {/* Crossbody canvas bag strap + 35mm film camera on chest */}
          <rect x="4" y="10" width="1" height="2" fill="#8b6239" />
          <rect x="5" y="12" width="1" height="1" fill="#8b6239" />
          <rect x="6" y="13" width="4" height="2" fill="#1a1714" />
          <rect x="7" y="13" width="2" height="2" fill="#9ea7ad" />
          <rect x="10" y="14" width="1" height="2" fill="#8b6239" />
          {/* Sleeves & hands */}
          <rect x="2" y="11" width="1" height="4" fill="#222d3c" />
          <rect x="13" y="11" width="1" height="4" fill="#222d3c" />
          <rect x="2" y="15" width="1" height="1" fill="#efd0b1" />
          <rect x="13" y="15" width="1" height="1" fill="#efd0b1" />
          {/* Canvas tote tucked at hip */}
          <rect x="11" y="14" width="3" height="4" fill="#d9ccb4" />
          <rect x="11" y="14" width="3" height="1" fill="#b7a589" />
          {/* Cuffed dark denim jeans */}
          <rect x="4" y="16" width="3" height="4" fill="#1f2329" />
          <rect x="9" y="16" width="3" height="4" fill="#1f2329" />
          <rect x="4" y="19" width="3" height="1" fill="#596472" />
          <rect x="9" y="19" width="3" height="1" fill="#596472" />
          {/* Retro high-top sneakers */}
          <rect x="4" y={leftLegY} width="3" height="2" fill="#a63c32" />
          <rect x="4" y={leftLegY + 1} width="3" height="1" fill="#f7f1e6" />
          <rect x="9" y={rightLegY} width="3" height="2" fill="#a63c32" />
          <rect x="9" y={rightLegY + 1} width="3" height="1" fill="#f7f1e6" />
        </g>
      );

    case 'up':
      return (
        <g transform={`translate(0 ${bobY})`}>
          {/* Cap back */}
          <rect x="4" y="1" width="8" height="2" fill="#a63c32" />
          <rect x="3" y="3" width="10" height="3" fill="#a63c32" />
          <rect x="6" y="4" width="4" height="1" fill="#f7f1e6" />
          {/* Dark hair back */}
          <rect x="3" y="6" width="10" height="4" fill="#1a1714" />
          <rect x="4" y="9" width="8" height="1" fill="#2c2622" />
          {/* Streetwear jacket back */}
          <rect x="3" y="10" width="10" height="6" fill="#2d3b4e" />
          <rect x="4" y="11" width="8" height="4" fill="#35465c" />
          {/* Crossbody strap & canvas messenger bag on back */}
          <rect x="4" y="10" width="1" height="2" fill="#8b6239" />
          <rect x="5" y="11" width="1" height="2" fill="#8b6239" />
          <rect x="6" y="12" width="5" height="4" fill="#d9ccb4" />
          <rect x="6" y="12" width="5" height="1" fill="#b7a589" />
          <rect x="8" y="14" width="1" height="1" fill="#a63c32" />
          {/* Sleeves */}
          <rect x="2" y="11" width="1" height="4" fill="#222d3c" />
          <rect x="13" y="11" width="1" height="4" fill="#222d3c" />
          {/* Cuffed jeans & sneakers */}
          <rect x="4" y="16" width="3" height="4" fill="#1f2329" />
          <rect x="9" y="16" width="3" height="4" fill="#1f2329" />
          <rect x="4" y={leftLegY} width="3" height="2" fill="#a63c32" />
          <rect x="4" y={leftLegY + 1} width="3" height="1" fill="#f7f1e6" />
          <rect x="9" y={rightLegY} width="3" height="2" fill="#a63c32" />
          <rect x="9" y={rightLegY + 1} width="3" height="1" fill="#f7f1e6" />
        </g>
      );

    case 'left': {
      const stride = walkFrame === 1 ? -1 : walkFrame === 2 ? 1 : 0;
      return (
        <g transform={`translate(0 ${bobY})`}>
          {/* Cap pointing left */}
          <rect x="4" y="1" width="7" height="2" fill="#a63c32" />
          <rect x="3" y="3" width="9" height="2" fill="#a63c32" />
          <rect x="4" y="2" width="3" height="2" fill="#f7f1e6" />
          <rect x="1" y="4" width="4" height="1" fill="#7d2921" />
          {/* Hair & side profile face */}
          <rect x="4" y="5" width="4" height="5" fill="#efd0b1" />
          <rect x="8" y="5" width="4" height="5" fill="#1a1714" />
          <rect x="5" y="7" width="1" height="2" fill="#1a1714" />
          {/* Layered jacket & side bag */}
          <rect x="4" y="10" width="8" height="6" fill="#2d3b4e" />
          <rect x="4" y="11" width="2" height="4" fill="#f4efe6" />
          <rect x="9" y="12" width="4" height="5" fill="#d9ccb4" />
          <rect x="9" y="12" width="4" height="1" fill="#b7a589" />
          <rect x="4" y="13" width="3" height="2" fill="#1a1714" />
          <rect x="5" y="13" width="1" height="1" fill="#9ea7ad" />
          {/* Striding legs */}
          <rect x={5 + stride} y="16" width="3" height="4" fill="#1f2329" />
          <rect x={8 - stride} y="16" width="3" height="4" fill="#16191e" />
          <rect x={4 + stride} y="20" width="4" height="2" fill="#a63c32" />
          <rect x={4 + stride} y="21" width="4" height="1" fill="#f7f1e6" />
          <rect x={8 - stride} y="20" width="3" height="2" fill="#7d2921" />
          <rect x={8 - stride} y="21" width="3" height="1" fill="#d9ccb4" />
        </g>
      );
    }

    case 'right': {
      const stride = walkFrame === 1 ? 1 : walkFrame === 2 ? -1 : 0;
      return (
        <g transform={`translate(0 ${bobY})`}>
          {/* Cap pointing right */}
          <rect x="5" y="1" width="7" height="2" fill="#a63c32" />
          <rect x="4" y="3" width="9" height="2" fill="#a63c32" />
          <rect x="9" y="2" width="3" height="2" fill="#f7f1e6" />
          <rect x="11" y="4" width="4" height="1" fill="#7d2921" />
          {/* Hair & side profile face */}
          <rect x="8" y="5" width="4" height="5" fill="#efd0b1" />
          <rect x="4" y="5" width="4" height="5" fill="#1a1714" />
          <rect x="10" y="7" width="1" height="2" fill="#1a1714" />
          {/* Layered jacket & side bag */}
          <rect x="4" y="10" width="8" height="6" fill="#2d3b4e" />
          <rect x="10" y="11" width="2" height="4" fill="#f4efe6" />
          <rect x="3" y="12" width="4" height="5" fill="#d9ccb4" />
          <rect x="3" y="12" width="4" height="1" fill="#b7a589" />
          <rect x="9" y="13" width="3" height="2" fill="#1a1714" />
          <rect x="10" y="13" width="1" height="1" fill="#9ea7ad" />
          {/* Striding legs */}
          <rect x={8 + stride} y="16" width="3" height="4" fill="#1f2329" />
          <rect x={5 - stride} y="16" width="3" height="4" fill="#16191e" />
          <rect x={8 + stride} y="20" width="4" height="2" fill="#a63c32" />
          <rect x={8 + stride} y="21" width="4" height="1" fill="#f7f1e6" />
          <rect x={5 - stride} y="20" width="3" height="2" fill="#7d2921" />
          <rect x={5 - stride} y="21" width="3" height="1" fill="#d9ccb4" />
        </g>
      );
    }

    default:
      return assertNever(direction);
  }
}

export default function LoftTrainerSprite({
  direction,
  walkFrame,
  nearbyTitle,
  onInteractClick,
}: LoftTrainerSpriteProps) {
  return (
    <div
      data-testid="loft-trainer"
      data-direction={direction}
      data-walk-frame={walkFrame}
      className="relative flex flex-col items-center select-none"
    >
      {nearbyTitle && (
        <button
          type="button"
          data-testid="trainer-interact-cue"
          aria-label={`Inspect ${nearbyTitle}`}
          onClick={(e) => {
            e.stopPropagation();
            onInteractClick?.();
          }}
          className="loft-interact-cue pointer-events-auto mb-1 cursor-pointer"
        >
          !
        </button>
      )}
      <svg
        viewBox="0 0 16 24"
        width="64"
        height="96"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="block h-full w-full drop-shadow-[0_6px_8px_rgba(12,10,8,0.65)]"
      >
        {/* Ground shadow under sneakers */}
        <ellipse cx="8" cy="22.4" rx="5.5" ry="1.4" fill="rgba(12, 10, 8, 0.52)" />
        {renderSpritePixels(direction, walkFrame)}
      </svg>
    </div>
  );
}
