import { cn } from "@/helpers/tailwind.helper";
import { XIcon } from "lucide-react";
import * as React from "react";

interface ClearableTriggerProps {
  /** Le déclencheur, qui réserve la place de la croix juste avant son chevron. */
  children: React.ReactNode;
  clearLabel: string;
  showClear: boolean;
  onClear: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** `"sm"` : pour un déclencheur dont les icônes sont en `size-3.5`. */
  size?: "default" | "sm";
  className?: string;
  clearClassName?: string;
}

/**
 * Pose une croix d'effacement par-dessus un déclencheur, en bouton frère : un bouton ne peut pas en contenir un autre.
 *
 * Les marges de la croix annulent sa largeur : le déclencheur garde seul la main sur ses dimensions.
 */
export const ClearableTrigger = ({
  children,
  clearLabel,
  showClear,
  onClear,
  size = "default",
  className,
  clearClassName,
}: ClearableTriggerProps): React.ReactElement => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  const handleClear = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.stopPropagation();
    containerRef.current?.querySelector("button")?.focus();
    onClear(e);
  };

  return (
    <div ref={containerRef} className={cn("flex w-full [&>:disabled+button]:hidden", className)}>
      {children}
      {showClear && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={handleClear}
          className={cn(
            "shrink-0 self-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            size === "sm" ? "-ml-[45px] mr-[31px] size-3.5" : "-ml-[49px] mr-[33px] size-4",
            clearClassName,
          )}
        >
          <XIcon className={size === "sm" ? "size-3.5" : "size-4"} />
        </button>
      )}
    </div>
  );
};
