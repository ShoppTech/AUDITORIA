import { Construction } from "lucide-react";

interface PlaceholderModuleProps {
  title: string;
  description: string;
}

const PlaceholderModule = ({ title, description }: PlaceholderModuleProps) => (
  <div className="flex flex-col items-center justify-center h-[60vh] text-center">
    <Construction className="h-16 w-16 text-muted-foreground mb-6" />
    <h2 className="text-2xl font-bold text-foreground mb-2">{title}</h2>
    <p className="text-muted-foreground max-w-md">{description}</p>
    <div className="mt-6 px-4 py-2 bg-primary/10 text-primary rounded-md text-sm font-medium">
      Em desenvolvimento
    </div>
  </div>
);

export default PlaceholderModule;
