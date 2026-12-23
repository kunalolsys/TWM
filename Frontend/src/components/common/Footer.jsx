export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto px-4 sm:px-6 py-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-[var(--text-secondary)]">
        <p>
          © {currentYear}{" "}
          <a
            href="https://openlogicsys.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--text-primary)] hover:underline"
          >
            OpenLogic Systems
          </a>
          . All rights reserved.
        </p>

        <p>
          Powered by{" "}
          <a
            href="https://openlogicsys.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#1b4332] dark:text-[#52b788] hover:underline"
          >
            OpenLogic Systems
          </a>
        </p>
      </div>
    </footer>
  );
}