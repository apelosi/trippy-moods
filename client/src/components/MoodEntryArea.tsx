import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Plus, Pencil, Trash2 } from "lucide-react";
import MoodDialog from "./MoodDialog";
import DeleteMoodDialog from "./DeleteMoodDialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Mood } from "@shared/schema";
import dancingBearImage from "@assets/generated_images/psychedelic_grateful_dead_dancing_bear.png";

interface Meme {
  url: string;
  type: string;
  description?: string;
}

interface MoodEntryAreaProps {
  date: Date;
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

export default function MoodEntryArea({ date }: MoodEntryAreaProps) {
  const [moodDialogOpen, setMoodDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [meme, setMeme] = useState<Meme | null>(null);
  const [memeLoading, setMemeLoading] = useState(false);
  const [memeFetchAttempted, setMemeFetchAttempted] = useState(false);
  
  const dateStr = format(date, "yyyy-MM-dd");
  
  useEffect(() => {
    setMeme(null);
    setMemeFetchAttempted(false);
  }, [dateStr]);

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

  const fetchMeme = async (moodText: string) => {
    setMemeLoading(true);
    setMemeFetchAttempted(true);
    try {
      const res = await fetch(`/api/memes/${encodeURIComponent(moodText)}`);
      if (res.ok) {
        const data = await res.json();
        const memes: Meme[] = data.memes || [];
        const imageMemes = memes.filter(m => m.type && m.type.startsWith("image"));
        if (imageMemes.length > 0) {
          const hash = hashCode(dateStr + moodText);
          const selectedMeme = imageMemes[hash % imageMemes.length];
          setMeme(selectedMeme);
        } else {
          setMeme(null);
        }
      }
    } catch (error) {
      console.error("Failed to fetch meme:", error);
      setMeme(null);
    } finally {
      setMemeLoading(false);
    }
  };

  useEffect(() => {
    if (mood?.mood && !meme && !memeLoading && !memeFetchAttempted) {
      fetchMeme(mood.mood);
    }
  }, [mood?.mood, dateStr, memeFetchAttempted]);

  const createMutation = useMutation({
    mutationFn: async (moodText: string) => {
      return apiRequest("POST", "/api/moods", { date: dateStr, mood: moodText });
    },
    onSuccess: (_data, moodText) => {
      queryClient.invalidateQueries({ queryKey: ["/api/moods", dateStr] });
      setMoodDialogOpen(false);
      fetchMeme(moodText);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (moodText: string) => {
      return apiRequest("PATCH", `/api/moods/${dateStr}`, { mood: moodText });
    },
    onSuccess: (_data, moodText) => {
      queryClient.invalidateQueries({ queryKey: ["/api/moods", dateStr] });
      setMoodDialogOpen(false);
      fetchMeme(moodText);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/moods/${dateStr}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/moods", dateStr] });
      setDeleteDialogOpen(false);
      setMeme(null);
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
        <div className="absolute -inset-[2px] rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 opacity-30 blur-sm animate-gradient-shift" style={{ backgroundSize: "200% 200%" }} />
        
        <CardContent className="relative bg-card rounded-xl flex flex-col items-center justify-center p-8 md:p-10 lg:p-14">
          {mood ? (
            <div className="text-center space-y-6 w-full">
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

              <div className="w-full max-w-xs mx-auto relative" data-testid="meme-container">
                <div className="absolute -inset-[3px] rounded-lg bg-gradient-to-r from-lime-400 via-cyan-400 to-purple-500 opacity-60 blur-[2px] animate-gradient-shift" style={{ backgroundSize: "200% 200%" }} />
                <div className="relative rounded-lg overflow-hidden bg-black/20 backdrop-blur-sm">
                  <AspectRatio ratio={1}>
                    {memeLoading ? (
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full border-4 border-purple-500 border-t-transparent animate-spin" />
                      </div>
                    ) : meme ? (
                      <img
                        src={meme.url}
                        alt={meme.description || "Mood meme"}
                        className="w-full h-full object-contain"
                        data-testid="img-mood-meme"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center" data-testid="meme-not-found">
                        <div className="text-4xl mb-2 opacity-60">~</div>
                        <p className="text-sm text-muted-foreground">No meme vibes found</p>
                      </div>
                    )}
                  </AspectRatio>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 flex-wrap pt-2">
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
            <div className="text-center space-y-6 w-full">
              <div className="w-full max-w-xs mx-auto relative" data-testid="bear-container">
                <div className="absolute -inset-[3px] rounded-lg bg-gradient-to-r from-pink-400 via-purple-400 to-cyan-500 opacity-50 blur-[2px] animate-gradient-shift" style={{ backgroundSize: "200% 200%" }} />
                <div className="relative rounded-lg overflow-hidden bg-black/10 backdrop-blur-sm">
                  <AspectRatio ratio={1}>
                    <img
                      src={dancingBearImage}
                      alt="Dancing bear - no mood set"
                      className="w-full h-full object-contain p-2"
                      data-testid="img-dancing-bear-empty"
                    />
                  </AspectRatio>
                </div>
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
