import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "../../messages/en.json";
import ru from "../../messages/ru.json";
import uz from "../../messages/uz.json";

const cookieStore = { value: undefined as string | undefined };

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieStore.value ? { value: cookieStore.value } : undefined) }),
}));
vi.mock("next-intl/server", () => ({ getRequestConfig: (fn: unknown) => fn }));

type Config = () => Promise<{ locale: string; messages: { signIn: { title: string } } }>;

async function loadConfig(): Promise<Config> {
  return (await import("@/i18n/request")).default as unknown as Config;
}

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
}

describe("i18n request config", () => {
  beforeEach(() => {
    cookieStore.value = undefined;
  });

  it("uses Uzbek when no language was chosen", async () => {
    const config = await (await loadConfig())();
    expect(config.locale).toBe("uz");
    expect(config.messages.signIn.title).toBe("Kirish");
  });

  it("uses the language from the cookie", async () => {
    cookieStore.value = "ru";
    const config = await (await loadConfig())();
    expect(config.locale).toBe("ru");
    expect(config.messages.signIn.title).toBe("Вход");
  });

  it("ignores an unsupported cookie value", async () => {
    cookieStore.value = "de";
    expect((await (await loadConfig())()).locale).toBe("uz");
  });

  it("has the same message keys in uz, ru and en", () => {
    expect(keys(ru).sort()).toEqual(keys(en).sort());
    expect(keys(uz).sort()).toEqual(keys(en).sort());
  });
});
