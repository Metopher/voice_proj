import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import VoiceRecorder from "../components/VoiceRecorder";
import { register, enrollVoice } from "../services/api";

const PROMPTS = [
  "The quick brown fox jumps over the lazy dog near the quiet river, while seven bright lanterns glow beside the old wooden bridge.",
  "My voice is my password, so please verify me. Every morning I walk to the market, buy fresh fruit, and watch the sun rise over the hills.",
  "Clear skies and gentle winds make a perfect afternoon for reading a good book, drinking warm tea, and talking with old friends.",
];

export default function SignUp() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<1 | 2>(1);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [enrollToken, setEnrollToken] = useState("");
  const [samples, setSamples] = useState<Blob[]>([]);
  const [uploading, setUploading] = useState(false);
  const [finished, setFinished] = useState(false);

  const handleStage1 = async (e: FormEvent) => {
    e.preventDefault();
    if (!username || !email || password.length < 6) {
      setError("Fill all fields. Password must be at least 6 characters.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await register(username, email, password);
      setEnrollToken(data.enroll_token);
      setStage(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleSample = async (blob: Blob) => {
    const updated = [...samples, blob];
    setSamples(updated);
    setError("");

    if (updated.length < PROMPTS.length) return;

    // all samples recorded: upload them
    setUploading(true);
    try {
      await enrollVoice(enrollToken, updated);
      setFinished(true);
      setTimeout(() => navigate("/signin"), 1500);
    } catch (err) {
      setError(
        (err instanceof Error ? err.message : "Upload failed.") +
          " Please record all samples again."
      );
      setSamples([]); // start over so the user can retry
    } finally {
      setUploading(false);
    }
  };

  return (
    <AuthLayout
      title="Create an account protected by your voice."
      note="You'll set a password, then record three short sentences. We keep a voiceprint, never the recordings."
      steps={[
        { label: "Account details", state: stage === 1 ? "current" : "done" },
        { label: "Voice samples", state: stage === 2 ? (finished ? "done" : "current") : "todo" },
      ]}
    >
      {stage === 1 && (
        <>
          <h1>Create account</h1>
          <p className="lead">Step 1 of 2. Your password is the first check.</p>
          <form onSubmit={handleStage1} className="form">
            <div className="field">
              <label htmlFor="username">Username</label>
              <input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <span className="hint">At least 6 characters.</span>
            </div>
            {error && <p className="error">{error}</p>}
            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Creating account…" : "Continue to voice setup"}
            </button>
          </form>
          <p className="switch-link">
            Already have an account? <Link to="/signin">Sign in</Link>
          </p>
        </>
      )}

      {stage === 2 && (
        <>
          <h1>Record your voice</h1>
          <p className="lead">Step 2 of 2. Read each sentence aloud at a natural pace, in a quiet room.</p>

          <div className="sample-track" aria-label={`Sample ${Math.min(samples.length + 1, PROMPTS.length)} of ${PROMPTS.length}`}>
            {PROMPTS.map((_, i) => (
              <span key={i} className={i < samples.length ? "filled" : i === samples.length && !finished ? "active" : ""} />
            ))}
          </div>

          {!finished && !uploading && (
            <>
              <p className="eyebrow">Sample {samples.length + 1} of {PROMPTS.length}</p>
              <p className="prompt">{PROMPTS[samples.length]}</p>
              <VoiceRecorder key={samples.length} onSubmit={handleSample} submitLabel="Save sample" maxSeconds={20} />
            </>
          )}

          {uploading && <p className="status"><span className="spinner" /> Building your voiceprint…</p>}
          {finished && <p className="status">Voice saved. Taking you to sign in…</p>}
          {error && <p className="error" style={{ marginTop: "1rem" }}>{error}</p>}
        </>
      )}
    </AuthLayout>
  );
}
