import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/** The one card: the surface with its hairline, 24px corners, 16px padding. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("card", className)} {...props} />;
}

/** A card's title: 18px at 500 in the ink. */
export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-[18px] font-medium leading-snug text-fg", className)} {...props} />;
}

/** A sub-line, date or meta line: 14px in the muted ink. Text people read goes in CardText. */
export function CardHint({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-[14px] leading-normal text-fg-muted", className)} {...props} />;
}

/** A sentence people read: 16px in the ink. */
export function CardText({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-[16px] leading-normal text-fg", className)} {...props} />;
}

/** A small label above a title or a group: 13px at 500, sentence case, never tracked capitals. */
export function CardLabel({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("t-label", className)} {...props} />;
}
