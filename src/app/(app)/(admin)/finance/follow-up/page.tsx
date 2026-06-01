import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";

export default function FinanceFollowUpPage() {
  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Follow-up Queue"
        subtitle="Prioritize finance collection tasks and close loops on overdue and promise-to-pay accounts."
        breadcrumbs={["Finance", "Follow-up Queue"]}
      />

      <SketchCard title="Queue Buckets" className="h-full">
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle size={16} className="mt-0.5 text-amber-700" />
              <div>
                <p className="text-sm font-semibold text-amber-800">
                  9 accounts cross 30 days overdue
                </p>
                <p className="mt-1 text-xs text-amber-700">
                  Escalate to calls and assign officers.
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
            <div className="flex items-start gap-2">
              <Clock3 size={16} className="mt-0.5 text-zinc-700" />
              <div>
                <p className="text-sm font-semibold text-zinc-800">
                  12 promise-to-pay awaiting verification
                </p>
                <p className="mt-1 text-xs text-zinc-600">
                  Confirm posted payments before due date rollover.
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="flex items-start gap-2">
              <CheckCircle2 size={16} className="mt-0.5 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold text-emerald-800">
                  6 balances fully cleared today
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  Auto-close reminders and notify parents.
                </p>
              </div>
            </div>
          </div>
        </div>
      </SketchCard>
    </div>
  );
}
