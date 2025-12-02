import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { BookOpen, Sparkles, Loader2 } from "lucide-react";

interface MoodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (mood: string, journalEntry?: string) => void;
  initialMood?: string;
  initialJournalEntry?: string;
  isLoading?: boolean;
}

export default function MoodDialog({
  open,
  onOpenChange,
  onSave,
  initialMood = "",
  initialJournalEntry = "",
  isLoading = false,
}: MoodDialogProps) {
  const [mood, setMood] = useState(initialMood);
  const [journalEntry, setJournalEntry] = useState(initialJournalEntry);
  const [showJournal, setShowJournal] = useState(false);
  const [isGeneratingMood, setIsGeneratingMood] = useState(false);
  const isEditing = !!initialMood;

  useEffect(() => {
    if (open) {
      setMood(initialMood);
      setJournalEntry(initialJournalEntry);
      setShowJournal(!!initialJournalEntry);
    }
  }, [open, initialMood, initialJournalEntry]);

  const handleSaveMoodOnly = () => {
    if (mood.trim()) {
      onSave(mood.trim(), undefined);
    }
  };

  const handleSaveWithJournal = async () => {
    if (!journalEntry.trim()) return;
    
    setIsGeneratingMood(true);
    try {
      const response = await fetch("/api/moods/generate-mood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journalEntry: journalEntry.trim() }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate mood");
      }
      
      const data = await response.json();
      onSave(data.mood, journalEntry.trim());
    } catch (error) {
      console.error("Error generating mood:", error);
      // Use existing mood if available, otherwise use fallback
      const fallbackMood = initialMood || "reflective";
      onSave(fallbackMood, journalEntry.trim());
    } finally {
      setIsGeneratingMood(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !showJournal && mood.trim()) {
      handleSaveMoodOnly();
    }
  };

  const toggleJournalMode = () => {
    setShowJournal(!showJournal);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md overflow-visible">
        <div className="absolute -inset-[3px] rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 opacity-40 blur-md animate-gradient-shift -z-10" style={{ backgroundSize: "200% 200%" }} />
        
        <DialogHeader>
          <DialogTitle data-testid="dialog-title" className="psychedelic-gradient-text text-xl tracking-wide">
            {isEditing ? "Edit Your Mood" : "What's your mood today?"}
          </DialogTitle>
          <DialogDescription className="tracking-wide">
            {showJournal
              ? "Write about your day and we'll find the perfect mood word for you."
              : isEditing
                ? "Update how you're feeling for this day."
                : "Enter a word or short phrase to describe how you're feeling."}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {!showJournal ? (
            <div className="space-y-3">
              <Label htmlFor="mood-input" className="tracking-wide">Your mood</Label>
              <Input
                id="mood-input"
                placeholder="Enter your mood"
                value={mood}
                onChange={(e) => setMood(e.target.value.slice(0, 20))}
                onKeyDown={handleKeyDown}
                maxLength={20}
                data-testid="input-mood"
                autoFocus
                className="transition-all duration-300 focus:ring-2 focus:ring-pink-500/50"
              />
              <p className="text-xs text-muted-foreground text-right tracking-wide">
                {mood.length}/20 characters
              </p>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleJournalMode}
                className="w-full mt-2 text-muted-foreground hover:text-foreground"
                data-testid="button-write-journal"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                <span className="tracking-wide">Write a journal entry instead</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <Label htmlFor="journal-input" className="tracking-wide">Your journal entry</Label>
              <Textarea
                id="journal-input"
                placeholder="Write about your day, your thoughts, your feelings..."
                value={journalEntry}
                onChange={(e) => setJournalEntry(e.target.value.slice(0, 2056))}
                maxLength={2056}
                data-testid="input-journal"
                autoFocus
                className="min-h-[200px] transition-all duration-300 focus:ring-2 focus:ring-pink-500/50 resize-none"
              />
              <p className="text-xs text-muted-foreground text-right tracking-wide">
                {journalEntry.length}/2056 characters
              </p>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleJournalMode}
                className="w-full mt-2 text-muted-foreground hover:text-foreground"
                data-testid="button-just-mood"
              >
                <span className="tracking-wide">Just enter a mood word</span>
              </Button>
            </div>
          )}
        </div>
        
        <DialogFooter className="gap-3 sm:gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading || isGeneratingMood}
            data-testid="button-cancel"
            className="transition-all duration-400 ease-elastic melted-corners"
          >
            <span className="tracking-wide">Cancel</span>
          </Button>
          
          {showJournal ? (
            <Button
              onClick={handleSaveWithJournal}
              disabled={!journalEntry.trim() || isLoading || isGeneratingMood}
              data-testid="button-save-journal"
              className="transition-all duration-400 ease-elastic glow-pulse"
            >
              {isGeneratingMood ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  <span className="tracking-wide">Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  <span className="tracking-wide">Save & Generate Mood</span>
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleSaveMoodOnly}
              disabled={!mood.trim() || isLoading}
              data-testid="button-save-mood"
              className="transition-all duration-400 ease-elastic glow-pulse"
            >
              <span className="tracking-wide">{isLoading ? "Saving..." : "Save"}</span>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
