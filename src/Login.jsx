import { useState, useRef } from "react";

const MN = "'Share Tech Mono', monospace";
const OR = "'Orbitron', monospace";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const fileRef = useRef();

  const DEMO = { email: "demo@phone.io", password: "demo123" };

  const handlePhoto = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setPhoto(f);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!photo) { setError("⚠ Upload your photo to continue."); triggerShake(); return; }
    if (email !== DEMO.email || password !== DEMO.password) {
      setError("⚠ Invalid credentials. Use demo credentials below."); triggerShake(); return;
    }
    setLoading(true);
    setTimeout(() => onLogin({ email, photo: photoPreview }), 1400);
  };

  const triggerShake = () => { setShake(true); setTimeout(() => setShake(false), 600); };
  const fillDemo = () => { setEmail(DEMO.email); setPassword(DEMO.password); };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "#000",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: MN, overflow: "hidden",
    }}>
      {/* Grid */}
      <div style={{ position: "fixed", inset: 0, backgroundImage: "linear-gradient(rgba(0,255,255,0.022) 1px, transparent 1px),linear-gradient(90deg, rgba(0,255,255,0.022) 1px, transparent 1px)", backgroundSize: "55px 55px", pointerEvents: "none" }} />
      {/* Vignette */}
      <div style={{ position: "fixed", inset: 0, background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.8) 100%)", pointerEvents: "none" }} />
      {/* Scanlines */}
      <div style={{ position: "fixed", inset: 0, background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px)", pointerEvents: "none" }} />

      <div style={{
        width: "100%", maxWidth: 460, padding: "0 20px",
        animation: shake ? "loginShake 0.5s ease" : "loginFadeIn 0.8s ease",
        zIndex: 10,
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontFamily: OR, fontSize: "clamp(22px,4vw,30px)", fontWeight: 900, color: "#00ffff", letterSpacing: 4, textShadow: "0 0 30px #00ffff, 0 0 60px rgba(0,255,255,0.3)", marginBottom: 10 }}>
            YOUR PHONE<br />KNOWS EVERYTHING
          </div>
          <div style={{ color: "rgba(255,255,255,0.28)", fontSize: 10, letterSpacing: 4 }}>
            ◆ ENTER THE EXPERIENCE ◆
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: "rgba(0,10,25,0.85)", border: "1px solid rgba(0,255,255,0.15)",
          borderRadius: 10, padding: "32px 28px", backdropFilter: "blur(20px)",
          boxShadow: "0 0 60px rgba(0,255,255,0.05), inset 0 0 40px rgba(0,0,0,0.6)",
        }}>
          {/* Photo Upload */}
          <div style={{ marginBottom: 26 }}>
            <label style={{ display: "block", color: "rgba(0,255,255,0.6)", fontSize: 9, letterSpacing: 3, marginBottom: 12 }}>
              UPLOAD YOUR PHOTO — REQUIRED
            </label>
            <div
              onClick={() => fileRef.current.click()}
              style={{
                height: 110, border: `1px dashed ${photoPreview ? "rgba(0,255,255,0.5)" : "rgba(0,255,255,0.2)"}`,
                borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer", position: "relative", overflow: "hidden",
                background: photoPreview ? "rgba(0,255,255,0.03)" : "rgba(0,0,0,0.3)",
                transition: "border-color 0.3s",
              }}
            >
              {photoPreview ? (
                <>
                  <img src={photoPreview} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.7 }} />
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 6 }}>
                    <div style={{ fontSize: 20 }}>✓</div>
                    <div style={{ fontFamily: OR, fontSize: 9, color: "#00ffff", letterSpacing: 2 }}>PHOTO CAPTURED</div>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: "center", color: "rgba(255,255,255,0.3)" }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>📷</div>
                  <div style={{ fontSize: 10, letterSpacing: 3 }}>CLICK TO UPLOAD PHOTO</div>
                  <div style={{ fontSize: 9, letterSpacing: 1, marginTop: 4, color: "rgba(255,255,255,0.18)" }}>JPG · PNG · WEBP</div>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} style={{ display: "none" }} />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", color: "rgba(0,255,255,0.5)", fontSize: 9, letterSpacing: 3, marginBottom: 8 }}>EMAIL</label>
              <input
                type="text" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="demo@phone.io"
                style={{ width: "100%", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(0,255,255,0.18)", borderRadius: 5, padding: "11px 14px", color: "#fff", fontFamily: MN, fontSize: 13, letterSpacing: 1, outline: "none", transition: "border-color 0.2s" }}
                onFocus={e => e.target.style.borderColor = "rgba(0,255,255,0.5)"}
                onBlur={e => e.target.style.borderColor = "rgba(0,255,255,0.18)"}
              />
            </div>
            <div style={{ marginBottom: 22 }}>
              <label style={{ display: "block", color: "rgba(0,255,255,0.5)", fontSize: 9, letterSpacing: 3, marginBottom: 8 }}>PASSWORD</label>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{ width: "100%", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(0,255,255,0.18)", borderRadius: 5, padding: "11px 14px", color: "#fff", fontFamily: MN, fontSize: 13, letterSpacing: 2, outline: "none", transition: "border-color 0.2s" }}
                onFocus={e => e.target.style.borderColor = "rgba(0,255,255,0.5)"}
                onBlur={e => e.target.style.borderColor = "rgba(0,255,255,0.18)"}
              />
            </div>

            {error && (
              <div style={{ background: "rgba(255,50,50,0.1)", border: "1px solid rgba(255,50,50,0.25)", borderRadius: 5, padding: "10px 14px", marginBottom: 18, color: "rgba(255,80,80,0.9)", fontSize: 11, letterSpacing: 1 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              style={{
                width: "100%", fontFamily: OR, fontSize: 12, fontWeight: 700, letterSpacing: 3,
                color: loading ? "rgba(0,0,0,0.5)" : "#000",
                background: loading ? "rgba(0,255,255,0.3)" : "linear-gradient(135deg, #00ffff 0%, #8b5cf6 100%)",
                border: "none", padding: "14px", cursor: loading ? "default" : "pointer",
                borderRadius: 5, boxShadow: "0 0 30px rgba(0,255,255,0.2)", transition: "all 0.3s",
              }}
            >
              {loading ? "INITIALIZING SCAN…" : "ENTER THE EXPERIENCE →"}
            </button>
          </form>
        </div>

        {/* Demo credentials */}
        <div style={{
          marginTop: 18, background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.2)",
          borderRadius: 8, padding: "16px 20px",
        }}>
          <div style={{ color: "rgba(139,92,246,0.7)", fontSize: 9, letterSpacing: 3, marginBottom: 12 }}>◆ DEMO CREDENTIALS</div>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 12px", marginBottom: 14 }}>
            {[["EMAIL", DEMO.email], ["PASSWORD", DEMO.password]].map(([k, v]) => (
              <>
                <span key={k+"k"} style={{ color: "rgba(255,255,255,0.28)", fontSize: 9, letterSpacing: 2 }}>{k}</span>
                <span key={k+"v"} style={{ color: "#00ffff", fontSize: 11 }}>{v}</span>
              </>
            ))}
          </div>
          <button onClick={fillDemo} style={{ fontFamily: MN, fontSize: 9, letterSpacing: 2, color: "#8b5cf6", background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.3)", borderRadius: 4, padding: "7px 14px", cursor: "pointer" }}>
            ↗ AUTO-FILL CREDENTIALS
          </button>
        </div>

        <div style={{ textAlign: "center", marginTop: 18, color: "rgba(255,255,255,0.1)", fontSize: 9, letterSpacing: 2 }}>
          YOUR DATA MAY BE USED TO ENHANCE THE EXPERIENCE
        </div>
      </div>

      <style>{`
        @keyframes loginFadeIn { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes loginShake { 0%,100%{transform:translateX(0)} 15%{transform:translateX(-8px)} 30%{transform:translateX(8px)} 45%{transform:translateX(-6px)} 60%{transform:translateX(6px)} 75%{transform:translateX(-3px)} 90%{transform:translateX(3px)} }
      `}</style>
    </div>
  );
}
