import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Pencil, Trash2, Image, BookOpen, Sparkles, Loader2 } from "lucide-react";
import MoodDialog from "./MoodDialog";
import DeleteMoodDialog from "./DeleteMoodDialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Mood } from "@shared/schema";
import dancingBearImage from "@assets/generated_images/dancing_bear_with_choose_a_mood_text.png";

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
  const [memeRateLimited, setMemeRateLimited] = useState(false);
  const [viewMode, setViewMode] = useState<"meme" | "journal">("meme");
  const [editingJournal, setEditingJournal] = useState(false);
  const [journalText, setJournalText] = useState("");
  const [isRegeneratingMood, setIsRegeneratingMood] = useState(false);
  
  const dateStr = format(date, "yyyy-MM-dd");
  
  useEffect(() => {
    setMeme(null);
    setMemeFetchAttempted(false);
    setMemeRateLimited(false);
    setViewMode("meme");
    setEditingJournal(false);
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

  useEffect(() => {
    if (mood?.journalEntry) {
      setJournalText(mood.journalEntry);
    } else {
      setJournalText("");
    }
  }, [mood?.journalEntry]);

  const fetchMeme = async (moodText: string) => {
    setMemeLoading(true);
    setMemeFetchAttempted(true);
    setMemeRateLimited(false);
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
      } else if (res.status === 402) {
        // API League daily limit reached
        setMemeRateLimited(true);
        setMeme(null);
      } else {
        setMeme(null);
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
    mutationFn: async ({ moodText, journalEntry }: { moodText: string; journalEntry?: string }) => {
      return apiRequest("POST", "/api/moods", { 
        date: dateStr, 
        mood: moodText,
        journalEntry: journalEntry || null
      });
    },
    onSuccess: (_data, { moodText }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/moods", dateStr] });
      setMoodDialogOpen(false);
      fetchMeme(moodText);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ moodText, journalEntry }: { moodText?: string; journalEntry?: string | null }) => {
      const payload: { mood?: string; journalEntry?: string | null } = {};
      if (moodText !== undefined) payload.mood = moodText;
      if (journalEntry !== undefined) payload.journalEntry = journalEntry;
      return apiRequest("PATCH", `/api/moods/${dateStr}`, payload);
    },
    onSuccess: (_data, { moodText }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/moods", dateStr] });
      setMoodDialogOpen(false);
      setEditingJournal(false);
      if (moodText) {
        fetchMeme(moodText);
      }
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

  const handleSaveMood = (moodText: string, journalEntry?: string) => {
    if (mood) {
      updateMutation.mutate({ moodText, journalEntry });
    } else {
      createMutation.mutate({ moodText, journalEntry });
    }
  };

  const handleSaveJournalEdit = async () => {
    if (!journalText.trim()) return;
    
    setIsRegeneratingMood(true);
    try {
      const response = await fetch("/api/moods/generate-mood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journalEntry: journalText.trim() }),
      });
      
      let newMood = "reflective";
      if (response.ok) {
        const data = await response.json();
        newMood = data.mood;
      }
      
      updateMutation.mutate({ moodText: newMood, journalEntry: journalText.trim() });
    } catch (error) {
      console.error("Error regenerating mood:", error);
      updateMutation.mutate({ journalEntry: journalText.trim() });
    } finally {
      setIsRegeneratingMood(false);
    }
  };

  const handleDeleteMood = () => {
    deleteMutation.mutate();
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isDeleting = deleteMutation.isPending;
  const hasJournal = !!mood?.journalEntry;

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

              {hasJournal && (
                <div className="flex justify-center gap-2" data-testid="view-toggle">
                  <Button
                    variant={viewMode === "meme" ? "default" : "outline"}
                    size="sm"
                    onClick={() => { setViewMode("meme"); setEditingJournal(false); }}
                    data-testid="button-view-meme"
                    className="transition-all duration-300"
                  >
                    <Image className="w-4 h-4 mr-2" />
                    <span className="tracking-wide">Meme</span>
                  </Button>
                  <Button
                    variant={viewMode === "journal" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setViewMode("journal")}
                    data-testid="button-view-journal"
                    className="transition-all duration-300"
                  >
                    <BookOpen className="w-4 h-4 mr-2" />
                    <span className="tracking-wide">Journal</span>
                  </Button>
                </div>
              )}

              <div className="w-full max-w-xs mx-auto relative" data-testid="content-container">
                <div className="absolute -inset-[3px] rounded-lg bg-gradient-to-r from-lime-400 via-cyan-400 to-purple-500 opacity-60 blur-[2px] animate-gradient-shift" style={{ backgroundSize: "200% 200%" }} />
                <div className="relative rounded-lg overflow-hidden bg-black/20 backdrop-blur-sm">
                  {viewMode === "meme" ? (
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
                      ) : memeRateLimited ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center" data-testid="meme-rate-limited">
                          <div className="text-4xl mb-2 opacity-60">!</div>
                          <p className="text-sm text-muted-foreground">Meme API daily limit reached</p>
                          <p className="text-xs text-muted-foreground/70 mt-1">(50/50 API League credits used today)</p>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center" data-testid="meme-not-found">
                          <div className="text-4xl mb-2 opacity-60">~</div>
                          <p className="text-sm text-muted-foreground">No meme vibes found</p>
                        </div>
                      )}
                    </AspectRatio>
                  ) : (
                    <div className="p-4 min-h-[200px]" data-testid="journal-view">
                      {editingJournal ? (
                        <div className="space-y-3">
                          <Textarea
                            value={journalText}
                            onChange={(e) => setJournalText(e.target.value.slice(0, 2056))}
                            maxLength={2056}
                            className="min-h-[150px] resize-none bg-transparent border-none focus:ring-0 text-sm"
                            placeholder="Write about your day..."
                            data-testid="input-journal-edit"
                          />
                          <p className="text-xs text-muted-foreground text-right">
                            {journalText.length}/2056
                          </p>
                          <div className="flex gap-2 justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingJournal(false);
                                setJournalText(mood.journalEntry || "");
                              }}
                              disabled={isRegeneratingMood || isSaving}
                              data-testid="button-cancel-journal-edit"
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              onClick={handleSaveJournalEdit}
                              disabled={!journalText.trim() || isRegeneratingMood || isSaving}
                              data-testid="button-save-journal-edit"
                            >
                              {isRegeneratingMood ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Analyzing...
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-4 h-4 mr-2" />
                                  Save & Regenerate
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-sm text-left whitespace-pre-wrap" data-testid="text-journal-content">
                            {mood.journalEntry}
                          </p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingJournal(true)}
                            className="w-full"
                            data-testid="button-edit-journal"
                          >
                            <Pencil className="w-4 h-4 mr-2" />
                            Edit Journal
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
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
        initialJournalEntry={mood?.journalEntry || ""}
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
