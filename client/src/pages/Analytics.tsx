import { useState } from "react";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, eachDayOfInterval, getDay, getDaysInMonth, isToday, isSameMonth, subMonths, addMonths, parse } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Flame, Trophy, Calendar, TrendingUp, Sparkles } from "lucide-react";
import type { TimeFrame, AnalyticsResponse, WrappedResponse, WrappedInsight } from "@shared/schema";

const timeFrameLabels: Record<TimeFrame, string> = {
  week: "This Week",
  month: "This Month",
  year: "This Year",
  all: "All Time"
};

const categoryGradients: Record<WrappedInsight["category"], string> = {
  streak: "from-orange-500 via-red-500 to-pink-500",
  frequency: "from-cyan-500 via-blue-500 to-purple-500",
  mood: "from-pink-500 via-purple-500 to-indigo-500",
  milestone: "from-lime-500 via-emerald-500 to-teal-500",
  pattern: "from-amber-500 via-orange-500 to-red-500"
};

const categoryIcons: Record<WrappedInsight["category"], typeof Flame> = {
  streak: Flame,
  frequency: Calendar,
  mood: Sparkles,
  milestone: Trophy,
  pattern: TrendingUp
};

export default function Analytics() {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("week");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [insightIndex, setInsightIndex] = useState(0);
  
  const today = new Date();
  const dateStr = format(today, "yyyy-MM-dd");

  const { data: analytics, isLoading: analyticsLoading } = useQuery<AnalyticsResponse>({
    queryKey: ["/api/analytics", timeFrame, dateStr, selectedYear],
    queryFn: async () => {
      const url = new URL("/api/analytics", window.location.origin);
      url.searchParams.set("range", timeFrame);
      url.searchParams.set("date", dateStr);
      if (timeFrame === "year" || timeFrame === "all") {
        url.searchParams.set("year", selectedYear.toString());
      }
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    }
  });

  const { data: wrapped, isLoading: wrappedLoading } = useQuery<WrappedResponse>({
    queryKey: ["/api/analytics/wrapped", selectedYear],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/wrapped?year=${selectedYear}`);
      if (!res.ok) throw new Error("Failed to fetch wrapped insights");
      return res.json();
    }
  });

  const handlePrevInsight = () => {
    if (insightIndex > 0) setInsightIndex(insightIndex - 1);
  };

  const handleNextInsight = () => {
    if (wrapped && insightIndex < wrapped.insights.length - 1) {
      setInsightIndex(insightIndex + 1);
    }
  };

  const currentInsight = wrapped?.insights[insightIndex];
  const isFirstInsight = insightIndex === 0;
  const isLastInsight = wrapped ? insightIndex === wrapped.insights.length - 1 : true;

  return (
    <div className="space-y-8">
      {/* Header with Time Frame Toggle */}
      <div className="text-center space-y-4">
        <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-wide psychedelic-gradient-text" data-testid="text-analytics-title">
          Your Mood Analytics
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2" data-testid="timeframe-selector">
          {(Object.keys(timeFrameLabels) as TimeFrame[]).map((tf) => (
            <Button
              key={tf}
              variant={timeFrame === tf ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setTimeFrame(tf);
                setInsightIndex(0);
              }}
              className={`transition-all duration-400 ease-elastic ${timeFrame === tf ? "glow-pulse" : "melted-corners"}`}
              data-testid={`button-timeframe-${tf}`}
            >
              <span className="tracking-wide">{timeFrameLabels[tf]}</span>
            </Button>
          ))}
        </div>
        
        {(timeFrame === "year" || timeFrame === "all") && analytics?.availableYears && analytics.availableYears.length > 0 && (
          <div className="flex items-center justify-center gap-2">
            <span className="text-sm text-muted-foreground tracking-wide">Year:</span>
            <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
              <SelectTrigger className="w-32 melted-corners" data-testid="select-year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {analytics.availableYears.map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Stats Panel */}
      {analyticsLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="overflow-visible">
              <CardContent className="p-4 md:p-6">
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : analytics ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="stats-panel">
          <StatCard
            label="Current Streak"
            value={analytics.stats.currentStreak}
            suffix="days"
            icon={<Flame className="w-5 h-5 text-orange-500" />}
            testId="stat-current-streak"
          />
          <StatCard
            label="Longest Streak"
            value={analytics.stats.longestStreak}
            suffix="days"
            icon={<Trophy className="w-5 h-5 text-amber-500" />}
            testId="stat-longest-streak"
          />
          <StatCard
            label="Total Entries"
            value={analytics.stats.totalEntries}
            suffix={`of ${analytics.stats.expectedDays}`}
            icon={<Calendar className="w-5 h-5 text-cyan-500" />}
            testId="stat-total-entries"
          />
          <StatCard
            label="Completion"
            value={analytics.stats.completionPercentage}
            suffix="%"
            icon={<TrendingUp className="w-5 h-5 text-lime-500" />}
            testId="stat-completion"
          />
        </div>
      ) : null}

      {/* Timeline Visualization */}
      <Card className="overflow-visible relative" data-testid="timeline-section">
        <div className="absolute -inset-[2px] rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 opacity-20 blur-sm animate-gradient-shift" style={{ backgroundSize: "200% 200%" }} />
        <CardContent className="relative bg-card rounded-xl p-6 md:p-8">
          <h3 className="text-lg md:text-xl font-semibold mb-6 tracking-wide text-center">
            {timeFrame === "week" ? "This Week" : 
             timeFrame === "month" ? format(today, "MMMM yyyy") :
             timeFrame === "year" ? `${selectedYear} Overview` :
             "All Time"}
          </h3>
          
          {analyticsLoading ? (
            <div className="flex justify-center">
              <Skeleton className="h-40 w-full max-w-md" />
            </div>
          ) : analytics ? (
            <>
              {timeFrame === "week" && <WeekView dayEntries={analytics.dayEntries} />}
              {timeFrame === "month" && <MonthView dayEntries={analytics.dayEntries} />}
              {(timeFrame === "year" || timeFrame === "all") && (
                <YearView monthSummaries={analytics.monthSummaries} />
              )}
            </>
          ) : null}
        </CardContent>
      </Card>

      {/* Wrapped Insights Carousel */}
      <Card className="overflow-visible relative" data-testid="wrapped-section">
        <div className="absolute -inset-[2px] rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 opacity-30 blur-sm animate-gradient-shift" style={{ backgroundSize: "200% 200%" }} />
        <CardContent className="relative bg-card rounded-xl p-6 md:p-8">
          <h3 className="text-lg md:text-xl font-semibold mb-6 tracking-wide text-center psychedelic-gradient-text">
            Your Year Wrapped
          </h3>
          
          {wrappedLoading ? (
            <div className="flex flex-col items-center space-y-4">
              <Skeleton className="h-32 w-32 rounded-full" />
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
          ) : currentInsight ? (
            <div className="flex items-center justify-between gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrevInsight}
                disabled={isFirstInsight}
                className="shrink-0 transition-all duration-400 ease-elastic"
                data-testid="button-prev-insight"
              >
                <ChevronLeft className="w-6 h-6" />
              </Button>
              
              <div className="flex-1 text-center space-y-6 py-4">
                <div className={`w-24 h-24 md:w-32 md:h-32 mx-auto rounded-full bg-gradient-to-br ${categoryGradients[currentInsight.category]} flex items-center justify-center animate-breathe`} style={{ animationDuration: "4s" }}>
                  {(() => {
                    const Icon = categoryIcons[currentInsight.category];
                    return <Icon className="w-12 h-12 md:w-16 md:h-16 text-white" />;
                  })()}
                </div>
                
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground tracking-[0.2em] uppercase">
                    {currentInsight.title}
                  </p>
                  <p className="text-3xl md:text-4xl lg:text-5xl font-bold psychedelic-gradient-text animate-breathe" style={{ animationDuration: "5s" }} data-testid="text-insight-value">
                    {currentInsight.value}
                  </p>
                  <p className="text-sm md:text-base text-muted-foreground tracking-wide max-w-md mx-auto" data-testid="text-insight-description">
                    {currentInsight.description}
                  </p>
                </div>
                
                <div className="flex justify-center gap-1">
                  {wrapped?.insights.map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-2 h-2 rounded-full transition-all duration-300 ${
                        idx === insightIndex 
                          ? "bg-pink-500 w-6" 
                          : "bg-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>
              </div>
              
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNextInsight}
                disabled={isLastInsight}
                className="shrink-0 transition-all duration-400 ease-elastic"
                data-testid="button-next-insight"
              >
                <ChevronRight className="w-6 h-6" />
              </Button>
            </div>
          ) : (
            <p className="text-center text-muted-foreground">No insights available yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, suffix, icon, testId }: { 
  label: string; 
  value: number; 
  suffix: string; 
  icon: React.ReactNode;
  testId: string;
}) {
  return (
    <Card className="overflow-visible relative group" data-testid={testId}>
      <div className="absolute -inset-[1px] rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 opacity-0 group-hover:opacity-20 blur-sm transition-opacity duration-500" />
      <CardContent className="relative bg-card rounded-xl p-4 md:p-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          {icon}
          <span className="text-2xl md:text-3xl font-bold psychedelic-gradient-text">{value}</span>
          <span className="text-xs md:text-sm text-muted-foreground">{suffix}</span>
        </div>
        <p className="text-xs md:text-sm text-muted-foreground tracking-wide">{label}</p>
      </CardContent>
    </Card>
  );
}

function WeekView({ dayEntries }: { dayEntries: AnalyticsResponse["dayEntries"] }) {
  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  
  return (
    <div className="grid grid-cols-7 gap-2 md:gap-4" data-testid="week-view">
      {weekDays.map((day, idx) => {
        const entry = dayEntries[idx];
        const hasEntry = entry?.hasEntry;
        const isCurrentDay = entry && isToday(new Date(entry.date));
        
        return (
          <div key={day} className="text-center space-y-2">
            <p className="text-xs text-muted-foreground tracking-wide">{day}</p>
            <div 
              className={`w-10 h-10 md:w-14 md:h-14 mx-auto rounded-full flex items-center justify-center transition-all duration-300 ${
                hasEntry 
                  ? "bg-gradient-to-br from-pink-500 to-purple-500 text-white" 
                  : isCurrentDay
                  ? "border-2 border-pink-500 border-dashed"
                  : "bg-muted/30"
              } ${isCurrentDay ? "ring-2 ring-pink-500/30 ring-offset-2 ring-offset-background" : ""}`}
              data-testid={`day-${day.toLowerCase()}`}
            >
              {hasEntry && entry?.mood && (
                <span className="text-[10px] md:text-xs font-medium truncate px-1">
                  {entry.mood.slice(0, 3)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MonthView({ dayEntries }: { dayEntries: AnalyticsResponse["dayEntries"] }) {
  if (dayEntries.length === 0) return null;
  
  const firstDate = new Date(dayEntries[0].date);
  const startDay = getDay(firstDate);
  const adjustedStartDay = startDay === 0 ? 6 : startDay - 1;
  
  const weekDays = ["M", "T", "W", "T", "F", "S", "S"];
  const entryMap = new Map(dayEntries.map(e => [e.date, e]));
  
  return (
    <div className="space-y-2" data-testid="month-view">
      <div className="grid grid-cols-7 gap-1 mb-2">
        {weekDays.map((day, idx) => (
          <div key={idx} className="text-center text-xs text-muted-foreground py-1">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: adjustedStartDay }).map((_, idx) => (
          <div key={`empty-${idx}`} className="aspect-square" />
        ))}
        {dayEntries.map((entry) => {
          const date = new Date(entry.date);
          const dayNum = date.getDate();
          const isCurrentDay = isToday(date);
          
          return (
            <div
              key={entry.date}
              className={`aspect-square rounded-lg flex items-center justify-center text-xs md:text-sm transition-all duration-300 ${
                entry.hasEntry
                  ? "bg-gradient-to-br from-pink-500/80 to-purple-500/80 text-white font-medium"
                  : isCurrentDay
                  ? "border border-pink-500 border-dashed"
                  : "bg-muted/20"
              } ${isCurrentDay ? "ring-1 ring-pink-500/30" : ""}`}
              title={entry.mood || undefined}
              data-testid={`day-${dayNum}`}
            >
              {dayNum}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function YearView({ monthSummaries }: { monthSummaries: AnalyticsResponse["monthSummaries"] }) {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  return (
    <div className="grid grid-cols-4 md:grid-cols-6 gap-3 md:gap-4" data-testid="year-view">
      {monthSummaries.map((summary) => {
        const percentage = summary.totalDays > 0 
          ? Math.round((summary.entriesCount / summary.totalDays) * 100) 
          : 0;
        
        const intensity = percentage > 75 ? "from-pink-500 to-purple-500" :
                         percentage > 50 ? "from-pink-400/80 to-purple-400/80" :
                         percentage > 25 ? "from-pink-300/60 to-purple-300/60" :
                         percentage > 0 ? "from-pink-200/40 to-purple-200/40" :
                         "";
        
        return (
          <div key={`${summary.year}-${summary.month}`} className="text-center space-y-2" data-testid={`month-${summary.month}`}>
            <p className="text-xs text-muted-foreground tracking-wide">
              {monthNames[summary.month - 1]}
            </p>
            <div 
              className={`w-12 h-12 md:w-16 md:h-16 mx-auto rounded-xl flex items-center justify-center transition-all duration-300 ${
                percentage > 0 
                  ? `bg-gradient-to-br ${intensity} text-white` 
                  : "bg-muted/20"
              }`}
            >
              <span className="text-xs md:text-sm font-medium">
                {summary.entriesCount}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground">
              {percentage}%
            </p>
          </div>
        );
      })}
    </div>
  );
}
