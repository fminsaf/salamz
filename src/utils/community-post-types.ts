export const POST_TYPES = [
  { value: "regular", label: "Regular post" },
  { value: "help_request", label: "Asking for help" },
  { value: "help_offer", label: "Offering help" },
  { value: "lend", label: "Lending something" },
  { value: "borrow", label: "Looking to borrow" },
  { value: "event", label: "Local event" },
] as const;

export type PostType = (typeof POST_TYPES)[number]["value"];

export function getPostTypeLabel(value: string) {
  return POST_TYPES.find((type) => type.value === value)?.label ?? "Regular post";
}
