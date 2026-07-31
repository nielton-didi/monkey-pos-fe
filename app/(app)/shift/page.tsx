import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ShiftPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Cash &amp; Shift</h1>
        <p className="text-muted-foreground text-sm">
          Open/close the cash drawer, log cash in/out, and reconcile the day — ships in Phase 6.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>No shift open</CardTitle>
          <CardDescription>
            Opening cash amount, cash in/out logging, supplier payments, and closing reconciliation
            will live on this page once Phase 6 is built.
          </CardDescription>
        </CardHeader>
        <CardContent />
      </Card>
    </div>
  );
}
