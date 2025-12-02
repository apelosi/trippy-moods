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
      <Card className="w-full" data-testid="card-mood-entry">
        <CardContent className="flex flex-col items-center justify-center min-h-[200px] md:min-h-[300px] lg:min-h-[400px] p-6 md:p-8 lg:p-12">
          <Skeleton className="h-16 w-16 md:h-20 md:w-20 rounded-full mb-4" />
          <Skeleton className="h-4 w-32 mb-2" />
          <Skeleton className="h-3 w-24" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="w-full" data-testid="card-mood-entry">
        <CardContent className="flex flex-col items-center justify-center min-h-[200px] md:min-h-[300px] lg:min-h-[400px] p-6 md:p-8 lg:p-12">
          {mood ? (
            <div className="text-center space-y-6">
              <div className="space-y-2">
                <p className="text-xs md:text-sm text-muted-foreground uppercase tracking-wide">
                  Today's Mood
                </p>
                <p
                  className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight"
                  data-testid="text-mood-display"
                >
                  {mood.mood}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <Button
                  variant="outline"
                  onClick={() => setMoodDialogOpen(true)}
                  data-testid="button-edit-mood"
                >
                  <Pencil className="w-4 h-4 mr-2" />
                  Edit Mood
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="text-destructive hover:text-destructive"
                  data-testid="button-delete-mood"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Mood
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-muted flex items-center justify-center mx-auto">
                <span className="text-2xl md:text-3xl text-muted-foreground">?</span>
              </div>
              <p className="text-muted-foreground text-sm md:text-base" data-testid="text-no-entry">
                No mood entry for this day
              </p>
              <Button
                onClick={() => setMoodDialogOpen(true)}
                data-testid="button-add-mood"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Mood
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
