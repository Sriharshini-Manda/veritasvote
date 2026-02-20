import { Card, CardContent } from "@/components/ui/card";
import { Check } from "lucide-react";

interface CandidateCardProps {
    id: string;
    name: string;
    description?: string | null;
    imageUrl?: string | null;
    isSelected: boolean;
    onSelect: () => void;
}

export function CandidateCard({ name, description, isSelected, onSelect }: CandidateCardProps) {
    return (
        <Card
            onClick={onSelect}
            className={`
                cursor-pointer transition-all duration-200 border-2 overflow-hidden
                ${isSelected
                    ? "border-primary bg-primary/5 shadow-md scale-[1.02]"
                    : "border-border hover:border-primary/50 hover:bg-accent/50"
                }
            `}
        >
            <CardContent className="p-4 flex flex-col items-center text-center gap-3">
                {/* Avatar / Placeholder */}
                <div className={`
                    h-20 w-20 rounded-full flex items-center justify-center text-2xl font-bold
                    ${isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}
                `}>
                    {/* Use image if available, else first initial */}
                    {name.charAt(0)}
                </div>

                <div className="space-y-1">
                    <h3 className="font-semibold text-lg leading-tight">{name}</h3>
                    {description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                            {description}
                        </p>
                    )}
                </div>

                {/* Selection Indicator */}
                <div className={`
                    mt-2 h-8 w-8 rounded-full border-2 flex items-center justify-center transition-colors
                    ${isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30 text-transparent"}
                `}>
                    <Check className="h-4 w-4" />
                </div>
            </CardContent>
        </Card>
    );
}
