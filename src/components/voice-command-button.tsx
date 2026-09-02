"use client";

import { useState } from "react";
import { AudioLines, Mic } from "lucide-react";
import { useVoiceCommands, VoiceCommand } from "@/hooks/use-voice-commands";
import { cn } from "@/lib/utils";

interface VoiceCommandButtonProps {
  onCommand: (command: VoiceCommand) => void;
  className?: string;
}

export default function VoiceCommandButton({
  onCommand,
  className,
}: VoiceCommandButtonProps) {
  const [feedback, setFeedback] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  const {
    isListening,
    isSupported,
    transcript,
    startListening,
    stopListening,
  } = useVoiceCommands({
    onCommand: (command) => {
      onCommand(command);

      setTimeout(() => setFeedback(null), 3000);
    },
    onError: (error) => {
      setFeedback({ message: error, type: "error" });
      setTimeout(() => setFeedback(null), 3000);
    },
  });

  if (!isSupported) {
    return null;
  }

  const handleClick = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <div className="relative">
      <button
        onClick={handleClick}
        className={cn(
          "flex h-10 items-center gap-2 rounded-full border px-4 font-medium transition-all",
          isListening
            ? "animate-pulse border-red-500 bg-red-500 text-white hover:bg-red-600"
            : "border-white/15 text-zinc-300 hover:border-white/30 hover:bg-white/5 hover:text-zinc-100",
          className
        )}
        title={isListening ? "Parar de ouvir" : "Comando de voz"}
        aria-label={isListening ? "Parar de ouvir" : "Comando de voz"}
        aria-pressed={isListening}
      >
        {isListening ? (
          <AudioLines className="h-5 w-5" />
        ) : (
          <>
            <Mic className="h-5 w-5" />
            <span className="hidden text-sm sm:inline">Voz</span>
          </>
        )}
      </button>

      {isListening && transcript && (
        <div className="absolute left-0 top-full z-50 mt-2 max-w-xs rounded-lg bg-gray-900 px-3 py-2 text-sm text-white shadow-lg">
          <p className="italic">{transcript}</p>
        </div>
      )}
      {feedback && !isListening && (
        <div
          className={cn(
            "absolute left-0 top-full z-50 mt-2 max-w-xs rounded-lg px-3 py-2 text-sm shadow-lg",
            feedback.type === "success" && "bg-green-500 text-white",
            feedback.type === "error" && "bg-red-500 text-white",
            feedback.type === "info" && "bg-blue-500 text-white"
          )}
        >
          <p>{feedback.message}</p>
        </div>
      )}
    </div>
  );
}
