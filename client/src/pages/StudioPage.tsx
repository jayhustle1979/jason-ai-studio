import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Wand2, Zap, ChevronDown, ChevronUp, ImageIcon, Download, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Reference, Generation } from "@shared/schema";

const ASPECT_RATIOS = ["1:1", "4:3", "3:4", "16:9", "9:16"];

export default function StudioPage() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [selectedRefIds, setSelectedRefIds] = useState<number[]>([]);
  const [showRefs, setShowRefs] = useState(false);
  const [lastResult, setLastResult] = useState<Generation | null>(null);

  const { data: references = [] } = useQuery<Reference[]>({
    queryKey: ["/api/references"],
  });

  const { data: recentGens = [] } = useQuery<Generation[]>({
    queryKey: ["/api/generations"],
  });

  const generateMut = useMutation({
    mutationFn: async () => {
      const body: any = { prompt, aspectRatio };
      if (selectedRefIds.length > 0) {
        body.referenceIds = selectedRefIds;
      }
      return apiRequest("POST", "/api/generate", body);
    },
    onSuccess: async (res) => {
      const gen = await res.json();
      setLastResult(gen);
      qc.invalidateQueries({ queryKey: ["/api/generations"] });
    },
    onError: (err: any) => {
      toast({ title: "Generation failed", description: err.message, variant: "destructive" });
    },
  });

  const toggleRef = (id: number) => {
    setSelectedRefIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const defaultRefs = references.filter((r) => r.isDefault);
  const activeRefs =
    selectedRefIds.length > 0
      ? references.filter((r) => selectedRefIds.includes(r.id))
      : defaultRefs;

  const handleGenerate = () => {
    if (!prompt.trim()) {
      toast({ title: "Enter a scene or pose", variant: "destructive" });
      return;
    }
    generateMut.mutate();
  };

  const handleDownload = () => {
    if (!lastResult) return;
    const a = document.createElement("a");
    a.href = lastResult.imageData;
    a.download = `jason-studio-${lastResult.id}.png`;
    a.click();
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem", alignItems: "start" }}>
      {/* Left: Controls */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Header */}
        <div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "1.75rem",
              letterSpacing: "-0.03em",
              color: "hsl(var(--foreground))",
              marginBottom: "0.25rem",
            }}
          >
            Generate
          </h1>
          <p style={{ color: "hsl(var(--muted-foreground))", fontSize: "0.9rem" }}>
            Type any scene, pose, or concept — Jason is auto-injected.
          </p>
        </div>

        {/* Prompt box */}
        <div
          style={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
            padding: "1rem",
          }}
        >
          <label
            style={{ fontSize: "0.8rem", fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "0.5rem" }}
          >
            Scene / Pose
          </label>
          <textarea
            data-testid="input-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleGenerate();
            }}
            placeholder="e.g. warrior in armor, poker table at night, standing on a mountain at sunset..."
            rows={4}
            style={{
              width: "100%",
              background: "hsl(var(--input))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "calc(var(--radius) - 2px)",
              color: "hsl(var(--foreground))",
              padding: "0.75rem",
              fontSize: "0.95rem",
              resize: "vertical",
              fontFamily: "var(--font-body)",
              outline: "none",
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "hsl(var(--primary))"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = "hsl(var(--border))"; }}
          />
          <p style={{ fontSize: "0.75rem", color: "hsl(var(--muted-foreground))", marginTop: "0.4rem" }}>
            Ctrl+Enter to generate
          </p>
        </div>

        {/* Aspect ratio */}
        <div
          style={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
            padding: "1rem",
          }}
        >
          <label
            style={{ fontSize: "0.8rem", fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "0.75rem" }}
          >
            Aspect Ratio
          </label>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {ASPECT_RATIOS.map((ar) => (
              <button
                key={ar}
                data-testid={`btn-aspect-${ar.replace(":", "x")}`}
                onClick={() => setAspectRatio(ar)}
                style={{
                  padding: "0.4rem 0.85rem",
                  borderRadius: "calc(var(--radius) - 2px)",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  border: aspectRatio === ar ? "1px solid hsl(var(--primary))" : "1px solid hsl(var(--border))",
                  background: aspectRatio === ar ? "hsl(var(--accent))" : "hsl(var(--muted))",
                  color: aspectRatio === ar ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                {ar}
              </button>
            ))}
          </div>
        </div>

        {/* Reference selector (collapsible) */}
        <div
          style={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
            overflow: "hidden",
          }}
        >
          <button
            data-testid="btn-toggle-refs"
            onClick={() => setShowRefs(!showRefs)}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0.875rem 1rem",
              background: "transparent",
              border: "none",
              color: "hsl(var(--foreground))",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "hsl(var(--muted-foreground))" }}>
                References
              </span>
              <span
                style={{
                  fontSize: "0.7rem",
                  padding: "0.15rem 0.5rem",
                  borderRadius: "99px",
                  background: "hsl(var(--accent))",
                  color: "hsl(var(--primary))",
                  fontWeight: 600,
                }}
              >
                {activeRefs.length > 0
                  ? selectedRefIds.length > 0
                    ? selectedRefIds.length + " selected"
                    : "Auto: " + activeRefs.map((r) => r.label).join(", ")
                  : "none"}
              </span>
            </div>
            {showRefs ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showRefs && (
            <div style={{ padding: "0 1rem 1rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--muted-foreground))", marginBottom: "0.5rem" }}>
                Select which references to inject. Leave empty to use defaults.
              </p>
              {references.length === 0 ? (
                <p style={{ fontSize: "0.85rem", color: "hsl(var(--muted-foreground))" }}>
                  No references yet — add them in the References tab.
                </p>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {references.map((ref) => {
                    const selected = selectedRefIds.includes(ref.id);
                    return (
                      <button
                        key={ref.id}
                        data-testid={`btn-ref-${ref.id}`}
                        onClick={() => toggleRef(ref.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          padding: "0.4rem 0.75rem",
                          borderRadius: "var(--radius)",
                          border: selected ? "1px solid hsl(var(--primary))" : "1px solid hsl(var(--border))",
                          background: selected ? "hsl(var(--accent))" : "hsl(var(--muted))",
                          color: selected ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                          cursor: "pointer",
                          fontSize: "0.85rem",
                          fontWeight: selected ? 600 : 400,
                        }}
                      >
                        <img
                          src={ref.imageData}
                          alt={ref.label}
                          style={{ width: 22, height: 22, borderRadius: "50%", objectFit: "cover" }}
                        />
                        {ref.label}
                        {ref.isDefault && (
                          <span style={{ fontSize: "0.65rem", color: "hsl(var(--primary))", fontWeight: 700 }}>
                            DEFAULT
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Generate button */}
        <button
          data-testid="btn-generate"
          onClick={handleGenerate}
          disabled={generateMut.isPending}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.6rem",
            padding: "0.9rem 1.5rem",
            borderRadius: "var(--radius)",
            background: generateMut.isPending
              ? "hsl(var(--muted))"
              : "hsl(var(--primary))",
            color: "white",
            fontWeight: 700,
            fontSize: "1rem",
            border: "none",
            cursor: generateMut.isPending ? "not-allowed" : "pointer",
            boxShadow: generateMut.isPending ? "none" : "var(--glow)",
            transition: "all 0.2s ease",
            fontFamily: "var(--font-display)",
            letterSpacing: "0.01em",
          }}
          className={generateMut.isPending ? "" : "generating-pulse"}
        >
          {generateMut.isPending ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Wand2 size={18} />
              Generate Image
            </>
          )}
        </button>

        {/* Recent small gallery strip */}
        {recentGens.length > 0 && (
          <div>
            <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.75rem" }}>
              Recent
            </p>
            <div style={{ display: "flex", gap: "0.5rem", overflowX: "auto" }}>
              {recentGens.slice(0, 6).map((g) => (
                <img
                  key={g.id}
                  src={g.imageData}
                  alt={g.prompt}
                  onClick={() => setLastResult(g)}
                  title={g.prompt}
                  style={{
                    width: 72,
                    height: 72,
                    objectFit: "cover",
                    borderRadius: "calc(var(--radius) - 2px)",
                    cursor: "pointer",
                    border: lastResult?.id === g.id ? "2px solid hsl(var(--primary))" : "2px solid transparent",
                    flexShrink: 0,
                    transition: "all 0.15s",
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Result */}
      <div style={{ position: "sticky", top: "80px" }}>
        {generateMut.isPending ? (
          <div
            style={{
              width: "100%",
              aspectRatio: aspectRatio.replace(":", "/"),
              background: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "var(--radius)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "1rem",
            }}
            className="generating-pulse"
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                background: "hsl(var(--accent))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Zap size={24} color="hsl(262, 83%, 68%)" />
            </div>
            <div style={{ textAlign: "center" }}>
              <p style={{ fontWeight: 600, color: "hsl(var(--foreground))" }}>Generating...</p>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--muted-foreground))", marginTop: "0.25rem" }}>
                Enhancing your prompt & generating with nano_banana_2
              </p>
            </div>
          </div>
        ) : lastResult ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <img
              data-testid="img-result"
              src={lastResult.imageData}
              alt={lastResult.prompt}
              style={{
                width: "100%",
                borderRadius: "var(--radius)",
                border: "1px solid hsl(var(--border))",
                display: "block",
              }}
            />
            {/* Prompt info */}
            <div
              style={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "var(--radius)",
                padding: "1rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              <div>
                <p style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "hsl(var(--muted-foreground))", marginBottom: "0.25rem" }}>
                  Your Input
                </p>
                <p style={{ fontSize: "0.875rem", color: "hsl(var(--foreground))" }}>{lastResult.prompt}</p>
              </div>
              <div>
                <p style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "hsl(var(--primary))", marginBottom: "0.25rem" }}>
                  Enhanced Prompt
                </p>
                <p style={{ fontSize: "0.8rem", color: "hsl(var(--muted-foreground))", lineHeight: 1.5 }}>
                  {lastResult.enhancedPrompt}
                </p>
              </div>
              <button
                data-testid="btn-download"
                onClick={handleDownload}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  padding: "0.6rem 1rem",
                  borderRadius: "calc(var(--radius) - 2px)",
                  background: "hsl(var(--muted))",
                  border: "1px solid hsl(var(--border))",
                  color: "hsl(var(--foreground))",
                  fontWeight: 500,
                  fontSize: "0.875rem",
                  cursor: "pointer",
                }}
              >
                <Download size={15} />
                Download PNG
              </button>
            </div>
          </div>
        ) : (
          <div
            style={{
              width: "100%",
              aspectRatio: "1 / 1",
              background: "hsl(var(--card))",
              border: "2px dashed hsl(var(--border))",
              borderRadius: "var(--radius)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.75rem",
            }}
          >
            <ImageIcon size={40} color="hsl(var(--muted-foreground))" />
            <p style={{ color: "hsl(var(--muted-foreground))", fontSize: "0.9rem" }}>
              Your generation will appear here
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
