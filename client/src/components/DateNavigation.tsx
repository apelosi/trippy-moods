import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";

interface DateNavigationProps {
  onPrevious: () => void;
  onToday: () => void;
  onNext: () => void;
  isPreviousDisabled: boolean;
  isNextDisabled: boolean;
}

export default function DateNavigation({
  onPrevious,
  onToday,
  onNext,
  isPreviousDisabled,
  isNextDisabled,
}: DateNavigationProps) {
  return (
    <nav className="w-full" aria-label="Date navigation">
      <div className="flex items-center justify-center gap-3 md:gap-4">
        <Button
          variant="outline"
          onClick={onPrevious}
          disabled={isPreviousDisabled}
          aria-label="Go to previous day"
          data-testid="button-previous-day"
          className="flex-1 md:flex-none md:min-w-[140px] transition-all duration-400 ease-elastic melted-corners animate-breathe"
          style={{ animationDuration: "6s" }}
        >
          <ChevronLeft className="w-4 h-4 mr-1 md:mr-2" />
          <span className="hidden sm:inline tracking-wide">Previous</span>
          <span className="sm:hidden">Prev</span>
        </Button>
        
        <Button
          variant="default"
          onClick={onToday}
          aria-label="Go to today"
          data-testid="button-today"
          className="flex-1 md:flex-none md:min-w-[120px] transition-all duration-400 ease-elastic glow-pulse"
        >
          <Calendar className="w-4 h-4 mr-1 md:mr-2" />
          <span className="tracking-wide">Today</span>
        </Button>
        
        <Button
          variant="outline"
          onClick={onNext}
          disabled={isNextDisabled}
          aria-label="Go to next day"
          data-testid="button-next-day"
          className="flex-1 md:flex-none md:min-w-[140px] transition-all duration-400 ease-elastic melted-corners animate-breathe"
          style={{ animationDuration: "6s", animationDelay: "-3s" }}
        >
          <span className="hidden sm:inline tracking-wide">Next</span>
          <span className="sm:hidden">Next</span>
          <ChevronRight className="w-4 h-4 ml-1 md:ml-2" />
        </Button>
      </div>
    </nav>
  );
}
