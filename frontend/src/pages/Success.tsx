import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { getMe } from "../services/api";

type User = { id: string; username: string; email: string };

export default function Success() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const token = sessionStorage.getItem("session_token");
    if (!token) return;
    getMe(token)
      .then(setUser)
      .catch(() => navigate("/signin"));
  }, [navigate]);

  const handleSignOut = () => {
    sessionStorage.removeItem("session_token");
    navigate("/signin");
  };

  return (
    <AuthLayout
      title="You're in."
      note="Replace this page with your own app. The session token proves both checks passed."
      steps={[
        { label: "Password", state: "done" },
        { label: "Voice check", state: "done" },
      ]}
    >
      <span className="badge">● Both checks passed</span>
      <h1>{user ? `Signed in as ${user.username}` : "Signed in"}</h1>

      {user && (
        <dl className="details">
          <div><dt>Username</dt><dd>{user.username}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>User ID</dt><dd>{user.id}</dd></div>
          <div><dt>Verified by</dt><dd>Password and voice</dd></div>
        </dl>
      )}

      <button className="btn btn-ghost" onClick={handleSignOut}>Sign out</button>
    </AuthLayout>
  );
}
