export type MaterialService =
  "miro" | "youtube" | "google" | "canva" | "wordwall" | "quizlet" | "link";

const SERVICES: { service: MaterialService; label: string; hosts: string[] }[] =
  [
    { service: "miro", label: "Miro", hosts: ["miro.com"] },
    {
      service: "youtube",
      label: "YouTube",
      hosts: ["youtube.com", "youtu.be"],
    },
    {
      service: "google",
      label: "Google",
      hosts: ["docs.google.com", "drive.google.com", "slides.google.com"],
    },
    { service: "canva", label: "Canva", hosts: ["canva.com"] },
    { service: "wordwall", label: "Wordwall", hosts: ["wordwall.net"] },
    { service: "quizlet", label: "Quizlet", hosts: ["quizlet.com"] },
  ];

/** Which service a link belongs to, for the icon and label next to it. */
export const detectMaterial = (
  url: string,
): { service: MaterialService; label: string } => {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const match = SERVICES.find((item) =>
      item.hosts.some(
        (candidate) => host === candidate || host.endsWith(`.${candidate}`),
      ),
    );
    return match
      ? { service: match.service, label: match.label }
      : { service: "link", label: host };
  } catch {
    return { service: "link", label: "Посилання" };
  }
};

export const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};
