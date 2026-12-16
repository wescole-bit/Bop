import { cn } from "@bb/shared-ui/lib/utils";
import bopLogoUrl from "../../../../../assets/bop-logo.svg";

export function BbLogo({ className = "size-4" }: { className?: string }) {
  return (
    <img
      src={bopLogoUrl}
      alt=""
      aria-hidden="true"
      className={cn(className, "object-contain dark:invert")}
    />
  );
}
