"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number | null;
  onChange?: (rating: number | null) => void;
  size?: "xs" | "sm" | "md" | "lg";
  interactive?: boolean;
  allowHalf?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: "w-3 h-3",
  sm: "w-3.5 h-3.5",
  md: "w-5 h-5",
  lg: "w-7 h-7",
};

export function StarRating({
  value,
  onChange,
  size = "sm",
  interactive = false,
  allowHalf = true,
  className,
}: StarRatingProps) {
  const current = value ?? 0;
  const iconSize = SIZE_MAP[size];

  const handleStarClick = (starIndex: number, isLeftHalf: boolean) => {
    if (!interactive || !onChange) return;
    const nextRating = allowHalf && isLeftHalf ? starIndex - 0.5 : starIndex;
    // Clicar novamente na mesma nota limpa a avaliação
    if (current === nextRating) {
      onChange(null);
    } else {
      onChange(nextRating);
    }
  };

  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      role={interactive ? "radiogroup" : "img"}
      aria-label={
        current > 0
          ? `Avaliação: ${current.toString().replace(".", ",")} de 5 estrelas`
          : "Sem avaliação"
      }
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const isFull = current >= star;
        const isHalf = !isFull && current >= star - 0.5;

        if (!interactive) {
          return (
            <span key={star} className="relative inline-flex">
              <Star
                className={cn(
                  iconSize,
                  "text-[#D9DEEE] fill-[#E8ECF7]"
                )}
              />
              {(isFull || isHalf) && (
                <span
                  className={cn(
                    "absolute inset-0 overflow-hidden",
                    isHalf ? "w-1/2" : "w-full"
                  )}
                >
                  <Star
                    className={cn(
                      iconSize,
                      "text-[var(--star-gold)] fill-[var(--star-gold)]"
                    )}
                  />
                </span>
              )}
            </span>
          );
        }

        return (
          <div key={star} className="relative inline-flex select-none">
            <Star
              className={cn(iconSize, "text-[#D9DEEE] fill-[#E8ECF7]")}
            />
            {(isFull || isHalf) && (
              <span
                className={cn(
                  "pointer-events-none absolute inset-0 overflow-hidden",
                  isHalf ? "w-1/2" : "w-full"
                )}
              >
                <Star
                  className={cn(
                    iconSize,
                    "text-[var(--star-gold)] fill-[var(--star-gold)]"
                  )}
                />
              </span>
            )}
            {allowHalf ? (
              <>
                <button
                  type="button"
                  onClick={() => handleStarClick(star, true)}
                  className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
                  aria-label={`${star - 0.5} estrelas`}
                />
                <button
                  type="button"
                  onClick={() => handleStarClick(star, false)}
                  className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                  aria-label={`${star} estrelas`}
                />
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleStarClick(star, false)}
                className="absolute inset-0 cursor-pointer"
                aria-label={`${star} estrelas`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
