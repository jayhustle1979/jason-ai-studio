import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Star, Upload, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Reference } from "@shared/schema";

const API_BASE =
  typeof window !== "undefined" && (window as any).__PORT_5000__
    ? (window as any).__PORT_5000__
    : "";

export default function ReferencesPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [label, setLabel] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: references = [], isLoading } = useQuery<Reference[]>({
    queryKey: ["/api/references"],
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${API_BASE}/api/references/${id}`, { method: "DELETE" });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/references"] });
      toast({ title: "Reference deleted" });
    },
  });

  const setDefaultMut = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${API_BASE}/api/references/${id}/default`, { method: "PATCH" });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/references"] });
      toast({ title: "Default reference updated" });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onloadend = () => setPreviewUrl(reader.result as string);
    reader.readAsDataURL(f);
  };

  const handleUpload = async () => {
    if (!file || !name.trim()) {
      toast({ title: "Name and image required", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("name", name);
      fd.append("label", label || name);
      fd.append("isDefault", String(isDefault));
      const res = await fetch(`${API_BASE}/api/references`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      qc.invalidateQueries({ queryKey: ["/api/references"] });
      toast({ title: `Reference "${name}" added` });
      setName(""); setLabel(""); setIsDefault(false); setFile(null); setPreviewUrl(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "2rem", alignItems: "start" }}>
      {/* Add reference form */}
      <div>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: "1.75rem",
            letterSpacing: "-0.03em",
            marginBottom: "0.25rem",
          }}
        >
          References
        </h1>
        <p style={{ color: "hsl(var(--muted-foreground))", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
          Upload photos of people to inject into your generations.
        </p>

        <div
          style={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <p style={{ fontWeight: 700, fontSize: "0.9rem" }}>Add New Reference</p>

          {/* Drop zone */}
          <div
            onClick={() => fileRef.current?.click()}
            style={{
              border: "2px dashed hsl(var(--border))",
              borderRadius: "var(--radius)",
              padding: "1.5rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              cursor: "pointer",
              background: previewUrl ? "transparent" : "hsl(var(--muted))",
              position: "relative",
              overflow: "hidden",
              minHeight: 140,
            }}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Preview"
                style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: "calc(var(--radius) - 2px)" }}
              />
            ) : (
              <>
                <Upload size={24} color="hsl(var(--muted-foreground))" />
                <p style={{ fontSize: "0.85rem", color: "hsl(var(--muted-foreground))" }}>
                  Click to upload photo
                </p>
                <p style={{ fontSize: "0.75rem", color: "hsl(var(--muted-foreground))" }}>
                  PNG, JPG, WEBP
                </p>
              </>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />

          {/* Name */}
          <div>
            <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "0.4rem" }}>
              Full Name
            </label>
            <input
              data-testid="input-ref-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Jason McAdams"
              style={{
                width: "100%",
                background: "hsl(var(--input))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "calc(var(--radius) - 2px)",
                color: "hsl(var(--foreground))",
                padding: "0.6rem 0.75rem",
                fontSize: "0.9rem",
                fontFamily: "var(--font-body)",
                outline: "none",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "hsl(var(--primary))"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "hsl(var(--border))"; }}
            />
          </div>

          {/* Label */}
          <div>
            <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "0.4rem" }}>
              Short Label (used in prompts)
            </label>
            <input
              data-testid="input-ref-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Jason"
              style={{
                width: "100%",
                background: "hsl(var(--input))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "calc(var(--radius) - 2px)",
                color: "hsl(var(--foreground))",
                padding: "0.6rem 0.75rem",
                fontSize: "0.9rem",
                fontFamily: "var(--font-body)",
                outline: "none",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "hsl(var(--primary))"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "hsl(var(--border))"; }}
            />
          </div>

          {/* Default toggle */}
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.65rem",
              cursor: "pointer",
              fontSize: "0.875rem",
              color: "hsl(var(--foreground))",
            }}
          >
            <div
              onClick={() => setIsDefault(!isDefault)}
              style={{
                width: 40,
                height: 22,
                borderRadius: 99,
                background: isDefault ? "hsl(var(--primary))" : "hsl(var(--border))",
                position: "relative",
                transition: "background 0.2s",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 3,
                  left: isDefault ? 21 : 3,
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: "white",
                  transition: "left 0.2s",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                }}
              />
            </div>
            Auto-inject by default
          </label>

          <button
            data-testid="btn-add-reference"
            onClick={handleUpload}
            disabled={uploading}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              padding: "0.75rem",
              borderRadius: "var(--radius)",
              background: "hsl(var(--primary))",
              color: "white",
              fontWeight: 700,
              fontSize: "0.9rem",
              border: "none",
              cursor: uploading ? "not-allowed" : "pointer",
              opacity: uploading ? 0.7 : 1,
              fontFamily: "var(--font-display)",
            }}
          >
            <Plus size={16} />
            {uploading ? "Uploading..." : "Add Reference"}
          </button>
        </div>
      </div>

      {/* References list */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem", marginTop: "3.5rem" }}>
          <p style={{ fontWeight: 700, fontSize: "0.9rem", color: "hsl(var(--muted-foreground))" }}>
            {references.length} Reference{references.length !== 1 ? "s" : ""}
          </p>
        </div>

        {isLoading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {[...Array(3)].map((_, i) => (
              <div key={i} className="shimmer" style={{ height: 80, borderRadius: "var(--radius)" }} />
            ))}
          </div>
        ) : references.length === 0 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "0.75rem",
              padding: "4rem 1rem",
              color: "hsl(var(--muted-foreground))",
            }}
          >
            <Users size={40} />
            <p style={{ fontWeight: 600 }}>No references yet</p>
            <p style={{ fontSize: "0.875rem" }}>Add your first reference photo</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {references.map((ref) => (
              <div
                key={ref.id}
                data-testid={`card-ref-${ref.id}`}
                style={{
                  background: "hsl(var(--card))",
                  border: ref.isDefault ? "1px solid hsl(var(--primary))" : "1px solid hsl(var(--border))",
                  borderRadius: "var(--radius)",
                  padding: "0.875rem 1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                }}
              >
                <img
                  src={ref.imageData}
                  alt={ref.label}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    objectFit: "cover",
                    border: "2px solid hsl(var(--border))",
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <p style={{ fontWeight: 600, fontSize: "0.9rem" }}>{ref.name}</p>
                    {ref.isDefault && (
                      <span
                        style={{
                          fontSize: "0.65rem",
                          padding: "0.15rem 0.5rem",
                          borderRadius: "99px",
                          background: "hsl(var(--accent))",
                          color: "hsl(var(--primary))",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        Default
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: "0.8rem", color: "hsl(var(--muted-foreground))" }}>
                    Label: "{ref.label}"
                  </p>
                </div>
                <div style={{ display: "flex", gap: "0.4rem" }}>
                  <button
                    data-testid={`btn-set-default-${ref.id}`}
                    onClick={() => setDefaultMut.mutate(ref.id)}
                    title="Set as default"
                    style={{
                      padding: "0.45rem",
                      background: ref.isDefault ? "hsl(var(--accent))" : "hsl(var(--muted))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "calc(var(--radius) - 2px)",
                      color: ref.isDefault ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      cursor: "pointer",
                      display: "flex",
                    }}
                  >
                    <Star size={15} fill={ref.isDefault ? "currentColor" : "none"} />
                  </button>
                  <button
                    data-testid={`btn-delete-ref-${ref.id}`}
                    onClick={() => deleteMut.mutate(ref.id)}
                    title="Delete reference"
                    style={{
                      padding: "0.45rem",
                      background: "hsl(var(--muted))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "calc(var(--radius) - 2px)",
                      color: "hsl(var(--muted-foreground))",
                      cursor: "pointer",
                      display: "flex",
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
