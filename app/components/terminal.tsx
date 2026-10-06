import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { complete, greeting, HOST, type Line, promptPath, run, type ShellEnv, USER } from "~/lib/shell";

// Anything on the page can open the terminal by sending this event (the footer has a button for it).
export const OPEN_TERMINAL = "terminal:open";
// Sent with a camp number to walk the climber there; the ascent section listens for it.
export const CLIMB_TO = "ascent:goto";

type Entry = Line & { prompt?: string };

// The easter egg: press ~ and a terminal drops from the top of the window. Its shell (app/lib/shell.ts) treats
// the site as a file system, so `cd about` really opens the page and `climb 3` really walks the climber to Camp III.
export function Terminal() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Entry[]>(greeting);
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Up and down walk through what was typed before; -1 is the line being written now.
  const recall = useRef(-1);
  const env = useRef<ShellEnv>({
    cwd: [],
    history: [],
    navigate: () => {},
    climb: () => {},
    close: () => setOpen(false),
    clear: () => setLines([]),
  });
  env.current.navigate = (to) => navigate(to);
  env.current.climb = (camp) => {
    // The ascent is on the home page: go there first, then let it scroll once it is on screen.
    const home = location.pathname === "/";
    if (!home) navigate("/#ascent");
    window.setTimeout(() => window.dispatchEvent(new CustomEvent(CLIMB_TO, { detail: camp })), home ? 0 : 700);
  };

  useEffect(() => {
    console.log("%cPsst. Press ~", "color:#ff6a3d;font:700 14px monospace");
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
      const target = event.target instanceof Element ? event.target : null;
      const inTerminal = !!target?.closest("[data-terminal]");
      if (event.key === "Escape" && inTerminal) return setOpen(false);
      // The key by its place on the keyboard, so it works on any layout. In the terminal's own prompt
      // Shift+` still types a tilde (cd ~), and other text fields keep the key to themselves.
      if (event.code !== "Backquote" && event.key !== "`" && event.key !== "~") return;
      if (inTerminal ? event.shiftKey : !!target?.closest("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      setOpen((value) => !value);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_TERMINAL, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_TERMINAL, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
    else inputRef.current?.blur();
  }, [open]);

  // Keep the newest line in view.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines, open]);

  const prompt = `${USER}@${HOST}:${promptPath(env.current.cwd)}$`;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const typed = input.trim();
    const echo: Entry = { text: input, prompt };
    setInput("");
    recall.current = -1;
    if (!typed) return setLines((all) => [...all, echo]);
    env.current.history.push(typed);
    const output = run(typed, env.current);
    // clear empties the screen while it runs, so what it leaves is all there is.
    setLines((all) => (typed === "clear" ? [] : [...all, echo, ...output]));
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    const history = env.current.history;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.key === "ArrowUp" ? 1 : -1;
      recall.current = Math.max(-1, Math.min(history.length - 1, recall.current + step));
      setInput(recall.current < 0 ? "" : history[history.length - 1 - recall.current]);
    } else if (event.key === "Tab") {
      event.preventDefault();
      const options = complete(input, env.current.cwd);
      if (options.length === 1) setInput(input.replace(/\S*$/, options[0]) + (options[0].endsWith("/") ? "" : " "));
      else if (options.length > 1) setLines((all) => [...all, { text: input, prompt }, { text: options.join("   "), tone: "dim" }]);
    }
  }

  return (
    <div
      data-terminal
      data-open={open || undefined}
      aria-hidden={!open}
      inert={!open}
      className="terminal fixed inset-x-2 top-2 z-[70] flex h-[46vh] min-h-64 flex-col font-mono text-[13px] leading-relaxed sm:inset-x-4 sm:top-4 sm:text-sm"
      onClick={() => !window.getSelection()?.toString() && inputRef.current?.focus({ preventScroll: true })}
    >
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 sm:px-6">
        {lines.map((line, i) => (
          <p key={i} className={`terminal-line min-h-[1.5em] ${line.tone ? `terminal-${line.tone}` : ""}`}>
            {line.prompt && <span className="terminal-prompt">{line.prompt} </span>}
            {line.text}
          </p>
        ))}
        <form onSubmit={submit} className="flex gap-2">
          <label htmlFor="terminal-input" className="terminal-prompt shrink-0">
            {prompt}
          </label>
          <input
            id="terminal-input"
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-inherit caret-[#ff8a5c] outline-none"
          />
        </form>
      </div>
    </div>
  );
}
