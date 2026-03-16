import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Download, Images } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Generation } from "@shared/schema";

export default function GalleryPage() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: generations = [], isLoading } = useQuery<Generation[]>({
    queryKey: ["/api/generations"],
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/generations/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/generations"] });
      toast({ title: "Deleted from gallery" });
    },
  });

  const handleDownload = (gen: Generation) => {
    const a = document.createElement("a");
    a.href = gen.imageData;
    a.download = `jason-studio-${gen.id}.png`;
    a.click();
  };

  return (
    <div>
      <div style={{ marginBottom: "2rem" }}>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: "1.75rem",
            letterSpacing: "-0.03em",
            marginBottom: "0.25rem",
          }}
        >
          Gallery
        </h1>
        <p style={{ color: "hsl(var(--muted-foreground))", fontSize: "0.9rem" }}>
          All your generated images — {generations.length} total
        </p>
      </div>

      {isLoading ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: "1rem",
          }}
        >
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="shimmer"
              style={{ aspectRatio: "1/1", borderRadius: "var(--radius)" }}
            />
          ))}
        </div>
      ) : generations.length === 0 ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1rem",
            padding: "5rem 1rem",
            color: "hsl(var(--muted-foreground))",
          }}
        >
          <Images size={48} />
          <p style={{ fontWeight: 600 }}>No generations yet</p>
          <p style={{ fontSize: "0.875rem" }}>Head to Studio to create your first image</p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: "1rem",
          }}
        >
          {generations.map((gen) => (
            <div
              key={gen.id}
              className="group"
              data-testid={`card-gen-${gen.id}`}
              style={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "var(--radius)",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <div style={{ position: "relative", overflow: "hidden" }}>
                <img
                  src={gen.imageData}
                  alt={gen.prompt}
                  style={{ width: "100%", display: "block", aspectRatio: gen.aspectRatio.replace(":", "/"), objectFit: "cover" }}
                />
                {/* Hover overlay */}
                <div
                  className="img-overlay"
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 60%)",
                    display: "flex",
                    alignItems: "flex-end",
                    padding: "0.75rem",
                    gap: "0.5rem",
                  }}
                >
                  <button
                    data-testid={`btn-download-${gen.id}`}
                    onClick={() => handleDownload(gen)}
                    style={{
                      padding: "0.4rem",
                      background: "rgba(255,255,255,0.15)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      borderRadius: "calc(var(--radius) - 2px)",
                      color: "white",
                      cursor: "pointer",
                      display: "flex",
                    }}
                  >
                    <Download size={15} />
                  </button>
                  <button
                    data-testid={`btn-delete-gen-${gen.id}`}
                    onClick={() => deleteMut.mutate(gen.id)}
                    style={{
                      padding: "0.4rem",
                      background: "rgba(255,0,0,0.2)",
                      border: "1px solid rgba(255,100,100,0.3)",
                      borderRadius: "calc(var(--radius) - 2px)",
                      color: "#ff9a9a",
                      cursor: "pointer",
                      display: "flex",
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div style={{ padding: "0.75rem" }}>
                <p
                  style={{
                    fontSize: "0.85rem",
                    fontWeight: 500,
                    color: "hsl(var(--foreground))",
                    marginBottom: "0.25rem",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {gen.prompt}
                </p>
                <p style={{ fontSize: "0.75rem", color: "hsl(var(--muted-foreground))" }}>
                  {gen.aspectRatio} · {new Date(gen.createdAt!).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
