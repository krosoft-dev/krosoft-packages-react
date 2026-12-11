import { useKrosoftTranslation } from "@/i18n";
import { Button, Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui";
import { FilterIcon, FilterXIcon } from "lucide-react";
import React, { useState } from "react";

export interface FiltersSheetProps {
  children: React.ReactNode;
  activeFiltersCount?: number;
  onReset?: () => void;
  onApply?: () => void;
}

export function FiltersSheet({ children, activeFiltersCount = 0, onReset, onApply }: FiltersSheetProps): React.ReactElement {
  const { t } = useKrosoftTranslation();
  const [open, setOpen] = useState(false);

  const handleReset = (): void => {
    onReset?.();
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="relative">
          <FilterIcon className="h-4 w-4 mr-2" />
          {t("filters.filter")}
          {activeFiltersCount > 0 && (
            <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
              {activeFiltersCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="p-6 pb-4">
          <SheetTitle>{t("filters.title")}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 pb-6 [&>*]:!w-full">{children}</div>
        <SheetFooter className="flex-row gap-2 border-t p-6 sm:space-x-0">
          <Button variant="outline" onClick={handleReset} className="flex-1">
            <FilterXIcon className="h-4 w-4 mr-2" />
            {t("filters.reset")}
          </Button>
          <SheetClose asChild>
            <Button onClick={onApply} className="flex-1">
              {t("actions.apply")}
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
