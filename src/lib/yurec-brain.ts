import brainSource from "../../public/game/yurec-brain.js?raw";

export type ChatMode = "yurec" | "sms";
export type YurecMood = "calm" | "drunk" | "psycho";

export type ChatMsg = {
  role: "user" | "yurec";
  text: string;
};

type Brain = {
  detectMood: (messages: ChatMsg[]) => YurecMood;
  trimYurec: (text: string, mode: ChatMode) => string;
  localYurecReply: (mode: ChatMode, userText: string, history?: ChatMsg[]) => string;
  welcomeLine: (mode: ChatMode) => string;
};

let cached: Brain | null = null;

function brain(): Brain {
  if (cached) return cached;
  const sandbox: { YurecBrain?: Brain } = {};
  const run = new Function("window", `${brainSource}\nreturn window.YurecBrain;`) as (
    window: { YurecBrain?: Brain },
  ) => Brain;
  cached = run(sandbox);
  if (!cached) throw new Error("Юрец AI не поднялся");
  return cached;
}

export function detectMood(messages: ChatMsg[]): YurecMood {
  return brain().detectMood(messages);
}

export function trimYurec(text: string, mode: ChatMode): string {
  return brain().trimYurec(text, mode);
}

export function localYurecReply(mode: ChatMode, userText: string, history: ChatMsg[] = []): string {
  return brain().localYurecReply(mode, userText, history);
}

export function welcomeLine(mode: ChatMode): string {
  return brain().welcomeLine(mode);
}
