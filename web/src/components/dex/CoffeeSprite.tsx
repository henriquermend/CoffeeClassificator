import React from "react";

interface CoffeeSpriteProps {
  cherryColor?: string;
  shadeColor?: string;
  highlightColor?: string;
  className?: string;
}

export function CoffeeSprite({
  cherryColor = "#B8272D",
  shadeColor = "#7A1520",
  highlightColor = "#EE7B72",
  className = "w-full h-full",
}: CoffeeSpriteProps) {
  return (
    <svg
      viewBox="0 0 20 22"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Folhas */}
      <rect x="4" y="1" width="2" height="1" fill="#5B9A55" />
      <rect x="14" y="1" width="2" height="1" fill="#5B9A55" />
      <rect x="3" y="2" width="4" height="1" fill="#2F6B3A" />
      <rect x="13" y="2" width="4" height="1" fill="#2F6B3A" />
      <rect x="2" y="3" width="6" height="2" fill="#2F6B3A" />
      <rect x="12" y="3" width="6" height="2" fill="#2F6B3A" />
      <rect x="4" y="5" width="5" height="2" fill="#2F6B3A" />
      <rect x="11" y="5" width="5" height="2" fill="#2F6B3A" />

      {/* Galho */}
      <rect x="9" y="5" width="2" height="5" fill="#6B4A2B" />
      <rect x="8" y="9" width="2" height="2" fill="#6B4A2B" />
      <rect x="12" y="9" width="2" height="2" fill="#6B4A2B" />

      {/* Fruto esquerdo */}
      <rect x="5" y="11" width="4" height="1" fill={cherryColor} />
      <rect x="4" y="12" width="1" height="1" fill={highlightColor} />
      <rect x="5" y="12" width="4" height="3" fill={cherryColor} />
      <rect x="9" y="12" width="1" height="3" fill={shadeColor} />
      <rect x="5" y="15" width="4" height="1" fill={shadeColor} />

      {/* Fruto direito */}
      <rect x="12" y="11" width="4" height="1" fill={cherryColor} />
      <rect x="11" y="12" width="1" height="1" fill={highlightColor} />
      <rect x="12" y="12" width="4" height="3" fill={cherryColor} />
      <rect x="16" y="12" width="1" height="3" fill={shadeColor} />
      <rect x="12" y="15" width="4" height="1" fill={shadeColor} />

      {/* Fruto central inferior */}
      <rect x="9" y="15" width="4" height="1" fill={cherryColor} />
      <rect x="8" y="16" width="1" height="1" fill={highlightColor} />
      <rect x="9" y="16" width="4" height="3" fill={cherryColor} />
      <rect x="13" y="16" width="1" height="3" fill={shadeColor} />
      <rect x="9" y="19" width="4" height="1" fill={shadeColor} />
    </svg>
  );
}
