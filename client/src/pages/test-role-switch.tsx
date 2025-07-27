import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import type { User } from "@shared/schema";

export default function TestRoleSwitch() {
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();
  
  const { data: user, refetch } = useQuery<User>({
    queryKey: ["/api/auth/user"],
  });

  const handleSetStakeholderRole = async () => {
    setIsUpdating(true);
    try {
      const response = await apiRequest("POST", "/api/debug/set-stakeholder-role");
      if (response.ok) {
        toast({
          title: "Success",
          description: "Your role has been updated to stakeholder",
        });
        refetch();
      } else {
        throw new Error("Failed to update role");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update role",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Test Role Switching</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-gray-600 mb-2">Current User Information:</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-medium">Email:</span>
                <span>{user?.email || "Not logged in"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium">Current Role:</span>
                <Badge variant={user?.role === 'stakeholder' ? 'default' : 'secondary'}>
                  {user?.role || "No role"}
                </Badge>
              </div>
            </div>
          </div>
          
          <div>
            <p className="text-sm text-gray-600 mb-3">
              Click the button below to switch your role to stakeholder for testing idea submission:
            </p>
            <Button 
              onClick={handleSetStakeholderRole}
              disabled={isUpdating || user?.role === 'stakeholder'}
            >
              {user?.role === 'stakeholder' ? "Already a Stakeholder" : "Switch to Stakeholder Role"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}