import { useState, useCallback } from "react";
import { addDays, subDays, isAfter, isBefore, isSameDay, startOfDay } from "date-fns";
import DateNavigation from "@/components/DateNavigation";
import DateDisplay from "@/components/DateDisplay";
import MoodEntryArea from "@/components/MoodEntryArea";

const MIN_DATE = new Date(2024, 10, 1);

export default function MoodCalendar() {
  const [currentDate, setCurrentDate] = useState<Date>(() => startOfDay(new Date()));
  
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
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 md:px-6 md:py-8 lg:px-12 lg:py-12 flex flex-col">
        <header className="mb-8 md:mb-10 lg:mb-12">
          <DateNavigation
            onPrevious={handlePrevious}
            onToday={handleToday}
            onNext={handleNext}
            isPreviousDisabled={isPreviousDisabled}
            isNextDisabled={isNextDisabled}
          />
        </header>

        <section className="mb-6 md:mb-8">
          <DateDisplay date={currentDate} />
        </section>

        <main className="flex-1">
          <MoodEntryArea date={currentDate} />
        </main>

        <footer className="mt-8 md:mt-10 lg:mt-12 text-center">
          <p className="text-xs md:text-sm text-muted-foreground/60">
            Tracking available from November 1, 2024
          </p>
        </footer>
      </div>
    </div>
  );
}
