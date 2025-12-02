import { Card, CardContent } from "@/components/ui/card";

interface MoodEntryAreaProps {
  date: Date;
}

export default function MoodEntryArea({ date }: MoodEntryAreaProps) {
  return (
    <Card className="w-full" data-testid="card-mood-entry">
      <CardContent className="flex flex-col items-center justify-center min-h-[200px] md:min-h-[300px] lg:min-h-[400px] p-6 md:p-8 lg:p-12">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-muted flex items-center justify-center mx-auto">
            <span className="text-2xl md:text-3xl text-muted-foreground">?</span>
          </div>
          <p className="text-muted-foreground text-sm md:text-base" data-testid="text-no-entry">
            No mood entry for this day
          </p>
          <p className="text-muted-foreground/60 text-xs md:text-sm">
            Mood tracking coming soon
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
