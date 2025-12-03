import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Palette } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface ColorTheme {
  name: string;
  primary: string;
  secondary: string;
  bg: string;
  theme: {
    light: {
      primary: string;
      accent: string;
      ring: string;
      elevate1: string;
      elevate2: string;
      gradientPrimary: string;
      gradientSecondary: string;
    };
    dark: {
      primary: string;
      accent: string;
      ring: string;
      elevate1: string;
      elevate2: string;
      gradientPrimary: string;
      gradientSecondary: string;
    };
  };
}

const LAVA_COLORS: ColorTheme[] = [
  {
    name: "Cosmic Pink",
    primary: "#ff00c8",
    secondary: "#ff6b9d",
    bg: "from-purple-900/30 to-pink-900/20",
    theme: {
      light: {
        primary: "320 100% 55%",
        accent: "180 80% 45%",
        ring: "320 100% 55%",
        elevate1: "rgba(255, 0, 200, 0.08)",
        elevate2: "rgba(255, 100, 50, 0.15)",
        gradientPrimary: "linear-gradient(135deg, hsl(320 100% 55%) 0%, hsl(25 100% 55%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(270 80% 60%) 0%, hsl(180 80% 45%) 100%)",
      },
      dark: {
        primary: "320 100% 60%",
        accent: "180 80% 50%",
        ring: "320 100% 60%",
        elevate1: "rgba(255, 0, 200, 0.1)",
        elevate2: "rgba(255, 100, 50, 0.18)",
        gradientPrimary: "linear-gradient(135deg, hsl(320 100% 60%) 0%, hsl(25 100% 55%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(270 80% 60%) 0%, hsl(180 80% 50%) 100%)",
      },
    },
  },
  {
    name: "Electric Cyan",
    primary: "#00fff2",
    secondary: "#00b8ff",
    bg: "from-cyan-900/30 to-blue-900/20",
    theme: {
      light: {
        primary: "177 100% 45%",
        accent: "200 100% 50%",
        ring: "177 100% 45%",
        elevate1: "rgba(0, 255, 242, 0.08)",
        elevate2: "rgba(0, 184, 255, 0.15)",
        gradientPrimary: "linear-gradient(135deg, hsl(177 100% 45%) 0%, hsl(200 100% 50%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(200 100% 50%) 0%, hsl(220 80% 55%) 100%)",
      },
      dark: {
        primary: "177 100% 50%",
        accent: "200 100% 55%",
        ring: "177 100% 50%",
        elevate1: "rgba(0, 255, 242, 0.1)",
        elevate2: "rgba(0, 184, 255, 0.18)",
        gradientPrimary: "linear-gradient(135deg, hsl(177 100% 50%) 0%, hsl(200 100% 55%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(200 100% 55%) 0%, hsl(220 80% 60%) 100%)",
      },
    },
  },
  {
    name: "Sunset Orange",
    primary: "#ff6b00",
    secondary: "#ffb800",
    bg: "from-orange-900/30 to-amber-900/20",
    theme: {
      light: {
        primary: "25 100% 50%",
        accent: "45 100% 50%",
        ring: "25 100% 50%",
        elevate1: "rgba(255, 107, 0, 0.08)",
        elevate2: "rgba(255, 184, 0, 0.15)",
        gradientPrimary: "linear-gradient(135deg, hsl(25 100% 50%) 0%, hsl(45 100% 50%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(45 100% 50%) 0%, hsl(15 100% 55%) 100%)",
      },
      dark: {
        primary: "25 100% 55%",
        accent: "45 100% 55%",
        ring: "25 100% 55%",
        elevate1: "rgba(255, 107, 0, 0.1)",
        elevate2: "rgba(255, 184, 0, 0.18)",
        gradientPrimary: "linear-gradient(135deg, hsl(25 100% 55%) 0%, hsl(45 100% 55%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(45 100% 55%) 0%, hsl(15 100% 60%) 100%)",
      },
    },
  },
  {
    name: "Acid Lime",
    primary: "#b8ff00",
    secondary: "#00ff6b",
    bg: "from-lime-900/30 to-green-900/20",
    theme: {
      light: {
        primary: "76 100% 50%",
        accent: "145 100% 45%",
        ring: "76 100% 50%",
        elevate1: "rgba(184, 255, 0, 0.08)",
        elevate2: "rgba(0, 255, 107, 0.15)",
        gradientPrimary: "linear-gradient(135deg, hsl(76 100% 50%) 0%, hsl(145 100% 45%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(145 100% 45%) 0%, hsl(100 90% 50%) 100%)",
      },
      dark: {
        primary: "76 100% 55%",
        accent: "145 100% 50%",
        ring: "76 100% 55%",
        elevate1: "rgba(184, 255, 0, 0.1)",
        elevate2: "rgba(0, 255, 107, 0.18)",
        gradientPrimary: "linear-gradient(135deg, hsl(76 100% 55%) 0%, hsl(145 100% 50%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(145 100% 50%) 0%, hsl(100 90% 55%) 100%)",
      },
    },
  },
  {
    name: "Royal Purple",
    primary: "#9d00ff",
    secondary: "#ff00c8",
    bg: "from-purple-900/30 to-fuchsia-900/20",
    theme: {
      light: {
        primary: "273 100% 50%",
        accent: "312 100% 50%",
        ring: "273 100% 50%",
        elevate1: "rgba(157, 0, 255, 0.08)",
        elevate2: "rgba(255, 0, 200, 0.15)",
        gradientPrimary: "linear-gradient(135deg, hsl(273 100% 50%) 0%, hsl(312 100% 50%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(312 100% 50%) 0%, hsl(260 80% 55%) 100%)",
      },
      dark: {
        primary: "273 100% 60%",
        accent: "312 100% 55%",
        ring: "273 100% 60%",
        elevate1: "rgba(157, 0, 255, 0.1)",
        elevate2: "rgba(255, 0, 200, 0.18)",
        gradientPrimary: "linear-gradient(135deg, hsl(273 100% 60%) 0%, hsl(312 100% 55%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(312 100% 55%) 0%, hsl(260 80% 60%) 100%)",
      },
    },
  },
  {
    name: "Deep Ocean",
    primary: "#0066ff",
    secondary: "#00c8ff",
    bg: "from-blue-900/30 to-cyan-900/20",
    theme: {
      light: {
        primary: "216 100% 50%",
        accent: "195 100% 50%",
        ring: "216 100% 50%",
        elevate1: "rgba(0, 102, 255, 0.08)",
        elevate2: "rgba(0, 200, 255, 0.15)",
        gradientPrimary: "linear-gradient(135deg, hsl(216 100% 50%) 0%, hsl(195 100% 50%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(195 100% 50%) 0%, hsl(230 80% 55%) 100%)",
      },
      dark: {
        primary: "216 100% 60%",
        accent: "195 100% 55%",
        ring: "216 100% 60%",
        elevate1: "rgba(0, 102, 255, 0.1)",
        elevate2: "rgba(0, 200, 255, 0.18)",
        gradientPrimary: "linear-gradient(135deg, hsl(216 100% 60%) 0%, hsl(195 100% 55%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(195 100% 55%) 0%, hsl(230 80% 60%) 100%)",
      },
    },
  },
  {
    name: "Neon Magenta",
    primary: "#ff0099",
    secondary: "#ff66cc",
    bg: "from-pink-900/30 to-rose-900/20",
    theme: {
      light: {
        primary: "324 100% 50%",
        accent: "330 100% 70%",
        ring: "324 100% 50%",
        elevate1: "rgba(255, 0, 153, 0.08)",
        elevate2: "rgba(255, 102, 204, 0.15)",
        gradientPrimary: "linear-gradient(135deg, hsl(324 100% 50%) 0%, hsl(330 100% 70%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(330 100% 70%) 0%, hsl(340 90% 55%) 100%)",
      },
      dark: {
        primary: "324 100% 55%",
        accent: "330 100% 72%",
        ring: "324 100% 55%",
        elevate1: "rgba(255, 0, 153, 0.1)",
        elevate2: "rgba(255, 102, 204, 0.18)",
        gradientPrimary: "linear-gradient(135deg, hsl(324 100% 55%) 0%, hsl(330 100% 72%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(330 100% 72%) 0%, hsl(340 90% 60%) 100%)",
      },
    },
  },
  {
    name: "Golden Hour",
    primary: "#ffc800",
    secondary: "#ff8c00",
    bg: "from-yellow-900/30 to-orange-900/20",
    theme: {
      light: {
        primary: "47 100% 50%",
        accent: "33 100% 50%",
        ring: "47 100% 50%",
        elevate1: "rgba(255, 200, 0, 0.08)",
        elevate2: "rgba(255, 140, 0, 0.15)",
        gradientPrimary: "linear-gradient(135deg, hsl(47 100% 50%) 0%, hsl(33 100% 50%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(33 100% 50%) 0%, hsl(55 90% 50%) 100%)",
      },
      dark: {
        primary: "47 100% 55%",
        accent: "33 100% 55%",
        ring: "47 100% 55%",
        elevate1: "rgba(255, 200, 0, 0.1)",
        elevate2: "rgba(255, 140, 0, 0.18)",
        gradientPrimary: "linear-gradient(135deg, hsl(47 100% 55%) 0%, hsl(33 100% 55%) 100%)",
        gradientSecondary: "linear-gradient(135deg, hsl(33 100% 55%) 0%, hsl(55 90% 55%) 100%)",
      },
    },
  },
];

function applyTheme(colorTheme: ColorTheme) {
  const root = document.documentElement;
  const isDark = root.classList.contains("dark");
  const theme = isDark ? colorTheme.theme.dark : colorTheme.theme.light;

  root.style.setProperty("--primary", theme.primary);
  root.style.setProperty("--sidebar-primary", theme.primary);
  root.style.setProperty("--ring", theme.ring);
  root.style.setProperty("--sidebar-ring", theme.ring);
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--chart-1", theme.primary);
  root.style.setProperty("--elevate-1", theme.elevate1);
  root.style.setProperty("--elevate-2", theme.elevate2);
  root.style.setProperty("--gradient-primary", theme.gradientPrimary);
  root.style.setProperty("--gradient-secondary", theme.gradientSecondary);
}

interface LavaLampBackgroundProps {
  className?: string;
  showPicker?: boolean;
}

export default function LavaLampBackground({ className = "", showPicker = true }: LavaLampBackgroundProps) {
  const [colorIndex, setColorIndex] = useState(() => {
    if (typeof window === "undefined") return 0;
    const saved = localStorage.getItem("lavaColor");
    return saved ? parseInt(saved, 10) : 0;
  });

  useEffect(() => {
    localStorage.setItem("lavaColor", colorIndex.toString());
    applyTheme(LAVA_COLORS[colorIndex]);
  }, [colorIndex]);

  useEffect(() => {
    applyTheme(LAVA_COLORS[colorIndex]);

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === "class") {
          applyTheme(LAVA_COLORS[colorIndex]);
        }
      });
    });

    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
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

      {showPicker && (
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
      )}
    </>
  );
}
