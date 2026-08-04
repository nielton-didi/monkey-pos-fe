"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldLabel } from "@/components/ui/field";

interface RemarkConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel: string;
  isSubmitting?: boolean;
  onConfirm: (remark: string) => void;
}

export function RemarkConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  isSubmitting,
  onConfirm,
}: RemarkConfirmDialogProps) {
  const [remark, setRemark] = useState("");

  function handleOpenChange(next: boolean) {
    if (!next) setRemark("");
    onOpenChange(next);
  }

  function handleConfirm() {
    if (remark.trim().length === 0) return;
    onConfirm(remark.trim());
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <Field>
          <FieldLabel htmlFor="remark">Remark</FieldLabel>
          <Textarea
            id="remark"
            placeholder="Reason for this deletion…"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
          />
        </Field>

        <DialogFooter>
          <Button
            type="button"
            variant="destructive"
            disabled={remark.trim().length === 0 || isSubmitting}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
