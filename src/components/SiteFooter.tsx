export function SiteFooter() {
  return (
    <footer className="shrink-0 border-t border-border">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          Made by
          <a
            href="https://github.com/Sokanon"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 text-foreground"
          >
            {/* oxlint-disable-next-line nextjs/no-img-element -- a 16px avatar needs no optimizing */}
            <img
              src="https://avatars.githubusercontent.com/u/53493508?v=4"
              alt="So"
              className="h-4 w-4 rounded-full"
            />
            <span className="hand-underline">So</span>
          </a>
          from
          <a
            href="https://beyondtheinnovation.com"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 text-foreground"
          >
            {/* oxlint-disable-next-line nextjs/no-img-element -- a 16px avatar needs no optimizing */}
            <img
              src="https://avatars.githubusercontent.com/u/260061373?v=4"
              alt="Beyond The Innovation"
              className="h-4 w-4 rounded-full"
            />
            <span className="hand-underline">Beyond The Innovation</span>
          </a>
        </span>
      </div>
    </footer>
  );
}
