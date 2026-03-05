"use client";

import { cn } from "@/lib/utils";
import type { ProjectSummary } from "@/components/dashboard/types";
import { formatDate } from "@/components/dashboard/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type ProjectLibraryPanelProps = {
  loadingMessage: string;
  projectSearch: string;
  projectStatusFilter: string;
  projects: ProjectSummary[];
  activeProjectId: string;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onRefresh: () => Promise<void>;
  onSelectProject: (projectId: string) => Promise<void>;
};

export function ProjectLibraryPanel({
  loadingMessage,
  projectSearch,
  projectStatusFilter,
  projects,
  activeProjectId,
  onSearchChange,
  onStatusFilterChange,
  onRefresh,
  onSelectProject
}: ProjectLibraryPanelProps) {
  const getStatusClassName = (status: string) => {
    switch (status) {
      case "finalized":
        return "bg-cyan-500/10 text-cyan-300 border-cyan-400/30";
      case "generated":
        return "bg-green-500/10 text-green-400 border-green-500/20";
      case "generating":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
      case "analyzed":
        return "bg-white/5 text-white/70 border-white/10";
      default:
        return "bg-white/5 text-white/70 border-white/10";
    }
  };

  return (
    <Card className="w-full md:w-1/3 max-h-[600px] flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Projects</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => void onRefresh()}>
            Refresh
          </Button>
        </div>
        <div className="flex gap-2 mt-2">
          <Input
            placeholder="Search projects..."
            value={projectSearch}
            onChange={(event) => onSearchChange(event.target.value)}
            className="h-8"
          />
          <select
            value={projectStatusFilter}
            onChange={(event) => onStatusFilterChange(event.target.value)}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs text-muted-foreground"
          >
            <option value="all">All</option>
            <option value="analyzed">Analyzed</option>
            <option value="generating">Generating</option>
            <option value="generated">Generated</option>
            <option value="finalized">Finalized</option>
          </select>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
        {loadingMessage === "Loading projects..." ? (
          <p className="text-sm text-muted-foreground p-4">Loading...</p>
        ) : null}

        <div className="space-y-2">
          {projects.map((project) => (
            <div
              key={project._id}
              onClick={() => void onSelectProject(project._id)}
              className={cn(
                "p-3 rounded-lg border border-border cursor-pointer transition-all hover:bg-muted/50 flex gap-3",
                activeProjectId === project._id ? "bg-accent/10 border-accent shadow-sm" : "bg-card"
              )}
            >
              <div className="h-16 w-24 bg-muted rounded overflow-hidden flex-shrink-0 relative">
                {project.latestVariantUrl ? (
                  <img
                    src={project.latestVariantUrl}
                    alt={project.title}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground bg-secondary">
                    No Preview
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm truncate" title={project.title}>
                  {project.title || "Untitled Project"}
                </h4>
                <p className="text-xs text-muted-foreground truncate">{formatDate(project.createdAt)}</p>
                <div className="flex gap-2 mt-1">
                  <span
                    className={cn("text-[10px] px-1.5 py-0.5 rounded-full border", getStatusClassName(project.status))}
                  >
                    {project.status}
                  </span>
                </div>
              </div>
            </div>
          ))}
          {projects.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">
              No projects found.
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
