import { useState, useRef, useCallback } from "react";

const PORTAL_COLORS = {
  DDProperty: "#D85A30",
  FazWaz: "#D4537E",
  PropertyScout: "#378ADD",
  HipFlat: "#BA7517",
  RentHub: "#7F77DD",
  "Thailand Property": "#639922",
};

const ALL_PORTALS = Object.keys(PORTAL_COLORS);
const SUGGESTIONS = ["Ashton Silom", "Ideo Mobi Asoke", "The Line Sukhumvit 101", "Life One Wireless", "Noble Recole", "Knightsbridge Sky City"];

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function Badge({ type }) {
  const styles = {
    rent: { background: "#E1F5EE", color: "#0F6E56" },
    buy: { background: "#E6F1FB", color: "#185FA5" },
  };
  return (
    <span style={{ ...styles[type], fontSize: 10, padding: "2px 8px", borderRadius: 99, fontWeight: 400 }}>
      {type === "rent" ? "Location" : "Achat"}
    </span>
  );
}

function PortalDot({ portal }) {
  return (
    <span style={{
      display: "inline-block", width: 7, height: 7, borderRadius: "50%",
      background: PORTAL_COLORS[portal] || "#888", marginRight: 5, verticalAlign: "middle"
    }} />
  );
}

function ListingCard({ listing }) {
  const [imgError, setImgError] = useState(false);
  const bedsLabel = listing.bedrooms === 0 ? "Studio" : listing.bedrooms ? `${listing.bedrooms} ch.` : null;

  return (
    <div style={{
      background: "var(--color-background-primary)",
      border: "0.5px solid var(--color-border-tertiary)",
      borderRadius: 12,
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      transition: "border-color 0.15s",
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = "var(--color-border-secondary)"}
      onMouseLeave={e => e.currentTarget.style.borderColor = "var(--color-border-tertiary)"}
    >
      {listing.imageUrl && !imgError ? (
        <div style={{ width: "100%", height: 160, overflow: "hidden", background: "var(--color-background-secondary)", flexShrink: 0 }}>
          <img
            src={listing.imageUrl}
            alt={listing.title}
            onError={() => setImgError(true)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      ) : (
        <div style={{
          width: "100%", height: 100, flexShrink: 0,
          background: "var(--color-background-secondary)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <span style={{ fontSize: 11, color: "var(--color-text-tertiary)" }}>Pas de photo</span>
        </div>
      )}

      <div style={{ padding: "0.9rem 1rem", flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
          <span style={{
            fontSize: 10, padding: "2px 8px", borderRadius: 99,
            background: (PORTAL_COLORS[listing.portal] || "#888") + "18",
            color: PORTAL_COLORS[listing.portal] || "#888",
          }}>
            <PortalDot portal={listing.portal} />{listing.portal}
          </span>
          <Badge type={listing.type} />
        </div>

        <div style={{ fontSize: 18, fontWeight: 500, color: "var(--color-text-primary)", marginBottom: 1 }}>
          {listing.priceDisplay}
        </div>
        <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", marginBottom: 8 }}>
          {listing.type === "rent" ? "par mois" : "prix total"}
        </div>

        <div style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-primary)", marginBottom: 10, lineHeight: 1.35, flex: 1 }}>
          {listing.title || "—"}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          {bedsLabel && <Spec>{bedsLabel}</Spec>}
          {listing.size && <><SpecDot /><Spec>{listing.size} m²</Spec></>}
          {listing.floor && <><SpecDot /><Spec>{listing.floor}</Spec></>}
        </div>

        <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: 8, display: "flex", justifyContent: "flex-end" }}>
          {listing.url ? (
            <a href={listing.url} target="_blank" rel="noopener noreferrer" style={{
              fontSize: 12, color: "var(--color-text-secondary)",
              border: "0.5px solid var(--color-border-secondary)",
              borderRadius: 8, padding: "3px 10px", textDecoration: "none",
              transition: "all 0.12s",
            }}
              onMouseEnter={e => { e.target.style.color = "var(--color-text-primary)"; e.target.style.background = "var(--color-background-secondary)"; }}
              onMouseLeave={e => { e.target.style.color = "var(--color-text-secondary)"; e.target.style.background = "transparent"; }}
            >
              Voir l'annonce →
            </a>
          ) : <span style={{ fontSize: 11, color: "var(--color-text-tertiary)" }}>—</span>}
        </div>
      </div>
    </div>
  );
}

function Spec({ children }) {
  return <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{children}</span>;
}
function SpecDot() {
  return <span style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--color-border-secondary)", display: "inline-block", alignSelf: "center" }} />;
}

function StatCard({ label, value }) {
  return (
    <div style={{ background: "var(--color-background-secondary)", borderRadius: 8, padding: "0.75rem 1rem" }}>
      <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 500, color: "var(--color-text-primary)" }}>{value}</div>
    </div>
  );
}

function PortalProgress({ portal, status, count }) {
  const color = PORTAL_COLORS[portal] || "#888";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0, display: "inline-block" }} />
      <span style={{ color: "var(--color-text-primary)", minWidth: 120 }}>{portal}</span>
      {status === "loading" && (
        <span style={{
          width: 14, height: 14, border: `1.5px solid ${color}44`, borderTopColor: color,
          borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block"
        }} />
      )}
      {status === "done" && <span style={{ color: "var(--color-text-success)", fontSize: 11 }}>{count} annonce{count !== 1 ? "s" : ""}</span>}
      {status === "error" && <span style={{ color: "var(--color-text-danger)", fontSize: 11 }}>Erreur</span>}
    </div>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("both");
  const [sort, setSort] = useState("price-asc");
  const [listings, setListings] = useState([]);
  const [portalStatus, setPortalStatus] = useState({});
  const [phase, setPhase] = useState("idle"); // idle | searching | done
  const [condoName, setCondoName] = useState("");
  const abortRef = useRef(null);

  const startSearch = useCallback(async (q = query) => {
    if (!q.trim()) return;
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setCondoName(q);
    setListings([]);
    setPhase("searching");
    const initStatus = {};
    ALL_PORTALS.forEach(p => { initStatus[p] = "loading"; });
    setPortalStatus({ ...initStatus });

    try {
      const params = new URLSearchParams({ q, mode });
      const res = await fetch(`${API_BASE}/search?${params}`, { signal: controller.signal });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const chunk = JSON.parse(line);
            setPortalStatus(prev => ({
              ...prev,
              [chunk.portal]: chunk.error ? "error" : "done",
            }));
            if (chunk.listings?.length) {
              setListings(prev => [...prev, ...chunk.listings]);
            }
          } catch (e) { /* skip malformed line */ }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") console.error(err);
    }
    setPhase("done");
  }, [query, mode]);

  const fill = (name) => { setQuery(name); startSearch(name); };

  const filtered = listings
    .filter(l => mode === "both" || l.type === mode)
    .sort((a, b) => {
      if (sort === "price-asc") return (a.price || 0) - (b.price || 0);
      if (sort === "price-desc") return (b.price || 0) - (a.price || 0);
      if (sort === "size-desc") return (b.size || 0) - (a.size || 0);
      if (sort === "rooms") return (a.bedrooms ?? 99) - (b.bedrooms ?? 99);
      return 0;
    });

  const rentPrices = listings.filter(l => l.type === "rent" && l.price).map(l => l.price);
  const buyPrices = listings.filter(l => l.type === "buy" && l.price).map(l => l.price);
  const fmt = n => n ? n.toLocaleString("th-TH") + " ฿" : "—";

  return (
    <div style={{ fontFamily: "var(--font-sans)", padding: "1.5rem", minHeight: "100vh" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      <div style={{ marginBottom: "0.4rem", fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-text-tertiary)" }}>
        Bangkok · Méta-comparateur immobilier
      </div>
      <div style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 400, color: "var(--color-text-primary)", lineHeight: 1.15, marginBottom: "0.35rem" }}>
        Prix en direct — <em style={{ fontStyle: "italic", color: "var(--color-text-secondary)" }}>tous les portails</em>
      </div>
      <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: "1.5rem", fontWeight: 300 }}>
        Scraping en temps réel de DDProperty, FazWaz, PropertyScout, HipFlat, RentHub, Thailand Property
      </div>

      <div style={{ display: "flex", gap: 8, maxWidth: 680, marginBottom: "0.75rem" }}>
        <div style={{ flex: 1, position: "relative" }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--color-text-tertiary)", fontSize: 15, pointerEvents: "none" }}>⌕</span>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === "Enter" && startSearch()}
            placeholder="Ex: Ashton Silom, Ideo Mobi Asoke…"
            style={{ width: "100%", height: 44, padding: "0 12px 0 36px", fontSize: 14, border: "0.5px solid var(--color-border-secondary)", borderRadius: 12, background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontFamily: "var(--font-sans)", outline: "none" }}
          />
        </div>
        <button
          onClick={() => startSearch()}
          disabled={phase === "searching"}
          style={{ height: 44, padding: "0 20px", background: "var(--color-text-primary)", color: "var(--color-background-primary)", border: "none", borderRadius: 12, fontSize: 13, fontWeight: 500, fontFamily: "var(--font-sans)", cursor: "pointer", opacity: phase === "searching" ? 0.5 : 1, whiteSpace: "nowrap" }}
        >
          {phase === "searching" ? "Recherche…" : "Rechercher →"}
        </button>
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: "0.75rem", flexWrap: "wrap" }}>
        {[["both", "Tout"], ["rent", "Location"], ["buy", "Achat"]].map(([val, label]) => (
          <button key={val} onClick={() => setMode(val)} style={{
            height: 30, padding: "0 14px", border: "0.5px solid var(--color-border-secondary)", borderRadius: 99,
            background: mode === val ? "var(--color-text-primary)" : "transparent",
            color: mode === val ? "var(--color-background-primary)" : "var(--color-text-secondary)",
            borderColor: mode === val ? "var(--color-text-primary)" : "var(--color-border-secondary)",
            fontSize: 12, fontFamily: "var(--font-sans)", cursor: "pointer",
          }}>{label}</button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: "1.5rem", flexWrap: "wrap" }}>
        {SUGGESTIONS.map(s => (
          <button key={s} onClick={() => fill(s)} style={{
            fontSize: 12, padding: "4px 11px", border: "0.5px solid var(--color-border-secondary)",
            borderRadius: 99, cursor: "pointer", color: "var(--color-text-secondary)",
            background: "transparent", fontFamily: "var(--font-sans)",
          }}>{s}</button>
        ))}
      </div>

      {phase === "idle" && (
        <div style={{ padding: "3rem 1rem", textAlign: "center", color: "var(--color-text-tertiary)", fontSize: 13 }}>
          Entrez un nom de condo pour lancer le scraping sur tous les portails
        </div>
      )}

      {(phase === "searching" || phase === "done") && (
        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "1.5rem", alignItems: "start" }}>
          <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 12, padding: "1rem" }}>
            <div style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-text-tertiary)", marginBottom: 12 }}>Portails</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {ALL_PORTALS.map(p => (
                <PortalProgress
                  key={p}
                  portal={p}
                  status={portalStatus[p] || "loading"}
                  count={listings.filter(l => l.portal === p).length}
                />
              ))}
            </div>
          </div>

          <div>
            {phase === "done" && listings.length > 0 && (
              <>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "1rem", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: "1.3rem", fontWeight: 400 }}>« {condoName} »</div>
                  <div style={{ fontSize: 12, color: "var(--color-text-tertiary)" }}>{listings.length} annonce{listings.length > 1 ? "s" : ""}</div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: "1.25rem" }}>
                  <StatCard label="Loyer min/mois" value={rentPrices.length ? fmt(Math.min(...rentPrices)) : "—"} />
                  <StatCard label="Loyer max/mois" value={rentPrices.length ? fmt(Math.max(...rentPrices)) : "—"} />
                  <StatCard label="Achat min" value={buyPrices.length ? fmt(Math.min(...buyPrices)) : "—"} />
                  <StatCard label="Annonces" value={listings.length} />
                </div>

                <div style={{ display: "flex", gap: 6, marginBottom: "1.25rem", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: "var(--color-text-tertiary)", letterSpacing: "0.08em", textTransform: "uppercase", marginRight: 4 }}>Trier</span>
                  {[["price-asc", "Prix ↑"], ["price-desc", "Prix ↓"], ["size-desc", "Surface"], ["rooms", "Chambres"]].map(([val, label]) => (
                    <button key={val} onClick={() => setSort(val)} style={{
                      height: 28, padding: "0 12px", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 8,
                      background: sort === val ? "var(--color-background-secondary)" : "transparent",
                      borderColor: sort === val ? "var(--color-border-primary)" : "var(--color-border-tertiary)",
                      color: sort === val ? "var(--color-text-primary)" : "var(--color-text-secondary)",
                      fontSize: 12, fontFamily: "var(--font-sans)", cursor: "pointer",
                    }}>{label}</button>
                  ))}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
                  {filtered.map((l, i) => <ListingCard key={i} listing={l} />)}
                </div>

                {filtered.length === 0 && (
                  <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-text-tertiary)", fontSize: 13 }}>
                    Aucune annonce pour ce filtre.
                  </div>
                )}
              </>
            )}

            {phase === "searching" && listings.length === 0 && (
              <div style={{ padding: "3rem 1rem", textAlign: "center" }}>
                <div style={{ width: 28, height: 28, border: "2px solid var(--color-border-secondary)", borderTopColor: "var(--color-text-primary)", borderRadius: "50%", animation: "spin 0.7s linear infinite", margin: "0 auto 1rem" }} />
                <div style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text-primary)", marginBottom: 4 }}>Scraping en cours…</div>
                <div style={{ fontSize: 13, color: "var(--color-text-tertiary)" }}>Les annonces apparaissent au fur et à mesure</div>
              </div>
            )}

            {phase === "done" && listings.length === 0 && (
              <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-text-tertiary)", fontSize: 13 }}>
                Aucune annonce trouvée. Vérifiez le nom du condo ou réessayez.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
