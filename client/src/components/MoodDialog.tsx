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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle data-testid="dialog-title">
            {isEditing ? "Edit Your Mood" : "What's your mood today?"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update how you're feeling for this day."
              : "Enter a word or short phrase to describe how you're feeling."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="mood-input">Your mood</Label>
            <Input
              id="mood-input"
              placeholder="Enter your mood"
              value={mood}
              onChange={(e) => setMood(e.target.value.slice(0, 20))}
              onKeyDown={handleKeyDown}
              maxLength={20}
              data-testid="input-mood"
              autoFocus
            />
            <p className="text-xs text-muted-foreground text-right">
              {mood.length}/20 characters
            </p>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!mood.trim() || isLoading}
            data-testid="button-save-mood"
          >
            {isLoading ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
