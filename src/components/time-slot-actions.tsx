"use client";

import React, { useState } from "react";
import { Trash2, X } from "lucide-react";
import { deleteTimeSlot } from "@/app/(private)/availability/actions";
import { toast } from "sonner";

interface TimeSlotActionsProps {
  date: string;
  time: string;
}

export default function TimeSlotActions({ date, time }: TimeSlotActionsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [newTime, setNewTime] = useState(time);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      const result = await deleteTimeSlot(date, time);

      if (result.success) {
        toast.success("Horário removido com sucesso!");
      } else {
        toast.error(result.error || "Erro ao remover horário");
      }
    } catch {
      toast.error("Erro ao remover horário");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancel = () => {
    setNewTime(time);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-2 rounded-md bg-white/5 px-3 py-2 text-sm">
        <input
          type="time"
          value={newTime}
          onChange={(e) => setNewTime(e.target.value)}
          className="lp-datetime flex-1 rounded-md border border-white/10 bg-transparent px-2 py-1 text-sm font-medium text-zinc-100"
        />

        <button
          onClick={handleCancel}
          className="rounded p-1 text-red-400 transition-colors hover:bg-red-400/10"
          title="Cancelar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      key={time}
      className="group flex items-center justify-between rounded-md bg-white/5 px-3 py-2 text-sm text-zinc-200"
    >
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
        <span className="font-medium">{time}</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="rounded p-1 text-red-400 transition-colors hover:bg-red-400/10 disabled:opacity-50"
          title="Remover horário"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
