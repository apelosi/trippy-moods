import { useState, useCallback } from "react";
import { Link } from "wouter";
import { addDays, subDays, isAfter, isBefore, isSameDay, startOfDay } from "date-fns";
import DateNavigation from "@/components/DateNavigation";
import DateDisplay from "@/components/DateDisplay";
import MoodEntryArea from "@/components/MoodEntryArea";
import Analytics from "./Analytics";
import { Button } from "@/components/ui/button";
import { BarChart3, Calendar, Settings } from "lucide-react";
import { useAuth } from "@/lib/auth";

const MIN_DATE = new Date(2024, 10, 1);

type ViewMode = "daily" | "analytics";

export default function MoodCalendar() {
  const { user, greeting } = useAuth();
  const [currentDate, setCurrentDate] = useState<Date>(() => startOfDay(new Date()));
  const [viewMode, setViewMode] = useState<ViewMode>("daily");
  
  const today = startOfDay(new Date());
  const minDate = startOfDay(MIN_DATE);
  
  const isPreviousDisabled = isSameDay(currentDate, minDate) || isBefore(currentDate, minDate);
  const isNextDisabled = isSameDay(currentDate, today) || isAfter(currentDate, today);

  const handlePrevious = useCallback(() => {
    setCurrentDate((prev) => {
      const newDate = subDays(prev, 1);
      if (isBefore(newDate, minDate)) {
        return minDate;
      }
      return newDate;
    });
  }, []);

  const handleToday = useCallback(() => {
    setCurrentDate(today);
  }, [today]);

  const handleNext = useCallback(() => {
    setCurrentDate((prev) => {
      const newDate = addDays(prev, 1);
      if (isAfter(newDate, today)) {
        return today;
      }
      return newDate;
    });
  }, [today]);

  return (
    <div className="relative z-10 min-h-screen bg-background/60 backdrop-blur-sm flex flex-col">
      <div className="w-full border-b border-white/10 backdrop-blur-md bg-black/20">
        <div className="max-w-2xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex-1">
            {user?.name && greeting && (
              <p 
                className="text-lg md:text-xl font-medium"
                style={{ 
                  background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
                data-testid="text-greeting"
              >
                {greeting}
              </p>
            )}
            {user?.name && !greeting && (
              <p 
                className="text-lg md:text-xl font-medium"
                style={{ 
                  background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
                data-testid="text-greeting-fallback"
              >
                Hey, {user.name}!
              </p>
            )}
          </div>
          
          <Link href="/settings">
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-white/80 hover:text-white"
              data-testid="button-settings"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex-1 w-full max-w-2xl mx-auto px-6 py-8 md:px-8 md:py-12 lg:px-16 lg:py-16 flex flex-col">
        <div className="flex justify-center mb-6">
          <div className="inline-flex rounded-lg border border-border/50 p-1 bg-card/50 backdrop-blur-sm">
            <Button
              variant={viewMode === "daily" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("daily")}
              className={`transition-all duration-400 ease-elastic ${viewMode === "daily" ? "glow-pulse" : ""}`}
              data-testid="button-view-daily"
            >
              <Calendar className="w-4 h-4 mr-2" />
              <span className="tracking-wide">Daily</span>
            </Button>
            <Button
              variant={viewMode === "analytics" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("analytics")}
              className={`transition-all duration-400 ease-elastic ${viewMode === "analytics" ? "glow-pulse" : ""}`}
              data-testid="button-view-analytics"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              <span className="tracking-wide">Analytics</span>
            </Button>
          </div>
        </div>
        
        {viewMode === "daily" ? (
          <>
            <header className="mb-10 md:mb-12 lg:mb-16">
              <DateNavigation
                onPrevious={handlePrevious}
                onToday={handleToday}
                onNext={handleNext}
                isPreviousDisabled={isPreviousDisabled}
                isNextDisabled={isNextDisabled}
              />
            </header>

            <section className="mb-8 md:mb-10 animate-float" style={{ animationDuration: "8s" }}>
              <DateDisplay date={currentDate} />
            </section>

            <main className="flex-1">
              <MoodEntryArea date={currentDate} />
            </main>
          </>
        ) : (
          <main className="flex-1">
            <Analytics />
          </main>
        )}

        <footer className="mt-10 md:mt-12 lg:mt-16 text-center">
          <p className="text-xs md:text-sm text-muted-foreground/60 tracking-wide">
            Tracking available from November 1, 2024
          </p>
        </footer>
      </div>
    </div>
  );
}
