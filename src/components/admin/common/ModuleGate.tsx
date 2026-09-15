"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAnyModule } from "@/lib/modules";
import type { GatedModule } from "@/types/auth";

/**
 * Client guard for a module-scoped page or route group. Renders its children
 * only when the tenant has the required module(s); otherwise bounces to the
 * dashboard. Pass an array for OR semantics ("any of these").
 *
 * Fail-open: while the session is still loading, or if the API never reported
 * `enabledModules`, access is treated as available.
 */
export default function ModuleGate({
  module,
  children,
}: {
  module: GatedModule | GatedModule[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const allowed = hasAnyModule(
    user,
    Array.isArray(module) ? module : [module],
  );

  useEffect(() => {
    if (!isLoading && user && !allowed) {
      router.replace("/dashboard");
    }
  }, [isLoading, user, allowed, router]);

  if (!isLoading && user && !allowed) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
          <Lock size={20} />
        </span>
        <p className="atlas-font text-lg font-black text-[#1A1020]">
          Not available
        </p>
        <p className="body-font max-w-sm text-sm text-zinc-500">
          This school&rsquo;s plan doesn&rsquo;t include this section. Contact
          your Atlas administrator to enable it.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
