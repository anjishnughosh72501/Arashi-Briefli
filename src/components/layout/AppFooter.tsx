export function AppFooter() {
  return (
    <footer className="site-footer no-print">
      <div className="site-footer-grid">
        <div>
          <div className="site-footer-title">Briefli</div>
          <p style={{ margin: 0 }}>
            From vague requests to clear agreements. Evidence-backed project scoping for
            freelancers and clients.
          </p>
        </div>
        <div>
          <div className="site-footer-title">Privacy &amp; Demo Disclaimer</div>
          <p style={{ margin: 0 }}>
            Demonstration environment — no real accounts or server-side project storage.
            Project data stays in your browser&apos;s localStorage. Optional AI assist
            is off by default.
          </p>
        </div>
        <div>
          <div className="site-footer-title">Limitations &amp; Notice</div>
          <p style={{ margin: 0 }}>
            English-first analysis rules. Drafting aid, not a contract or legal advice.
            <br />
            &copy; 2026 Briefli.
          </p>
        </div>
      </div>
    </footer>
  );
}
