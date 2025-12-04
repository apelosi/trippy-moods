import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import LavaLampBackground from "@/components/LavaLampBackground";
import { Mail, RefreshCw, CheckCircle, Sparkles } from "lucide-react";

const nameSchema = z.object({
  name: z.string().min(1, "Please enter your name").max(50, "Name must be less than 50 characters"),
});

type NameFormValues = z.infer<typeof nameSchema>;

export default function ConfirmEmail() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { user, needsEmailConfirmation, needsName, confirmEmail, setName, resendConfirmation, logout } = useAuth();
  const { toast } = useToast();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isSettingName, setIsSettingName] = useState(false);
  const [confirmationComplete, setConfirmationComplete] = useState(false);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const [attemptedTokens, setAttemptedTokens] = useState<Set<string>>(new Set());

  const form = useForm<NameFormValues>({
    resolver: zodResolver(nameSchema),
    defaultValues: {
      name: "",
    },
  });

  // Process token from URL - works even when not logged in
  useEffect(() => {
    const token = new URLSearchParams(search).get("token");
    // If there's a token we haven't attempted yet, confirm the email
    // This works regardless of login status - the backend will create a session
    if (token && !attemptedTokens.has(token) && !isConfirming) {
      setAttemptedTokens(prev => new Set(prev).add(token));
      setConfirmationError(null);
      handleConfirmation(token);
    }
  }, [search, attemptedTokens, isConfirming]);

  // Manual retry for the current token
  const handleRetryConfirmation = () => {
    const token = new URLSearchParams(search).get("token");
    if (token) {
      setConfirmationError(null);
      handleConfirmation(token);
    }
  };

  useEffect(() => {
    if (!needsEmailConfirmation && !needsName && user) {
      setLocation("/dashboard");
    }
  }, [needsEmailConfirmation, needsName, user]);

  const handleConfirmation = async (token: string) => {
    setIsConfirming(true);
    try {
      await confirmEmail(token);
      setConfirmationComplete(true);
      toast({
        title: "Email confirmed!",
        description: "Your email has been verified successfully.",
      });
    } catch (error: any) {
      const errorMessage = error?.message || "Invalid or expired token. Please request a new confirmation email.";
      setConfirmationError(errorMessage);
      toast({
        variant: "destructive",
        title: "Confirmation failed",
        description: errorMessage,
      });
    } finally {
      setIsConfirming(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    try {
      await resendConfirmation();
      toast({
        title: "Email sent!",
        description: "A new confirmation email has been sent to your inbox.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to resend",
        description: error?.message || "Could not send confirmation email. Please try again.",
      });
    } finally {
      setIsResending(false);
    }
  };

  const onSubmitName = async (data: NameFormValues) => {
    setIsSettingName(true);
    try {
      await setName(data.name);
      toast({
        title: "Welcome aboard!",
        description: `Great to have you, ${data.name}!`,
      });
      setLocation("/dashboard");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to save name",
        description: error?.message || "Could not save your name. Please try again.",
      });
    } finally {
      setIsSettingName(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setLocation("/");
  };

  if (isConfirming) {
    return (
      <div className="min-h-screen flex flex-col relative">
        <LavaLampBackground showPicker={false} />
        <main className="flex-1 flex items-center justify-center relative z-10 px-4">
          <Card className="w-full max-w-md backdrop-blur-md bg-card/90 border-white/10">
            <CardContent className="pt-8 pb-8 text-center">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Verifying your email...</p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Show error state with retry option when confirmation fails
  if (confirmationError && new URLSearchParams(search).get("token")) {
    return (
      <div className="min-h-screen flex flex-col relative">
        <LavaLampBackground showPicker={false} />
        <main className="flex-1 flex items-center justify-center relative z-10 px-4 py-12">
          <Card className="w-full max-w-md backdrop-blur-md bg-card/90 border-white/10">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center mb-4">
                <Mail className="h-8 w-8 text-white" />
              </div>
              <CardTitle 
                className="text-2xl font-bold text-destructive"
                data-testid="text-error-title"
              >
                Confirmation Failed
              </CardTitle>
              <CardDescription className="text-muted-foreground" data-testid="text-error-description">
                {confirmationError}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                variant="outline"
                className="w-full"
                onClick={handleRetryConfirmation}
                disabled={isConfirming}
                data-testid="button-retry"
              >
                {isConfirming ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Retrying...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Try Again
                  </span>
                )}
              </Button>
              
              {user && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleResend}
                  disabled={isResending}
                  data-testid="button-resend-error"
                >
                  {isResending ? (
                    <span className="flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Sending...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Send New Confirmation Email
                    </span>
                  )}
                </Button>
              )}
              
              <div className="text-center">
                <button
                  onClick={() => setLocation("/")}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-go-home"
                >
                  Go back to home
                </button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (needsName || confirmationComplete) {
    return (
      <div className="min-h-screen flex flex-col relative">
        <LavaLampBackground showPicker={false} />
        
        <main className="flex-1 flex items-center justify-center relative z-10 px-4 py-12">
          <Card className="w-full max-w-md backdrop-blur-md bg-card/90 border-white/10">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mb-4 animate-pulse">
                <CheckCircle className="h-8 w-8 text-white" />
              </div>
              <CardTitle 
                className="text-3xl font-bold"
                style={{ 
                  background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
                data-testid="text-welcome-title"
              >
                You're In!
              </CardTitle>
              <CardDescription className="text-muted-foreground" data-testid="text-welcome-description">
                Now let's personalize your experience
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmitName)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>What should we call you?</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Your name or nickname"
                            autoComplete="name"
                            data-testid="input-name"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full psychedelic-button"
                    disabled={isSettingName}
                    data-testid="button-save-name"
                  >
                    {isSettingName ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4" />
                        Let's Go!
                      </span>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <LavaLampBackground showPicker={false} />
      
      <main className="flex-1 flex items-center justify-center relative z-10 px-4 py-12">
        <Card className="w-full max-w-md backdrop-blur-md bg-card/90 border-white/10">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-4">
              <Mail className="h-8 w-8 text-white" />
            </div>
            <CardTitle 
              className="text-3xl font-bold"
              style={{ 
                background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
              data-testid="text-confirm-title"
            >
              Check Your Email
            </CardTitle>
            <CardDescription className="text-muted-foreground" data-testid="text-confirm-description">
              We sent a confirmation link to <span className="text-foreground font-medium">{user?.email}</span>
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="text-center text-sm text-muted-foreground">
              <p className="mb-4">
                Click the link in your email to verify your account. The link expires in 1 hour.
              </p>
              <p>
                Can't find it? Check your spam folder.
              </p>
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={handleResend}
              disabled={isResending}
              data-testid="button-resend"
            >
              {isResending ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Sending...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Resend confirmation email
                </span>
              )}
            </Button>

            <div className="text-center">
              <button
                onClick={handleLogout}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                data-testid="button-logout"
              >
                Sign out and use a different email
              </button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
