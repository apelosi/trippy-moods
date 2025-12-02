import { format } from "date-fns";

interface DateDisplayProps {
  date: Date;
}

export default function DateDisplay({ date }: DateDisplayProps) {
  const dayName = format(date, "EEEE");
  const fullDate = format(date, "d MMMM yyyy");

  return (
    <div className="text-center space-y-2" data-testid="date-display">
      <p 
        className="text-sm md:text-base lg:text-lg font-medium tracking-widest uppercase text-muted-foreground"
        data-testid="text-day-name"
      >
        {dayName}
      </p>
      <h1 
        className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight"
        data-testid="text-full-date"
      >
        {fullDate}
      </h1>
    </div>
  );
}
