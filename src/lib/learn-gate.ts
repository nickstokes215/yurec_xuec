const DONE = "yurec-learn-done-";
const OFF = "yurec-learn-off-";

function legacyDone(id: string): boolean {
  try {
    if (id === "ark") return localStorage.getItem("yurec-ark-lesson") === "1";
    if (id === "av") return localStorage.getItem("yurec-av-lesson") === "1";
    if (id === "svoya") return localStorage.getItem("yurec-svoya-lesson") === "1";
    if (id === "yt") return localStorage.getItem("yurec-yt-seen-tut") === "1";
  } catch {
    return false;
  }
  return false;
}

export function learnDone(id: string): boolean {
  try {
    if (localStorage.getItem(DONE + id) === "1") return true;
  } catch {
    /* память закрыта */
  }
  return legacyDone(id);
}

export function learnOff(id: string): boolean {
  if (!learnDone(id)) return false;
  try {
    return localStorage.getItem(OFF + id) === "1";
  } catch {
    return false;
  }
}

export function learnMark(id: string) {
  try {
    localStorage.setItem(DONE + id, "1");
  } catch {
    /* память закрыта */
  }
  pingLearn();
}

export function learnSetOff(id: string, off: boolean) {
  if (!learnDone(id)) return;
  try {
    localStorage.setItem(OFF + id, off ? "1" : "0");
  } catch {
    /* память закрыта */
  }
  pingLearn();
}

function pingLearn() {
  try {
    window.dispatchEvent(new Event("yurec-learn"));
  } catch {
    /* нет окна */
  }
}
