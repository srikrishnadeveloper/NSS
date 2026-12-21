import { useToast } from "@/hooks/use-toast"
import { toastVariants } from "@/components/ui/toast-variants"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"

export function Toaster() {
  const { toasts, dismiss } = useToast()

  return (
    <div
      role="region"
      aria-label="Notifications"
      tabIndex={-1}
      className="pointer-events-none fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col gap-2 p-4 md:max-w-[420px]"
    >
      {toasts.map(({ id, title, description, action, variant, className, open }) => (
        <div
          key={id}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-state={open === false ? "closed" : "open"}
          className={cn(toastVariants({ variant }), className)}
          onKeyDown={(event) => {
            if (event.key === "Escape") dismiss(id)
          }}
        >
          <div className="grid gap-1">
            {title && <div className="text-sm font-semibold">{title}</div>}
            {description && <div className="text-sm opacity-90">{description}</div>}
          </div>
          {action}
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismiss(id)}
            className="absolute right-1 top-1 sm:right-2 sm:top-2 rounded-md p-2 sm:p-1 text-foreground/70 opacity-100 transition-all hover:text-foreground hover:bg-secondary focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 active:scale-95 touch-manipulation min-w-[44px] min-h-[44px] sm:min-w-auto sm:min-h-auto flex items-center justify-center group-[.destructive]:text-white group-[.destructive]:hover:text-red-50 group-[.destructive]:hover:bg-red-800/20 group-[.destructive]:focus:ring-red-400 group-[.destructive]:focus:ring-offset-red-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}
