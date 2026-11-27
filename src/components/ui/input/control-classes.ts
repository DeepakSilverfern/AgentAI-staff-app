/** Shared look for text inputs, selects and textareas (mockup: input, select, textarea). */
export const controlClasses =
  'min-h-touch-lg w-full rounded-control border border-input-border bg-input px-3 py-2 text-body text-ink ' +
  'transition-[border-color,box-shadow] duration-150 placeholder:text-muted ' +
  // Focus (design-tokens): primary border plus a 3px primary-soft ring instead of the outline.
  'focus:border-primary focus:shadow-focus focus:outline-none focus-visible:outline-none ' +
  'disabled:cursor-not-allowed disabled:opacity-45 ' +
  'aria-[invalid=true]:border-danger';
