import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Palette } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const LAVA_COLORS = [
  { name: "Cosmic Pink", primary: "#ff00c8", secondary: "#ff6b9d", bg: "from-purple-900/30 to-pink-900/20" },
  { name: "Electric Cyan", primary: "#00fff2", secondary: "#00b8ff", bg: "from-cyan-900/30 to-blue-900/20" },
  { name: "Sunset Orange", primary: "#ff6b00", secondary: "#ffb800", bg: "from-orange-900/30 to-amber-900/20" },
  { name: "Acid Lime", primary: "#b8ff00", secondary: "#00ff6b", bg: "from-lime-900/30 to-green-900/20" },
  { name: "Royal Purple", primary: "#9d00ff", secondary: "#ff00c8", bg: "from-purple-900/30 to-fuchsia-900/20" },
  { name: "Deep Ocean", primary: "#0066ff", secondary: "#00c8ff", bg: "from-blue-900/30 to-cyan-900/20" },
  { name: "Neon Magenta", primary: "#ff0099", secondary: "#ff66cc", bg: "from-pink-900/30 to-rose-900/20" },
  { name: "Golden Hour", primary: "#ffc800", secondary: "#ff8c00", bg: "from-yellow-900/30 to-orange-900/20" },
];

interface LavaLampBackgroundProps {
  className?: string;
}

export default function LavaLampBackground({ className = "" }: LavaLampBackgroundProps) {
  const [colorIndex, setColorIndex] = useState(() => {
    const saved = localStorage.getItem("lavaColor");
    return saved ? parseInt(saved, 10) : 0;
  });

  useEffect(() => {
    localStorage.setItem("lavaColor", colorIndex.toString());
  }, [colorIndex]);

  const currentColor = LAVA_COLORS[colorIndex];

  return (
    <>
      <div className={`fixed inset-0 overflow-hidden pointer-events-none ${className}`}>
        <div className={`absolute inset-0 bg-gradient-to-b ${currentColor.bg}`} />
        
        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id="lava-goo">
              <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 25 -10"
                result="goo"
              />
              <feBlend in="SourceGraphic" in2="goo" />
            </filter>
            <radialGradient id="blob-gradient-1" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={currentColor.primary} stopOpacity="0.8" />
              <stop offset="100%" stopColor={currentColor.primary} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="blob-gradient-2" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={currentColor.secondary} stopOpacity="0.7" />
              <stop offset="100%" stopColor={currentColor.secondary} stopOpacity="0" />
            </radialGradient>
          </defs>
          
          <g filter="url(#lava-goo)" opacity="0.6">
            <ellipse
              cx="20%"
              cy="80%"
              rx="180"
              ry="220"
              fill="url(#blob-gradient-1)"
              className="animate-lava-blob-1"
            />
            <ellipse
              cx="70%"
              cy="90%"
              rx="160"
              ry="200"
              fill="url(#blob-gradient-2)"
              className="animate-lava-blob-2"
            />
            <ellipse
              cx="50%"
              cy="70%"
              rx="140"
              ry="180"
              fill="url(#blob-gradient-1)"
              className="animate-lava-blob-3"
            />
            <ellipse
              cx="30%"
              cy="30%"
              rx="120"
              ry="150"
              fill="url(#blob-gradient-2)"
              className="animate-lava-blob-4"
            />
            <ellipse
              cx="80%"
              cy="20%"
              rx="100"
              ry="130"
              fill="url(#blob-gradient-1)"
              className="animate-lava-blob-5"
            />
            <ellipse
              cx="60%"
              cy="50%"
              rx="90"
              ry="110"
              fill="url(#blob-gradient-2)"
              className="animate-lava-blob-6"
            />
          </g>
        </svg>
      </div>

      <div className="fixed bottom-6 right-6 z-50">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              size="icon"
              variant="outline"
              className="rounded-full w-12 h-12 backdrop-blur-sm bg-card/80 border-2 transition-all duration-300 hover:scale-110"
              style={{ borderColor: currentColor.primary }}
              data-testid="button-color-picker"
            >
              <Palette className="w-5 h-5" style={{ color: currentColor.primary }} />
            </Button>
          </PopoverTrigger>
          <PopoverContent 
            className="w-auto p-3 backdrop-blur-md bg-card/90"
            side="top"
            align="end"
          >
            <div className="grid grid-cols-4 gap-2" data-testid="color-selector-grid">
              {LAVA_COLORS.map((color, index) => (
                <button
                  key={color.name}
                  onClick={() => setColorIndex(index)}
                  className={`w-10 h-10 rounded-full transition-all duration-300 hover:scale-110 ${
                    index === colorIndex ? "ring-2 ring-white ring-offset-2 ring-offset-card scale-110" : ""
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${color.primary}, ${color.secondary})`,
                  }}
                  title={color.name}
                  data-testid={`button-color-${index}`}
                />
              ))}
            </div>
            <p className="text-xs text-center mt-2 text-muted-foreground">
              {currentColor.name}
            </p>
          </PopoverContent>
        </Popover>
      </div>
    </>
  );
}
