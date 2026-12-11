import type { ReactNode } from "react";

type Step = { label: string; state: "done" | "current" | "todo" };

type Props = {
  title: string;
  note: string;
  steps: Step[];
  children: ReactNode;
};

// Dark side panel with the product name and where you are in the flow,
// and the page content on the right.
export default function AuthLayout({ title, note, steps, children }: Props) {
  return (
    <div className="layout">
      <aside className="side">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <i style={{ height: 7 }} />
            <i style={{ height: 13 }} />
            <i style={{ height: 18 }} />
            <i style={{ height: 10 }} />
          </span>
          voiceauth
        </div>

        <div>
          <p className="side-title">{title}</p>
          <p className="side-note">{note}</p>
        </div>

        <ol className="steps">
          {steps.map((step, i) => (
            <li key={step.label} className={step.state}>
              <span className="num">0{i + 1}</span>
              <span className="label">{step.label}</span>
            </li>
          ))}
        </ol>
      </aside>

      <main className="main">
        <div className="panel">{children}</div>
      </main>
    </div>
  );
}
