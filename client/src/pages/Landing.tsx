import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Sparkles, Brain, BarChart3, Palette, ArrowRight } from "lucide-react";
import LavaLampBackground from "@/components/LavaLampBackground";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col relative">
      <LavaLampBackground showPicker={false} />
      
      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-black/20">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="no-underline">
            <span 
              className="text-2xl font-bold tracking-wide cursor-pointer"
              style={{ 
                background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
              data-testid="link-home"
            >
              Trippy Moods
            </span>
          </Link>
          
          <nav className="flex items-center gap-3">
            <Link href="/signup">
              <Button variant="ghost" className="text-white/80 hover:text-white" data-testid="button-signup-nav">
                Sign Up
              </Button>
            </Link>
            <Link href="/login">
              <Button 
                className="psychedelic-button"
                data-testid="button-login-nav"
              >
                Log In
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 relative z-10">
        <section className="max-w-4xl mx-auto px-6 py-20 text-center">
          <div className="mb-8">
            <h1 
              className="text-5xl md:text-7xl font-bold mb-6 tracking-tight animate-breathe"
              style={{ 
                background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 50%, hsl(var(--primary)) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                backgroundSize: "200% 200%",
                animation: "gradient-shift 8s ease infinite, breathe 4s ease-in-out infinite",
              }}
              data-testid="text-headline"
            >
              Vibe Check Your Soul
            </h1>
            <p 
              className="text-xl md:text-2xl text-white/70 max-w-2xl mx-auto leading-relaxed"
              data-testid="text-tagline"
            >
              Far out mood tracking with cosmic vibes. Journal your feels, unlock trippy insights, and ride the emotional wave.
            </p>
          </div>

          <div className="mt-12">
            <Link href="/signup">
              <Button 
                size="lg" 
                className="psychedelic-button text-lg px-8 py-6 group"
                data-testid="button-signup-hero"
              >
                Start Your Journey
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 py-16">
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<Sparkles className="h-8 w-8" />}
              title="Daily Mood Magic"
              description="Capture your cosmic vibe every day. One word, infinite feels. Watch your emotional journey unfold like a lava lamp."
              gradient="from-pink-500 to-rose-500"
              testId="feature-mood"
            />
            <FeatureCard 
              icon={<Brain className="h-8 w-8" />}
              title="AI-Powered Vibes"
              description="Journal your thoughts and let our groovy AI read your soul. Auto-generate mood words that actually hit different."
              gradient="from-purple-500 to-indigo-500"
              testId="feature-ai"
            />
            <FeatureCard 
              icon={<BarChart3 className="h-8 w-8" />}
              title="Trippy Analytics"
              description="Wrapped-style insights that blow your mind. Streaks, patterns, and cosmic revelations about your emotional universe."
              gradient="from-cyan-500 to-blue-500"
              testId="feature-analytics"
            />
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 backdrop-blur-md bg-black/20">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <span 
              className="text-lg font-semibold"
              style={{ 
                background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
              data-testid="text-footer-brand"
            >
              Trippy Moods
            </span>
            
            <span className="text-white/50 text-sm" data-testid="text-copyright">
              © 2025 <a href="https://vibez.ventures" target="_blank" rel="noopener noreferrer" className="hover:text-white/80 transition-colors">Vibez Ventures</a>. All rights reserved.
            </span>
            
            <div className="flex items-center gap-6">
              <a 
                href="#" 
                className="text-white/50 hover:text-white/80 text-sm transition-colors"
                data-testid="link-terms"
              >
                Terms of Use
              </a>
              <a 
                href="#" 
                className="text-white/50 hover:text-white/80 text-sm transition-colors"
                data-testid="link-privacy"
              >
                Privacy Policy
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ 
  icon, 
  title, 
  description, 
  gradient,
  testId 
}: { 
  icon: React.ReactNode; 
  title: string; 
  description: string;
  gradient: string;
  testId: string;
}) {
  return (
    <div 
      className="relative group"
      data-testid={testId}
    >
      <div className="absolute inset-0 bg-gradient-to-br opacity-20 rounded-2xl blur-xl transition-opacity group-hover:opacity-30" 
        style={{ 
          background: `linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)` 
        }} 
      />
      <div className="relative backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl p-8 h-full transition-all duration-300 group-hover:border-white/20 group-hover:bg-white/10">
        <div 
          className={`inline-flex p-3 rounded-xl mb-6 bg-gradient-to-br ${gradient}`}
          style={{ 
            boxShadow: "0 0 30px rgba(255, 255, 255, 0.1)" 
          }}
        >
          <div className="text-white">
            {icon}
          </div>
        </div>
        <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
        <p className="text-white/60 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
