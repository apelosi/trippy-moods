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
import { Label } from "@/components/ui/label";

interface MoodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (mood: string) => void;
  initialMood?: string;
  isLoading?: boolean;
}

export default function MoodDialog({
  open,
  onOpenChange,
  onSave,
  initialMood = "",
  isLoading = false,
}: MoodDialogProps) {
  const [mood, setMood] = useState(initialMood);
  const isEditing = !!initialMood;

  useEffect(() => {
    if (open) {
      setMood(initialMood);
    }
  }, [open, initialMood]);

  const handleSave = () => {
    if (mood.trim()) {
      onSave(mood.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && mood.trim()) {
      handleSave();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md overflow-visible">
        {/* Iridescent glow behind dialog */}
        <div className="absolute -inset-[3px] rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 opacity-40 blur-md animate-gradient-shift -z-10" style={{ backgroundSize: "200% 200%" }} />
        
        <DialogHeader>
          <DialogTitle data-testid="dialog-title" className="psychedelic-gradient-text text-xl tracking-wide">
            {isEditing ? "Edit Your Mood" : "What's your mood today?"}
          </DialogTitle>
          <DialogDescription className="tracking-wide">
            {isEditing
              ? "Update how you're feeling for this day."
              : "Enter a word or short phrase to describe how you're feeling."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-6">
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
          </div>
        </div>
        <DialogFooter className="gap-3 sm:gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            data-testid="button-cancel"
            className="transition-all duration-400 ease-elastic melted-corners"
          >
            <span className="tracking-wide">Cancel</span>
          </Button>
          <Button
            onClick={handleSave}
            disabled={!mood.trim() || isLoading}
            data-testid="button-save-mood"
            className="transition-all duration-400 ease-elastic glow-pulse"
          >
            <span className="tracking-wide">{isLoading ? "Saving..." : "Save"}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
