import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { searchAddress } from "./address-search";

let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, "fetch">> | undefined;

function answerWith(respond: (signal: AbortSignal) => Response | Promise<Response>) {
  fetchSpy = spyOn(globalThis, "fetch").mockImplementation((async (_url, init) =>
    respond(init!.signal!)) as typeof fetch);
}

afterEach(() => {
  fetchSpy?.mockRestore();
});

describe("searchAddress", () => {
  const signal = new AbortController().signal;

  test("a search that finds nothing is not a failure", async () => {
    answerWith(() => Response.json({ features: [] }));
    expect(await searchAddress("zzzz", signal)).toEqual({ status: "done", features: [] });
  });

  test("an error answer is a failure even when its body is JSON", async () => {
    answerWith(() => Response.json({ features: [] }, { status: 503 }));
    expect(await searchAddress("Main Square", signal)).toEqual({ status: "failed" });
  });

  test("a request that cannot be sent is a failure", async () => {
    answerWith(() => Promise.reject(new TypeError("network down")));
    expect(await searchAddress("Main Square", signal)).toEqual({ status: "failed" });
  });

  test("an answer that is not a list of places is a failure", async () => {
    answerWith(() => new Response("<html>busy</html>"));
    expect(await searchAddress("Main Square", signal)).toEqual({ status: "failed" });
    answerWith(() => Response.json({ message: "busy" }));
    expect(await searchAddress("Main Square", signal)).toEqual({ status: "failed" });
  });

  test("a request the caller cancelled is never reported as a failure", async () => {
    const beforeAnswer = new AbortController();
    answerWith(
      (requestSignal) =>
        new Promise((_, reject) =>
          requestSignal.addEventListener("abort", () => reject(requestSignal.reason)),
        ),
    );
    const pending = searchAddress("Main Square", beforeAnswer.signal);
    beforeAnswer.abort();
    expect(await pending).toEqual({ status: "cancelled" });

    const duringAnswer = new AbortController();
    answerWith(() => {
      duringAnswer.abort();
      return new Response(null, { status: 503 });
    });
    expect(await searchAddress("Main Square", duringAnswer.signal)).toEqual({
      status: "cancelled",
    });
  });
});
