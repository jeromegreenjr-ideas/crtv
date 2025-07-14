import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Lightbulb, Video, CheckSquare, Wrench } from "lucide-react";

interface RoleSelectionProps {
  selectedRole: string;
  onRoleChange: (role: string) => void;
}

const roles = [
  {
    id: "stakeholder",
    title: "Stakeholder",
    description: "Submit ideas and objectives for organized execution",
    icon: Lightbulb,
    color: "bg-blue-100 text-blue-600",
  },
  {
    id: "director",
    title: "Director",
    description: "Oversee creative direction and strategy",
    icon: Video,
    color: "bg-purple-100 text-purple-600",
  },
  {
    id: "project_manager",
    title: "Project Manager",
    description: "Coordinate projects and track progress",
    icon: CheckSquare,
    color: "bg-green-100 text-green-600",
  },
  {
    id: "producer",
    title: "Producer",
    description: "Execute tasks and deliver work",
    icon: Wrench,
    color: "bg-orange-100 text-orange-600",
  },
];

export function RoleSelection({ selectedRole, onRoleChange }: RoleSelectionProps) {
  return (
    <div className="space-y-4">
      <p className="text-gray-600 mb-6">
        Select your primary role to customize your CRTV Studio experience. You can change this later in settings.
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {roles.map((role) => {
          const Icon = role.icon;
          const isSelected = selectedRole === role.id;
          
          return (
            <Card
              key={role.id}
              className={cn(
                "cursor-pointer border-2 transition-all duration-200",
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-gray-200 hover:border-primary/50"
              )}
              onClick={() => onRoleChange(role.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", role.color)}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{role.title}</h4>
                    <p className="text-sm text-gray-600">{role.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
