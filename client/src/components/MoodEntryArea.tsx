import { useState } from "react";
import { format } from "date-fns";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2 } from "lucide-react";
import MoodDialog from "./MoodDialog";
import DeleteMoodDialog from "./DeleteMoodDialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Mood } from "@shared/schema";

interface MoodEntryAreaProps {
  date: Date;
}

export default function MoodEntryArea({ date }: MoodEntryAreaProps) {
  const [moodDialogOpen, setMoodDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  const dateStr = format(date, "yyyy-MM-dd");

  const { data: mood, isLoading } = useQuery<Mood>({
    queryKey: ["/api/moods", dateStr],
    queryFn: async () => {
      const res = await fetch(`/api/moods/${dateStr}`);
      if (res.status === 404) {
        return null;
      }
      if (!res.ok) {
        throw new Error("Failed to fetch mood");
      }
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (moodText: string) => {
      return apiRequest("POST", "/api/moods", { date: dateStr, mood: moodText });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/moods", dateStr] });
      setMoodDialogOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (moodText: string) => {
      return apiRequest("PATCH", `/api/moods/${dateStr}`, { mood: moodText });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/moods", dateStr] });
      setMoodDialogOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/moods/${dateStr}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/moods", dateStr] });
      setDeleteDialogOpen(false);
    },
  });

  const handleSaveMood = (moodText: string) => {
    if (mood) {
      updateMutation.mutate(moodText);
    } else {
      createMutation.mutate(moodText);
    }
  };

  const handleDeleteMood = () => {
    deleteMutation.mutate();
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isDeleting = deleteMutation.isPending;

  if (isLoading) {
    return (
      <Card className="w-full overflow-visible" data-testid="card-mood-entry">
        <CardContent className="flex flex-col items-center justify-center min-h-[200px] md:min-h-[300px] lg:min-h-[400px] p-8 md:p-10 lg:p-14">
          <Skeleton className="h-20 w-20 md:h-24 md:w-24 rounded-full mb-6 animate-breathe" />
          <Skeleton className="h-4 w-32 mb-3" />
          <Skeleton className="h-3 w-24" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="w-full overflow-visible relative transition-all duration-500 ease-elastic" data-testid="card-mood-entry">
        {/* Iridescent border glow */}
        <div className="absolute -inset-[2px] rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 opacity-30 blur-sm animate-gradient-shift" style={{ backgroundSize: "200% 200%" }} />
        
        <CardContent className="relative bg-card rounded-xl flex flex-col items-center justify-center min-h-[200px] md:min-h-[300px] lg:min-h-[400px] p-8 md:p-10 lg:p-14">
          {mood ? (
            <div className="text-center space-y-8">
              <div className="space-y-3">
                <p className="text-xs md:text-sm text-muted-foreground uppercase tracking-[0.2em]">
                  Today's Mood
                </p>
                <p
                  className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-wide psychedelic-gradient-text animate-breathe"
                  data-testid="text-mood-display"
                  style={{ animationDuration: "5s" }}
                >
                  {mood.mood}
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <Button
                  variant="outline"
                  onClick={() => setMoodDialogOpen(true)}
                  data-testid="button-edit-mood"
                  className="transition-all duration-400 ease-elastic melted-corners"
                >
                  <Pencil className="w-4 h-4 mr-2" />
                  <span className="tracking-wide">Edit Mood</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="text-destructive hover:text-destructive transition-all duration-400 ease-elastic melted-corners"
                  data-testid="button-delete-mood"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  <span className="tracking-wide">Delete Mood</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-6">
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 flex items-center justify-center mx-auto animate-breathe liquid-border" style={{ animationDuration: "4s" }}>
                <span className="text-3xl md:text-4xl text-muted-foreground">?</span>
              </div>
              <p className="text-muted-foreground text-sm md:text-base tracking-wide" data-testid="text-no-entry">
                No mood entry for this day
              </p>
              <Button
                onClick={() => setMoodDialogOpen(true)}
                data-testid="button-add-mood"
                className="glow-pulse transition-all duration-400 ease-elastic"
              >
                <Plus className="w-4 h-4 mr-2" />
                <span className="tracking-wide">Add Mood</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <MoodDialog
        open={moodDialogOpen}
        onOpenChange={setMoodDialogOpen}
        onSave={handleSaveMood}
        initialMood={mood?.mood || ""}
        isLoading={isSaving}
      />

      <DeleteMoodDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteMood}
        isLoading={isDeleting}
      />
    </>
  );
}
