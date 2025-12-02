import { format } from "date-fns";

interface DateDisplayProps {
  date: Date;
}

export default function DateDisplay({ date }: DateDisplayProps) {
  const dayName = format(date, "EEEE");
  const fullDate = format(date, "d MMMM yyyy");

  return (
    <div className="text-center space-y-3" data-testid="date-display">
      <p 
        className="text-sm md:text-base lg:text-lg font-medium tracking-[0.3em] uppercase text-muted-foreground"
        data-testid="text-day-name"
      >
        {dayName}
      </p>
      <h1 
        className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-wide psychedelic-gradient-text"
        data-testid="text-full-date"
      >
        {fullDate}
      </h1>
    </div>
  );
}
