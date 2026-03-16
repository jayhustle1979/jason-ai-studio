import { Link, useLocation } from "wouter";
import { Wand2, Images, Users, Sparkles } from "lucide-react";

const navItems = [
  { href: "/", label: "Studio", icon: Wand2 },
  { href: "/gallery", label: "Gallery", icon: Images },
  { href: "/references", label: "References", icon: Users },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "hsl(var(--background))" }}>
      {/* Header */}
      <header
        style={{
          background: "hsl(var(--card))",
          borderBottom: "1px solid hsl(var(--border))",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            padding: "0 1.5rem",
            height: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                background: "hsl(var(--primary))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "var(--glow-sm)",
              }}
            >
              <Sparkles size={18} color="white" />
            </div>
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: "1.15rem",
                color: "hsl(var(--foreground))",
                letterSpacing: "-0.02em",
              }}
            >
              Jason's AI Studio
            </span>
          </div>

          {/* Nav */}
          <nav style={{ display: "flex", gap: "0.25rem" }}>
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = location === href;
              return (
                <Link key={href} href={href}>
                  <a
                    data-testid={`nav-${label.toLowerCase()}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      padding: "0.4rem 0.85rem",
                      borderRadius: "var(--radius)",
                      fontSize: "0.875rem",
                      fontWeight: active ? 600 : 400,
                      color: active ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      background: active ? "hsl(var(--accent))" : "transparent",
                      textDecoration: "none",
                      transition: "all 0.15s ease",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => {
                      if (!active) {
                        (e.currentTarget as HTMLElement).style.color = "hsl(var(--foreground))";
                        (e.currentTarget as HTMLElement).style.background = "hsl(var(--muted))";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!active) {
                        (e.currentTarget as HTMLElement).style.color = "hsl(var(--muted-foreground))";
                        (e.currentTarget as HTMLElement).style.background = "transparent";
                      }
                    }}
                  >
                    <Icon size={15} />
                    {label}
                  </a>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main style={{ flex: 1, maxWidth: 1200, margin: "0 auto", width: "100%", padding: "2rem 1.5rem" }}>
        {children}
      </main>

      {/* Footer */}
      <footer
        style={{
          borderTop: "1px solid hsl(var(--border))",
          padding: "1rem 1.5rem",
          textAlign: "center",
        }}
      >
        <a
          href="https://www.perplexity.ai/computer"
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: "0.75rem", color: "hsl(var(--muted-foreground))", textDecoration: "none" }}
        >
          Created with Perplexity Computer
        </a>
      </footer>
    </div>
  );
}
