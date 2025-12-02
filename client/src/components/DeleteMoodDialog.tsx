import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DeleteMoodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export default function DeleteMoodDialog({
  open,
  onOpenChange,
  onConfirm,
  isLoading = false,
}: DeleteMoodDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="overflow-visible">
        {/* Warm destructive glow */}
        <div className="absolute -inset-[3px] rounded-xl bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 opacity-40 blur-md animate-gradient-shift -z-10" style={{ backgroundSize: "200% 200%" }} />
        
        <AlertDialogHeader>
          <AlertDialogTitle data-testid="delete-dialog-title" className="text-xl tracking-wide">
            Delete Mood
          </AlertDialogTitle>
          <AlertDialogDescription data-testid="delete-dialog-description" className="tracking-wide">
            Are you sure you want to delete this mood?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-3 sm:gap-3">
          <AlertDialogCancel 
            disabled={isLoading} 
            data-testid="button-cancel-delete"
            className="transition-all duration-400 ease-elastic melted-corners"
          >
            <span className="tracking-wide">Cancel</span>
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-all duration-400 ease-elastic"
            data-testid="button-confirm-delete"
          >
            <span className="tracking-wide">{isLoading ? "Deleting..." : "Delete"}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
