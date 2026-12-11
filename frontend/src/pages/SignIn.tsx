import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import VoiceRecorder from "../components/VoiceRecorder";
import { login, verifyVoice } from "../services/api";

const PHRASES = [
  "The quick brown fox jumps over the lazy dog near the quiet river, while seven bright lanterns glow beside the old wooden bridge.",
  "My voice is my password, so please verify me. Every morning I walk to the market, buy fresh fruit, and watch the sun rise over the hills.",
  "Clear skies and gentle winds make a perfect afternoon for reading a good book, drinking warm tea, and talking with old friends.",
];

export default function SignIn() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pendingToken, setPendingToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [phrase] = useState(
    () => PHRASES[Math.floor(Math.random() * PHRASES.length)]
  );

  const handleStage1 = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await login(email, password);
      if (!data.voice_enrolled) {
        setError("No voice is enrolled for this account. Please sign up again.");
        return;
      }
      setPendingToken(data.pending_token);
      setStage(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = async (blob: Blob) => {
    setError("");
    setVerifying(true);
    try {
      const data = await verifyVoice(pendingToken, blob);
      sessionStorage.setItem("session_token", data.session_token);
      navigate("/success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Verification failed.";
      if (message.includes("expired")) {
        // pending token only lasts 5 minutes: go back to the password step
        setStage(1);
        setPendingToken("");
        setError("Your login expired. Please sign in again.");
      } else {
        setError(message + " Try again.");
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AuthLayout
      title="Password first. Then your voice."
      note="Two checks, so a stolen password isn't enough on its own."
      steps={[
        { label: "Password", state: stage === 1 ? "current" : "done" },
        { label: "Voice check", state: stage === 2 ? "current" : "todo" },
      ]}
    >
      {stage === 1 && (
        <>
          <h1>Sign in</h1>
          <p className="lead">Step 1 of 2.</p>
          <form onSubmit={handleStage1} className="form">
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && <p className="error">{error}</p>}
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Checking…" : "Continue"}
            </button>
          </form>
          <p className="switch-link">
            No account yet? <Link to="/signup">Create one</Link>
          </p>
        </>
      )}

      {stage === 2 && (
        <>
          <h1>Confirm it's you</h1>
          <p className="lead">Step 2 of 2. Read this sentence aloud.</p>
          <p className="eyebrow">Your sentence</p>
          <p className="prompt">{phrase}</p>

          {!verifying && <VoiceRecorder onSubmit={handleVoice} submitLabel="Verify my voice" maxSeconds={20} />}
          {verifying && <p className="status"><span className="spinner" /> Comparing with your voiceprint…</p>}
          {error && <p className="error" style={{ marginTop: "1rem" }}>{error}</p>}

          <button
            type="button"
            className="btn-text"
            style={{ marginTop: "1.5rem" }}
            onClick={() => {
              setStage(1);
              setError("");
            }}
          >
            Use a different account
          </button>
        </>
      )}
    </AuthLayout>
  );
}
